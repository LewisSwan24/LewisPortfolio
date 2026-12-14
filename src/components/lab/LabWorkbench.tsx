"use client";

import { useRef, useState } from "react";
import { Foldable } from "@/components/ui/Foldable";
import { useTheme } from "next-themes";
import { getGsap } from "@/lib/motion/gsap";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { LabPrimitivesGallery } from "./primitives/LabPrimitivesGallery";

type Locale = "en" | "zh";
type EaseId = "power2.out" | "power3.out" | "back.out(1.2)";

const SWATCHES = [
  { token: "--bg", hexLight: "#f5f5f7", hexDark: "#111113", ratio: "Page background", ratioZh: "页面底色" },
  { token: "--surface", hexLight: "#ffffff", hexDark: "#1c1c1f", ratio: "Cards and fields", ratioZh: "卡片和输入框" },
  { token: "--surface-2", hexLight: "#f0f0f3", hexDark: "#2a2a2e", ratio: "Tiles and hover", ratioZh: "小块底色与悬停" },
  { token: "--text", hexLight: "#2c2c2e", hexDark: "#f5f5f5", ratio: "12.8:1 / 17.3:1 (AAA)" },
  { token: "--text-3", hexLight: "#636366", hexDark: "#a8a8b0", ratio: "5.5:1 / 8.0:1 (AA / AAA)" },
  { token: "--border", hexLight: "#8a8a8e", hexDark: "#77777f", ratio: "3.2:1 / 4.3:1 · 1px lines", ratioZh: "3.2:1 / 4.3:1 · 1px 细线" },
  { token: "--accent", hexLight: "#0066cc", hexDark: "#f5f5f5", ratio: "5.1:1 / 17.3:1 · main action", ratioZh: "5.1:1 / 17.3:1 · 主要操作" },
  { token: "--selected", hexLight: "#e6f0fa", hexDark: "#3a3a40", ratio: "The current choice", ratioZh: "当前选中" },
] as const;

export function LabWorkbench({ locale }: { locale: Locale }) {
  const isZh = locale === "zh";
  const { resolvedTheme, setTheme } = useTheme();
  const osReducedMotion = useReducedMotion();

  const toggleTheme = () => {
    const isDomDark =
      typeof document !== "undefined" &&
      (document.documentElement.dataset.theme === "dark" ||
        document.documentElement.classList.contains("dark"));
    const isDark = resolvedTheme ? resolvedTheme === "dark" : isDomDark;
    setTheme(isDark ? "light" : "dark");
  };

  // Module 02 state: GSAP Paper Motion Sandbox
  const [duration, setDuration] = useState(0.36);
  const [ease, setEase] = useState<EaseId>("power3.out");
  const [simulateReduced, setSimulateReduced] = useState(false);
  const [cardAtRight, setCardAtRight] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);

  const effectiveReduced = osReducedMotion || simulateReduced;

  const triggerMotion = () => {
    const nextSide = !cardAtRight;
    setCardAtRight(nextSide);
    const el = cardRef.current;
    if (!el) return;
    const { gsap } = getGsap();
    const targetX = nextSide ? 160 : 0;
    const targetRot = nextSide ? 2 : -1.5;

    if (effectiveReduced) {
      gsap.set(el, { x: targetX, rotation: 0, opacity: 1 });
      return;
    }

    gsap.to(el, {
      x: targetX,
      rotation: targetRot,
      duration,
      ease,
      overwrite: "auto",
    });
  };

  return (
    <div className="container lab-grid">
      {/* Module 01: Pencil & Rule token and contrast inspector.
          v7.0 L2: first screen shown, the rest behind "Show all". */}
      <Foldable isZh={isZh} testId="lab-fold-tokens" label={isZh ? "设计语言检查器" : "design system inspector"}>
      <section className="lab-module" aria-labelledby="lab-tokens-title">
        <div className="lab-module-head">
          <div>
            <div className="label">01 · {isZh ? "设计语言检查器" : "Design System Inspector"}</div>
            <h2 id="lab-tokens-title">
              {isZh ? "笔与尺：冷灰纸面，1px 细线，一种蓝" : "Pencil & Rule: cool grey paper, 1px lines, one blue"}
            </h2>
            <p>
              {isZh
                ? "层次靠 1px 细线和留白分开，不用阴影。浅色只有一种蓝，深色完全不带颜色。"
                : "Layers are separated by 1px lines and space, never by shadows. Light has one blue, and dark has no colour at all."}
            </p>
          </div>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={toggleTheme}
          >
            {isZh ? (
              <>
                切换主题（当前：
                <span className="lab-only-light">亮色</span>
                <span className="lab-only-dark">暗色</span>
                ）
              </>
            ) : (
              <>
                Toggle theme (
                <span className="lab-only-light">light</span>
                <span className="lab-only-dark">dark</span>
                )
              </>
            )}
          </button>
        </div>

        <div className="lab-swatch-grid">
          {SWATCHES.map((s) => (
            <div className="lab-swatch" key={s.token}>
              <div className="lab-swatch-chip" style={{ background: `var(${s.token})` }} />
              <div className="lab-swatch-meta">
                <code>{s.token}</code>
                <span>
                  <span className="lab-only-light">{s.hexLight}</span>
                  <span className="lab-only-dark">{s.hexDark}</span>
                </span>
                <span>{isZh && "ratioZh" in s ? s.ratioZh : s.ratio}</span>
              </div>
            </div>
          ))}
        </div>

        <div className="lab-type-row">
          <div className="lab-type-card">
            <div className="eyebrow">01 · {isZh ? "页面标题" : "Page title"} (700)</div>
            <div className="lab-type-sample-title">
              {isZh ? "交互即规则" : "Rules you can feel"}
            </div>
            <span className="eyebrow">Shantell Sans + ZCOOL KuaiLe · {isZh ? "一页只用一次" : "once per page"}</span>
          </div>
          <div className="lab-type-card">
            <div className="eyebrow">02 · {isZh ? "双语正文与界面" : "Bilingual Body & UI"} (400 / 600)</div>
            <div className="lab-type-sample-ui">
              {isZh ? "清晰胜过装饰，证据先于修辞。" : "Clarity over ornament, proof before prose."}
            </div>
            <span className="eyebrow">Lexend + Noto Sans SC · 12 / 13 / 15 / 20px</span>
          </div>
          <div className="lab-type-card">
            <div className="eyebrow">03 · {isZh ? "代码" : "Code"} (400)</div>
            <code className="lab-type-sample-mono">--text: #2c2c2e; --bg: #f5f5f7;</code>
            <span className="eyebrow">Geist Mono · {isZh ? "只用在代码里" : "code only"}</span>
          </div>
        </div>
      </section>
      </Foldable>

      {/* Module 02: GSAP Paper Motion Sandbox */}
      <section className="lab-module" aria-labelledby="lab-motion-title">
        <div className="lab-module-head">
          <div>
            <div className="label">02 · {isZh ? "GSAP 纸面动效实验台" : "GSAP Paper Motion Sandbox"}</div>
            <h2 id="lab-motion-title">
              {isZh ? "克制、仅用合成属性的交互曲线" : "Restrained, Transform-Only Motion Curves"}
            </h2>
            <p>
              {isZh
                ? "全站统一采用轻量 GSAP 曲线层，仅驱动 x / rotation / opacity 合成属性，在 reduced-motion 下自动降级为 0ms 瞬时切换。"
                : "Powered by a single calibrated GSAP layer animating transform and opacity properties only, snapping instantly to settled states under reduced motion."}
            </p>
          </div>
        </div>

        <div className="lab-motion-wrap">
          <div className="lab-motion-stage">
            <div ref={cardRef} className="lab-motion-card" style={{ transform: "rotate(-1.5deg)" }}>
              <strong>{isZh ? "纸面卡片样本" : "Paper Card Specimen"}</strong>
              <span>{effectiveReduced ? (isZh ? "时长：0ms（已减弱动效）" : "duration: 0ms (reduced)") : `${duration.toFixed(2)}s · ${ease}`}</span>
            </div>
            <button type="button" className="btn btn-primary" onClick={triggerMotion}>
              {isZh ? "触发位移" : "Trigger motion"} →
            </button>
          </div>

          <div className="lab-motion-controls">
            <div className="lab-control-row">
              <label htmlFor="lab-duration">
                <span>{isZh ? "时长 (duration)" : "Duration"}</span>
                <span>{duration.toFixed(2)}s</span>
              </label>
              <input
                id="lab-duration"
                type="range"
                min={0.16}
                max={0.65}
                step={0.02}
                value={duration}
                onChange={(e) => setDuration(Number(e.target.value))}
              />
            </div>

            <div className="lab-control-row">
              <label>{isZh ? "缓动曲线 (ease)" : "Easing preset"}</label>
              <div className="lab-pill-row">
                {(["power2.out", "power3.out", "back.out(1.2)"] as const).map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    className="lab-pill"
                    aria-pressed={ease === preset}
                    onClick={() => setEase(preset)}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>

            <div className="lab-control-row">
              <label>{isZh ? "无障碍降级模拟" : "Reduced-motion simulation"}</label>
              <button
                type="button"
                className="lab-pill"
                aria-pressed={simulateReduced}
                onClick={() => setSimulateReduced((v) => !v)}
              >
                {simulateReduced
                  ? isZh
                    ? "已开启 reduced-motion（瞬时切换）"
                    : "Reduced motion ON (instant)"
                  : isZh
                    ? "模拟 prefers-reduced-motion"
                    : "Simulate prefers-reduced-motion"}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Module 03: Six Interaction Primitives Exhibition */}
      <LabPrimitivesGallery locale={locale} />
    </div>
  );
}
