"use client";

import { useEffect, useRef, useState } from "react";
import { AmbientLight, DirectionalLight, PerspectiveCamera, Scene, Vector3, WebGLRenderer } from "three";
import type { HardwareTwinRenderState } from "@/lib/replay/hardware-twin-map";
import { buildHardwareModel, modelCorners, type HardwarePalette, type HardwareView } from "./hardware-model";
import type { HardwareSpecimenSlug, ThreeLocale } from "./types";

interface HardwareFieldWebGLProps {
  slug: HardwareSpecimenSlug;
  locale: ThreeLocale;
  twinState?: HardwareTwinRenderState;
  onContextLost?: () => void;
  onContextRestored?: () => void;
}

/** The page's colours as plain values. Tokens can point at other tokens, so the browser resolves them. */
function readPalette(host: HTMLElement): HardwarePalette {
  const probe = document.createElement("span");
  host.appendChild(probe);
  const read = (token: string) => {
    probe.style.color = `var(${token})`;
    return getComputedStyle(probe).color;
  };
  const palette = {
    bg: read("--bg"),
    surface: read("--surface"),
    text: read("--text"),
    line: read("--text-2"),
    hot: read("--accent"),
    danger: read("--danger"),
  };
  probe.remove();
  return palette;
}

const DEG = Math.PI / 180;
const FOV = 24;

/** Stands the camera where every corner of the model is in the picture, looking from `view`. */
function placeCamera(camera: PerspectiveCamera, corners: Vector3[], view: HardwareView): void {
  const yaw = view.yaw * DEG;
  const pitch = view.pitch * DEG;
  const back = new Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
  const right = new Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
  const up = new Vector3().crossVectors(back, right);
  const tanV = Math.tan((FOV / 2) * DEG);
  const tanH = tanV * camera.aspect;
  // Each side of the picture is a plane through the eye: find how far out each has to sit.
  let toRight = -Infinity;
  let toLeft = -Infinity;
  let toTop = -Infinity;
  let toBottom = -Infinity;
  let span = 0;
  for (const p of corners) {
    const x = p.dot(right);
    const y = p.dot(up);
    const z = p.dot(back);
    toRight = Math.max(toRight, x + z * tanH);
    toLeft = Math.max(toLeft, -x + z * tanH);
    toTop = Math.max(toTop, y + z * tanV);
    toBottom = Math.max(toBottom, -y + z * tanV);
    span = Math.max(span, p.length());
  }
  const eye = Math.max((toRight + toLeft) / (2 * tanH), (toTop + toBottom) / (2 * tanV)) + span * 0.25;
  camera.position
    .copy(right)
    .multiplyScalar((toRight - toLeft) / 2)
    .addScaledVector(up, (toTop - toBottom) / 2)
    .addScaledVector(back, eye);
  camera.up.copy(up);
  camera.near = eye / 50;
  camera.far = eye + span * 3;
  camera.lookAt(camera.position.clone().sub(back));
  camera.updateProjectionMatrix();
}

export function HardwareFieldWebGL({
  slug,
  locale,
  twinState,
  onContextLost,
  onContextRestored,
}: HardwareFieldWebGLProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const twinStateRef = useRef<HardwareTwinRenderState | undefined>(twinState);
  const wakeRef = useRef<(() => void) | null>(null);
  const [theme, setTheme] = useState<string | null>(null);

  const activeZoneId = twinState?.activeZoneId;
  const faultState = twinState?.faultState;
  useEffect(() => {
    twinStateRef.current = twinState;
    wakeRef.current?.();
    // Only these two change the picture, and a drag should survive the rest.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeZoneId, faultState]);

  useEffect(() => {
    const root = document.documentElement;
    const read = () => setTheme(`${root.dataset.theme ?? ""} ${root.className}`);
    read();
    const observer = new MutationObserver(read);
    observer.observe(root, { attributes: true, attributeFilter: ["data-theme", "class"] });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const host = hostRef.current;
    if (!host || theme === null) return;

    let renderer: WebGLRenderer;
    try {
      renderer = new WebGLRenderer({ alpha: true, antialias: true, powerPreference: "low-power" });
    } catch {
      onContextLost?.();
      return;
    }
    const canvas = renderer.domElement;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    canvas.style.display = "block";
    canvas.style.cursor = "grab";
    canvas.style.touchAction = "pan-y";
    canvas.setAttribute("aria-hidden", "true");
    host.appendChild(canvas);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      onContextLost?.();
    };
    const handleContextRestored = () => onContextRestored?.();
    canvas.addEventListener("webglcontextlost", handleContextLost);
    canvas.addEventListener("webglcontextrestored", handleContextRestored);

    const scene = new Scene();
    scene.add(new AmbientLight("#ffffff", 2.5));
    const sun = new DirectionalLight("#ffffff", 0.8);
    sun.position.set(-0.5, 1, 0.9);
    scene.add(sun);
    const camera = new PerspectiveCamera(FOV, 1, 0.1, 100);
    const model = buildHardwareModel(slug, readPalette(host), locale);
    scene.add(model.root);
    const corners = modelCorners(model.root);

    const state = () => ({
      activeZoneId: twinStateRef.current?.activeZoneId ?? null,
      faultState: twinStateRef.current?.faultState ?? ("nominal" as const),
    });
    const now: HardwareView = { ...model.view(state().activeZoneId) };
    let goal: HardwareView = { ...now };
    let raf = 0;
    let last = 0;

    const draw = () => {
      placeCamera(camera, corners, now);
      renderer.render(scene, camera);
    };
    // Runs only while something is moving, then stops.
    const tick = (time: number) => {
      const seconds = Math.max(0, Math.min((time - last) / 1000, 0.05));
      last = time;
      const share = 1 - Math.exp(-seconds * 6);
      now.yaw += (goal.yaw - now.yaw) * share;
      now.pitch += (goal.pitch - now.pitch) * share;
      const turning = Math.abs(goal.yaw - now.yaw) + Math.abs(goal.pitch - now.pitch) > 0.05;
      const tilting = model.step(seconds);
      draw();
      raf = turning || tilting ? window.requestAnimationFrame(tick) : 0;
    };
    const wake = () => {
      if (raf) return;
      last = performance.now();
      raf = window.requestAnimationFrame(tick);
    };
    wakeRef.current = () => {
      const next = state();
      model.apply(next);
      goal = { ...model.view(next.activeZoneId) };
      wake();
    };
    model.apply(state());

    const resize = () => {
      const width = Math.max(host.clientWidth, 1);
      const height = Math.max(host.clientHeight, 1);
      renderer.setSize(width, height);
      camera.aspect = width / height;
      draw();
    };
    const sizes = new ResizeObserver(resize);
    sizes.observe(host);
    resize();
    wake();

    let alive = true;
    void document.fonts?.ready.then(() => {
      if (!alive) return;
      model.redraw();
      draw();
    });

    // Drag to look round it. The buttons under the picture turn it without a pointer.
    let grab: { x: number; y: number; from: HardwareView } | null = null;
    const down = (e: PointerEvent) => {
      grab = { x: e.clientX, y: e.clientY, from: { ...now } };
      canvas.setPointerCapture(e.pointerId);
      canvas.style.cursor = "grabbing";
    };
    const move = (e: PointerEvent) => {
      if (!grab) return;
      goal = {
        yaw: grab.from.yaw - (e.clientX - grab.x) * 0.5,
        pitch: Math.max(-50, Math.min(85, grab.from.pitch + (e.clientY - grab.y) * 0.4)),
      };
      wake();
    };
    const release = () => {
      grab = null;
      canvas.style.cursor = "grab";
    };
    canvas.addEventListener("pointerdown", down);
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerup", release);
    canvas.addEventListener("pointercancel", release);

    return () => {
      alive = false;
      wakeRef.current = null;
      window.cancelAnimationFrame(raf);
      sizes.disconnect();
      canvas.removeEventListener("webglcontextlost", handleContextLost);
      canvas.removeEventListener("webglcontextrestored", handleContextRestored);
      model.dispose();
      renderer.dispose();
      canvas.remove();
    };
  }, [slug, locale, theme, onContextLost, onContextRestored]);

  return <div ref={hostRef} className="hardware-webgl-host" data-testid="hardware-twin-webgl" />;
}
