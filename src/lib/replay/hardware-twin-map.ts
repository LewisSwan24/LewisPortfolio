import type { ReplayFrame, ReplayTrackSlug } from "./schema";

export type HardwareZoneId =
  | "chassis"
  | "front-key"
  | "usb-relay"
  | "tray"
  | "wristband-a"
  | "wristband-b"
  | "ir-gate"
  | "band-a"
  | "band-b"
  | "rssi-ring";

export interface HardwareZoneSpec {
  id: HardwareZoneId;
  pinOrBus: string;
  label: { en: string; zh: string };
  role: { en: string; zh: string };
}

export interface HardwareTwinRenderState {
  activeZoneId: HardwareZoneId;
  faultState: "nominal" | "fault" | "recovered";
  signalLevel: number;
  reducedMotion?: boolean;
}

export interface HardwareTwinFrameMapping {
  slug: ReplayTrackSlug;
  activeZoneId: HardwareZoneId;
  activeZone: HardwareZoneSpec;
  secondaryZoneIds: readonly HardwareZoneId[];
  pinOrBus: string;
  faultState: "nominal" | "fault" | "recovered";
  signalRatio: number;
  telemetryCallout: { en: string; zh: string };
}

export const HARDWARE_TWIN_ZONES: Record<
  ReplayTrackSlug,
  readonly HardwareZoneSpec[]
> = {
  walkie: [
    {
      id: "chassis",
      pinOrBus: "M5StickS3 · ST7789P3 LCD",
      label: { en: "Body & Screen", zh: "机身与屏幕" },
      role: {
        en: "Displays three-way transport diagnostics and frames 16 kHz / 4-bit ADPCM turns.",
        zh: "显示三段式链路自检，并负责 16 kHz 语音压缩与状态调度。",
      },
    },
    {
      id: "front-key",
      pinOrBus: "KEY1 G11 · KEY2 G12",
      label: { en: "Dual-Key Approval Gate", zh: "实体双键审批门禁" },
      role: {
        en: "Hold the front key to talk and press it to allow. Press the side key to deny, and the two are told apart by touch.",
        zh: "按住前键说话，短按前键允许；短按侧键拒绝。两个键在不同的面上，不看屏幕也摸得出来。",
      },
    },
    {
      id: "usb-relay",
      pinOrBus: "USB-CDC DTR / Fly.io WSS",
      label: { en: "Transport & AES-GCM Link", zh: "有线抢占 / 加密中继环" },
      role: {
        en: "USB DTR cable preempts Wi-Fi relay deterministically; off-cable frames seal under 12B nonces.",
        zh: "插线即由 DTR 硬切直连；离桌则封入 12 字节随机 Nonce 经加密中继送达。",
      },
    },
  ],
  maze: [
    {
      id: "tray",
      pinOrBus: "12 × 12 cells · ±30°",
      label: { en: "Tilting Maze Plate", zh: "可倾斜的迷宫盘" },
      role: {
        en: "A clear plate 60 cm wide with 5 cm walls, hung inside a clear frame. The frame tips one way and the plate tips the other.",
        zh: "边长 60 厘米的透明迷宫盘，墙高 5 厘米，装在透明外框里。外框管左右，内盘管前后。",
      },
    },
    {
      id: "wristband-a",
      pinOrBus: "Uno D2–D5 → servo D12",
      label: { en: "Hand Straps, Frame Axis", zh: "手带一组 · 外框轴" },
      role: {
        en: "Two players touch matching straps and the outer servo tips the frame one degree every 35 ms. Let go and it stays.",
        zh: "两名玩家的同色手带相碰，外框舵机每 35 毫秒转一度；松开就停在原处。",
      },
    },
    {
      id: "wristband-b",
      pinOrBus: "Uno D6, D7, A0, A1 → servo D11",
      label: { en: "Hand Straps, Plate Axis", zh: "手带二组 · 内盘轴" },
      role: {
        en: "The dotted straps drive the inner servo. Both servos run on their own Uno, and all boards share one ground.",
        zh: "带圆点的手带驱动内盘舵机。两个舵机都跑在单独的一块 Uno 上，所有板子共地。",
      },
    },
    {
      id: "ir-gate",
      pinOrBus: "Mega A0–A9 · 10 × FC-51",
      label: { en: "Infrared Sensors", zh: "盘底红外传感器" },
      role: {
        en: "Counts a pass only after three consecutive samples, then cools down for 400 ms, so one ball pass scores once.",
        zh: "连续三次取样都被遮断才算一次经过，之后冷却 400 ms，一次过球只记一次分。",
      },
    },
  ],
  onthebeat: [
    {
      id: "band-a",
      pinOrBus: "M5StickC Plus · G37 / G39",
      label: { en: "StickC Plus Band", zh: "StickC Plus 手环" },
      role: {
        en: "Broadcasts coarse anonymous status with one thumb press while concealing personal identifiers.",
        zh: "单键即可发出低功耗匿名信号，在盲操下严格锁死身份信息。",
      },
    },
    {
      id: "band-b",
      pinOrBus: "M5StickS3 · G11 / G12",
      label: { en: "StickS3 Band", zh: "StickS3 手环" },
      role: {
        en: "Reveals first names and where to meet only after reciprocal confirmation, then shows the same two-digit number on both bands.",
        zh: "双方都确认后才显示名字和碰面地点，随后两支手环显示同一个两位数编号。",
      },
    },
    {
      id: "rssi-ring",
      pinOrBus: "ESP-NOW (-56 / -45 dBm)",
      label: { en: "Proximity Threshold Ring", zh: "ESP-NOW 近场阈值环" },
      role: {
        en: "Names an area only when a marker is heard at -56 dBm or louder; a knock between two bands needs -45 dBm.",
        zh: "标记信号达到 -56 dBm 或更强才说出所在区域；两支手环相碰要 -45 dBm 才算数。",
      },
    },
  ],
};

function pickZoneForFrame(slug: ReplayTrackSlug, frame: ReplayFrame): HardwareZoneId {
  const ch = frame.channel.toUpperCase();

  if (slug === "walkie") {
    if (ch.includes("PAIR") || ch.includes("IRQ / GPIO")) {
      return "front-key";
    }
    if (ch.includes("USB-CDC") || ch.includes("WSS")) {
      return "usb-relay";
    }
    return "chassis";
  }

  if (slug === "maze") {
    if (ch.includes("FC51-IR")) {
      return "ir-gate";
    }
    if (ch.includes("WRISTBAND")) {
      return "wristband-a";
    }
    if (ch.includes("SERVO")) {
      return "wristband-b";
    }
    return "tray";
  }

  // onthebeat
  if (ch.includes("ESP-NOW") || ch.includes("RSSI")) {
    return "rssi-ring";
  }
  if (ch.includes("FLY-IO") || ch.includes("CARD")) {
    return "band-b";
  }
  return "band-a";
}

export function mapReplayFrameToHardwareTwin(
  slug: ReplayTrackSlug,
  frame: ReplayFrame
): HardwareTwinFrameMapping {
  const zones = HARDWARE_TWIN_ZONES[slug];
  const activeZoneId = pickZoneForFrame(slug, frame);
  const activeZone =
    zones.find((zone) => zone.id === activeZoneId) ?? zones[0]!;
  const secondaryZoneIds = zones
    .filter((zone) => zone.id !== activeZone.id)
    .map((zone) => zone.id);
  const signalRatio = Math.max(0, Math.min(1, frame.signalLevel / 100));

  const telemetryCallout =
    frame.faultState === "fault"
      ? {
          en: `FAULT GUARD on ${activeZone.label.en} (${activeZone.pinOrBus}): ${frame.invariantCheck.en}`,
          zh: `故障拦截 [${activeZone.label.zh} · ${activeZone.pinOrBus}]：${frame.invariantCheck.zh}`,
        }
      : frame.faultState === "recovered"
        ? {
            en: `RECOVERED on ${activeZone.label.en}: ${frame.humanSummary.en}`,
            zh: `安全恢复 [${activeZone.label.zh}]：${frame.humanSummary.zh}`,
          }
        : {
            en: `${activeZone.label.en} (${activeZone.pinOrBus}) @ ${frame.signalLevel}% signal — ${frame.stateLabel.en}.`,
            zh: `${activeZone.label.zh}（${activeZone.pinOrBus}）信号 ${frame.signalLevel}%：${frame.stateLabel.zh}。`,
          };

  return {
    slug,
    activeZoneId: activeZone.id,
    activeZone,
    secondaryZoneIds,
    pinOrBus: activeZone.pinOrBus,
    faultState: frame.faultState,
    signalRatio,
    telemetryCallout,
  };
}
