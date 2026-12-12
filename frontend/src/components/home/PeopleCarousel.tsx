import { useEffect, useRef } from "react";
import type { MouseEvent, PointerEvent } from "react";
import { Link } from "react-router-dom";

import type { Mentor, Tutor } from "../../api/types";
import { useLanguage } from "../../context/LanguageContext";
import { formatPrice, formatRating, formatSessionPrice, subjectName } from "../../utils/format";
import { withBold } from "../../utils/richText";
import { Avatar, Section } from "../ui";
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

const MAX_PEOPLE = 10;
const DRAG_THRESHOLD = 6; // px the mouse must move before a click becomes a drag

// Best rated first; with equal ratings, the one with more reviews first.
function byRating(a: Person, b: Person) {
  return b.ratingAvg - a.ratingAvg || b.ratingCount - a.ratingCount;
}

type PeopleCarouselProps = {
  tutors: Tutor[];
  mentors: Mentor[];
};

// "Top tutors and mentors": its own section under the hero.
// - Phones and trackpads: swipe sideways (the list is a normal scrolling row
//   that snaps to each card).
// - Mouse: drag the row, or press "Next" to move one card along; after the
//   last card it goes back to the start.
// - Keyboard: Tab through the cards; the row scrolls to the focused card.
// A thin line under the row shows how far along you are.
export default function PeopleCarousel({ tutors, mentors }: PeopleCarouselProps) {
  const { language, t } = useLanguage();
  const trackRef = useRef<HTMLUListElement>(null);
  const barRef = useRef<HTMLSpanElement>(null);
  const drag = useRef<{ startX: number; startScroll: number } | null>(null);
  const dragged = useRef(false); // true right after a drag, so the click is ignored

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

  // Keeps the progress line in step with the scroll position. It writes the
  // style directly instead of using React state, so scrolling never re-renders.
  useEffect(() => {
    const track = trackRef.current;
    const bar = barRef.current;
    if (!track || !bar) return;

    function updateBar() {
      if (!track || !bar) return;
      const visible = track.clientWidth / track.scrollWidth; // 0.4 = 40% of the row is on screen
      const scrollable = track.scrollWidth - track.clientWidth;
      const progress = scrollable > 0 ? track.scrollLeft / scrollable : 0; // 0 at the start, 1 at the end
      bar.style.width = `${visible * 100}%`;
      // translateX in % is relative to the bar's own width.
      bar.style.transform = `translateX(${progress * (1 / visible - 1) * 100}%)`;
    }

    updateBar();
    track.addEventListener("scroll", updateBar, { passive: true });
    window.addEventListener("resize", updateBar);
    return () => {
      track.removeEventListener("scroll", updateBar);
      window.removeEventListener("resize", updateBar);
    };
  }, [people.length]);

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

  // ---------- Mouse dragging (touch already scrolls natively) ----------
  function startDrag(event: PointerEvent<HTMLUListElement>) {
    if (event.pointerType !== "mouse" || event.button !== 0) return;
    drag.current = { startX: event.clientX, startScroll: event.currentTarget.scrollLeft };
    dragged.current = false;
  }

  function moveDrag(event: PointerEvent<HTMLUListElement>) {
    if (!drag.current) return;
    const distance = event.clientX - drag.current.startX;
    if (!dragged.current && Math.abs(distance) < DRAG_THRESHOLD) return;
    dragged.current = true;
    // While dragging, snapping and smooth scrolling are switched off (see CSS).
    event.currentTarget.dataset.dragging = "true";
    event.currentTarget.scrollLeft = drag.current.startScroll - distance;
  }

  function endDrag(event: PointerEvent<HTMLUListElement>) {
    drag.current = null;
    delete event.currentTarget.dataset.dragging; // snapping comes back and settles on a card
  }

  // A drag ends with a click on the card under the mouse; that click must not open it.
  function ignoreClickAfterDrag(event: MouseEvent) {
    if (dragged.current) {
      event.preventDefault();
      event.stopPropagation();
      dragged.current = false;
    }
  }

  if (people.length === 0) return null;

  return (
    <Section
      cornerLeft={t("home.people.corner")}
      cornerRight={t("home.people.count", { count: people.length })}
      title={withBold(t("home.people.title"))}
    >
      <div className={styles.carousel} role="region" aria-label={t("home.people.label")}>
        <ul
          ref={trackRef}
          className={styles.track}
          onPointerDown={startDrag}
          onPointerMove={moveDrag}
          onPointerUp={endDrag}
          onPointerLeave={endDrag}
          onClickCapture={ignoreClickAfterDrag}
        >
          {people.map((person) => (
            <li key={person.key} className={styles.item}>
              <Link to={person.to} className={styles.card} draggable={false}>
                <div className={styles.photo}>
                  <Avatar name={person.name} size="portrait" />
                  <span className={styles.name}>{person.name}</span>
                </div>
                <span className={styles.role}>
                  {t(`home.people.${person.role}`)} · {person.price}
                </span>
                <span className={styles.detail}>{person.detail}</span>
                <span className={styles.rating}>{person.rating}</span>
              </Link>
            </li>
          ))}
        </ul>

        <div className={styles.controls}>
          <span className={styles.progress} aria-hidden="true">
            <span ref={barRef} className={styles.bar} />
          </span>
          <button type="button" className={styles.next} onClick={showNext}>
            {t("home.people.next")}
            <svg viewBox="0 0 16 16" width="14" height="14" fill="none" aria-hidden="true">
              <path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </div>
      </div>
    </Section>
  );
}
