import type { PointerEvent, ReactNode } from "react";
import { Link } from "react-router-dom";

import styles from "./Card.module.css";

type CardProps = {
  children: ReactNode;
  to?: string; // if set, the whole card is a link and gets hover/press animations
  className?: string;
};

// Moves the warm glow to follow the pointer. The position is stored in two
// CSS variables, so the glow itself is drawn and animated by CSS only.
function trackPointer(event: PointerEvent<HTMLElement>) {
  const card = event.currentTarget;
  const box = card.getBoundingClientRect();
  card.style.setProperty("--glow-x", `${event.clientX - box.left}px`);
  card.style.setProperty("--glow-y", `${event.clientY - box.top}px`);
}

// A surface for one item: a course, tutor, mentor or lecture.
// Static by default; pass `to` to make it a clickable link.
export default function Card({ children, to, className }: CardProps) {
  const classes = [styles.card, to && styles.interactive, className].filter(Boolean).join(" ");

  if (to) {
    return (
      <Link to={to} className={classes} onPointerMove={trackPointer}>
        {children}
      </Link>
    );
  }

  return <article className={classes}>{children}</article>;
}
