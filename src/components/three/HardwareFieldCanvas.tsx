"use client";

import dynamic from "next/dynamic";
import { useCallback, useState } from "react";
import { DiagramViewer } from "@/components/case/DiagramViewer";
import { HardwareDrawing } from "./HardwareDrawing";
import type { HardwareSpecimenSlug, ThreeLocale } from "./types";
import { useWebGLSupport } from "./useWebGLSupport";

const HardwareFieldWebGL = dynamic(
  () => import("./HardwareFieldWebGL").then((mod) => mod.HardwareFieldWebGL),
  { ssr: false, loading: () => null }
);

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

      <div className="hardware-field-stage" data-view={webgl.supported ? "3d" : "2d"}>
        {!webgl.supported && (
          <DiagramViewer label={copy.title} isZh={locale === "zh"}>
            <HardwareDrawing slug={slug} locale={locale} testId="hardware-field-svg" />
          </DiagramViewer>
        )}

        {webgl.supported && (
          <div className="hardware-field-webgl-layer">
            <HardwareFieldWebGL slug={slug} locale={locale} onContextLost={handleContextLost} />
          </div>
        )}
      </div>
    </aside>
  );
}
