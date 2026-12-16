import { useState } from "react";

import type { FreeSlot } from "../../api/types";
import { useLanguage } from "../../context/LanguageContext";
import { formatDay, formatPrice, formatTime, tashkentDate } from "../../utils/format";
import { Button } from "../ui";
import styles from "./SlotPicker.module.css";

type Day = {
  key: string;
  slots: FreeSlot[];
};

// The API sends the slots sorted by start time, so slots on the same day are
// next to each other: start a new group whenever the date changes.
function groupByDay(slots: FreeSlot[]): Day[] {
  const days: Day[] = [];
  for (const slot of slots) {
    const key = tashkentDate(slot.starts_at); // the day in Tashkent, not on this computer
    const lastDay = days[days.length - 1];
    if (lastDay && lastDay.key === key) {
      lastDay.slots.push(slot);
    } else {
      days.push({ key, slots: [slot] });
    }
  }
  return days;
}

// A tutor's or mentor's free time slots as time chips, one row per day.
// Picking a chip selects it (pressing it again unselects it). Booking itself is
// not built yet, so the Book button stays disabled with a "Coming soon" note.
export default function SlotPicker({ slots }: { slots: FreeSlot[] }) {
  const { language, t } = useLanguage();
  const [selectedId, setSelectedId] = useState<number | null>(null);

  if (slots.length === 0) {
    return <p className={styles.empty}>{t("booking.noSlots")}</p>;
  }

  const selected = slots.find((slot) => slot.id === selectedId);
  const timeOf = (slot: FreeSlot) =>
    `${formatTime(slot.starts_at)} – ${formatTime(slot.ends_at)}`;

  return (
    <div>
      <div className={styles.days}>
        {groupByDay(slots).map((day) => (
          <div key={day.key} className={styles.day}>
            <h3 className={styles.dayName}>{formatDay(day.slots[0].starts_at, language)}</h3>
            <ul className={styles.chips}>
              {day.slots.map((slot) => (
                <li key={slot.id}>
                  <button
                    type="button"
                    className={styles.chip}
                    aria-pressed={slot.id === selectedId}
                    onClick={() => setSelectedId(slot.id === selectedId ? null : slot.id)}
                  >
                    <span className={`${styles.time} tabular`}>{timeOf(slot)}</span>
                    <span className={`${styles.price} tabular`}>{formatPrice(slot.price, t)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className={styles.bar}>
        {/* aria-live: screen readers hear the new choice after each pick. */}
        <p className={styles.selection} aria-live="polite">
          {selected
            ? t("booking.selected", {
                time: `${formatDay(selected.starts_at, language)}, ${timeOf(selected)} · ${formatPrice(selected.price, t)}`,
              })
            : t("booking.pickHint")}
        </p>
        <Button disabled>{t("booking.book")}</Button>
        <span className={styles.soon}>{t("common.comingSoon")}</span>
      </div>
    </div>
  );
}
