import type { ReactNode } from "react";

import styles from "./Badge.module.css";

export type BadgeVariant = "outline" | "solid" | "accent";

type BadgeProps = {
  children: ReactNode;
  variant?: BadgeVariant;
  live?: boolean; // adds a pulsing dot, e.g. for a live lecture happening now
  className?: string;
};

// A short label: level, language, "Free", "Live"...
// outline: thin line (default)  solid: cream fill  accent: burnt-orange fill
export default function Badge({ children, variant = "outline", live = false, className }: BadgeProps) {
  return (
    <span className={[styles.badge, styles[variant], className].filter(Boolean).join(" ")}>
      {live && <span className={styles.dot} aria-hidden="true" />}
      {children}
    </span>
  );
}
