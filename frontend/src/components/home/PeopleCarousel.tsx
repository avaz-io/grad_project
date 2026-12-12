import { useEffect, useRef, useState } from "react";
import type { CSSProperties, KeyboardEvent, MouseEvent, PointerEvent } from "react";
import { Link } from "react-router-dom";

import type { Mentor, Tutor } from "../../api/types";
import { useLanguage } from "../../context/LanguageContext";
import { formatPrice, formatRating, formatSessionPrice, subjectName } from "../../utils/format";
import { withBold } from "../../utils/richText";
import { Avatar, Section } from "../ui";
import { useInView } from "../ui/useInView";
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
const FLICK_TIME = 200; // ms: after a quick flick the row carries on this long before settling

// Best rated first; with equal ratings, the one with more reviews first.
function byRating(a: Person, b: Person) {
  return b.ratingAvg - a.ratingAvg || b.ratingCount - a.ratingCount;
}

// The distance from one card to the next (card width + gap).
function cardStep(track: HTMLElement) {
  const firstCard = track.firstElementChild as HTMLElement | null;
  const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
  return firstCard ? firstCard.offsetWidth + gap : track.clientWidth;
}

type PeopleCarouselProps = {
  tutors: Tutor[];
  mentors: Mentor[];
};

type Drag = {
  startX: number;
  startScroll: number;
  lastX: number;
  lastTime: number;
  speed: number; // px per ms, positive when the mouse moves right
};

// "Top tutors and mentors": its own section under the hero.
// - Phones and trackpads: swipe sideways (a normal scrolling row that snaps to each card).
// - Mouse: drag the row; let go and it glides on to the nearest card
//   (further after a quick flick). Or use the Previous / Next buttons.
// - Keyboard: Tab to a card, then the left and right arrow keys move to the
//   neighbouring card.
// A thin line under the row shows how far along you are.
export default function PeopleCarousel({ tutors, mentors }: PeopleCarouselProps) {
  const { language, t } = useLanguage();
  const trackRef = useRef<HTMLUListElement>(null);
  const barRef = useRef<HTMLSpanElement>(null);
  const drag = useRef<Drag | null>(null);
  const dragged = useRef(false); // true once the mouse has moved far enough to count as a drag
  const [edges, setEdges] = useState({ atStart: true, atEnd: false });
  // The cards come in one after another when the row first scrolls into view.
  const { ref: carouselRef, inView } = useInView<HTMLDivElement>();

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

  // Keeps the progress line and the buttons in step with the scroll position.
  // The line is styled directly instead of through React state, so scrolling
  // does not re-render; the buttons only re-render when an end is reached or left.
  useEffect(() => {
    const track = trackRef.current;
    const bar = barRef.current;
    if (!track || !bar) return;

    function update() {
      if (!track || !bar) return;
      const visible = track.clientWidth / track.scrollWidth; // 0.4 = 40% of the row is on screen
      const scrollable = track.scrollWidth - track.clientWidth;
      const progress = scrollable > 0 ? track.scrollLeft / scrollable : 0; // 0 at the start, 1 at the end
      bar.style.width = `${visible * 100}%`;
      // translateX in % is relative to the bar's own width.
      bar.style.transform = `translateX(${progress * (1 / visible - 1) * 100}%)`;

      const atStart = track.scrollLeft <= 4;
      const atEnd = track.scrollLeft >= scrollable - 4;
      setEdges((old) => (old.atStart === atStart && old.atEnd === atEnd ? old : { atStart, atEnd }));
    }

    update();
    track.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      track.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [people.length]);

  // Previous (-1) / Next (+1): one card along. The CSS scroll-behavior: smooth
  // on the track animates the move (and turns itself off with reduced motion).
  function move(direction: 1 | -1) {
    const track = trackRef.current;
    if (track) track.scrollBy({ left: direction * cardStep(track) });
  }

  // ---------- Keyboard: arrow keys move to the neighbouring card ----------
  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    const track = trackRef.current;
    if (!track) return;
    event.preventDefault();
    const direction = event.key === "ArrowRight" ? 1 : -1;

    const cards = Array.from(track.querySelectorAll<HTMLAnchorElement>("a"));
    const current = cards.indexOf(document.activeElement as HTMLAnchorElement);
    if (current === -1) {
      move(direction); // focus is on a button: just scroll
      return;
    }
    const neighbour = cards[current + direction];
    if (!neighbour) return;
    neighbour.focus({ preventScroll: true });
    // Scrolls only as far as needed; smooth because of the track's CSS.
    neighbour.scrollIntoView({ block: "nearest", inline: "nearest" });
  }

  // ---------- Mouse dragging (touch already scrolls natively) ----------
  function startDrag(event: PointerEvent<HTMLUListElement>) {
    if (event.pointerType !== "mouse" || event.button !== 0) return;
    const now = performance.now();
    drag.current = { startX: event.clientX, startScroll: event.currentTarget.scrollLeft, lastX: event.clientX, lastTime: now, speed: 0 };
    dragged.current = false;
    delete event.currentTarget.dataset.ignoreClick;
  }

  function moveDrag(event: PointerEvent<HTMLUListElement>) {
    const current = drag.current;
    if (!current) return;
    if (event.buttons === 0) {
      drag.current = null; // the button was let go outside the row
      return;
    }
    const track = event.currentTarget;
    const distance = event.clientX - current.startX;
    if (!dragged.current) {
      if (Math.abs(distance) < DRAG_THRESHOLD) return;
      dragged.current = true;
      // From here on the row follows the mouse exactly: no snapping, no
      // smooth scrolling (see CSS), even if the mouse leaves the row.
      track.dataset.dragging = "true";
      track.setPointerCapture(event.pointerId);
    }

    const now = performance.now();
    if (now > current.lastTime) {
      current.speed = (event.clientX - current.lastX) / (now - current.lastTime);
    }
    current.lastX = event.clientX;
    current.lastTime = now;
    track.scrollLeft = current.startScroll - distance;
  }

  function endDrag(event: PointerEvent<HTMLUListElement>) {
    const current = drag.current;
    drag.current = null;
    if (!current || !dragged.current) return;

    const track = event.currentTarget;
    // The click that ends a drag must not open a card (see ignoreClickAfterDrag).
    track.dataset.ignoreClick = "true";
    delete track.dataset.dragging; // snapping and smooth scrolling come back

    // Glide on in the direction of the flick, then settle on the nearest card.
    // A mouse that stood still before letting go is not a flick.
    const speed = performance.now() - current.lastTime < 80 ? current.speed : 0;
    const step = cardStep(track);
    const target = track.scrollLeft - speed * FLICK_TIME;
    track.scrollTo({ left: Math.round(target / step) * step });
  }

  function ignoreClickAfterDrag(event: MouseEvent<HTMLUListElement>) {
    if (event.currentTarget.dataset.ignoreClick) {
      event.preventDefault();
      event.stopPropagation();
      delete event.currentTarget.dataset.ignoreClick;
    }
  }

  if (people.length === 0) return null;

  return (
    <Section
      cornerLeft={t("home.people.corner")}
      cornerRight={t("home.people.count", { count: people.length })}
      title={withBold(t("home.people.title"))}
    >
      <div
        ref={carouselRef}
        className={styles.carousel}
        role="region"
        aria-roledescription="carousel"
        aria-label={t("home.people.label")}
        onKeyDown={handleKeyDown}
      >
        <p className="visually-hidden">{t("home.people.keyboardHint")}</p>
        <ul
          ref={trackRef}
          className={styles.track}
          data-visible={inView}
          onPointerDown={startDrag}
          onPointerMove={moveDrag}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onClickCapture={ignoreClickAfterDrag}
        >
          {people.map((person, index) => (
            <li key={person.key} className={styles.item} style={{ "--i": index } as CSSProperties}>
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
          <div className={styles.arrows}>
            <button
              type="button"
              className={`${styles.arrow} ${styles.previous}`}
              onClick={() => move(-1)}
              disabled={edges.atStart}
              aria-label={t("home.people.previous")}
            >
              <ArrowIcon />
            </button>
            <button
              type="button"
              className={styles.arrow}
              onClick={() => move(1)}
              disabled={edges.atEnd}
              aria-label={t("home.people.next")}
            >
              <ArrowIcon />
            </button>
          </div>
        </div>
      </div>
    </Section>
  );
}

// "→"; the Previous button turns it round with CSS.
function ArrowIcon() {
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" fill="none" aria-hidden="true">
      <path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
