import { useLanguage } from "../../context/LanguageContext";
import { withBold } from "../../utils/richText";
import { Reveal, Section } from "../ui";
import styles from "./Stats.module.css";

type StatsProps = {
  // Real counts from the API lists; null while loading or if the list failed.
  tutors: number | null;
  mentors: number | null;
  courses: number | null;
  lectures: number | null;
};

// "Mentoria in numbers". Every number comes from the live catalogue, so the
// page never shows a figure the platform cannot back up.
export default function Stats(counts: StatsProps) {
  const { t } = useLanguage();
  const items = [
    { key: "tutors", value: counts.tutors },
    { key: "mentors", value: counts.mentors },
    { key: "courses", value: counts.courses },
    { key: "lectures", value: counts.lectures },
  ];

  return (
    <Section
      cornerLeft={t("home.stats.corner")}
      cornerRight={t("home.stats.cornerRight")}
      title={withBold(t("home.stats.title"))}
    >
      <dl className={styles.stats}>
        {items.map((item, index) => (
          <Reveal key={item.key} index={index} from="up" className={styles.stat}>
            {/* <dt> is the label, <dd> the number; CSS shows the number first. */}
            <dt className={styles.label}>{t(`home.stats.${item.key}`)}</dt>
            <dd className={`${styles.value} tabular`}>{item.value ?? "—"}</dd>
          </Reveal>
        ))}
      </dl>
    </Section>
  );
}
