import { useState } from "react";

import { getCourses, getSubjects } from "../api/client";
import { LEVELS } from "../api/types";
import { useApi } from "../api/useApi";
import CourseCard from "../components/CourseCard";
import DataState from "../components/DataState";
import { Button, Reveal, Section, Select } from "../components/ui";
import { useLanguage } from "../context/LanguageContext";
import { countText, subjectName } from "../utils/format";
import { withBold } from "../utils/richText";
import page from "./Page.module.css";

export default function Courses() {
  const { language, t } = useLanguage();
  const [subject, setSubject] = useState(""); // "" = all subjects
  const [level, setLevel] = useState(""); // "" = all levels
  const filtered = subject !== "" || level !== "";

  // Subjects fill the filter drop-down. Courses load again when a filter changes.
  const subjects = useApi(getSubjects);
  const courses = useApi(() => getCourses({ subject, level }), [subject, level]);

  function clearFilters() {
    setSubject("");
    setLevel("");
  }

  return (
    <Section
      first
      titleAs="h1"
      cornerLeft={t("courses.corner")}
      cornerRight={courses.data && countText(t, "courses.count", courses.data.length)}
      title={withBold(t("courses.title"))}
      intro={t("courses.subtitle")}
    >
      <div className={page.toolbar} role="group" aria-label={t("courses.filtersLabel")}>
        <Select
          className={page.filter}
          label={t("fields.subject")}
          placeholder={t("courses.allSubjects")}
          options={(subjects.data ?? []).map((item) => ({ value: item.slug, label: subjectName(item, language) }))}
          value={subject}
          onChange={(event) => setSubject(event.target.value)}
        />
        <Select
          className={page.filter}
          label={t("fields.level")}
          placeholder={t("courses.allLevels")}
          options={LEVELS.map((value) => ({ value, label: t(`levels.${value}`) }))}
          value={level}
          onChange={(event) => setLevel(event.target.value)}
        />
        {filtered && (
          <Button variant="ghost" onClick={clearFilters}>
            {t("courses.clearFilters")}
          </Button>
        )}
      </div>

      {/* After the first load, the old cards stay on screen (faded) while
          the results for a new filter load, so the page does not jump. */}
      <DataState
        loading={courses.loading && !courses.data}
        error={courses.error}
        empty={courses.data?.length === 0}
        emptyContent={
          filtered && (
            <div className={page.empty}>
              <p>{t("courses.noMatch")}</p>
              <Button variant="outline" size="sm" onClick={clearFilters}>
                {t("courses.clearFilters")}
              </Button>
            </div>
          )
        }
        onRetry={courses.retry}
      >
        <ul className={page.grid} aria-busy={courses.loading}>
          {courses.data?.map((course, index) => (
            <li key={course.id}>
              {/* index % 3: the cards of each row of three follow each other */}
              <Reveal index={index % 3} from="side" className={page.fill}>
                <CourseCard course={course} />
              </Reveal>
            </li>
          ))}
        </ul>
      </DataState>
    </Section>
  );
}
