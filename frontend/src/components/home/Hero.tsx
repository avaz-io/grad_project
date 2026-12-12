import { Fragment } from "react";
import type { CSSProperties } from "react";
import { Link } from "react-router-dom";

import { useLanguage } from "../../context/LanguageContext";
import { withBold } from "../../utils/richText";
import { buttonClassName } from "../ui";
import Atom from "./Atom";
import styles from "./Hero.module.css";
import LiveClock from "./LiveClock";

const SECTION_LINKS = [
  { to: "/courses", key: "nav.courses" },
  { to: "/tutors", key: "nav.tutors" },
  { to: "/mentors", key: "nav.mentors" },
  { to: "/lectures", key: "nav.lectures" },
];

// ---------- Headline size ----------
// The headline is a different length in each language ("Learn at Your Level..."
// is 43 letters, the Uzbek one is 58). The CSS shrinks the font for longer
// text and for longer words, so it always fits. It needs two numbers:
// the length of the whole headline and of its longest word.
function headlineMeasures(title: string): CSSProperties {
  const plain = title.replace(/<\/?b>/g, "");
  const longestWord = Math.max(...plain.split(/\s+/).map((word) => word.length));
  return { "--title-chars": plain.length, "--title-longest": longestWord } as CSSProperties;
}

// The hero fills exactly one screen under the navbar.
// Left: headline, then the intro, then the two buttons. Right: the atom.
// Bottom: a thin row with the Tashkent clock and the section links.
// On narrow screens the same parts stack, and the atom takes whatever
// height is left, so everything still fits in one screen.
export default function Hero() {
  const { t } = useLanguage();
  const title = t("home.hero.title");

  return (
    <section className={styles.hero}>
      <div className={styles.grid}>
        <div className={styles.copy}>
          <div className={styles.titleWrap} style={headlineMeasures(title)}>
            <h1 className={styles.title}>{withBold(title)}</h1>
          </div>
          <p className={styles.intro}>{t("home.hero.intro")}</p>
          <div className={styles.actions}>
            <Link to="/courses" className={buttonClassName({ variant: "primary", size: "lg" })}>
              {t("home.hero.ctaCourses")}
            </Link>
            <Link to="/tutors" className={buttonClassName({ variant: "outline", size: "lg" })}>
              {t("home.hero.ctaTutors")}
            </Link>
          </div>
        </div>

        <div className={styles.visual}>
          <Atom />
        </div>

        <div className={styles.bottom}>
          <p className={styles.place}>
            <span>{t("home.hero.location")}</span>
            <LiveClock label={t("home.hero.timeLabel")} />
          </p>
          <nav className={styles.sections} aria-label={t("home.hero.sectionsLabel")}>
            {SECTION_LINKS.map((link, index) => (
              <Fragment key={link.to}>
                {index > 0 && (
                  <span className={styles.dot} aria-hidden="true">
                    ·
                  </span>
                )}
                <Link to={link.to}>{t(link.key)}</Link>
              </Fragment>
            ))}
          </nav>
        </div>
      </div>
    </section>
  );
}
