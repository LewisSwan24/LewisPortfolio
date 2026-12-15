// v7.2 block 6a: one colour token, its value in each theme, and its contrast
// against each surface it is drawn on. Swatches carry no text, so a pair that
// fails is shown as shapes and numbers, never as failing text.
import { THEMES, type ColorPair, type ColorRow, type WcagLevel } from "@/lib/design-system/tokens-core";
import type { SystemT } from "./SystemTokens";
import s from "./system.module.css";

export function levelKey(level: WcagLevel): string {
  return level === "n/a" ? "na" : level;
}

export function formatRatio(ratio: number | null): string {
  return ratio === null ? "—" : `${ratio.toFixed(2)}:1`;
}

function PairRow({ pair, t, graded }: { pair: ColorPair; t: SystemT; graded: boolean }) {
  return (
    <li className={s.pair}>
      <span data-swatch="" aria-hidden="true" className={s.pairSwatch} style={{ background: pair.background }}>
        <span className={s.pairInk} style={{ background: pair.foreground }} />
      </span>
      <span className={s.pairOn}>{t("on", { name: pair.against })}</span>
      <span className={s.ratio}>{formatRatio(pair.ratio)}</span>
      {graded ? (
        <span className={s.badge} data-level={pair.level}>
          {t(`levels.${levelKey(pair.level)}`)}
        </span>
      ) : null}
    </li>
  );
}

export function ColourCard({ row, t }: { row: ColorRow; t: SystemT }) {
  const { token, kind, pairs } = row;
  const graded = kind !== "reference";
  return (
    <li className={s.card} data-testid={`token-${token.name}`}>
      <div className={s.cardHead}>
        <code className={s.tokenName}>{token.name}</code>
        {token.sameAs ? <span className={s.note}>{t("sameAs", { name: token.sameAs })}</span> : null}
      </div>
      <p className={s.kind}>{t(`kinds.${kind}`)}</p>
      {THEMES.map((theme) => {
        const value = token[theme];
        const themePairs = pairs.filter((p) => p.theme === theme);
        return (
          <div className={s.themeBlock} key={theme}>
            <div className={s.themeHead}>
              <span data-swatch="" aria-hidden="true" className={s.swatch} style={{ background: value.resolved }} />
              <span className={s.themeName}>{t(theme)}</span>
              <code className={s.value}>{value.resolved}</code>
              {theme === "dark" ? (
                <span className={s.note}>{t(value.overridden ? "darkOverride" : "darkInherited")}</span>
              ) : null}
            </div>
            {themePairs.length > 0 ? (
              <ul className={s.pairs}>
                {themePairs.map((pair) => (
                  <PairRow key={`${pair.theme}${pair.against}`} pair={pair} t={t} graded={graded} />
                ))}
              </ul>
            ) : null}
          </div>
        );
      })}
    </li>
  );
}
