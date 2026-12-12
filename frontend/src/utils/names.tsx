import type { ReactNode } from "react";

// "Aziza Yusupova" -> Aziza <b>Yusupova</b>: the first name thin, the rest bold,
// like the mixed-weight headlines on the rest of the site.
export function nameTitle(name: string): ReactNode {
  const [first, ...rest] = name.trim().split(/\s+/);
  if (rest.length === 0) return <b>{first}</b>;
  return (
    <>
      {first} <b>{rest.join(" ")}</b>
    </>
  );
}
