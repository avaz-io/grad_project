import { useLanguage } from "../../context/LanguageContext";
import { withBold } from "../../utils/richText";
import { Reveal, Section } from "../ui";
import styles from "./Steps.module.css";

const STEPS = ["one", "two", "three"];

// "How it works": three steps side by side. The numbers are real content here,
// because the order matters: you take the test before you get matched.
export default function Steps() {
  const { t } = useLanguage();

  return (
    <Section
      cornerLeft={t("home.steps.corner")}
      cornerRight={t("home.steps.cornerRight")}
      title={withBold(t("home.steps.title"))}
    >
      <ol className={styles.steps}>
        {STEPS.map((step, index) => (
          <li key={step} className={styles.step}>
            <Reveal index={index} from="pop">
              <span className={styles.number} aria-hidden="true">
                {index + 1}
              </span>
              <h3 className={styles.title}>{t(`home.steps.${step}.title`)}</h3>
              <p className={styles.text}>{t(`home.steps.${step}.text`)}</p>
            </Reveal>
          </li>
        ))}
      </ol>
    </Section>
  );
}
