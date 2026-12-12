import { Fragment, useEffect, useRef } from "react";
import type { CSSProperties, ReactNode, RefObject } from "react";
import { Link } from "react-router-dom";

import { useLanguage } from "../../context/LanguageContext";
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
// --title-words (the number of words) tells the intro and the buttons how long
// to wait for the headline's word-by-word entrance.
function headlineMeasures(title: string): CSSProperties {
  const plain = title.replace(/<\/?b>/g, "");
  const words = plain.split(/\s+/).filter(Boolean);
  const longestWord = Math.max(...words.map((word) => word.length));
  return { "--title-chars": plain.length, "--title-longest": longestWord, "--title-words": words.length } as CSSProperties;
}

// ---------- Headline entrance ----------
// Splits the headline into words, each in its own <span>, so the CSS can fade
// them in one after another (--word is the word's number). Bold words from
// the translation ("<b>your level</b>") stay bold. The spaces stay plain text,
// so the lines still wrap normally.
function headlineWords(title: string): ReactNode[] {
  const parts = title.split(/<b>(.*?)<\/b>/); // bold parts end up at odd positions
  let wordNumber = 0;

  return parts.flatMap((part, partIndex) =>
    part.split(/(\s+)/).map((piece, pieceIndex) => {
      if (piece.trim() === "") return piece; // a space (or nothing)
      const key = `${partIndex}-${pieceIndex}`;
      const word = (
        <span key={key} className={styles.word} style={{ "--word": wordNumber++ } as CSSProperties}>
          {piece}
        </span>
      );
      return partIndex % 2 === 1 ? <b key={key}>{word}</b> : word;
    })
  );
}

// ---------- Atom parallax ----------
// While the page scrolls, the atom moves up a little faster than the page,
// so it seems to float in front of it. Only on wide screens: on phones the
// atom sits between the text and the bottom row and must not slide over them.
// The position is written straight to the element (no React state), at most
// once per frame.
function useParallax(ref: RefObject<HTMLElement>) {
  useEffect(() => {
    const element = ref.current;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const wide = window.matchMedia("(min-width: 900px)");
    if (!element) return;

    let frame = 0;
    function update() {
      frame = 0;
      if (!element) return;
      if (reduceMotion.matches || !wide.matches) {
        element.style.translate = "";
        return;
      }
      // Stop counting once the hero is gone: 0 to 1 screen of scrolling.
      const scrolled = Math.min(window.scrollY, window.innerHeight);
      element.style.translate = `0 ${scrolled * -0.12}px`;
    }
    function onScroll() {
      if (!frame) frame = requestAnimationFrame(update);
    }

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [ref]);
}

// The hero fills exactly one screen under the navbar.
// Left: headline, then the intro, then the two buttons. Right: the atom.
// Bottom: a thin row with the Tashkent clock and the section links.
// On narrow screens the same parts stack, and the atom takes whatever
// height is left, so everything still fits in one screen.
export default function Hero() {
  const { t } = useLanguage();
  const title = t("home.hero.title");
  const visualRef = useRef<HTMLDivElement>(null);
  useParallax(visualRef);

  return (
    <section className={styles.hero}>
      <div className={styles.grid}>
        <div className={styles.copy} style={headlineMeasures(title)}>
          <div className={styles.titleWrap}>
            {/* key: a new language gives a new headline, so its words rise in again. */}
            <h1 key={title} className={styles.title}>
              {headlineWords(title)}
            </h1>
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

        <div ref={visualRef} className={styles.visual}>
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
                <Link to={link.to} className="grow-line">
                  {t(link.key)}
                </Link>
              </Fragment>
            ))}
          </nav>
        </div>
      </div>
    </section>
  );
}
