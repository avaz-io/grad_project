import { getLectures } from "../api/client";
import { useApi } from "../api/useApi";
import DataState from "../components/DataState";
import LectureCard from "../components/LectureCard";
import { Reveal, Section } from "../components/ui";
import { useLanguage } from "../context/LanguageContext";
import { countText } from "../utils/format";
import { withBold } from "../utils/richText";
import page from "./Page.module.css";

export default function Lectures() {
  const { t } = useLanguage();
  const lectures = useApi(getLectures);

  return (
    <Section
      first
      titleAs="h1"
      cornerLeft={t("lectures.corner")}
      cornerRight={lectures.data && countText(t, "lectures.count", lectures.data.length)}
      title={withBold(t("lectures.title"))}
      intro={t("lectures.subtitle")}
    >
      <DataState
        loading={lectures.loading}
        error={lectures.error}
        empty={lectures.data?.length === 0}
        onRetry={lectures.retry}
      >
        <ul className={page.grid}>
          {lectures.data?.map((lecture, index) => (
            <li key={lecture.id}>
              <Reveal index={index % 3} className={page.fill}>
                <LectureCard lecture={lecture} />
              </Reveal>
            </li>
          ))}
        </ul>
      </DataState>
    </Section>
  );
}
