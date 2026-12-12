import type { CSSProperties } from "react";
import { Fragment } from "react";
import { Link } from "react-router-dom";

import { buttonClassName, Section } from "../components/ui";
import { useLanguage } from "../context/LanguageContext";
import { withBold } from "../utils/richText";
import styles from "./NotFound.module.css";

const SECTION_LINKS = [
  { to: "/courses", key: "nav.courses" },
  { to: "/tutors", key: "nav.tutors" },
  { to: "/mentors", key: "nav.mentors" },
  { to: "/lectures", key: "nav.lectures" },
];

// Shown for any address that does not match a route in App.tsx.
// Text and buttons on the left; a giant "404" rising out of an ember glow on
// the right; the four sections as links along the bottom.
export default function NotFound() {
  const { t } = useLanguage();

  return (
    <Section first cornerLeft={t("notFound.corner")} cornerRight={t("appName")}>
      <div className={styles.grid}>
        <div className={styles.copy}>
          <h1 className={styles.title}>{withBold(t("notFound.title"))}</h1>
          <p className={styles.text}>{t("notFound.text")}</p>
          <div className={styles.actions}>
            <Link to="/" className={buttonClassName({ size: "lg" })}>
              {t("notFound.back")}
            </Link>
            <Link to="/courses" className={buttonClassName({ variant: "outline", size: "lg" })}>
              {t("home.hero.ctaCourses")}
            </Link>
          </div>
        </div>

        {/* Decoration only: the heading already says what happened. */}
        <div className={styles.visual} aria-hidden="true">
          {["4", "0", "4"].map((digit, index) => (
            <span key={index} style={{ "--i": index } as CSSProperties}>
              {digit}
            </span>
          ))}
        </div>
      </div>

      <nav className={styles.sections} aria-label={t("home.hero.sectionsLabel")}>
        {SECTION_LINKS.map((link, index) => (
          <Fragment key={link.to}>
            {index > 0 && (
              <span className={styles.dot} aria-hidden="true">
                ·
              </span>
            )}
            <Link to={link.to} className="grow-line">
              {t(link.key)}
            </Link>
          </Fragment>
        ))}
      </nav>
    </Section>
  );
}
