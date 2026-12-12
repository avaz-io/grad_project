import type { ReactNode } from "react";
import { Link } from "react-router-dom";

import styles from "./DetailPage.module.css";

type DetailPageProps = {
  backTo: string; // the list page, e.g. "/courses"
  backLabel: string; // e.g. "All courses"
  kind: string; // what this page shows, e.g. "Course": the small label on the right
  children: ReactNode;
};

// The frame of the four detail pages (course, tutor, mentor, lecture):
// a thin top row with the way back on the left and the kind of page on the
// right, then the page itself in the centred column. The top row is shown
// while the data loads too, so the way back is always there.
export default function DetailPage({ backTo, backLabel, kind, children }: DetailPageProps) {
  return (
    <div className={styles.page}>
      <div className={styles.topRow}>
        <Link to={backTo} className={styles.back}>
          <svg viewBox="0 0 16 16" width="16" height="16" fill="none" aria-hidden="true">
            <path d="M13 8H3M7 4 3 8l4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span className="grow-line">{backLabel}</span>
        </Link>
        <span className={styles.kind}>{kind}</span>
      </div>
      {children}
    </div>
  );
}
