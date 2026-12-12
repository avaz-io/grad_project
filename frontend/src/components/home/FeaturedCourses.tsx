import { Link } from "react-router-dom";

import type { Course } from "../../api/types";
import { useLanguage } from "../../context/LanguageContext";
import { withBold } from "../../utils/richText";
import CourseCard from "../CourseCard";
import DataState from "../DataState";
import { buttonClassName, Reveal, Section } from "../ui";
import type { RevealFrom } from "../ui/Reveal";
import styles from "./FeaturedCourses.module.css";

const FEATURED_COUNT = 3;

// Left card from the left, middle card from below, right card from the right:
// the row looks like it assembles itself.
const DIRECTIONS: RevealFrom[] = ["left", "up", "right"];

type FeaturedCoursesProps = {
  courses: Course[] | null;
  loading: boolean;
  error: boolean;
  onRetry: () => void;
};

export default function FeaturedCourses({ courses, loading, error, onRetry }: FeaturedCoursesProps) {
  const { t } = useLanguage();
  const featured = (courses ?? []).slice(0, FEATURED_COUNT);

  return (
    <Section
      cornerLeft={t("home.courses.corner")}
      cornerRight={courses ? t("home.courses.count", { count: courses.length }) : undefined}
      title={withBold(t("home.courses.title"))}
    >
      <DataState loading={loading} error={error} empty={featured.length === 0} onRetry={onRetry}>
        <div className={styles.grid}>
          {featured.map((course, index) => (
            <Reveal key={course.id} index={index} from={DIRECTIONS[index % DIRECTIONS.length]}>
              <CourseCard course={course} titleAs="h3" />
            </Reveal>
          ))}
        </div>
      </DataState>

      <div className={styles.more}>
        <Link to="/courses" className={buttonClassName({ variant: "ghost" })}>
          {t("home.courses.all")} →
        </Link>
      </div>
    </Section>
  );
}
