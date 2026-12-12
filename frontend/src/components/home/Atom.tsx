import type { CSSProperties, ReactNode } from "react";

import styles from "./Atom.module.css";

// ---------- The three orbits ----------
// tilt:     how far the orbit is turned (degrees)
// start:    where its electron starts (degrees), so they never line up
// duration: seconds per lap: each electron has its own speed
// reverse:  the middle electron goes the other way round
const ORBITS = [
  { tilt: -28, start: 0, duration: 7, reverse: false },
  { tilt: 32, start: 140, duration: 10, reverse: true },
  { tilt: 92, start: 250, duration: 13, reverse: false },
];

// Orbit size in SVG units. The drawing is centred on (0, 0).
const RX = 250; // half the long side
const RY = 86; // half the short side
const SQUASH = RY / RX; // 0.344: a circle squashed by this becomes the orbit

// ---------- The floating subject icons ----------
// x / y: where the icon's centre sits inside the atom's square, in percent.
//        Each one keeps half its size plus its drift path away from every
//        edge (see Atom.module.css), so the drifting icons stay fully inside.
// path:  which slow wandering path it follows (keyframes in the CSS file).
type SubjectIcon = { id: string; x: number; y: number; path: "a" | "b" | "c"; duration: number; icon: ReactNode };

const ICON_PROPS = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.4,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

const SUBJECTS: SubjectIcon[] = [
  {
    id: "books", // books with a graduation cap: courses
    x: 62,
    y: 12,
    path: "a",
    duration: 26,
    icon: (
      <svg {...ICON_PROPS}>
        <path d="M12 2 3 6l9 4 9-4-9-4Z" />
        <path d="M7 8v2.6c0 1.1 2.2 2 5 2s5-.9 5-2V8" />
        <path d="M21 6v3.5" />
        <rect x="4" y="15" width="16" height="3" rx="0.8" />
        <rect x="5.5" y="18" width="14" height="3.5" rx="0.8" />
      </svg>
    ),
  },
  {
    id: "globe", // languages
    x: 86,
    y: 18,
    path: "b",
    duration: 31,
    icon: (
      <svg {...ICON_PROPS}>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 3c-3 3-3 15 0 18M12 3c3 3 3 15 0 18" />
        <path d="M3 12h18M4.6 7.5h14.8M4.6 16.5h14.8" />
      </svg>
    ),
  },
  {
    id: "code", // programming
    x: 90,
    y: 58,
    path: "c",
    duration: 24,
    icon: (
      <svg {...ICON_PROPS}>
        <path d="M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16" />
      </svg>
    ),
  },
  {
    id: "dna", // science
    x: 14,
    y: 52,
    path: "b",
    duration: 29,
    icon: (
      <svg {...ICON_PROPS}>
        <path d="M7 3c0 5 10 4 10 9s-10 4-10 9M17 3c0 5-10 4-10 9s10 4 10 9" />
        <path d="M8.3 5h7.4M9.8 7.6h4.4M8.3 19h7.4M9.8 16.4h4.4" />
      </svg>
    ),
  },
  {
    id: "math", // mathematics: a real formula, set in the display font
    // Lower-left, in the empty space between orbits. Path "b" drifts left and
    // up, away from the vertical orbit, so no orbit line ever crosses it.
    x: 22,
    y: 88,
    path: "b",
    duration: 34,
    icon: (
      <span className={styles.formula}>
        a² + b² = c²
      </span>
    ),
  },
];

// The hero picture: a glowing ember nucleus with three tilted orbits, an
// electron racing round each, and subject icons drifting slowly around it.
// Everything moves with transform and opacity only. With "reduce motion"
// switched on, the CSS stops every animation and the atom stands still.
// Purely decorative, so screen readers skip it (aria-hidden).
export default function Atom() {
  return (
    <div className={styles.stage} aria-hidden="true">
      <svg className={styles.svg} viewBox="-300 -300 600 600">
        <defs>
          <radialGradient id="atom-nucleus" cx="35%" cy="30%" r="75%">
            <stop offset="0%" stopColor="#fff1e4" />
            <stop offset="18%" stopColor="#f7a877" />
            <stop offset="42%" stopColor="#f07a3a" />
            <stop offset="68%" stopColor="#d9581a" />
            <stop offset="100%" stopColor="#6b2508" />
          </radialGradient>
          <radialGradient id="atom-glow">
            <stop offset="0%" stopColor="#f07a3a" stopOpacity="0.6" />
            <stop offset="45%" stopColor="#d9581a" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#d9581a" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="atom-electron">
            <stop offset="0%" stopColor="#fff4ea" />
            <stop offset="45%" stopColor="#fcd5ba" />
            <stop offset="100%" stopColor="#f07a3a" />
          </radialGradient>
          <radialGradient id="atom-electron-glow">
            <stop offset="0%" stopColor="#f7a877" stopOpacity="0.75" />
            <stop offset="100%" stopColor="#f7a877" stopOpacity="0" />
          </radialGradient>
          {/* Orbit lines fade towards one end, which gives a sense of depth. */}
          <linearGradient id="atom-orbit" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#fff4ea" stopOpacity="0.08" />
            <stop offset="55%" stopColor="#fff4ea" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#fff4ea" stopOpacity="0.65" />
          </linearGradient>
        </defs>

        <circle className={styles.glow} r="190" fill="url(#atom-glow)" />

        {ORBITS.map((orbit) => {
          const style = {
            "--start": `${orbit.start}deg`,
            "--duration": `${orbit.duration}s`,
            "--direction": orbit.reverse ? "reverse" : "normal",
            "--rx": `${RX}px`,
            "--unsquash": RX / RY,
          } as CSSProperties;

          return (
            <g key={orbit.tilt} transform={`rotate(${orbit.tilt})`} style={style}>
              <ellipse className={styles.orbit} rx={RX} ry={RY} stroke="url(#atom-orbit)" />
              {/* The electron's path: squash a circle into the orbit's shape,
                  spin round it, and un-squash the electron itself so it stays
                  round. Explained in Atom.module.css. */}
              <g transform={`scale(1 ${SQUASH})`}>
                <g className={styles.spin}>
                  <g className={styles.electron}>
                    <circle r="18" fill="url(#atom-electron-glow)" />
                    <circle r="6.5" fill="url(#atom-electron)" />
                  </g>
                </g>
              </g>
            </g>
          );
        })}

        <circle className={styles.nucleus} r="64" fill="url(#atom-nucleus)" />
      </svg>

      {SUBJECTS.map((subject) => (
        <span
          key={subject.id}
          className={`${styles.subject} ${styles[`path${subject.path.toUpperCase()}`]}`}
          style={
            {
              left: `${subject.x}%`,
              top: `${subject.y}%`,
              "--duration": `${subject.duration}s`,
            } as CSSProperties
          }
        >
          {subject.icon}
        </span>
      ))}
    </div>
  );
}
