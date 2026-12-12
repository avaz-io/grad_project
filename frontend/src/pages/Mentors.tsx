import { getMentors } from "../api/client";
import { useApi } from "../api/useApi";
import DataState from "../components/DataState";
import PersonCard from "../components/PersonCard";
import { Reveal, Section } from "../components/ui";
import { useLanguage } from "../context/LanguageContext";
import { countText, formatRating, formatSessionPrice } from "../utils/format";
import { withBold } from "../utils/richText";
import page from "./Page.module.css";

export default function Mentors() {
  const { t } = useLanguage();
  const mentors = useApi(getMentors);

  return (
    <Section
      first
      titleAs="h1"
      cornerLeft={t("mentors.corner")}
      cornerRight={mentors.data && countText(t, "mentors.count", mentors.data.length)}
      title={withBold(t("mentors.title"))}
      intro={t("mentors.subtitle")}
    >
      <DataState
        loading={mentors.loading}
        error={mentors.error}
        empty={mentors.data?.length === 0}
        onRetry={mentors.retry}
      >
        <ul className={page.grid}>
          {mentors.data?.map((mentor, index) => (
            <li key={mentor.id}>
              <Reveal index={index % 3} from="side" className={page.fill}>
                <PersonCard
                  to={`/mentors/${mentor.id}`}
                  name={mentor.name}
                  topics={mentor.topics}
                  languages={mentor.languages}
                  price={formatSessionPrice(mentor.default_price, t)}
                  rating={formatRating(mentor.rating_avg, mentor.rating_count, t)}
                />
              </Reveal>
            </li>
          ))}
        </ul>
      </DataState>
    </Section>
  );
}
