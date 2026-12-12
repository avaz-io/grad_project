import type { ButtonHTMLAttributes } from "react";

import styles from "./Button.module.css";

export type ButtonVariant = "primary" | "outline" | "ghost";
export type ButtonSize = "sm" | "md" | "lg";

type ButtonStyleOptions = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
};

// The class names for a button look. Exported so a router <Link> can look
// like a button too:  <Link to="/courses" className={buttonClassName({ variant: "outline" })}>
export function buttonClassName({ variant = "primary", size = "md", fullWidth = false }: ButtonStyleOptions = {}) {
  return [styles.button, styles[variant], styles[size], fullWidth && styles.fullWidth]
    .filter(Boolean)
    .join(" ");
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> &
  ButtonStyleOptions & {
    loading?: boolean; // shows a spinner and blocks clicks while a request runs
  };

// primary: cream fill, for the one main action on a screen.
// outline: thin cream border; the fill sweeps in on hover.
// ghost:   text only; an underline grows in on hover.
export default function Button({
  variant,
  size,
  fullWidth,
  loading = false,
  disabled,
  type = "button",
  className,
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={[buttonClassName({ variant, size, fullWidth }), className].filter(Boolean).join(" ")}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      data-loading={loading || undefined}
      {...rest}
    >
      {/* Ghost buttons underline their label on hover (.grow-line in index.css). */}
      <span className={variant === "ghost" ? `${styles.label} grow-line` : styles.label}>{children}</span>
      {loading && <span className={styles.spinner} aria-hidden="true" />}
    </button>
  );
}
