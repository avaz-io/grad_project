import type { Lecture } from "../api/types";
import { useLanguage } from "../context/LanguageContext";
import { formatDateTime, subjectName } from "../utils/format";
import LectureBadge from "./LectureBadge";
import styles from "./ListCard.module.css";
import { Badge, Card } from "./ui";

// One free lecture: its status and subject, the title and speaker,
// then when it is (or "Watch any time") and its language.
export default function LectureCard({ lecture }: { lecture: Lecture }) {
  const { language, t } = useLanguage();

  const when =
    lecture.lecture_type === "live" && lecture.starts_at
      ? formatDateTime(lecture.starts_at, language)
      : t("lectures.anyTime");

  return (
    <Card to={`/lectures/${lecture.id}`}>
      <div className={styles.badges}>
        <LectureBadge lecture={lecture} />
        <Badge>{subjectName(lecture.subject, language)}</Badge>
      </div>
      <h2 className={styles.title}>{lecture.title}</h2>
      <p className={styles.meta}>{lecture.speaker_name && t("lectures.by", { name: lecture.speaker_name })}</p>
      <p className={styles.footer}>
        <span className="tabular">
          {when}
          {lecture.duration_minutes !== null && ` · ${t("common.minutes", { count: lecture.duration_minutes })}`}
        </span>
        <span className={styles.label}>{t(`languageNames.${lecture.language}`)}</span>
      </p>
    </Card>
  );
}
