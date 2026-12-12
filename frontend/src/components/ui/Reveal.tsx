import type { CSSProperties, ReactNode } from "react";

import styles from "./Reveal.module.css";
import { useInView } from "./useInView";

// up:    a single block slides up
// side:  slides in from the left or the right, depending on the section (see Reveal.module.css)
// left / right: always from that side
// pop:   grows in from slightly smaller (numbers, quotes)
// fade:  only fades
export type RevealFrom = "up" | "side" | "left" | "right" | "pop" | "fade";

type RevealProps = {
  children: ReactNode;
  from?: RevealFrom; // the direction the content slides in from
  index?: number; // position in a list: item 0 starts first, item 1 a bit later...
  className?: string;
};

// Wrap anything to make it slide or fade in when it scrolls into the screen.
//
// For a staggered list, give each item its index:
//   {courses.map((course, i) => (
//     <Reveal key={course.id} index={i} from="side">
//       <Card ... />
//     </Reveal>
//   ))}
//
// The delay per item is var(--stagger) in index.css and stops growing after
// var(--stagger-max) items, so long lists never feel slow.
export default function Reveal({ children, from = "up", index = 0, className }: RevealProps) {
  const { ref, inView } = useInView<HTMLDivElement>();

  // The CSS reads --reveal-index to compute this item's delay.
  const style = { "--reveal-index": index } as CSSProperties;

  return (
    <div
      ref={ref}
      className={[styles.reveal, className].filter(Boolean).join(" ")}
      data-from={from}
      data-visible={inView}
      style={style}
    >
      {children}
    </div>
  );
}
