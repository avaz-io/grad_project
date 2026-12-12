import { forwardRef, useId } from "react";
import type { InputHTMLAttributes } from "react";

import styles from "./Field.module.css";

type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string; // always visible above the field
  hint?: string; // help text under the field
  error?: string; // replaces the hint and marks the field invalid
};

// A text field with its label, help text and error message wired together
// for screen readers (aria-describedby / aria-invalid).
// forwardRef lets a form focus the field, e.g. the first field with an error.
const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, hint, error, id, className, ...rest },
  ref
) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const messageId = `${inputId}-message`;
  const message = error ?? hint;

  return (
    <div className={[styles.field, className].filter(Boolean).join(" ")}>
      <label htmlFor={inputId} className={styles.label}>
        {label}
      </label>
      <input
        ref={ref}
        id={inputId}
        className={styles.control}
        aria-invalid={error ? true : undefined}
        aria-describedby={message ? messageId : undefined}
        {...rest}
      />
      {message && (
        <p id={messageId} className={error ? styles.error : styles.hint} role={error ? "alert" : undefined}>
          {message}
        </p>
      )}
    </div>
  );
});

export default Input;
