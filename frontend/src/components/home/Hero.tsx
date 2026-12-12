import { Fragment } from "react";
import { Link } from "react-router-dom";

import type { Course, Lecture, Mentor, Tutor } from "../../api/types";
import { useLanguage } from "../../context/LanguageContext";
import { formatPrice, subjectName } from "../../utils/format";
import { withBold } from "../../utils/richText";
import { Avatar, Badge, buttonClassName } from "../ui";
import styles from "./Hero.module.css";
import HeroVisual from "./HeroVisual";
import LiveClock from "./LiveClock";
import PeopleCarousel from "./PeopleCarousel";

const SECTION_LINKS = [
  { to: "/courses", key: "nav.courses" },
  { to: "/tutors", key: "nav.tutors" },
  { to: "/mentors", key: "nav.mentors" },
  { to: "/lectures", key: "nav.lectures" },
];

type HeroProps = {
  // null while the data is still loading (or failed): the parts that need it wait.
  tutors: Tutor[] | null;
  mentors: Mentor[] | null;
  courses: Course[] | null;
  lectures: Lecture[] | null;
};

// ---------- The small cards floating around the hero image ----------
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

function newestCourse(courses: Course[]): Course | undefined {
  return [...courses].sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))[0];
}

function FloatingCards({ tutors, courses, lectures }: Omit<HeroProps, "mentors">) {
  const { language, t } = useLanguage();
  const tutor = tutors && bestTutor(tutors);
  const lecture = lectures && featuredLecture(lectures);
  const course = courses && newestCourse(courses);

  return (
    <>
      {tutor && (
        <Link to={`/tutors/${tutor.id}`} className={`${styles.float} ${styles.floatOne}`}>
          <Avatar name={tutor.name} size="sm" />
          <span className={styles.floatText}>
            <strong>{tutor.name}</strong>
            <span>
              {tutor.subjects.length > 0
                ? t("home.hero.floatTutor", { subject: subjectName(tutor.subjects[0], language) })
                : t("home.hero.tutor")}{" "}
              ·{" "}
              {t("common.pricePerHour", { price: formatPrice(tutor.hourly_rate, t) })}
            </span>
          </span>
        </Link>
      )}
      {lecture && (
        <Link to={`/lectures/${lecture.id}`} className={`${styles.float} ${styles.floatTwo}`}>
          <span className={styles.floatText}>
            <Badge variant="solid">{t("home.hero.floatLecture")}</Badge>
            <strong>{lecture.title}</strong>
            <span>{lecture.speaker_name}</span>
          </span>
        </Link>
      )}
      {course && (
        <Link to={`/courses/${course.id}`} className={`${styles.float} ${styles.floatThree}`}>
          <span className={styles.floatText}>
            <span className={styles.floatLabel}>{t("home.hero.floatCourse")}</span>
            <strong>{course.title}</strong>
            <span className="tabular">
              {t(`levels.${course.level}`)} · {formatPrice(course.price, t)}
            </span>
          </span>
        </Link>
      )}
    </>
  );
}

// ---------- The hero ----------
// Desktop: intro and buttons top-left, big headline bottom-left, image in the
// centre, tutors and mentors on the right, and a thin bottom row with the
// Tashkent clock and the section links. Phones: the same parts stacked.
export default function Hero({ tutors, mentors, courses, lectures }: HeroProps) {
  const { t } = useLanguage();

  return (
    <section className={styles.hero}>
      <div className={styles.grid}>
        {/* The h1 comes first in the page so screen readers start with it;
            CSS grid places it at the bottom-left on large screens. */}
        <h1 className={styles.title}>{withBold(t("home.hero.title"))}</h1>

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
          <HeroVisual />
          <FloatingCards tutors={tutors} courses={courses} lectures={lectures} />
        </div>

        <div className={styles.aside}>
          <p className={styles.asideTitle}>{t("home.hero.asideTitle")}</p>
          {tutors && mentors && <PeopleCarousel tutors={tutors} mentors={mentors} />}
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
