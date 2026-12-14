import type { ReactNode } from "react";
import { Icon, type IconName } from "@/components/ui/Icon";
import styles from "./dashed-steps.module.css";

export interface DashedStep {
  key: string;
  title: ReactNode;
  body?: ReactNode;
  /** A small line above the title, such as a year. */
  meta?: ReactNode;
  icon: IconName;
  /** The step to look at first. One per list. */
  now?: boolean;
}

/**
 * Icon tiles joined by a dashed line. `across` lays them side by side from
 * 821px; below that, and by default, they run down one line.
 */
export function DashedSteps({
  steps,
  across = false,
  label,
}: {
  steps: readonly DashedStep[];
  across?: boolean;
  label?: string;
}) {
  return (
    <ol className={across ? `${styles.steps} ${styles.across}` : styles.steps} aria-label={label}>
      {steps.map((step) => (
        <li className={step.now ? `${styles.step} ${styles.now}` : styles.step} key={step.key} data-reveal-item="">
          <span className={styles.tile}>
            <Icon name={step.icon} />
          </span>
          <div className={styles.words}>
            {step.meta ? <p className={styles.meta}>{step.meta}</p> : null}
            <h3 className={styles.title}>{step.title}</h3>
            {step.body ? <p className={styles.body}>{step.body}</p> : null}
          </div>
        </li>
      ))}
    </ol>
  );
}
