import { Link } from "react-router-dom";

import { useLanguage } from "../../context/LanguageContext";
import { withBold } from "../../utils/richText";
import { Reveal, Section } from "../ui";
import styles from "./FeatureList.module.css";

// The four parts of Mentoria. Texts are in home.features.<id> in the translation files.
const FEATURES = [
  { id: "courses", to: "/courses", name: "nav.courses" },
  { id: "tutors", to: "/tutors", name: "nav.tutors" },
  { id: "mentors", to: "/mentors", name: "nav.mentors" },
  { id: "lectures", to: "/lectures", name: "nav.lectures" },
];

// "What you can do": one wide row per part, split by thin lines, like the
// contents page of a magazine. The rows slide in from the left one by one.
export default function FeatureList() {
  const { t } = useLanguage();

  return (
    <Section
      cornerLeft={t("home.features.corner")}
      cornerRight={t("home.features.cornerRight")}
      title={withBold(t("home.features.title"))}
    >
      <ul className={styles.list}>
        {FEATURES.map((feature, index) => (
          <li key={feature.id}>
            <Reveal index={index} from="side">
              <Link to={feature.to} className={styles.row}>
                <span className={styles.name}>{t(feature.name)}</span>
                <span className={styles.text}>{t(`home.features.${feature.id}.text`)}</span>
                <span className={styles.meta}>{t(`home.features.${feature.id}.meta`)}</span>
                <span className={styles.arrow} aria-hidden="true">
                  <svg viewBox="0 0 24 24" width="22" height="22" fill="none">
                    <path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
              </Link>
            </Reveal>
          </li>
        ))}
      </ul>
    </Section>
  );
}
