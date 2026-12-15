import {
  BoxGeometry,
  CanvasTexture,
  CatmullRomCurve3,
  CircleGeometry,
  Color,
  CylinderGeometry,
  DoubleSide,
  EdgesGeometry,
  ExtrudeGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  PlaneGeometry,
  Shape,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
  TubeGeometry,
  Vector3,
  type Box3,
  type BufferGeometry,
  type Object3D,
} from "three";
import { LineMaterial } from "three/examples/jsm/lines/LineMaterial.js";
import { LineSegments2 } from "three/examples/jsm/lines/LineSegments2.js";
import { LineSegmentsGeometry } from "three/examples/jsm/lines/LineSegmentsGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import {
  MAZE,
  MAZE_BALL,
  MAZE_TELEPORTS,
  MAZE_TELEPORT_EXIT,
  MAZE_TRAPS,
  MAZE_WALLS,
  cellCentre,
} from "@/lib/hardware/maze-geometry";
import { STICK_C_PLUS, STICK_PORTS, STICK_S3, STRAP, type StickSpec } from "@/lib/hardware/stick-geometry";
import type { HardwareZoneId } from "@/lib/replay/hardware-twin-map";
import type { HardwareSpecimenSlug } from "./types";

/** The site's own colours, read from the page so light and dark both follow it. */
export interface HardwarePalette {
  bg: string;
  surface: string;
  text: string;
  line: string;
  hot: string;
  danger: string;
}

export interface HardwareState {
  activeZoneId: HardwareZoneId | null;
  faultState: "nominal" | "fault" | "recovered";
}

/** How far the camera is turned from head-on, in degrees. */
export interface HardwareView {
  yaw: number;
  pitch: number;
}

export interface HardwareModel {
  root: Group;
  zones: ReadonlyMap<HardwareZoneId, Group>;
  /** Lights the active part and turns the servos to where that part puts them. */
  apply: (state: HardwareState) => void;
  /** Moves the plate towards its tilt. Returns false once it has arrived. */
  step: (seconds: number) => boolean;
  view: (zone: HardwareZoneId | null) => HardwareView;
  /** Redraws the device screens, for when the web fonts arrive. */
  redraw: () => void;
  dispose: () => void;
}

type Fill = "body" | "key" | "glass" | "clear" | "solid";
type FillMaterial = MeshLambertMaterial | MeshBasicMaterial;

/** Screen text, drawn landscape as the wearer reads it. */
type ScreenPainter = (ctx: CanvasRenderingContext2D, w: number, h: number, palette: HardwarePalette) => void;

const DEG = Math.PI / 180;

class Builder {
  readonly root = new Group();
  readonly zones = new Map<HardwareZoneId, Group>();
  private readonly looks = new Map<
    HardwareZoneId,
    { fills: Array<[FillMaterial, Fill]>; line: LineMaterial; dashed?: LineMaterial }
  >();
  private readonly trash = new Set<{ dispose: () => void }>();
  private readonly painters: Array<() => void> = [];

  constructor(readonly palette: HardwarePalette) {}

  keep<T extends { dispose: () => void }>(item: T): T {
    this.trash.add(item);
    return item;
  }

  /** A group for parts of one zone. A zone can have parts in several places. */
  zone(id: HardwareZoneId, parent: Object3D = this.root): Group {
    const group = new Group();
    group.name = id;
    parent.add(group);
    if (!this.zones.has(id)) {
      this.zones.set(id, group);
      this.looks.set(id, { fills: [], line: this.keep(new LineMaterial({ linewidth: 1.3 })) });
    }
    return group;
  }

  private look(id: HardwareZoneId) {
    const look = this.looks.get(id);
    if (!look) throw new Error(`zone ${id} was not made`);
    return look;
  }

  /** A solid with its edges drawn over it, the way the 2D drawing shows it. */
  solid(
    id: HardwareZoneId,
    parent: Object3D,
    geometry: BufferGeometry,
    fill: Fill,
    { edges = true, angle = 30, opacity = 1 }: { edges?: boolean; angle?: number; opacity?: number } = {}
  ): Mesh {
    const material: FillMaterial =
      fill === "glass" || fill === "solid"
        ? new MeshBasicMaterial({ side: DoubleSide })
        : new MeshLambertMaterial({ side: DoubleSide });
    material.polygonOffset = true;
    material.polygonOffsetFactor = 1;
    material.polygonOffsetUnits = 1;
    if (opacity < 1) {
      material.transparent = true;
      material.opacity = opacity;
      material.depthWrite = false;
    }
    this.keep<FillMaterial>(material);
    const mesh = new Mesh(this.keep(geometry), material);
    parent.add(mesh);
    this.look(id).fills.push([material, fill]);
    if (edges) {
      const raw = new EdgesGeometry(geometry, angle);
      mesh.add(this.lines(id, raw.getAttribute("position").array));
      raw.dispose();
    }
    return mesh;
  }

  lines(id: HardwareZoneId, positions: ArrayLike<number>, dashed = false): LineSegments2 {
    const look = this.look(id);
    if (dashed) look.dashed ??= this.keep(new LineMaterial({ linewidth: 1.3, dashed: true, dashSize: 2, gapSize: 1.6 }));
    const geometry = this.keep(new LineSegmentsGeometry());
    geometry.setPositions(Array.from(positions));
    const line = new LineSegments2(geometry, dashed ? look.dashed : look.line);
    if (dashed) line.computeLineDistances();
    return line;
  }

  /** Points joined end to end. */
  path(id: HardwareZoneId, parent: Object3D, points: Vector3[], dashed = false): void {
    const flat = points.slice(1).flatMap((p, i) => [...(points[i] as Vector3).toArray(), ...p.toArray()]);
    parent.add(this.lines(id, flat, dashed));
  }

  screen(parent: Object3D, w: number, h: number, paint: ScreenPainter): Mesh {
    const material = this.keep(new MeshBasicMaterial({ color: this.palette.bg }));
    const mesh = new Mesh(this.keep(new PlaneGeometry(w, h)), material);
    parent.add(mesh);
    const canvas = typeof document === "undefined" ? null : document.createElement("canvas");
    const ctx = canvas?.getContext("2d") ?? null;
    if (canvas && ctx) {
      canvas.width = 720;
      canvas.height = Math.round((720 * h) / w);
      const texture = this.keep(new CanvasTexture(canvas));
      texture.colorSpace = SRGBColorSpace;
      texture.anisotropy = 4;
      material.color.set("#ffffff");
      material.map = texture;
      const draw = () => {
        ctx.fillStyle = this.palette.bg;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = this.palette.text;
        ctx.textBaseline = "middle";
        paint(ctx, canvas.width, canvas.height, this.palette);
        texture.needsUpdate = true;
      };
      draw();
      this.painters.push(draw);
    }
    return mesh;
  }

  redraw(): void {
    for (const draw of this.painters) draw();
  }

  light({ activeZoneId, faultState }: HardwareState): void {
    const { surface, bg, line, hot, danger } = this.palette;
    // In dark the accent is the line colour, so the rest steps back instead.
    const rest = new Color(line).lerp(new Color(surface), activeZoneId ? 0.4 : 0);
    const lit = new Color(faultState === "fault" ? danger : hot);
    for (const [id, look] of this.looks) {
      const active = id === activeZoneId;
      const ink = active ? lit : rest;
      for (const material of [look.line, look.dashed]) {
        if (!material) continue;
        material.color.copy(ink);
        material.linewidth = active ? 2 : 1.3;
      }
      for (const [material, fill] of look.fills) {
        if (fill === "solid") material.color.copy(ink);
        else if (fill === "glass") material.color.set(bg);
        else {
          const share = fill === "key" ? (active ? 0.42 : 0.3) : active ? 0.14 : 0.03;
          material.color.set(surface).lerp(ink, share);
        }
      }
    }
  }

  dispose(): void {
    for (const item of this.trash) item.dispose();
    this.trash.clear();
  }
}

/* ---------- Shapes ---------- */

function roundedRect(w: number, h: number, r: number): Shape {
  const x = w / 2 - r;
  const y = h / 2 - r;
  const shape = new Shape();
  shape.moveTo(-x, -h / 2);
  shape.lineTo(x, -h / 2);
  shape.absarc(x, -y, r, -Math.PI / 2, 0, false);
  shape.lineTo(w / 2, y);
  shape.absarc(x, y, r, 0, Math.PI / 2, false);
  shape.lineTo(-x, h / 2);
  shape.absarc(-x, y, r, Math.PI / 2, Math.PI, false);
  shape.lineTo(-w / 2, -y);
  shape.absarc(-x, -y, r, Math.PI, Math.PI * 1.5, false);
  return shape;
}

/** A rounded slab, centred, with its face towards +z. */
function slab(w: number, h: number, d: number, r: number): BufferGeometry {
  const radius = Math.min(r, w / 2 - 0.01, h / 2 - 0.01);
  const g = new ExtrudeGeometry(roundedRect(w, h, radius), { depth: d, bevelEnabled: false, curveSegments: 10 });
  return g.translate(0, 0, -d / 2);
}

/** A flat band bent round an oval: `ry` up and down, `rz` front to back, its axis along x. */
function loop(ry: number, rz: number, width: number, thickness: number): BufferGeometry {
  const outer = new Shape();
  outer.absellipse(0, 0, ry + thickness, rz + thickness, 0, Math.PI * 2, false, 0);
  const inner = new Shape();
  inner.absellipse(0, 0, ry, rz, 0, Math.PI * 2, true, 0);
  outer.holes.push(inner);
  const g = new ExtrudeGeometry(outer, { depth: width, bevelEnabled: false, curveSegments: 36 });
  return g.translate(0, 0, -width / 2).rotateY(Math.PI / 2).rotateX(Math.PI / 2);
}

/** Four sides of a square, open above and below. */
function rim(side: number, height: number, thickness: number): BufferGeometry {
  const shape = roundedRect(side, side, 0.3);
  shape.holes.push(roundedRect(side - thickness * 2, side - thickness * 2, 0.3));
  return new ExtrudeGeometry(shape, { depth: height, bevelEnabled: false, curveSegments: 2 }).rotateX(-Math.PI / 2);
}

function star(r: number): Shape {
  const shape = new Shape();
  for (let i = 0; i < 10; i++) {
    const a = (Math.PI / 5) * i + Math.PI / 2;
    const k = i % 2 ? r * 0.45 : r;
    if (i) shape.lineTo(Math.cos(a) * k, Math.sin(a) * k);
    else shape.moveTo(Math.cos(a) * k, Math.sin(a) * k);
  }
  shape.closePath();
  return shape;
}

/* ---------- The two M5Stack devices ---------- */

const FONT = '"Lexend", "Noto Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';

interface StickZones {
  body: HardwareZoneId;
  keys: HardwareZoneId;
  ports: HardwareZoneId;
}

/** Stands upright with its face to +z and its middle at the origin. */
function buildStick(b: Builder, parent: Object3D, spec: StickSpec, zones: StickZones, paint: ScreenPainter): void {
  const { w, h, d, r } = spec.body;
  const face = (x: number, y: number, z: number) => new Vector3(x - w / 2, h / 2 - y, d / 2 + z);
  const body = b.zone(zones.body, parent);
  const keys = b.zone(zones.keys, parent);
  const ports = b.zone(zones.ports, parent);

  b.solid(zones.body, body, slab(w, h, d, r), "body").name = "shell";

  const glass = b.solid(zones.body, body, slab(spec.screen.w, spec.screen.h, 0.3, 0.8), "glass");
  glass.position.copy(face(spec.screen.x, spec.screen.y, 0.15));
  const picture = b.screen(body, spec.screen.h - 1.2, spec.screen.w - 1.2, paint);
  picture.position.copy(face(spec.screen.x, spec.screen.y, 0.4));
  picture.rotation.z = -Math.PI / 2;

  const key1 = b.solid(zones.keys, keys, slab(spec.faceKey.w, spec.faceKey.h, 1, spec.faceKey.r), "key");
  key1.position.copy(face(spec.faceKey.x, spec.faceKey.y, 0.5));
  const key2 = b.solid(zones.keys, keys, slab(7, spec.sideKey.h, spec.sideKey.out * 2, 0.9), "key");
  key2.rotation.y = Math.PI / 2;
  key2.position.set(w / 2, h / 2 - spec.sideKey.y, 0);

  const { usb, grove } = STICK_PORTS;
  const socket = (pw: number, ph: number, pr: number, z: number) => {
    const port = b.solid(zones.ports, ports, slab(pw, ph, 0.3, pr), "glass");
    port.rotation.x = Math.PI / 2;
    port.position.set(0, -h / 2, z);
  };
  socket(usb.w, usb.h, usb.h / 2, d / 2 - usb.fromFace);
  socket(grove.w, grove.h, 0.4, -d / 2 + grove.fromBack);

  // The accessory socket on the top end.
  b.solid(zones.body, body, new BoxGeometry(20.3, 0.3, 5), "glass").position.set(0, h / 2, -d / 2 + 4);
}

const approvalScreen =
  (zh: boolean): ScreenPainter =>
  (ctx, w, h) => {
    ctx.globalAlpha = 0.2;
    ctx.fillRect(0, 0, w, h * 0.27);
    ctx.globalAlpha = 0.4;
    ctx.fillRect(w * 0.05, h * 0.42, w * 0.78, h * 0.045);
    ctx.fillRect(w * 0.05, h * 0.57, w * 0.56, h * 0.045);
    ctx.globalAlpha = 1;
    ctx.font = `600 ${h * 0.17}px ${FONT}`;
    ctx.fillText(zh ? "允许 Bash ？" : "Allow Bash?", w * 0.05, h * 0.145);
    ctx.font = `400 ${h * 0.13}px ${FONT}`;
    ctx.fillText(zh ? "前键允许 侧键拒绝" : "Front yes · Side no", w * 0.05, h * 0.86);
  };

const meetScreen: ScreenPainter = (ctx, w, h) => {
  ctx.textAlign = "center";
  ctx.font = `600 ${h * 0.2}px ${FONT}`;
  ctx.fillText("MEET", w / 2, h * 0.2);
  ctx.font = `700 ${h * 0.54}px ${FONT}`;
  ctx.fillText("45", w / 2, h * 0.64);
};

/* ---------- Walkie ---------- */

function buildWalkie(b: Builder, zh: boolean): void {
  const left = -34;
  const stick = new Group();
  stick.position.x = left;
  b.root.add(stick);
  buildStick(b, stick, STICK_S3, { body: "chassis", keys: "front-key", ports: "usb-relay" }, approvalScreen(zh));

  const { h, d } = STICK_S3.body;
  const link = b.zone("usb-relay");
  const floor = -h / 2;
  const top = h / 2;
  const usbZ = d / 2 - STICK_PORTS.usb.fromFace;

  // A laptop, drawn small: a real one is about seven times as long as the watch.
  const deck = b.solid("usb-relay", link, slab(54, 34, 2, 2), "body");
  deck.rotation.x = -Math.PI / 2;
  deck.position.set(38, floor + 1, 4);
  const lid = new Group();
  lid.position.set(38, floor + 2, -13);
  lid.rotation.x = -14 * DEG;
  link.add(lid);
  b.solid("usb-relay", lid, slab(54, 34, 1.4, 2), "body").position.set(0, 17, 0);
  b.solid("usb-relay", lid, slab(49, 29, 0.3, 1), "glass").position.set(0, 17.4, 0.8);

  // USB: a plug under the watch and a cable to the side of the laptop.
  b.solid("usb-relay", link, slab(8, 6, 4, 0.8), "key").position.set(left, floor - 3.2, usbZ);
  const cable = new CatmullRomCurve3([
    new Vector3(left, floor - 6, usbZ),
    new Vector3(left + 2, floor - 11, usbZ),
    new Vector3(left + 12, floor - 12, usbZ + 2),
    new Vector3(-6, floor - 6, usbZ + 2),
    new Vector3(4, floor + 1, usbZ),
    new Vector3(11, floor + 1, usbZ),
  ]);
  b.solid("usb-relay", link, new TubeGeometry(cable, 48, 0.8, 8), "solid", { edges: false });

  // Wi-Fi: waves off the watch, then over the relay to the laptop.
  for (const r of [4, 7, 10]) {
    const wave = Array.from({ length: 15 }, (_, i) => {
      const a = (45 + (90 / 14) * i) * DEG;
      return new Vector3(left + Math.cos(a) * r, top + 2 + Math.sin(a) * r, 0);
    });
    b.path("usb-relay", link, wave);
  }
  b.solid("usb-relay", link, slab(16, 8, 4, 4), "body").position.set(2, top + 12, 0);
  const hop = (...points: [Vector3, Vector3, Vector3]) =>
    b.path("usb-relay", link, new CatmullRomCurve3(points).getPoints(24), true);
  hop(new Vector3(-25, top + 8, 0), new Vector3(-16, top + 12, 0), new Vector3(-6, top + 12, 0));
  hop(new Vector3(10, top + 12, 0), new Vector3(29, top + 8, -6), new Vector3(38, 14, -20));
}

/* ---------- MazeRunners ---------- */

const HALF_PLATE = MAZE.plate / 2;

/** A cell's middle on the plate, in centimetres from its centre. */
function onPlate(ref: Parameters<typeof cellCentre>[0]): readonly [number, number] {
  const [x, y] = cellCentre(ref);
  return [x * MAZE.cell - HALF_PLATE, y * MAZE.cell - HALF_PLATE];
}

function buildMaze(b: Builder): { frame: Group; plate: Group } {
  const at = new Group();
  at.position.x = -26;
  b.root.add(at);

  const box = b.zone("tray", at);
  b.solid("tray", box, rim(MAZE.box, MAZE.boxHeight, 0.8), "body");
  const floor = b.solid("tray", box, new PlaneGeometry(MAZE.box - 1.6, MAZE.box - 1.6), "body", { edges: false });
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = 0.1;

  // The outer servo tips the frame left and right. The inner one rides on the
  // frame and tips the plate towards and away from the players.
  const frame = new Group();
  frame.name = "frame";
  frame.position.y = MAZE.plateHeight;
  at.add(frame);
  const plate = new Group();
  plate.name = "plate";
  frame.add(plate);

  b.solid("tray", b.zone("tray", frame), rim(MAZE.frame, 3, 0.5), "clear", { opacity: 0.55 }).position.y = -1.5;

  const plateBody = b.zone("tray", plate);
  b.solid("tray", plateBody, new BoxGeometry(MAZE.plate, 0.4, MAZE.plate), "body").position.y = -0.2;
  const walls = MAZE_WALLS.map(([x1, y1, x2, y2]) => {
    const t = MAZE.wallThickness;
    return new BoxGeometry((x2 - x1) * MAZE.cell + t, MAZE.wallHeight, (y2 - y1) * MAZE.cell + t).translate(
      ((x1 + x2) / 2) * MAZE.cell - HALF_PLATE,
      MAZE.wallHeight / 2,
      ((y1 + y2) / 2) * MAZE.cell - HALF_PLATE
    );
  });
  b.solid("tray", plateBody, mergeGeometries(walls), "clear", { opacity: 0.5 }).name = "walls";
  for (const g of walls) g.dispose();

  for (const ref of [...MAZE_TELEPORTS, MAZE_TELEPORT_EXIT]) {
    const [x, z] = onPlate(ref);
    const hole = b.solid("tray", plateBody, new CircleGeometry(MAZE.holeRadius * 0.8, 28), "glass");
    hole.rotation.x = -Math.PI / 2;
    hole.position.set(x, 0.12, z);
  }
  const [ballX, ballZ] = onPlate(MAZE_BALL);
  b.solid("tray", plateBody, new SphereGeometry(MAZE.ballRadius, 20, 14), "solid", { edges: false }).position.set(
    ballX,
    MAZE.ballRadius,
    ballZ
  );

  const sensors = b.zone("ir-gate", plate);
  for (const ref of MAZE_TRAPS) {
    const [x, z] = onPlate(ref);
    const trap = b.solid("ir-gate", sensors, new ExtrudeGeometry(star(1.95), { depth: 0.25, bevelEnabled: false }), "key");
    trap.rotation.x = -Math.PI / 2;
    trap.position.set(x, 0, z);
    b.solid("ir-gate", sensors, new BoxGeometry(1.5, 1.2, 3.2), "key").position.set(x, -1.2, z);
  }

  const outer = b.zone("wristband-a", at);
  b.solid("wristband-a", outer, new BoxGeometry(8, 4, 3), "key").position.set(0, MAZE.plateHeight, -MAZE.frame / 2 - 1.7);
  const inner = b.zone("wristband-b", frame);
  b.solid("wristband-b", inner, new BoxGeometry(2.2, 4, 8), "key").position.set(HALF_PLATE + 1.3, 0, 0);

  // Two pairs of palm straps beside the box, drawn about twice their size.
  const pair = (id: HardwareZoneId, z: number, dotted: boolean) => {
    const group = b.zone(id);
    group.position.set(48, 0, z);
    for (const side of [-1, 1]) {
      const strap = new Group();
      strap.position.x = side * 13.5;
      group.add(strap);
      const band = b.solid(id, strap, loop(9, 5, 9, 0.8), "body", { angle: 40 });
      band.rotation.z = Math.PI / 2;
      band.position.y = 4.5;
      const pad = b.solid(id, strap, slab(7, 6, 1, 0.8), "key");
      pad.rotation.y = Math.PI / 2;
      pad.position.set(-side * 10.3, 4.5, 0);
      const sleeve = b.solid(id, strap, new CylinderGeometry(1.9, 2.2, 8, 20, 1, true), "body", { angle: 40 });
      sleeve.position.set(-side * 4, 14, 0);
      if (dotted) {
        b.solid(id, strap, new CircleGeometry(1.3, 20), "solid", { edges: false }).position.set(0, 4.5, 5.95);
      }
    }
  };
  pair("wristband-a", -18, false);
  pair("wristband-b", 20, true);

  return { frame, plate };
}

/* ---------- On The Beat ---------- */

function buildOnTheBeat(b: Builder): void {
  const band = (id: HardwareZoneId, spec: StickSpec, x: number) => {
    const group = b.zone(id);
    group.position.x = x;
    const { w, h, d } = spec.body;
    // Long side along the arm and screen to the left, as it is worn.
    const worn = new Group();
    worn.rotation.z = Math.PI / 2;
    group.add(worn);
    buildStick(b, worn, spec, { body: id, keys: id, ports: id }, meetScreen);
    const strap = b.solid(id, group, loop(w / 2 + 11, 22, h * (STRAP.to - STRAP.from), 1.6), "body", { angle: 40 });
    strap.position.z = -d / 2 - 22.4;
  };
  band("band-a", STICK_C_PLUS, -46);
  band("band-b", STICK_S3, 46);

  const waves = b.zone("rssi-ring");
  for (const r of [5, 9.5, 14]) {
    for (const side of [-1, 1]) {
      const arc = b.solid("rssi-ring", waves, new TorusGeometry(r, 0.45, 8, 28, 84 * DEG), "solid", { edges: false });
      arc.rotation.z = (side < 0 ? -42 : 138) * DEG;
      arc.position.x = side * 20;
    }
  }
}

/* ---------- Views and motion ---------- */

const VIEWS: Record<HardwareSpecimenSlug, { rest: HardwareView } & Partial<Record<HardwareZoneId, HardwareView>>> = {
  walkie: {
    rest: { yaw: 24, pitch: 14 },
    chassis: { yaw: 20, pitch: 12 },
    "front-key": { yaw: 38, pitch: 12 },
    "usb-relay": { yaw: 22, pitch: -8 },
  },
  maze: {
    rest: { yaw: 22, pitch: 46 },
    "ir-gate": { yaw: 8, pitch: 62 },
    "wristband-a": { yaw: 16, pitch: 46 },
    "wristband-b": { yaw: 30, pitch: 40 },
  },
  onthebeat: {
    rest: { yaw: 0, pitch: 30 },
    "band-a": { yaw: 24, pitch: 30 },
    "band-b": { yaw: -24, pitch: 30 },
    "rssi-ring": { yaw: 0, pitch: 34 },
  },
};

/** How far a servo leans while its straps touch, in degrees. The real limit is MAZE.maxTiltDeg. */
const LEAN = 10;

export function buildHardwareModel(
  slug: HardwareSpecimenSlug,
  palette: HardwarePalette,
  locale: "en" | "zh"
): HardwareModel {
  const b = new Builder(palette);
  let tilt: { frame: Group; plate: Group } | null = null;
  if (slug === "walkie") buildWalkie(b, locale === "zh");
  else if (slug === "maze") tilt = buildMaze(b);
  else buildOnTheBeat(b);

  const goal = { frame: 0, plate: 0 };
  return {
    root: b.root,
    zones: b.zones,
    apply: (state) => {
      b.light(state);
      goal.frame = state.activeZoneId === "wristband-a" ? -LEAN * DEG : 0;
      goal.plate = state.activeZoneId === "wristband-b" ? LEAN * DEG : 0;
    },
    step: (seconds) => {
      if (!tilt) return false;
      const share = 1 - Math.exp(-seconds * 6);
      const ease = (now: number, to: number) => (Math.abs(to - now) < 0.001 ? to : now + (to - now) * share);
      tilt.frame.rotation.z = ease(tilt.frame.rotation.z, goal.frame);
      tilt.plate.rotation.x = ease(tilt.plate.rotation.x, goal.plate);
      return tilt.frame.rotation.z !== goal.frame || tilt.plate.rotation.x !== goal.plate;
    },
    view: (zone) => (zone && VIEWS[slug][zone]) || VIEWS[slug].rest,
    redraw: () => b.redraw(),
    dispose: () => b.dispose(),
  };
}

/** The corners of every solid, for fitting the camera round the whole model. */
export function modelCorners(root: Object3D): Vector3[] {
  root.updateMatrixWorld(true);
  const corners: Vector3[] = [];
  root.traverse((node) => {
    const mesh = node as Mesh;
    if (!mesh.isMesh || (node as LineSegments2).isLineSegments2) return;
    mesh.geometry.computeBoundingBox();
    const { min, max } = mesh.geometry.boundingBox as Box3;
    for (const x of [min.x, max.x])
      for (const y of [min.y, max.y])
        for (const z of [min.z, max.z]) corners.push(new Vector3(x, y, z).applyMatrix4(mesh.matrixWorld));
  });
  return corners;
}
