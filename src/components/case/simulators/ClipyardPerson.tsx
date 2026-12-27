import type { ReactNode } from "react";

type Hair = "short" | "long" | "bun" | "curly" | "beard";

interface PersonProps {
  shirt: string;
  collar: string;
  hair: string;
  skin: string;
  /** A darker step of the skin, for the neck, ears and nose. */
  shade: string;
  look: Hair;
  glasses?: boolean;
  eyesClass?: string;
}

export const PEOPLE: readonly PersonProps[] = [
  { shirt: "#ffd23f", collar: "#e9b51c", hair: "#4a2618", skin: "#f3b991", shade: "#dd9a70", look: "long" },
  { shirt: "#ff8fa3", collar: "#e96f86", hair: "#33334d", skin: "#8d5a3b", shade: "#744729", look: "curly", glasses: true },
  { shirt: "#7bdff2", collar: "#51c3da", hair: "#a8562a", skin: "#f8d0b0", shade: "#e3ae88", look: "bun" },
  { shirt: "#b8f2c9", collar: "#8ad8a2", hair: "#4a2618", skin: "#c98a5e", shade: "#ad7047", look: "beard" },
  { shirt: "#c9ceff", collar: "#a5acef", hair: "#6b7280", skin: "#f3b991", shade: "#dd9a70", look: "short", glasses: true },
];

const BEHIND: Partial<Record<Hair, ReactNode>> = {
  long: <path d="M8.5 18C7 3 33 3 31.5 18c0 6 1.5 11 .5 15H8c-1-4 .5-9 .5-15z" />,
  bun: <circle cx="20" cy="5" r="4.5" />,
  curly: (
    <>
      <circle cx="10" cy="15" r="4.5" />
      <circle cx="30" cy="15" r="4.5" />
      <circle cx="9.5" cy="21" r="3.5" />
      <circle cx="30.5" cy="21" r="3.5" />
    </>
  ),
};

const FRONT: Record<Hair, ReactNode> = {
  short: <path d="M9.5 18C7.5 4 32 4 30.5 18c-1.5-2-2-4.5-3-6-5 1.5-11 1-14.5-1-1 2-2 4.5-3.5 7z" />,
  long: <path d="M9.5 19C7.5 5 32.5 5 30.5 19c-4-1.5-7-4-9-8-2 4-6 7-12 8z" />,
  bun: <path d="M9.5 17.5C8 5 32 5 30.5 17.5c-3-5-6-6.5-10.5-6.5s-8 2-10.5 6.5z" />,
  curly: (
    <>
      <circle cx="13" cy="11" r="4" />
      <circle cx="18" cy="8.5" r="4.3" />
      <circle cx="23.5" cy="8.8" r="4.2" />
      <circle cx="27.5" cy="12" r="3.8" />
    </>
  ),
  beard: <path d="M9.5 18C7.5 5 32.5 5 30.5 18c-1.5-1.5-2-3-2.5-5-5 1-9 .5-11.5-1.5-1.5 3-4 4-7 6.5z" />,
};

/** A person from the shoulders up, in a box of 40 by 44. */
export function ClipyardPerson({ shirt, collar, hair, skin, shade, look, glasses, eyesClass }: PersonProps) {
  return (
    <>
      <g fill={hair}>{BEHIND[look]}</g>
      <path d="M3 44c0-9 6-12.5 17-12.5S37 35 37 44z" fill={shirt} />
      <path d="M8 44v-5M32 44v-5" stroke={collar} strokeWidth="1.2" strokeLinecap="round" />
      <path d="M16 26h8v6c-1.5 2.5-6.5 2.5-8 0z" fill={shade} />
      <path d="M14.5 31.5c1.5 4.5 9.5 4.5 11 0" fill="none" stroke={collar} strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="9.8" cy="20" r="2" fill={shade} />
      <circle cx="30.2" cy="20" r="2" fill={shade} />
      <path d="M10 18c0-7 4-10 10-10s10 3 10 10-4 11.5-10 11.5S10 25 10 18z" fill={skin} />
      {look === "beard" && <path d="M10.3 21c2 3 4 2.5 5.5 1.8 2.5-1.2 6-1.2 8.4 0 1.5.7 3.5 1.2 5.5-1.8-.6 6-4.5 9.5-9.7 9.5s-9.1-3.5-9.7-9.5z" fill={hair} />}
      <g fill={hair}>{FRONT[look]}</g>
      <path d="M14 15.8q1.7-1.2 3.5-.3M22.5 15.5q1.8-.9 3.5.3" fill="none" stroke={hair} strokeWidth="1.1" strokeLinecap="round" />
      <g className={eyesClass}>
        <circle cx="16" cy="19" r="1.5" fill="#1c1c1f" />
        <circle cx="24" cy="19" r="1.5" fill="#1c1c1f" />
        <circle cx="16.5" cy="18.5" r=".5" fill="#fff" />
        <circle cx="24.5" cy="18.5" r=".5" fill="#fff" />
      </g>
      {glasses && <path d="M12.6 19a3.4 3.4 0 1 0 6.8 0 3.4 3.4 0 1 0-6.8 0zM20.6 19a3.4 3.4 0 1 0 6.8 0 3.4 3.4 0 1 0-6.8 0zM19.4 18.6q.6-.5 1.2 0" fill="none" stroke="#1c1c1f" strokeWidth=".8" />}
      <path d="M20 20.5q-1 2 .4 2.2" fill="none" stroke={shade} strokeWidth=".9" strokeLinecap="round" />
      <path d="M17.8 25.5q2.2 1 4.4 0" fill="none" stroke="#7a2e22" strokeWidth="1" strokeLinecap="round" />
      <circle cx="13" cy="22.8" r="1.5" fill="#f28b82" opacity=".45" />
      <circle cx="27" cy="22.8" r="1.5" fill="#f28b82" opacity=".45" />
    </>
  );
}
