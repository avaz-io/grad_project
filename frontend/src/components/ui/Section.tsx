import type { ReactNode } from "react";

import styles from "./Section.module.css";
import { useInView } from "./useInView";

type SectionProps = {
  children?: ReactNode;
  title?: ReactNode; // can mix weights: <>Find a <b>tutor</b></>
  titleAs?: "h1" | "h2"; // h1 only for the first section of a page
  intro?: ReactNode; // one or two sentences under the title
  cornerLeft?: ReactNode; // small label in the top-left corner, e.g. "Open lectures"
  cornerRight?: ReactNode; // small label in the top-right corner, e.g. "12 courses"
  divider?: "top" | "bottom" | "both" | "none";
  first?: boolean; // the first section of a page, right under the navbar: less space on top
  id?: string; // for in-page links like /#lectures
  className?: string;
};

// A full-width page band in the editorial grid: thin divider lines with
// small labels sitting in the corners, then a title, then the content.
// The divider lines draw themselves from left to right when the section
// scrolls into the screen.
export default function Section({
  children,
  title,
  titleAs: Title = "h2",
  intro,
  cornerLeft,
  cornerRight,
  divider = "top",
  first = false,
  id,
  className,
}: SectionProps) {
  const { ref, inView } = useInView<HTMLElement>(0.05);
  const hasCorners = cornerLeft !== undefined || cornerRight !== undefined;

  return (
    <section ref={ref} id={id} className={[styles.section, first && styles.first, className].filter(Boolean).join(" ")} data-visible={inView}>
      <div className={styles.inner}>
        {(divider === "top" || divider === "both") && <div className={styles.rule} aria-hidden="true" />}

        {hasCorners && (
          <div className={styles.corners}>
            <span>{cornerLeft}</span>
            <span>{cornerRight}</span>
          </div>
        )}

        {(title || intro) && (
          <header className={styles.header}>
            {title && <Title className={Title === "h1" ? styles.titleLarge : styles.title}>{title}</Title>}
            {intro && <p className={styles.intro}>{intro}</p>}
          </header>
        )}

        {children}

        {(divider === "bottom" || divider === "both") && (
          <div className={`${styles.rule} ${styles.ruleBottom}`} aria-hidden="true" />
        )}
      </div>
    </section>
  );
}
