import type { ReactNode } from "react";

import { Reveal } from "../ui";
import styles from "./DetailHeader.module.css";

// One labelled fact in the strip at the bottom of the panel, e.g. Price: $25.
export type Fact = {
  label: string;
  value: ReactNode;
};

type DetailHeaderProps = {
  badges?: ReactNode; // level, subject, "Live"...
  title: ReactNode; // can mix weights: Aziza <b>Yusupova</b>
  summary?: ReactNode; // one line under the title
  actions?: ReactNode; // the main buttons
  visual?: ReactNode; // shown in the glow on the right, e.g. the portrait avatar
  facts: Fact[];
};

// The large panel at the top of a detail page: an ember glow that lights up
// once when the page opens, the title and main action on the left, and a
// strip of facts along the bottom that slides in one by one.
export default function DetailHeader({ badges, title, summary, actions, visual, facts }: DetailHeaderProps) {
  return (
    <header className={visual ? `${styles.panel} ${styles.withVisual}` : styles.panel}>
      <div className={styles.main}>
        {badges && <div className={styles.badges}>{badges}</div>}
        <h1 className={styles.title}>{title}</h1>
        {summary && <p className={styles.summary}>{summary}</p>}
        {actions && <div className={styles.actions}>{actions}</div>}
      </div>

      {visual && <div className={styles.visual}>{visual}</div>}

      <dl className={styles.facts}>
        {facts.map((fact, index) => (
          <Reveal key={fact.label} index={index} className={styles.fact}>
            <dt>{fact.label}</dt>
            <dd>{fact.value}</dd>
          </Reveal>
        ))}
      </dl>
    </header>
  );
}
