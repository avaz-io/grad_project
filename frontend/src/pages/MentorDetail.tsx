import { useParams } from "react-router-dom";

import { getMentor } from "../api/client";
import { useApi } from "../api/useApi";
import DataState from "../components/DataState";
import DetailHeader from "../components/detail/DetailHeader";
import DetailPage from "../components/detail/DetailPage";
import DetailSection from "../components/detail/DetailSection";
import SlotPicker from "../components/detail/SlotPicker";
import { Avatar, buttonClassName } from "../components/ui";
import { useLanguage } from "../context/LanguageContext";
import { countText, formatLanguages, formatRating, formatSessionPrice } from "../utils/format";
import { nameTitle } from "../utils/names";
import styles from "./Detail.module.css";

// /mentors/:id: mentor profile and the free time slots that can be booked.
export default function MentorDetail() {
  const { id = "" } = useParams();
  const { t } = useLanguage();
  const mentor = useApi(() => getMentor(id), [id]);
  const data = mentor.data;

  return (
    <DetailPage backTo="/mentors" backLabel={t("mentors.backToList")} kind={t("mentors.kind")}>
      <DataState loading={mentor.loading} error={mentor.error} notFound={mentor.notFound} onRetry={mentor.retry}>
        {data && (
          <>
            <DetailHeader
              visual={<Avatar name={data.name} size="portrait" />}
              title={nameTitle(data.name)}
              summary={data.topics}
              actions={
                // A normal link to the slots further down this page.
                <a href="#slots" className={buttonClassName({ size: "lg" })}>
                  {t("booking.chooseTime")}
                </a>
              }
              facts={[
                { label: t("fields.sessionPrice"), value: formatSessionPrice(data.default_price, t) },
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
