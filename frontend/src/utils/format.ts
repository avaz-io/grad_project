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

// "10:00": 24-hour time in both languages.
export function formatTime(iso: string): string {
  const date = new Date(iso);
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

// "25 Nov 2026, 10:00" / "25-noy 2026, 10:00"
export function formatDateTime(iso: string, language: Language): string {
  const date = new Date(iso);
  if (language === "uz") {
    return `${date.getDate()}-${UZ_MONTHS[date.getMonth()]} ${date.getFullYear()}, ${formatTime(iso)}`;
  }
  return date.toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" });
}

// "Sun 13 Dec" / "Yak, 13-dek": the day heading above a tutor's or mentor's free times.
export function formatDay(iso: string, language: Language): string {
  const date = new Date(iso);
  if (language === "uz") {
    return `${UZ_WEEKDAYS[date.getDay()]}, ${date.getDate()}-${UZ_MONTHS[date.getMonth()]}`;
  }
  return date.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
}

// "1 course" / "4 courses". English needs a singular form, so every count text
// has a twin key ending in "One"; Uzbek uses the same words for every number,
// so uz.json simply repeats the text there.
export function countText(t: Translate, key: string, count: number): string {
  return t(count === 1 ? `${key}One` : key, { count });
}
