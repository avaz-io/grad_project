import type { LessonOutline } from "../../api/types";
import { useLanguage } from "../../context/LanguageContext";
import { Badge } from "../ui";
import styles from "./LessonList.module.css";

// A course's lesson outline: a numbered list of titles with the lesson type,
// its length and a "Free preview" label. The numbers matter here: lessons are
// taken in this order. The <ol> already tells screen readers the number,
// so the big printed number is hidden from them.
export default function LessonList({ lessons }: { lessons: LessonOutline[] }) {
  const { t } = useLanguage();

  if (lessons.length === 0) {
    return <p className={styles.empty}>{t("courses.noLessons")}</p>;
  }

  return (
    <ol className={styles.list}>
      {lessons.map((lesson, index) => (
        <li key={lesson.id} className={styles.lesson}>
          <span className={`${styles.number} tabular`} aria-hidden="true">
            {String(index + 1).padStart(2, "0")}
          </span>
          <span className={styles.title}>{lesson.title}</span>
          <span className={styles.meta}>
            <span className="tabular">
              {t(`courses.lessonTypes.${lesson.lesson_type}`)}
              {lesson.duration_minutes !== null && ` · ${t("common.minutes", { count: lesson.duration_minutes })}`}
            </span>
            {lesson.is_free_preview && <Badge>{t("courses.freePreview")}</Badge>}
          </span>
        </li>
      ))}
    </ol>
  );
}
