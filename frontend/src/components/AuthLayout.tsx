import type { ReactNode } from "react";

import { useLanguage } from "../context/LanguageContext";
import { withBold } from "../utils/richText";
import styles from "./AuthLayout.module.css";
import { Reveal, Section } from "./ui";

type AuthLayoutProps = {
  cornerRight: string; // e.g. "Log in"
  heading: string; // may contain <b>...</b>
  intro: string;
  footer: ReactNode; // "No account yet? Register"
  children: ReactNode; // the form
};

// The frame shared by the login and registration pages: a large headline on
// the left and the form in an ember panel on the right (stacked on phones).
export default function AuthLayout({ cornerRight, heading, intro, footer, children }: AuthLayoutProps) {
  const { t } = useLanguage();

  return (
    <Section first cornerLeft={t("auth.corner")} cornerRight={cornerRight}>
      <div className={styles.grid}>
        <div className={styles.intro}>
          <h1 className={styles.title}>{withBold(heading)}</h1>
          <p className={styles.text}>{intro}</p>
        </div>

        <Reveal>
          <div className={styles.panel}>
            {children}
            <p className={styles.footer}>{footer}</p>
          </div>
        </Reveal>
      </div>
    </Section>
  );
}
