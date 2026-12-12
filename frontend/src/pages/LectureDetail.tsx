import { useParams } from "react-router-dom";

import { getLecture } from "../api/client";
import type { Lecture } from "../api/types";
import { useApi } from "../api/useApi";
import DataState from "../components/DataState";
import DetailHeader, { type Fact } from "../components/detail/DetailHeader";
import DetailPage from "../components/detail/DetailPage";
import DetailSection from "../components/detail/DetailSection";
import LectureBadge from "../components/LectureBadge";
import { Badge, Button } from "../components/ui";
import { useLanguage } from "../context/LanguageContext";
import { formatDateTime, subjectName } from "../utils/format";
import { lectureStatus } from "../utils/lectures";
import styles from "./Detail.module.css";

// /lectures/:id: a free lecture. Live lectures also show their start time,
// and the ones still to come get a (not yet working) register button.
export default function LectureDetail() {
  const { id = "" } = useParams();
  const { language, t } = useLanguage();
  const lecture = useApi(() => getLecture(id), [id]);
  const data = lecture.data;

  // Start time and length are only shown when the lecture has them.
  function facts(item: Lecture): Fact[] {
    const result: Fact[] = [];
    if (item.starts_at) {
      result.push({ label: t("fields.startsAt"), value: formatDateTime(item.starts_at, language) });
    }
    if (item.duration_minutes) {
      result.push({ label: t("fields.duration"), value: t("common.minutes", { count: item.duration_minutes }) });
    }
    result.push(
      { label: t("fields.language"), value: t(`languageNames.${item.language}`) },
      { label: t("fields.price"), value: t("common.free") }
    );
    return result;
  }

  const upcoming = data !== null && lectureStatus(data) === "upcoming";

  return (
    <DetailPage backTo="/lectures" backLabel={t("lectures.backToList")} kind={t("lectures.kind")}>
      <DataState loading={lecture.loading} error={lecture.error} notFound={lecture.notFound} onRetry={lecture.retry}>
        {data && (
          <>
            <DetailHeader
              badges={
                <>
                  <LectureBadge lecture={data} />
                  <Badge>{subjectName(data.subject, language)}</Badge>
                </>
              }
              title={data.title}
              summary={data.speaker_name && t("lectures.by", { name: data.speaker_name })}
              actions={
                upcoming && (
                  <>
                    <Button size="lg" disabled>
                      {t("lectures.register")}
                    </Button>
                    <span className={styles.soon}>{t("common.comingSoon")}</span>
                  </>
                )
              }
              facts={facts(data)}
            />

            {data.description && (
              <DetailSection title={t("lectures.about")}>
                <p className={styles.lead}>{data.description}</p>
              </DetailSection>
            )}
          </>
        )}
      </DataState>
    </DetailPage>
  );
}
