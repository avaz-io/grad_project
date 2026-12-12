import { useParams } from "react-router-dom";

import { getCourse } from "../api/client";
import { useApi } from "../api/useApi";
import DataState from "../components/DataState";
import DetailHeader from "../components/detail/DetailHeader";
import DetailPage from "../components/detail/DetailPage";
import DetailSection from "../components/detail/DetailSection";
import LessonList from "../components/detail/LessonList";
import { Badge, Button } from "../components/ui";
import { useLanguage } from "../context/LanguageContext";
import { formatPrice, subjectName } from "../utils/format";
import styles from "./Detail.module.css";

// /courses/:id: course information and its lesson outline (titles only).
export default function CourseDetail() {
  const { id = "" } = useParams();
  const { language, t } = useLanguage();
  const course = useApi(() => getCourse(id), [id]);
  const data = course.data;

  // Total length of the lessons that have one (PDF lessons have no length).
  const totalMinutes = (data?.lessons ?? []).reduce((sum, lesson) => sum + (lesson.duration_minutes ?? 0), 0);
  const lessonCount = data ? t("common.lessons", { count: data.lessons.length }) : "";

  return (
    <DetailPage backTo="/courses" backLabel={t("courses.backToList")} kind={t("courses.kind")}>
      <DataState loading={course.loading} error={course.error} notFound={course.notFound} onRetry={course.retry}>
        {data && (
          <>
            <DetailHeader
              badges={
                <>
                  <Badge variant="accent">{t(`levels.${data.level}`)}</Badge>
                  <Badge>{subjectName(data.subject, language)}</Badge>
                </>
              }
              title={data.title}
              summary={t("common.by", { name: data.educator_name })}
              actions={
                <>
                  <Button size="lg" disabled>
                    {t("courses.enrol")}
                  </Button>
                  <span className={styles.soon}>{t("common.comingSoon")}</span>
                </>
              }
              facts={[
                { label: t("fields.teachingLanguage"), value: t(`languageNames.${data.language}`) },
                { label: t("courses.lessonsTitle"), value: lessonCount },
                ...(totalMinutes > 0
                  ? [{ label: t("fields.duration"), value: t("common.minutes", { count: totalMinutes }) }]
                  : []),
                { label: t("fields.price"), value: formatPrice(data.price, t) },
              ]}
            />

            {data.description && (
              <DetailSection title={t("courses.about")}>
                <p className={styles.lead}>{data.description}</p>
              </DetailSection>
            )}

            <DetailSection
              title={t("courses.lessonsTitle")}
              note={totalMinutes > 0 ? `${lessonCount} · ${t("common.minutes", { count: totalMinutes })}` : lessonCount}
            >
              <LessonList lessons={data.lessons} />
            </DetailSection>
          </>
        )}
      </DataState>
    </DetailPage>
  );
}
