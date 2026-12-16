import type { SubjectShort, TutorSubject } from "../api/types";
import type { Language, Translate } from "../context/LanguageContext";

// "15.00" -> "$15", "12.50" -> "$12.5", "0.00" -> "Free". All prices are in US dollars.
export function formatPrice(price: string, t: Translate): string {
  const amount = Number(price);
  return amount === 0 ? t("common.free") : `$${amount}`;
}

// Mentor sessions: "Free", or "$10 / session".
export function formatSessionPrice(price: string, t: Translate): string {
  return Number(price) === 0
    ? t("common.free")
    : t("common.pricePerSession", { price: formatPrice(price, t) });
}

// "★ 4.5 (12 reviews)", or "No reviews yet" when nobody has rated.
export function formatRating(ratingAvg: string, ratingCount: number, t: Translate): string {
  if (ratingCount === 0) {
    return t("common.noReviews");
  }
  return t("common.rating", { rating: Number(ratingAvg).toFixed(1), count: ratingCount });
}

export function subjectName(subject: SubjectShort, language: Language): string {
  return language === "uz" ? subject.name_uz : subject.name_en;
}

// ["uz", "en"] -> "Uzbek, English"
export function formatLanguages(codes: string[], t: Translate): string {
  return codes.map((code) => t(`languageNames.${code}`)).join(", ");
}

// [{English, a1, b2}] -> "English (A1 – B2)": what a tutor teaches and for which levels.
export function formatTutorSubjects(subjects: TutorSubject[], language: Language, t: Translate): string {
  return subjects
    .map((s) => `${subjectName(s, language)} (${t(`levels.${s.min_level}`)} – ${t(`levels.${s.max_level}`)})`)
    .join(", ");
}

// Browsers do not all have Uzbek month and day names (Chrome writes "M12"
// for December), so Uzbek dates are put together from these lists.
const UZ_MONTHS = ["yan", "fev", "mar", "apr", "may", "iyn", "iyl", "avg", "sen", "okt", "noy", "dek"];
const UZ_WEEKDAYS = ["Yak", "Dush", "Sesh", "Chor", "Pay", "Jum", "Shan"]; // starts on Sunday, like getDay()

// ---------- Tashkent time ----------
// The server stores times in UTC. We always show them in Tashkent time, whatever
// time zone the visitor's computer is set to. Uzbekistan is UTC+5 all year (no
// summer time), so Tashkent time is simply the UTC time plus 5 hours.
export const TASHKENT_TIME_ZONE = "Asia/Tashkent";
export const TASHKENT_OFFSET = "+05:00";
const TASHKENT_OFFSET_MS = 5 * 60 * 60 * 1000;

// A Date whose getUTC...() values are the Tashkent clock and calendar.
function tashkentClock(iso: string): Date {
  return new Date(new Date(iso).getTime() + TASHKENT_OFFSET_MS);
}

const pad = (value: number) => String(value).padStart(2, "0");

// "2026-12-17": the Tashkent date of a time (used to group slots by day).
export function tashkentDate(iso: string): string {
  const clock = tashkentClock(iso);
  return `${clock.getUTCFullYear()}-${pad(clock.getUTCMonth() + 1)}-${pad(clock.getUTCDate())}`;
}

// Today's date in Tashkent, e.g. for the earliest day a date field allows.
export function tashkentToday(): string {
  return tashkentDate(new Date().toISOString());
}

// A date and a time typed in Tashkent time -> "2026-12-17T10:00:00+05:00" for the API.
export function tashkentIso(date: string, time: string): string {
  return `${date}T${time}:00${TASHKENT_OFFSET}`;
}

// "10:00": 24-hour time in both languages.
export function formatTime(iso: string): string {
  const clock = tashkentClock(iso);
  return `${pad(clock.getUTCHours())}:${pad(clock.getUTCMinutes())}`;
}

// "25 Nov 2026, 10:00" / "25-noy 2026, 10:00"
export function formatDateTime(iso: string, language: Language): string {
  if (language === "uz") {
    const clock = tashkentClock(iso);
    return `${clock.getUTCDate()}-${UZ_MONTHS[clock.getUTCMonth()]} ${clock.getUTCFullYear()}, ${formatTime(iso)}`;
  }
  return new Date(iso).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: TASHKENT_TIME_ZONE });
}

// "Sun 13 Dec" / "Yak, 13-dek": the day heading above a tutor's or mentor's free times.
export function formatDay(iso: string, language: Language): string {
  if (language === "uz") {
    const clock = tashkentClock(iso);
    return `${UZ_WEEKDAYS[clock.getUTCDay()]}, ${clock.getUTCDate()}-${UZ_MONTHS[clock.getUTCMonth()]}`;
  }
  return new Date(iso).toLocaleDateString("en-GB", {
    weekday: "short", day: "numeric", month: "short", timeZone: TASHKENT_TIME_ZONE,
  });
}

// "1 course" / "4 courses". English needs a singular form, so every count text
// has a twin key ending in "One"; Uzbek uses the same words for every number,
// so uz.json simply repeats the text there.
export function countText(t: Translate, key: string, count: number): string {
  return t(count === 1 ? `${key}One` : key, { count });
}
