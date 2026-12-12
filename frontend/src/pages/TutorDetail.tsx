import { useParams } from "react-router-dom";

import { getTutor } from "../api/client";
import { useApi } from "../api/useApi";
import DataState from "../components/DataState";
import DetailHeader from "../components/detail/DetailHeader";
import DetailPage from "../components/detail/DetailPage";
import DetailSection from "../components/detail/DetailSection";
import SlotPicker from "../components/detail/SlotPicker";
import { Avatar, Badge, buttonClassName } from "../components/ui";
import { useLanguage } from "../context/LanguageContext";
import { countText, formatLanguages, formatPrice, formatRating, subjectName } from "../utils/format";
import { nameTitle } from "../utils/names";
import styles from "./Detail.module.css";

// /tutors/:id: tutor profile and the free time slots that can be booked.
export default function TutorDetail() {
  const { id = "" } = useParams();
  const { language, t } = useLanguage();
  const tutor = useApi(() => getTutor(id), [id]);
  const data = tutor.data;

  return (
    <DetailPage backTo="/tutors" backLabel={t("tutors.backToList")} kind={t("tutors.kind")}>
      <DataState loading={tutor.loading} error={tutor.error} notFound={tutor.notFound} onRetry={tutor.retry}>
        {data && (
          <>
            <DetailHeader
              visual={<Avatar name={data.name} size="portrait" />}
              badges={data.subjects.map((subject) => (
                <Badge key={subject.slug} variant="accent">
                  {subjectName(subject, language)} · {t(`levels.${subject.min_level}`)} – {t(`levels.${subject.max_level}`)}
                </Badge>
              ))}
              title={nameTitle(data.name)}
              actions={
                // A normal link to the slots further down this page.
                <a href="#slots" className={buttonClassName({ size: "lg" })}>
                  {t("booking.chooseTime")}
                </a>
              }
              facts={[
                { label: t("fields.hourlyRate"), value: t("common.pricePerHour", { price: formatPrice(data.hourly_rate, t) }) },
                { label: t("fields.languages"), value: formatLanguages(data.languages, t) },
                { label: t("fields.rating"), value: formatRating(data.rating_avg, data.rating_count, t) },
              ]}
            />

            {data.bio && (
              <DetailSection title={t("booking.about")}>
                <p className={styles.lead}>{data.bio}</p>
              </DetailSection>
            )}

            <DetailSection
              id="slots"
              title={t("booking.freeSlots")}
              note={data.free_slots.length > 0 && countText(t, "booking.slotCount", data.free_slots.length)}
            >
              <SlotPicker slots={data.free_slots} />
            </DetailSection>
          </>
        )}
      </DataState>
    </DetailPage>
  );
}
