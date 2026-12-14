import type { TableHTMLAttributes } from "react";
import styles from "./article-table.module.css";

/**
 * A Markdown table in an article. The box scrolls sideways on a narrow screen
 * so the page does not, and takes focus so a keyboard can scroll it.
 */
export function ArticleTable({
  locale,
  children,
  ...props
}: TableHTMLAttributes<HTMLTableElement> & { locale: string }) {
  return (
    <div
      className={styles.wrap}
      role="group"
      aria-label={
        locale === "zh" ? "表格，窄屏可左右滚动" : "Table, scrolls sideways on narrow screens"
      }
      tabIndex={0}
    >
      <table {...props} className={styles.table}>
        {children}
      </table>
    </div>
  );
}
