import { getTutors } from "../api/client";
import { useApi } from "../api/useApi";
import DataState from "../components/DataState";
import PersonCard from "../components/PersonCard";
import { Reveal, Section } from "../components/ui";
import { useLanguage } from "../context/LanguageContext";
import { countText, formatPrice, formatRating } from "../utils/format";
import { withBold } from "../utils/richText";
import page from "./Page.module.css";

export default function Tutors() {
  const { t } = useLanguage();
  const tutors = useApi(getTutors);

  return (
    <Section
      first
      titleAs="h1"
      cornerLeft={t("tutors.corner")}
      cornerRight={tutors.data && countText(t, "tutors.count", tutors.data.length)}
      title={withBold(t("tutors.title"))}
      intro={t("tutors.subtitle")}
    >
      <DataState
        loading={tutors.loading}
        error={tutors.error}
        empty={tutors.data?.length === 0}
        onRetry={tutors.retry}
      >
        <ul className={page.grid}>
          {tutors.data?.map((tutor, index) => (
            <li key={tutor.id}>
              <Reveal index={index % 3} from="side" className={page.fill}>
                <PersonCard
                  to={`/tutors/${tutor.id}`}
                  name={tutor.name}
                  subjects={tutor.subjects}
                  languages={tutor.languages}
                  price={t("common.pricePerHour", { price: formatPrice(tutor.hourly_rate, t) })}
                  rating={formatRating(tutor.rating_avg, tutor.rating_count, t)}
                />
              </Reveal>
            </li>
          ))}
        </ul>
      </DataState>
    </Section>
  );
}
