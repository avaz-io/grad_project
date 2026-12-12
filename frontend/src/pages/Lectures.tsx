import { useState } from "react";

import { getLectures } from "../api/client";
import type { Lecture } from "../api/types";
import { useApi } from "../api/useApi";
import DataState from "../components/DataState";
import LectureCard from "../components/LectureCard";
import { FilterTabs, Reveal, Section } from "../components/ui";
import { useLanguage } from "../context/LanguageContext";
import { countText } from "../utils/format";
import { withBold } from "../utils/richText";
import page from "./Page.module.css";

type Show = "all" | Lecture["lecture_type"];

export default function Lectures() {
  const { t } = useLanguage();
  const lectures = useApi(getLectures);
  const [show, setShow] = useState<Show>("all");

  // The list is short, so the tabs filter it here instead of asking the API again.
  const shown = lectures.data?.filter((lecture) => show === "all" || lecture.lecture_type === show);

  return (
    <Section
      first
      titleAs="h1"
      cornerLeft={t("lectures.corner")}
      cornerRight={shown && countText(t, "lectures.count", shown.length)}
      title={withBold(t("lectures.title"))}
      intro={t("lectures.subtitle")}
    >
      <div className={page.tabsBar}>
        <FilterTabs
          label={t("lectures.show")}
          options={[
            { value: "all", label: t("lectures.all") },
            { value: "recorded", label: t("lectures.recorded") },
            { value: "live", label: t("lectures.live") },
          ]}
          value={show}
          onChange={setShow}
        />
      </div>

      <DataState
        loading={lectures.loading}
        error={lectures.error}
        empty={shown?.length === 0}
        emptyContent={show !== "all" && <p className={page.empty}>{t("lectures.noneOfKind")}</p>}
        onRetry={lectures.retry}
      >
        {/* key: a new choice gives a new list, so its cards slide in again. */}
        <ul key={show} className={page.grid}>
          {shown?.map((lecture, index) => (
            <li key={lecture.id}>
              <Reveal index={index % 3} from="side" className={page.fill}>
                <LectureCard lecture={lecture} />
              </Reveal>
            </li>
          ))}
        </ul>
      </DataState>
    </Section>
  );
}
