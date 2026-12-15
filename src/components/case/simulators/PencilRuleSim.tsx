"use client";

import { useState } from "react";
import { Icon, type IconName } from "@/components/ui/Icon";
import type { SimulatorProps } from "./types";
import styles from "./pencil-rule-sim.module.css";

type Theme = "light" | "dark";
type Edge = "line" | "shadow";
type Status = "words" | "colour";
type TabWords = "all" | "current";

interface Settings {
  theme: Theme;
  edge: Edge;
  status: Status;
  tabWords: TabWords;
}

type Text = { en: string; zh: string };

const CONTROLS: readonly {
  key: keyof Settings;
  label: Text;
  options: readonly { value: string; label: Text }[];
}[] = [
  {
    key: "theme",
    label: { en: "Theme", zh: "模式" },
    options: [
      { value: "light", label: { en: "Light", zh: "浅色" } },
      { value: "dark", label: { en: "Dark", zh: "深色" } },
    ],
  },
  {
    key: "edge",
    label: { en: "Card edges", zh: "卡片边界" },
    options: [
      { value: "line", label: { en: "Line", zh: "细线" } },
      { value: "shadow", label: { en: "Shadow", zh: "阴影" } },
    ],
  },
  {
    key: "status",
    label: { en: "Status shown by", zh: "状态怎么表示" },
    options: [
      { value: "words", label: { en: "Words", zh: "文字" } },
      { value: "colour", label: { en: "Colour only", zh: "只用颜色" } },
    ],
  },
  {
    key: "tabWords",
    label: { en: "Tab names on touch", zh: "触屏标签名" },
    options: [
      { value: "all", label: { en: "All of them", zh: "全部显示" } },
      { value: "current", label: { en: "Current only", zh: "只显示当前" } },
    ],
  },
];

const TABS: readonly { icon: IconName; label: Text }[] = [
  { icon: "file", label: { en: "Orders", zh: "订单" } },
  { icon: "people", label: { en: "People", zh: "成员" } },
  { icon: "clock", label: { en: "History", zh: "记录" } },
  { icon: "star", label: { en: "Saved", zh: "收藏" } },
];

const ORDERS: readonly { tone: "done" | "soon" | "late"; icon: IconName; name: Text; status: Text }[] = [
  { tone: "done", icon: "checkCircle", name: { en: "Launch poster", zh: "发布海报" }, status: { en: "Paid", zh: "已付款" } },
  { tone: "soon", icon: "clock", name: { en: "Thank-you cards", zh: "感谢卡" }, status: { en: "Due tomorrow", zh: "明天到期" } },
  { tone: "late", icon: "warning", name: { en: "Spring stickers", zh: "春季贴纸" }, status: { en: "2 days late", zh: "逾期 2 天" } },
];

const START: Settings = { theme: "light", edge: "line", status: "words", tabWords: "all" };

/** One sentence about what the page now shows, most telling combination first. */
function describe(s: Settings, changed: keyof Settings): Text {
  if (s.theme === "dark" && s.status === "colour" && changed !== "edge" && changed !== "tabWords") {
    return {
      en: "Dark mode has no hue, so the three orders now look the same. Only words can tell them apart.",
      zh: "深色模式没有颜色，三张订单看起来一模一样，只有文字分得开。",
    };
  }
  if (s.theme === "dark" && s.edge === "shadow" && changed !== "status" && changed !== "tabWords") {
    return {
      en: "The shadows are still there. On a dark page you can hardly see them, so the cards sink in.",
      zh: "阴影还在，只是在深色页面上几乎看不见，卡片陷进了背景。",
    };
  }
  switch (changed) {
    case "theme":
      return s.theme === "dark"
        ? { en: "The blue is gone. The page still reads, because nothing depended on it.", zh: "蓝色没了，页面照样看得懂，因为没有信息靠颜色表达。" }
        : { en: "Back in light mode, blue marks the one thing to do.", zh: "回到浅色，蓝色只标出最要紧的那件事。" };
    case "edge":
      return s.edge === "shadow"
        ? { en: "Shadows look fine in light mode. Now switch to dark.", zh: "浅色下阴影看起来还行，再切到深色看看。" }
        : { en: "One 1px line marks every edge, in both themes.", zh: "一条 1px 的线标出每个边界，深浅色都一样。" };
    case "status":
      return s.status === "colour"
        ? { en: "Three dots. Which order is late? Now switch to dark.", zh: "只剩三个圆点，哪一张逾期了？再切到深色看看。" }
        : { en: "Each order says what is going on, with an icon beside the word.", zh: "每张订单都写明了情况，旁边再配一个图标。" };
    case "tabWords":
      return s.tabWords === "current"
        ? { en: "This was my first version. On a touch screen, you would have to guess the other three.", zh: "这是我的第一版。在触屏上，另外三个只能靠猜。" }
        : { en: "Every tab says its name, so there is nothing to guess.", zh: "每个标签都写着名字，不用猜。" };
  }
}

export function PencilRuleSim({ locale, onStatusChange }: SimulatorProps) {
  const [settings, setSettings] = useState<Settings>(START);
  const [tab, setTab] = useState(0);

  const choose = (key: keyof Settings, value: string) => {
    const next = { ...settings, [key]: value } as Settings;
    setSettings(next);
    onStatusChange?.(describe(next, key)[locale]);
  };

  return (
    <div className={styles.layout}>
      <div className={styles.controls}>
        {CONTROLS.map((control) => (
          <fieldset key={control.key} className={styles.control}>
            <legend>{control.label[locale]}</legend>
            <div className="sim-segmented">
              {control.options.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  className="sim-seg-btn"
                  aria-pressed={settings[control.key] === option.value}
                  onClick={() => choose(control.key, option.value)}
                >
                  {option.label[locale]}
                </button>
              ))}
            </div>
          </fieldset>
        ))}
      </div>

      <div
        className={styles.page}
        data-testid="pencil-rule-page"
        data-look={settings.theme}
        data-edge={settings.edge}
        role="group"
        aria-label={locale === "zh" ? "示例页面" : "Example page"}
      >
        <p className={styles.title}>{locale === "zh" ? "这一周" : "This week"}</p>
        <div className={styles.tabs}>
          {TABS.map((item, i) => {
            const current = i === tab;
            return (
              <button
                key={item.icon}
                type="button"
                className={styles.tab}
                aria-pressed={current}
                aria-label={item.label[locale]}
                onClick={() => setTab(i)}
              >
                <Icon name={item.icon} size={16} />
                {(current || settings.tabWords === "all") && <span>{item.label[locale]}</span>}
              </button>
            );
          })}
        </div>
        <ul className={styles.orders}>
          {ORDERS.map((order) => (
            <li key={order.tone} className={styles.order}>
              <span>{order.name[locale]}</span>
              {settings.status === "words" ? (
                <span className={styles.words}>
                  <Icon name={order.icon} size={16} />
                  {order.status[locale]}
                </span>
              ) : (
                <span className={styles.dot} data-tone={order.tone}>
                  <span className="sr-only">{order.status[locale]}</span>
                </span>
              )}
            </li>
          ))}
        </ul>
        <span className={styles.primary}>{locale === "zh" ? "新订单" : "New order"}</span>
      </div>
    </div>
  );
}
