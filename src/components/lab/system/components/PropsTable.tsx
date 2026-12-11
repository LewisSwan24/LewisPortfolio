import type { GalleryCopy, PropDoc } from "./types";
import styles from "./component-gallery.module.css";

/** A props table, one row per prop, written from the generated manifest. */
export function PropsTable({
  caption,
  name,
  props,
  copy,
}: {
  caption: string;
  name: string;
  props: PropDoc[];
  copy: GalleryCopy;
}) {
  return (
    <table className={styles.table} data-props-table="">
      <caption className={styles.caption}>
        {caption} <code>{name}</code>
      </caption>
      <thead>
        <tr>
          <th scope="col">{copy.columns.prop}</th>
          <th scope="col">{copy.columns.type}</th>
          <th scope="col">{copy.columns.default}</th>
          <th scope="col">{copy.columns.notes}</th>
        </tr>
      </thead>
      <tbody>
        {props.map((p) => (
          <tr key={p.name}>
            <th scope="row">
              <code>{p.name}</code>
              <span className={styles.flag} data-required={p.required ? "true" : "false"}>
                {p.required ? copy.required : copy.optional}
              </span>
            </th>
            <td>
              <code>{p.type}</code>
            </td>
            <td>{p.default ? <code>{p.default}</code> : <span aria-hidden="true">–</span>}</td>
            <td>
              {p.description && <span className={styles.note}>{p.description}</span>}
              {p.onlyIn && (
                <span className={styles.note}>
                  {copy.onlyIn}{" "}
                  {p.onlyIn.map((shape, i) => (
                    <span key={shape}>
                      {i > 0 && ", "}
                      <code>{shape}</code>
                    </span>
                  ))}
                </span>
              )}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
