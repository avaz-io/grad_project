import { useRef } from "react";
import { Link } from "react-router-dom";

import type { Mentor, Tutor } from "../../api/types";
import { useLanguage } from "../../context/LanguageContext";
import { formatPrice, formatRating, formatSessionPrice, subjectName } from "../../utils/format";
import { Avatar } from "../ui";
import styles from "./PeopleCarousel.module.css";

// Tutors and mentors in one list, so the carousel can show both.
type Person = {
  key: string;
  name: string;
  role: "tutor" | "mentor";
  detail: string; // what they teach, or their mentoring topics
  price: string;
  rating: string;
  to: string;
  ratingAvg: number;
  ratingCount: number;
};

const MAX_PEOPLE = 8;

// Best rated first; with equal ratings, the one with more reviews first.
function byRating(a: Person, b: Person) {
  return b.ratingAvg - a.ratingAvg || b.ratingCount - a.ratingCount;
}

type PeopleCarouselProps = {
  tutors: Tutor[];
  mentors: Mentor[];
};

// A horizontal strip of tutor and mentor cards. Swipe it on a phone, or press
// "Next" to move one card along; after the last card it goes back to the start.
// It is a normal scrollable list, so keyboard users can also Tab through the links.
export default function PeopleCarousel({ tutors, mentors }: PeopleCarouselProps) {
  const { language, t } = useLanguage();
  const trackRef = useRef<HTMLUListElement>(null);

  const people: Person[] = [
    ...tutors.map((tutor) => ({
      key: `tutor-${tutor.id}`,
      name: tutor.name,
      role: "tutor" as const,
      detail: tutor.subjects.map((s) => subjectName(s, language)).join(", "),
      price: t("common.pricePerHour", { price: formatPrice(tutor.hourly_rate, t) }),
      rating: formatRating(tutor.rating_avg, tutor.rating_count, t),
      to: `/tutors/${tutor.id}`,
      ratingAvg: Number(tutor.rating_avg),
      ratingCount: tutor.rating_count,
    })),
    ...mentors.map((mentor) => ({
      key: `mentor-${mentor.id}`,
      name: mentor.name,
      role: "mentor" as const,
      detail: mentor.topics,
      price: formatSessionPrice(mentor.default_price, t),
      rating: formatRating(mentor.rating_avg, mentor.rating_count, t),
      to: `/mentors/${mentor.id}`,
      ratingAvg: Number(mentor.rating_avg),
      ratingCount: mentor.rating_count,
    })),
  ]
    .sort(byRating)
    .slice(0, MAX_PEOPLE);

  function showNext() {
    const track = trackRef.current;
    const firstCard = track?.firstElementChild as HTMLElement | null;
    if (!track || !firstCard) return;

    const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
    const atEnd = track.scrollLeft + track.clientWidth >= track.scrollWidth - 4;
    // CSS scroll-behavior: smooth on the track animates both moves
    // (and turns itself off when the user prefers reduced motion).
    if (atEnd) {
      track.scrollTo({ left: 0 });
    } else {
      track.scrollBy({ left: firstCard.offsetWidth + gap });
    }
  }

  if (people.length === 0) return null;

  return (
    <section className={styles.carousel} aria-label={t("home.hero.carouselLabel")}>
      <div className={styles.header}>
        <span className={styles.label}>{t("home.hero.carouselLabel")}</span>
        <button type="button" className={styles.next} onClick={showNext}>
          {t("home.hero.next")}
          <svg viewBox="0 0 16 16" width="14" height="14" fill="none" aria-hidden="true">
            <path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>

      <ul ref={trackRef} className={styles.track}>
        {people.map((person) => (
          <li key={person.key} className={styles.item}>
            <Link to={person.to} className={styles.card}>
              <div className={styles.photo}>
                <Avatar name={person.name} size="portrait" />
                <span className={styles.name}>{person.name}</span>
              </div>
              <span className={styles.role}>
                {t(`home.hero.${person.role}`)} · {person.price}
              </span>
              <span className={styles.detail}>{person.detail}</span>
              <span className={styles.rating}>{person.rating}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
