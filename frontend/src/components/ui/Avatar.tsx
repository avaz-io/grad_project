import type { CSSProperties } from "react";

import styles from "./Avatar.module.css";

type AvatarProps = {
  name: string;
  size?: "sm" | "md" | "portrait"; // portrait: a tall tile, used in carousels
  className?: string;
};

// The backgrounds avatars can get: different ember shades, so a row of
// initials does not look identical, while staying in the one-hue palette.
const TONES = [
  ["--ember-600", "--ember-800"],
  ["--ember-500", "--ember-900"],
  ["--ember-700", "--ember-950"],
  ["--ember-400", "--ember-800"],
];

// "Aziza Yusupova" -> "AY"
export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join("");
}

// The same name always gets the same tone.
function toneFor(name: string) {
  let sum = 0;
  for (const char of name) sum += char.charCodeAt(0);
  return TONES[sum % TONES.length];
}

// Initials on an ember gradient. Used until tutors and mentors can upload photos.
export default function Avatar({ name, size = "md", className }: AvatarProps) {
  const [light, dark] = toneFor(name);
  const style = { "--tone-light": `var(${light})`, "--tone-dark": `var(${dark})` } as CSSProperties;

  return (
    <span className={[styles.avatar, styles[size], className].filter(Boolean).join(" ")} style={style} aria-hidden="true">
      {initials(name)}
    </span>
  );
}
