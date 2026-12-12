import { useLayoutEffect, useRef, useState } from "react";

import styles from "./FilterTabs.module.css";

type FilterTabsProps<T extends string> = {
  label: string; // what the group chooses, read by screen readers ("Show")
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
};

// A row of filter buttons with a cream line under the chosen one. When the
// choice changes, the line slides over to the new button.
//
// The line is one element moved with transform only: translateX to the
// button's left edge and scaleX to its width (the line is 1px wide before
// scaling). A ResizeObserver measures again whenever a button changes size,
// for example when the language switches or the font finishes loading.
export default function FilterTabs<T extends string>({ label, options, value, onChange, className }: FilterTabsProps<T>) {
  const groupRef = useRef<HTMLDivElement>(null);
  const lineRef = useRef<HTMLSpanElement>(null);
  const [ready, setReady] = useState(false); // no sliding on the very first placement

  useLayoutEffect(() => {
    const group = groupRef.current;
    const line = lineRef.current;
    if (!group || !line) return;

    function placeLine() {
      const active = group?.querySelector<HTMLElement>('[aria-pressed="true"]');
      if (!active || !line) return;
      line.style.transform = `translateX(${active.offsetLeft}px) scaleX(${active.offsetWidth})`;
    }

    placeLine();
    setReady(true);
    const observer = new ResizeObserver(placeLine);
    group.querySelectorAll("button").forEach((button) => observer.observe(button));
    return () => observer.disconnect();
  }, [value, options.length]);

  return (
    <div
      ref={groupRef}
      className={[styles.tabs, className].filter(Boolean).join(" ")}
      role="group"
      aria-label={label}
      data-ready={ready || undefined}
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          className={styles.tab}
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
      <span ref={lineRef} className={styles.line} aria-hidden="true" />
    </div>
  );
}
