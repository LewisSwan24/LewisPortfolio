import Link from "next/link";
import { localizeInternalHref } from "@/lib/locale-href";
import { GALLERY_DEMOS, type DemoContext } from "./demos";
import { PropsTable } from "./PropsTable";
import type { ComponentDoc, GalleryCopy } from "./types";
import styles from "./component-gallery.module.css";

function sampleReader(copy: GalleryCopy, id: string) {
  const samples = copy.components[id]?.samples ?? {};
  return (key: string) => {
    const text = samples[key];
    if (text === undefined) throw new Error(`Missing sample "${key}" for ${id} in labSystemComponents`);
    return text;
  };
}

function ComponentSection({
  doc,
  copy,
  locale,
}: {
  doc: ComponentDoc;
  copy: GalleryCopy;
  locale: "en" | "zh";
}) {
  const entry = copy.components[doc.id];
  const states = GALLERY_DEMOS[doc.id] ?? [];
  const ctx: DemoContext = { locale, isZh: locale === "zh", sample: sampleReader(copy, doc.id) };
  const headingId = `component-${doc.id}-title`;

  return (
    <section
      id={`component-${doc.id}`}
      className={styles.section}
      data-component={doc.id}
      aria-labelledby={headingId}
    >
      <h2 id={headingId} className={styles.name}>
        {doc.name}
      </h2>
      <p className={styles.summary}>{entry.summary}</p>
      <p className={styles.source}>
        {copy.source}: <code>{doc.file}</code>
      </p>

      <h3 className={styles.subhead}>{copy.states}</h3>
      <div className={styles.states}>
        {states.map((state) => (
          <figure key={state.key} className={styles.state} data-demo-state={state.key}>
            <div className={styles.stage} data-demo-stage="">
              {state.render(ctx)}
            </div>
            <figcaption className={styles.stateLabel}>{entry.states[state.key]}</figcaption>
          </figure>
        ))}
      </div>
      {entry.interaction && (
        <p className={styles.interaction}>
          <strong>{copy.interaction}:</strong> {entry.interaction}
        </p>
      )}

      <h3 className={styles.subhead}>{copy.props}</h3>
      {doc.union && (
        <p className={styles.meta}>
          {copy.union}{" "}
          {doc.union.map((shape, i) => (
            <span key={shape}>
              {i > 0 && " | "}
              <code>{shape}</code>
            </span>
          ))}
        </p>
      )}
      {doc.props.length > 0 ? (
        <PropsTable caption={copy.propsCaption} name={doc.name} props={doc.props} copy={copy} />
      ) : (
        <p className={styles.meta}>{copy.noProps}</p>
      )}
      {doc.inherits.length > 0 && (
        <p className={styles.meta}>
          {copy.inherits}{" "}
          {doc.inherits.map((base, i) => (
            <span key={base}>
              {i > 0 && ", "}
              <code>{base}</code>
            </span>
          ))}
        </p>
      )}
      {Object.entries(doc.localTypes).map(([name, fields]) => (
        <PropsTable key={name} caption={copy.fieldsCaption} name={name} props={fields} copy={copy} />
      ))}
    </section>
  );
}

/**
 * The component gallery (`/lab/system/components`): every shared component in
 * each of its states, rendered live, with props tables from the manifest that
 * `pnpm ds:props` writes from the TypeScript source.
 */
export function ComponentGallery({
  locale,
  copy,
  manifest,
  backHref,
}: {
  locale: "en" | "zh";
  copy: GalleryCopy;
  manifest: { components: ComponentDoc[] };
  /** Where "back" goes: `/lab/system` once that page exists, `/lab` until then. */
  backHref: string;
}) {
  return (
    <div className={`container ${styles.gallery}`}>
      <header className={styles.hero}>
        <Link href={localizeInternalHref(backHref, locale)} className={styles.back}>
          <span aria-hidden="true">←</span> {copy.back}
        </Link>
        <div className="eyebrow">{copy.eyebrow}</div>
        <h1 className={`h-display h1 ${styles.title}`}>{copy.title}</h1>
        <p className="sub">{copy.intro}</p>
        <p className={styles.meta}>
          {copy.generated} <code>scripts/build-component-props.mjs</code>
        </p>
        <p className={styles.meta}>{copy.commentsNote}</p>
      </header>

      <nav className={styles.contents} aria-label={copy.contents}>
        <ul>
          {manifest.components.map((c) => (
            <li key={c.id}>
              <a href={`#component-${c.id}`}>{c.name}</a>
            </li>
          ))}
        </ul>
      </nav>

      {manifest.components.map((doc) => (
        <ComponentSection key={doc.id} doc={doc} copy={copy} locale={locale} />
      ))}
    </div>
  );
}
