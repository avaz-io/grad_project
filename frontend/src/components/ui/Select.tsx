import { forwardRef, useId } from "react";
import type { SelectHTMLAttributes } from "react";

import styles from "./Field.module.css";

export type SelectOption = {
  value: string;
  label: string;
};

type SelectProps = SelectHTMLAttributes<HTMLSelectElement> & {
  label: string;
  options: SelectOption[];
  placeholder?: string; // e.g. "Any subject": shown as the empty first option
  hint?: string;
  error?: string;
};

// A native <select> (keyboard and mobile pickers work for free) with the
// same look as Input and a chevron that flips while the field is focused.
const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { label, options, placeholder, hint, error, id, className, ...rest },
  ref
) {
  const autoId = useId();
  const selectId = id ?? autoId;
  const messageId = `${selectId}-message`;
  const message = error ?? hint;

  return (
    <div className={[styles.field, className].filter(Boolean).join(" ")}>
      <label htmlFor={selectId} className={styles.label}>
        {label}
      </label>
      <div className={styles.selectWrap}>
        <select
          ref={ref}
          id={selectId}
          className={`${styles.control} ${styles.select}`}
          aria-invalid={error ? true : undefined}
          aria-describedby={message ? messageId : undefined}
          {...rest}
        >
          {placeholder !== undefined && <option value="">{placeholder}</option>}
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <svg className={styles.chevron} viewBox="0 0 12 12" fill="none" aria-hidden="true">
          <path d="M2 4.5 6 8.5l4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
      {message && (
        <p id={messageId} className={error ? styles.error : styles.hint} role={error ? "alert" : undefined}>
          {message}
        </p>
      )}
    </div>
  );
});

export default Select;
