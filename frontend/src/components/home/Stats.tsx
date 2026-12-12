import { useEffect, useState } from "react";

import { useLanguage } from "../../context/LanguageContext";
import { withBold } from "../../utils/richText";
import { Reveal, Section, useInView } from "../ui";
import styles from "./Stats.module.css";

const COUNT_DURATION = 600; // ms from 0 to the real number

// A number that counts up from 0 when it scrolls into view, quickly at
// first and slowing down at the end. Screen readers get the real number
// straight away (the counting digits are hidden from them).
function CountUp({ value }: { value: number }) {
  const { ref, inView } = useInView<HTMLSpanElement>(0.5);
  const [shown, setShown] = useState(0);

  useEffect(() => {
    if (!inView) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setShown(value);
      return;
    }

    let frame = 0;
    const start = performance.now();
    function tick(now: number) {
      const progress = Math.min((now - start) / COUNT_DURATION, 1); // 0 to 1
      const eased = 1 - (1 - progress) ** 4; // quart out: fast start, soft landing
      setShown(Math.round(eased * value));
      if (progress < 1) frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [inView, value]);

  return (
    <>
      <span ref={ref} aria-hidden="true">
        {shown}
      </span>
      <span className="visually-hidden">{value}</span>
    </>
  );
}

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
          <Reveal key={item.key} index={index} from="pop" className={styles.stat}>
            {/* <dt> is the label, <dd> the number; CSS shows the number first. */}
            <dt className={styles.label}>{t(`home.stats.${item.key}`)}</dt>
            <dd className={`${styles.value} tabular`}>{item.value === null ? "—" : <CountUp value={item.value} />}</dd>
          </Reveal>
        ))}
      </dl>
    </Section>
  );
}
