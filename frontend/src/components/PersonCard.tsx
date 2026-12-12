import type { TutorSubject } from "../api/types";
import { useLanguage } from "../context/LanguageContext";
import { formatLanguages, subjectName } from "../utils/format";
import styles from "./ListCard.module.css";
import { Avatar, Card } from "./ui";

type PersonCardProps = {
  to: string;
  name: string;
  subjects?: TutorSubject[]; // tutors: what they teach, and for which levels
  topics?: string; // mentors: what they give advice on
  languages: string[];
  price: string; // already formatted, e.g. "$15 / hour" or "Free"
  rating: string; // already formatted, e.g. "No reviews yet"
};

// One tutor or mentor in a list: initials, rating, name, what they teach
// (or their topics), then price and the languages they speak.
export default function PersonCard({ to, name, subjects, topics, languages, price, rating }: PersonCardProps) {
  const { language, t } = useLanguage();

  return (
    <Card to={to}>
      <div className={styles.top}>
        <Avatar name={name} size="md" />
        <span className={styles.rating}>{rating}</span>
      </div>
      <h2 className={styles.title}>{name}</h2>

      {subjects && (
        <ul className={styles.subjects}>
          {subjects.map((subject) => (
            <li key={subject.slug}>
              <span>{subjectName(subject, language)}</span>
              <span className="tabular">
                {t(`levels.${subject.min_level}`)} – {t(`levels.${subject.max_level}`)}
              </span>
            </li>
          ))}
        </ul>
      )}
      {topics && <p className={`${styles.meta} ${styles.topics}`}>{topics}</p>}

      <p className={styles.footer}>
        <span className={`${styles.price} tabular`}>{price}</span>
        <span className={styles.label}>{formatLanguages(languages, t)}</span>
      </p>
    </Card>
  );
}
