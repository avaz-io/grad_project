import { useId } from "react";

import { CONTENT_LANGUAGES } from "../../api/types";
import type { ContentLanguage } from "../../api/types";
import { useLanguage } from "../../context/LanguageContext";
import styles from "./LanguageChips.module.css";

type LanguageChipsProps = {
  label: string;
  value: ContentLanguage[];
  onChange: (languages: ContentLanguage[]) => void;
  error?: string;
};

// The languages someone teaches in, as toggle chips: press one to add or remove it.
// Each chip is a button with aria-pressed, so screen readers say "pressed" / "not pressed".
export default function LanguageChips({ label, value, onChange, error }: LanguageChipsProps) {
  const { t } = useLanguage();
  const labelId = useId();
  const errorId = useId();

  function toggle(code: ContentLanguage) {
    onChange(value.includes(code) ? value.filter((c) => c !== code) : [...value, code]);
  }

  return (
    <div
      role="group"
      aria-labelledby={labelId}
      aria-describedby={error ? errorId : undefined}
      className={styles.group}
    >
      <span id={labelId} className={styles.label}>
        {label}
      </span>
      <div className={styles.chips}>
        {CONTENT_LANGUAGES.map((code) => {
          const on = value.includes(code);
          return (
            <button key={code} type="button" className={styles.chip} aria-pressed={on} onClick={() => toggle(code)}>
              <svg className={styles.check} viewBox="0 0 12 12" width="12" height="12" fill="none" aria-hidden="true">
                <path d="m2.5 6.5 2.3 2.3L9.5 3.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              {t(`languageNames.${code}`)}
            </button>
          );
        })}
      </div>
      {error && (
        <p id={errorId} className={styles.error} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
