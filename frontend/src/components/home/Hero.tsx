import { Fragment } from "react";
import type { CSSProperties } from "react";
import { Link } from "react-router-dom";

import type { Lecture, Tutor } from "../../api/types";
import { useLanguage } from "../../context/LanguageContext";
import { formatPrice, subjectName } from "../../utils/format";
import { withBold } from "../../utils/richText";
import { Avatar, Badge, buttonClassName } from "../ui";
import Atom from "./Atom";
import styles from "./Hero.module.css";
import LiveClock from "./LiveClock";

const SECTION_LINKS = [
  { to: "/courses", key: "nav.courses" },
  { to: "/tutors", key: "nav.tutors" },
  { to: "/mentors", key: "nav.mentors" },
  { to: "/lectures", key: "nav.lectures" },
];

type HeroProps = {
  // null while the data is still loading (or failed): the cards wait for it.
  tutors: Tutor[] | null;
  lectures: Lecture[] | null;
};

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

// ---------- The two small cards floating beside the atom ----------
// They show real items from the catalogue, never made-up activity.

function bestTutor(tutors: Tutor[]): Tutor | undefined {
  return [...tutors].sort(
    (a, b) => Number(b.rating_avg) - Number(a.rating_avg) || b.rating_count - a.rating_count
  )[0];
}

// An upcoming live lecture is the most interesting; otherwise any recorded one.
function featuredLecture(lectures: Lecture[]): Lecture | undefined {
  const now = Date.now();
  const upcoming = lectures.find((l) => l.lecture_type === "live" && l.starts_at && Date.parse(l.starts_at) > now);
  return upcoming ?? lectures.find((l) => l.lecture_type === "recorded") ?? lectures[0];
}

function FloatingCards({ tutors, lectures }: HeroProps) {
  const { language, t } = useLanguage();
  const tutor = tutors && bestTutor(tutors);
  const lecture = lectures && featuredLecture(lectures);

  return (
    <>
      {tutor && (
        <Link to={`/tutors/${tutor.id}`} className={`${styles.float} ${styles.floatTop}`}>
          <Avatar name={tutor.name} size="sm" />
          <span className={styles.floatText}>
            <strong>{tutor.name}</strong>
            <span>
              {tutor.subjects.length > 0
                ? t("home.hero.floatTutor", { subject: subjectName(tutor.subjects[0], language) })
                : t("home.people.tutor")}{" "}
              · {t("common.pricePerHour", { price: formatPrice(tutor.hourly_rate, t) })}
            </span>
          </span>
        </Link>
      )}
      {lecture && (
        <Link to={`/lectures/${lecture.id}`} className={`${styles.float} ${styles.floatBottom}`}>
          <span className={styles.floatText}>
            <Badge variant="solid">{t("home.hero.floatLecture")}</Badge>
            <strong>{lecture.title}</strong>
            <span>{lecture.speaker_name}</span>
          </span>
        </Link>
      )}
    </>
  );
}

// ---------- The hero ----------
// Large screens: intro and buttons top-left, the big headline bottom-left,
// the atom centre-right, and a thin bottom row with the Tashkent clock and
// the section links. Small screens: the same parts stacked.
export default function Hero({ tutors, lectures }: HeroProps) {
  const { t } = useLanguage();
  const title = t("home.hero.title");

  return (
    <section className={styles.hero}>
      <div className={styles.grid}>
        {/* The h1 comes first in the page so screen readers start with it;
            CSS grid places it at the bottom-left on large screens. */}
        <div className={styles.titleWrap} style={headlineMeasures(title)}>
          <h1 className={styles.title}>{withBold(title)}</h1>
        </div>

        <div className={styles.intro}>
          <p>{t("home.hero.intro")}</p>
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
          <FloatingCards tutors={tutors} lectures={lectures} />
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
