import { useId } from "react";

import styles from "./Switch.module.css";

type SwitchProps = {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string; // what the switch turns on, e.g. "Free lectures only"
  disabled?: boolean;
  className?: string;
};

// An on/off toggle. It is a real <button role="switch">, so Space and Enter
// work and screen readers announce "on" / "off".
// The thumb slides with a small spring and stretches while it is pressed.
export default function Switch({ checked, onChange, label, disabled = false, className }: SwitchProps) {
  const labelId = useId();

  return (
    <div className={[styles.wrap, className].filter(Boolean).join(" ")}>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={labelId}
        disabled={disabled}
        className={styles.track}
        onClick={() => onChange(!checked)}
      >
        <span className={styles.thumb} aria-hidden="true" />
      </button>
      {/* Clicking the text toggles too, like a normal checkbox label. */}
      <span id={labelId} className={styles.label} onClick={() => !disabled && onChange(!checked)}>
        {label}
      </span>
    </div>
  );
}
