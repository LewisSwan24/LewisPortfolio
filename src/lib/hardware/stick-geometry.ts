/**
 * The two M5Stack devices the projects run on, in millimetres. Both the 2D
 * drawing and the 3D model read this file.
 *
 * Body sizes are the maker's published ones; where parts sit was measured on
 * the maker's product photos. Origin: top-left of the face, screen end up.
 */
export interface StickSpec {
  name: string;
  body: { w: number; h: number; d: number; r: number };
  /** Centre and size of the glass. */
  screen: { x: number; y: number; w: number; h: number };
  /** KEY1, the button on the face. */
  faceKey: { x: number; y: number; w: number; h: number; r: number; pin: string };
  /** KEY2, on the right edge: where its middle sits down the body. */
  sideKey: { y: number; h: number; out: number; pin: string };
}

/** Both sockets on the bottom end. Distances run from the face and from the back to the middle. */
export const STICK_PORTS = {
  usb: { w: 9, h: 2.6, fromFace: 3.3 },
  grove: { w: 10, h: 5, fromBack: 4.5 },
} as const;

/** The strap crosses the body between these two points along its length. */
export const STRAP = { from: 0.27, to: 0.73 } as const;

export const STICK_S3: StickSpec = {
  name: "M5StickS3",
  body: { w: 24, h: 48, d: 15, r: 3.2 },
  screen: { x: 12, y: 16.6, w: 15.6, h: 25.6 },
  faceKey: { x: 12, y: 37.3, w: 10, h: 2.4, r: 1.2, pin: "G11" },
  sideKey: { y: 24, h: 10, out: 0.6, pin: "G12" },
};

export const STICK_C_PLUS: StickSpec = {
  name: "M5StickC Plus",
  body: { w: 24, h: 48, d: 13.5, r: 2.6 },
  screen: { x: 12, y: 15.7, w: 16.6, h: 25.5 },
  faceKey: { x: 12, y: 38.4, w: 14.7, h: 9.3, r: 1, pin: "G37" },
  sideKey: { y: 15.8, h: 7, out: 0.8, pin: "G39" },
};
