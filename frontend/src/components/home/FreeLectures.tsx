import { Link } from "react-router-dom";

import type { Lecture } from "../../api/types";
import { useLanguage } from "../../context/LanguageContext";
import { formatDateTime, subjectName } from "../../utils/format";
import { withBold } from "../../utils/richText";
import DataState from "../DataState";
import { Badge, buttonClassName, Reveal, Section } from "../ui";
import styles from "./FreeLectures.module.css";

const SHOWN_COUNT = 4;

// True only while a live lecture is actually running, so the pulsing
// "Live now" dot never shows on a lecture that has ended.
function isLiveNow(lecture: Lecture): boolean {
  if (lecture.lecture_type !== "live" || !lecture.starts_at) return false;
  const start = Date.parse(lecture.starts_at);
  const end = start + (lecture.duration_minutes ?? 60) * 60_000;
  return Date.now() >= start && Date.now() < end;
}

type FreeLecturesProps = {
  lectures: Lecture[] | null;
  loading: boolean;
  error: boolean;
  onRetry: () => void;
};

// Free lectures as a list of rows: type and date on the left, title in the
// middle, speaker on the right. Rows slide in from the right.
export default function FreeLectures({ lectures, loading, error, onRetry }: FreeLecturesProps) {
  const { language, t } = useLanguage();
  const shown = (lectures ?? []).slice(0, SHOWN_COUNT);

  return (
    <Section
      cornerLeft={t("home.lectures.corner")}
      cornerRight={t("home.lectures.cornerRight")}
      title={withBold(t("home.lectures.title"))}
      intro={t("home.lectures.intro")}
    >
      <DataState loading={loading} error={error} empty={shown.length === 0} onRetry={onRetry}>
        <ul className={styles.list}>
          {shown.map((lecture, index) => (
            <li key={lecture.id}>
              <Reveal index={index} from="right">
                <Link to={`/lectures/${lecture.id}`} className={styles.row}>
                  <span className={styles.when}>
                    {isLiveNow(lecture) ? (
                      <Badge variant="solid" live>
                        {t("home.lectures.liveNow")}
                      </Badge>
                    ) : (
                      <Badge variant={lecture.lecture_type === "live" ? "accent" : "outline"}>
                        {t(`lectures.${lecture.lecture_type}`)}
                      </Badge>
                    )}
                    <span className="tabular">
                      {lecture.lecture_type === "live" && lecture.starts_at
                        ? formatDateTime(lecture.starts_at, language)
                        : lecture.duration_minutes !== null && t("common.minutes", { count: lecture.duration_minutes })}
                    </span>
                  </span>
                  <span className={styles.title}>{lecture.title}</span>
                  <span className={styles.speaker}>
                    {lecture.speaker_name}
                    <span>{subjectName(lecture.subject, language)}</span>
                  </span>
                </Link>
              </Reveal>
            </li>
          ))}
        </ul>
      </DataState>

      <div className={styles.more}>
        <Link to="/lectures" className={buttonClassName({ variant: "outline" })}>
          {t("home.lectures.all")}
        </Link>
      </div>
    </Section>
  );
}
