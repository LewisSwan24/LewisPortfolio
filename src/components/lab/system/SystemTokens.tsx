// v7.2 block 6a: every section of /lab/system, drawn from the token model.
// Nothing here names a token value; values come from the extractor, and the
// type, spacing and radius specimens use the live custom property itself.
import {
  colorRows,
  cubicBezierCurve,
  parseDurationMs,
  parseLengthPx,
  stepRatios,
  tokensIn,
  TOKEN_GROUPS,
  type ColorRow,
  type DesignToken,
  type DesignTokenModel,
} from "@/lib/design-system/tokens-core";
import { ColourCard } from "./ColourCard";
import s from "./system.module.css";

export type SystemT = (key: string, values?: Record<string, string | number>) => string;

export const SECTION_IDS = ["colours", "type", "spacing", "radii", "edges", "motion", "layout", "method"] as const;
export type SectionId = (typeof SECTION_IDS)[number];

/** Line colours live in the borders section, not among the semantic colours. */
const EDGE_TOKENS = new Set(["--border", "--border-strong", "--rule"]);

function Section({ id, title, children }: { id: SectionId; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className={s.section} aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`} className={s.h2}>
        {title}
      </h2>
      {children}
    </section>
  );
}

function Value({ token }: { token: DesignToken }) {
  const { light, dark } = token;
  if (light.resolved === dark.resolved) return <code className={s.value}>{light.resolved}</code>;
  return (
    <code className={s.value}>
      {light.resolved} / {dark.resolved}
    </code>
  );
}

function SameAs({ token, t }: { token: DesignToken; t: SystemT }) {
  return token.sameAs ? <span className={s.note}>{t("sameAs", { name: token.sameAs })}</span> : null;
}

function CardList({ rows, t }: { rows: ColorRow[]; t: SystemT }) {
  return (
    <ul className={s.cards}>
      {rows.map((row) => (
        <ColourCard key={row.token.name} row={row} t={t} />
      ))}
    </ul>
  );
}

function ColourSection({ model, rows, t }: { model: DesignTokenModel; rows: ColorRow[]; t: SystemT }) {
  const graded = rows.flatMap((r) => r.pairs).filter((p) => p.level !== "n/a" && p.level !== "unknown");
  const failing = graded.filter((p) => p.level === "fail").length;
  const semantic = rows.filter((r) => r.token.group === "color-semantic" && !EDGE_TOKENS.has(r.token.name));
  const diagram = rows.filter((r) => r.token.group === "color-diagram");
  const palette = rows.filter((r) => r.token.group === "color-palette");
  const ramps = new Map<string, ColorRow[]>();
  for (const row of palette) {
    const ramp = row.token.name.replace(/-\d+$/, "");
    ramps.set(ramp, [...(ramps.get(ramp) ?? []), row]);
  }
  const aliases = tokensIn(model, "color-alias");

  return (
    <Section id="colours" title={t("colours.title")}>
      <p className={s.lede} data-testid="colour-fail-count">
        {t("colours.failCount", { failing, graded: graded.length })}
      </p>

      <h3 className={s.h3}>{t("colours.semantic")}</h3>
      <p className={s.lede}>{t("colours.semanticLede")}</p>
      <CardList rows={semantic} t={t} />

      <h3 className={s.h3}>{t("colours.aliases")}</h3>
      <p className={s.lede}>{t("colours.aliasesLede")}</p>
      <ul className={s.plainList}>
        {aliases.map((token) => (
          <li key={token.name} className={s.row}>
            <code className={s.tokenName}>{token.name}</code>
            <span className={s.note}>{t("aliasOf", { name: token.aliasOf ?? "" })}</span>
          </li>
        ))}
      </ul>

      <h3 className={s.h3}>{t("colours.palette")}</h3>
      <p className={s.lede}>{t("colours.paletteLede")}</p>
      <p className={s.kindLine}>{t("kinds.reference")}</p>
      {[...ramps.entries()].map(([ramp, steps]) => (
        <ul key={ramp} className={s.ramp} aria-label={ramp}>
          {steps.map((row) => (
            <li key={row.token.name} className={s.rampStep}>
              <span data-swatch="" aria-hidden="true" className={s.rampChip} style={{ background: row.token.light.resolved }} />
              <code className={s.tokenName}>{row.token.name}</code>
              <code className={s.value}>{row.token.light.resolved}</code>
              {row.pairs.map((p) => (
                <span key={p.theme} className={s.rampRatio}>
                  {t(p.theme)} {p.ratio === null ? "—" : `${p.ratio.toFixed(2)}:1`}
                </span>
              ))}
            </li>
          ))}
        </ul>
      ))}

      <h3 className={s.h3}>{t("colours.diagram")}</h3>
      <p className={s.lede}>{t("colours.diagramLede")}</p>
      <CardList rows={diagram} t={t} />
    </Section>
  );
}

function TypeSection({ model, t }: { model: DesignTokenModel; t: SystemT }) {
  const sizes = tokensIn(model, "type");
  const px = sizes.map((token) => parseLengthPx(token.light.resolved));
  const measurable = px.every((v): v is number => v !== null);
  const ratios = measurable ? stepRatios(px as number[]) : [];
  const families = tokensIn(model, "font");
  return (
    <Section id="type" title={t("type.title")}>
      <h3 className={s.h3}>{t("type.scale")}</h3>
      <p className={s.lede}>{t("type.scaleLede")}</p>
      {ratios.length > 0 ? (
        <p className={s.kindLine}>
          {t("type.range", { min: Math.min(...ratios).toFixed(2), max: Math.max(...ratios).toFixed(2) })}
        </p>
      ) : null}
      <ul className={s.plainList}>
        {sizes.map((token, i) => (
          <li key={token.name} className={s.typeRow}>
            <div className={s.row}>
              <code className={s.tokenName}>{token.name}</code>
              <Value token={token} />
              {i > 0 && ratios[i - 1] !== undefined ? (
                <span className={s.note}>{t("type.ratio", { ratio: ratios[i - 1].toFixed(2), name: sizes[i - 1].name })}</span>
              ) : null}
              <SameAs token={token} t={t} />
            </div>
            <span className={s.typeSample} data-type-sample={token.name} style={{ fontSize: `var(${token.name})` }}>
              {t("type.sample")}
            </span>
          </li>
        ))}
      </ul>

      <h3 className={s.h3}>{t("type.families")}</h3>
      <p className={s.lede}>{t("type.familiesLede")}</p>
      <ul className={s.plainList}>
        {families.map((token) => (
          <li key={token.name} className={s.typeRow}>
            <div className={s.row}>
              <code className={s.tokenName}>{token.name}</code>
              <SameAs token={token} t={t} />
            </div>
            <code className={`${s.value} ${s.stack}`}>{token.light.resolved}</code>
            {token.light.unresolved.length > 0 ? (
              <span className={s.note}>{t("type.runtime", { names: token.light.unresolved.join(", ") })}</span>
            ) : null}
            <span className={s.familySample} style={{ fontFamily: `var(${token.name})` }}>
              {t("type.sample")}
            </span>
          </li>
        ))}
      </ul>
    </Section>
  );
}

function SpacingSection({ model, t }: { model: DesignTokenModel; t: SystemT }) {
  return (
    <Section id="spacing" title={t("spacing.title")}>
      <p className={s.lede}>{t("spacing.lede")}</p>
      <ul className={s.plainList}>
        {tokensIn(model, "space").map((token) => (
          <li key={token.name} className={s.measureRow}>
            <code className={s.tokenName}>{token.name}</code>
            <Value token={token} />
            <span aria-hidden="true" className={s.spaceBar} data-space-bar={token.name} style={{ width: `var(${token.name})` }} />
            <SameAs token={token} t={t} />
          </li>
        ))}
      </ul>
    </Section>
  );
}

function RadiiSection({ model, t }: { model: DesignTokenModel; t: SystemT }) {
  return (
    <Section id="radii" title={t("radii.title")}>
      <p className={s.lede}>{t("radii.lede")}</p>
      <ul className={s.tiles}>
        {tokensIn(model, "radius").map((token) => (
          <li key={token.name} className={s.tile}>
            <span aria-hidden="true" className={s.radiusBox} data-radius={token.name} style={{ borderRadius: `var(${token.name})` }} />
            <code className={s.tokenName}>{token.name}</code>
            <Value token={token} />
            <SameAs token={token} t={t} />
          </li>
        ))}
      </ul>
    </Section>
  );
}

function EdgesSection({ model, rows, t }: { model: DesignTokenModel; rows: ColorRow[]; t: SystemT }) {
  const shadows = tokensIn(model, "shadow");
  const allNone = shadows.length > 0 && shadows.every((x) => x.light.resolved === "none" && x.dark.resolved === "none");
  const borders = rows.filter((r) => EDGE_TOKENS.has(r.token.name));
  return (
    <Section id="edges" title={t("edges.title")}>
      <h3 className={s.h3}>{t("edges.shadows")}</h3>
      {allNone ? <p className={s.lede}>{t("edges.shadowsNone", { count: shadows.length })}</p> : null}
      <ul className={s.plainList}>
        {shadows.map((token) => (
          <li key={token.name} className={s.row}>
            <code className={s.tokenName}>{token.name}</code>
            {allNone ? null : <Value token={token} />}
            {allNone ? null : <span aria-hidden="true" className={s.shadowBox} style={{ boxShadow: `var(${token.name})` }} />}
          </li>
        ))}
      </ul>
      <h3 className={s.h3}>{t("edges.borders")}</h3>
      <p className={s.lede}>{t("edges.bordersLede")}</p>
      <CardList rows={borders} t={t} />
    </Section>
  );
}

function MotionSection({ model, t }: { model: DesignTokenModel; t: SystemT }) {
  const durations = tokensIn(model, "duration");
  const ms = durations.map((d) => parseDurationMs(d.light.resolved) ?? 0);
  const longest = Math.max(1, ...ms);
  return (
    <Section id="motion" title={t("motion.title")}>
      <h3 className={s.h3}>{t("motion.durations")}</h3>
      <p className={s.lede}>{t("motion.durationsLede")}</p>
      <ul className={s.plainList}>
        {durations.map((token, i) => (
          <li key={token.name} className={s.measureRow}>
            <code className={s.tokenName}>{token.name}</code>
            <Value token={token} />
            <span aria-hidden="true" className={s.durationTrack}>
              <span className={s.durationBar} style={{ width: `${(ms[i] / longest) * 100}%` }} />
            </span>
          </li>
        ))}
      </ul>
      <h3 className={s.h3}>{t("motion.easings")}</h3>
      <p className={s.lede}>{t("motion.easingsLede")}</p>
      <ul className={s.tiles}>
        {tokensIn(model, "easing").map((token) => {
          const curve = cubicBezierCurve(token.light.resolved, 100);
          return (
            <li key={token.name} className={s.tile}>
              {curve ? (
                <svg
                  className={s.curve}
                  viewBox={curve.viewBox}
                  role="img"
                  aria-label={t("motion.curveLabel", { name: token.name, value: token.light.resolved })}
                >
                  <rect x="0" y="0" width="100" height="100" className={s.curveFrame} vectorEffect="non-scaling-stroke" />
                  <path d={curve.path} className={s.curvePath} vectorEffect="non-scaling-stroke" />
                </svg>
              ) : null}
              <code className={s.tokenName}>{token.name}</code>
              <code className={`${s.value} ${s.stack}`}>{token.light.resolved}</code>
              {curve?.overshoot ? <span className={s.note}>{t("motion.overshoot")}</span> : null}
            </li>
          );
        })}
      </ul>
    </Section>
  );
}

function LayoutSection({ model, t }: { model: DesignTokenModel; t: SystemT }) {
  return (
    <Section id="layout" title={t("layout.title")}>
      <p className={s.lede}>{t("layout.lede")}</p>
      <ul className={s.plainList}>
        {tokensIn(model, "layout").map((token) => (
          <li key={token.name} className={s.row}>
            <code className={s.tokenName}>{token.name}</code>
            <Value token={token} />
          </li>
        ))}
      </ul>
    </Section>
  );
}

function MethodSection({ model, t }: { model: DesignTokenModel; t: SystemT }) {
  const groups = TOKEN_GROUPS.filter((g) => model.counts[g] > 0);
  const others = tokensIn(model, "other");
  return (
    <Section id="method" title={t("method.title")}>
      <p className={s.lede}>{t("method.body", { file: model.source })}</p>
      <table className={s.table}>
        <thead>
          <tr>
            <th scope="col">{t("method.group")}</th>
            <th scope="col">{t("method.count")}</th>
          </tr>
        </thead>
        <tbody>
          {groups.map((g) => (
            <tr key={g}>
              <td>{t(`method.groups.${g}`)}</td>
              <td>{model.counts[g]}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {others.length > 0 ? (
        <ul className={s.plainList}>
          {others.map((token) => (
            <li key={token.name} className={s.row}>
              <code className={s.tokenName}>{token.name}</code>
              <Value token={token} />
            </li>
          ))}
        </ul>
      ) : null}
    </Section>
  );
}

export function SystemTokens({ model, t }: { model: DesignTokenModel; t: SystemT }) {
  const rows = colorRows(model);
  return (
    <div className={s.root}>
      <ColourSection model={model} rows={rows} t={t} />
      <TypeSection model={model} t={t} />
      <SpacingSection model={model} t={t} />
      <RadiiSection model={model} t={t} />
      <EdgesSection model={model} rows={rows} t={t} />
      <MotionSection model={model} t={t} />
      <LayoutSection model={model} t={t} />
      <MethodSection model={model} t={t} />
    </div>
  );
}
