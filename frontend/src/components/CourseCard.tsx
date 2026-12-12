import type { Course } from "../api/types";
import { useLanguage } from "../context/LanguageContext";
import { formatPrice, subjectName } from "../utils/format";
import styles from "./ListCard.module.css";
import { Badge, Card } from "./ui";

type CourseCardProps = {
  course: Course;
  titleAs?: "h2" | "h3"; // h2 on the courses page, h3 inside a home page section
};

// One course: level and subject, the title, who teaches it, then price and
// teaching language. Used on the courses page and on the home page.
export default function CourseCard({ course, titleAs: Title = "h2" }: CourseCardProps) {
  const { language, t } = useLanguage();

  return (
    <Card to={`/courses/${course.id}`}>
      <div className={styles.badges}>
        <Badge variant="accent">{t(`levels.${course.level}`)}</Badge>
        <Badge>{subjectName(course.subject, language)}</Badge>
      </div>
      <Title className={styles.title}>{course.title}</Title>
      <p className={styles.meta}>
        {course.educator_name} · {t("common.lessons", { count: course.lesson_count })}
      </p>
      <p className={styles.footer}>
        <span className={`${styles.price} tabular`}>{formatPrice(course.price, t)}</span>
        <span className={styles.label}>{t(`languageNames.${course.language}`)}</span>
      </p>
    </Card>
  );
}
