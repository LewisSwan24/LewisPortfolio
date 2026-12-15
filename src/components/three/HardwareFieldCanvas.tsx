"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { DiagramViewer } from "@/components/case/DiagramViewer";
import { HardwareDrawing } from "./HardwareDrawing";
import type { HardwareSpecimenSlug, ThreeLocale } from "./types";
import { useWebGLSupport } from "./useWebGLSupport";

const loadModel = () => import("./HardwareFieldWebGL");

const HardwareFieldWebGL = dynamic(() => loadModel().then((mod) => mod.HardwareFieldWebGL), {
  ssr: false,
  loading: () => null,
});

const HARDWARE_SPECS: Record<
  HardwareSpecimenSlug,
  {
    en: { title: string; summary: string };
    zh: { title: string; summary: string };
  }
> = {
  walkie: {
    en: {
      title: "M5StickS3 dual-key specimen",
      summary: "Physical Front & Side keys separate approval gates from background speech over encrypted USB / Fly.io relay.",
    },
    zh: {
      title: "M5StickS3 实体双键标本",
      summary: "实体前键与侧键把高风险命令的批准锁在拇指本体感觉上，语音只提供上下文摘要。",
    },
  },
  maze: {
    en: {
      title: "Shared colour conductive maze",
      summary: "Paired conductive wristbands share axes between players so physical touch replaces isolated controller focus.",
    },
    zh: {
      title: "共色腕带协作迷宫标本",
      summary: "共色导电腕带把单一移动轴耦合在两名玩家手里，促使共处一室的人抬头配合。",
    },
  },
  onthebeat: {
    en: {
      title: "ESP-NOW proximity threshold specimen",
      summary: "Bands hear each other over ESP-NOW. An area is named only at -56 dBm or louder; a knock needs -45 dBm. Names appear only after both say yes.",
    },
    zh: {
      title: "ESP-NOW 临近感应标本",
      summary: "手环之间用 ESP-NOW 互相感知。信号达到 -56 dBm 或更强才说出所在区域，碰手环要 -45 dBm。双方都同意之后才显示名字。",
    },
  },
};

export function HardwareFieldCanvas({
  slug,
  locale,
}: {
  slug: HardwareSpecimenSlug;
  locale: ThreeLocale;
}) {
  const [webglLost, setWebglLost] = useState(false);
  const webgl = useWebGLSupport(!webglLost);
  const handleContextLost = useCallback(() => setWebglLost(true), []);
  const copy = HARDWARE_SPECS[slug][locale];
  const stageRef = useRef<HTMLDivElement>(null);
  const [modelReady, setModelReady] = useState(false);
  const show3D = webgl.supported && modelReady;

  // The card sits in a folded appendix, so Three.js is downloaded only when the
  // card comes near the screen. The 2D drawing stays until the download is done,
  // and stays for good if it fails.
  useEffect(() => {
    const stage = stageRef.current;
    if (!webgl.supported || !stage) return;
    let gone = false;
    const load = () =>
      loadModel().then(
        () => {
          if (!gone) setModelReady(true);
        },
        () => undefined
      );
    if (typeof IntersectionObserver === "undefined") {
      void load();
      return () => {
        gone = true;
      };
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        io.disconnect();
        void load();
      },
      { rootMargin: "400px" }
    );
    io.observe(stage);
    return () => {
      gone = true;
      io.disconnect();
    };
  }, [webgl.supported]);

  return (
    <aside
      className="hardware-field-card v4-studio-plate"
      aria-label={copy.title}
    >
      <div className="hardware-field-meta">
        <span className="eyebrow">
          {locale === "zh" ? "硬件结构标本" : "Physical specimen"}
        </span>
        <strong style={{ fontSize: 15 }}>{copy.title}</strong>
        <p>{copy.summary}</p>
      </div>

      <div ref={stageRef} className="hardware-field-stage" data-view={show3D ? "3d" : "2d"}>
        {!show3D && (
          <DiagramViewer label={copy.title} isZh={locale === "zh"}>
            <HardwareDrawing slug={slug} locale={locale} testId="hardware-field-svg" />
          </DiagramViewer>
        )}

        {show3D && (
          <div className="hardware-field-webgl-layer">
            <HardwareFieldWebGL slug={slug} locale={locale} onContextLost={handleContextLost} />
          </div>
        )}
      </div>
    </aside>
  );
}
