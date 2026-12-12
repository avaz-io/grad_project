import { useLanguage } from "../../context/LanguageContext";
import { withBold } from "../../utils/richText";
import { Card, Reveal, Section } from "../ui";
import type { RevealFrom } from "../ui/Reveal";
import styles from "./Reviews.module.css";

// SAMPLE CONTENT. The backend has no reviews endpoint yet (reviews arrive in
// Iteration 3), so these three quotes are examples written for the design.
// The corner label says "Sample reviews" on the page so nobody mistakes them
// for real ones. Replace them with real reviews from the API when it exists.
const REVIEWS = ["r1", "r2", "r3"];
const DIRECTIONS: RevealFrom[] = ["left", "up", "right"];

export default function Reviews() {
  const { t } = useLanguage();

  return (
    <Section
      cornerLeft={t("home.reviews.corner")}
      cornerRight={t("home.reviews.cornerRight")}
      title={withBold(t("home.reviews.title"))}
    >
      <div className={styles.grid}>
        {REVIEWS.map((id, index) => (
          <Reveal key={id} index={index} from={DIRECTIONS[index]}>
            <Card>
              <figure className={styles.review}>
                {/* An opening quote mark, drawn as a shape (the font's own
                    quote mark looks like two slashes at this size). */}
                <svg className={styles.mark} viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M18 7h-3l-2 4v6h6v-6h-3zM10 7H7l-2 4v6h6v-6H8z" fill="currentColor" />
                </svg>
                <blockquote className={styles.quote}>{t(`home.reviews.${id}.quote`)}</blockquote>
                <figcaption className={styles.author}>{t(`home.reviews.${id}.author`)}</figcaption>
              </figure>
            </Card>
          </Reveal>
        ))}
      </div>
    </Section>
  );
}
