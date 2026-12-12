import { useId } from "react";
import type { ReactNode } from "react";

import { Reveal } from "../ui";
import styles from "./DetailSection.module.css";

type DetailSectionProps = {
  id?: string; // for links like #slots
  title: string;
  note?: ReactNode; // small text under the title, e.g. "4 lessons · 45 min"
  children: ReactNode;
};

// One part of a detail page, like a page in a magazine: a thin line on top,
// the title in the left column and the content on the right.
// The content slides in from the side when it scrolls into view; sections
// take turns coming from the left and the right (index.css).
export default function DetailSection({ id, title, note, children }: DetailSectionProps) {
  const titleId = useId();

  return (
    // The line on top stays put; only what is under it slides in.
    <section id={id} className={styles.section} aria-labelledby={titleId}>
      <Reveal from="side" className={styles.grid}>
        <div>
          <h2 id={titleId} className={styles.title}>
            {title}
          </h2>
          {note && <p className={styles.note}>{note}</p>}
        </div>
        <div className={styles.content}>{children}</div>
      </Reveal>
    </section>
  );
}
