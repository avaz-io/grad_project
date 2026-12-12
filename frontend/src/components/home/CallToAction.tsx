import { Link } from "react-router-dom";

import { useLanguage } from "../../context/LanguageContext";
import { withBold } from "../../utils/richText";
import { buttonClassName, Reveal, Section } from "../ui";
import styles from "./CallToAction.module.css";

// The last push before the footer: a glowing ember panel asking the visitor
// to create an account, with a free lecture as the no-commitment option.
export default function CallToAction() {
  const { t } = useLanguage();

  return (
    <Section divider="none">
      <Reveal from="up">
        <div className={styles.panel}>
          <span className={styles.corner}>{t("home.cta.corner")}</span>
          <h2 className={styles.title}>{withBold(t("home.cta.title"))}</h2>
          <p className={styles.text}>{t("home.cta.text")}</p>
          <div className={styles.actions}>
            <Link to="/register" className={buttonClassName({ variant: "primary", size: "lg" })}>
              {t("home.cta.register")}
            </Link>
            <Link to="/lectures" className={buttonClassName({ variant: "outline", size: "lg" })}>
              {t("home.cta.lectures")}
            </Link>
          </div>
        </div>
      </Reveal>
    </Section>
  );
}
