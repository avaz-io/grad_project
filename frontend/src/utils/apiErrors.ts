import { ApiError } from "../api/client";
import type { Translate } from "../context/LanguageContext";
import { FieldError, isFieldError } from "./validation";

// The API writes its error messages in English. These are the ones our forms
// can get, recognised by a few words, so they can be shown in the user's
// language. A message not in this list is shown as the server wrote it.
const KNOWN_MESSAGES: { contains: string; key: FieldError }[] = [
  { contains: "already exists", key: "emailTaken" },
  { contains: "valid email", key: "email" },
  { contains: "too short", key: "passwordShort" },
  { contains: "too common", key: "passwordCommon" },
  { contains: "entirely numeric", key: "passwordNumeric" },
  { contains: "too similar", key: "passwordSimilar" },
  { contains: "may not be blank", key: "required" },
  // Dashboard (backend/apps/bookings/serializers.py)
  { contains: "must be in the future", key: "slotPast" },
  { contains: "at least 30 minutes", key: "slotTooShort" },
  { contains: "at most 120 minutes", key: "slotTooLong" },
  { contains: "overlaps", key: "slotOverlap" },
  { contains: "is booked", key: "slotBooked" },
  { contains: "at most 8 weeks", key: "repeatMax" },
  { contains: "cannot be negative", key: "priceNegative" },
  { contains: "greater than or equal to 0", key: "priceNegative" },
  { contains: "use one of these levels", key: "levelScale" },
  { contains: "must not be below", key: "levelRange" },
  { contains: "only once", key: "subjectTwice" },
  { contains: "valid number", key: "number" },
];

// One API message -> an error key, or the message itself if we don't know it.
function messageKey(message: string): string {
  const lower = message.toLowerCase();
  return KNOWN_MESSAGES.find((known) => lower.includes(known.contains))?.key ?? message;
}

// A 400 answer lists messages per field: {"email": ["A user with this email already exists."]}.
// This returns { email: "emailTaken" }: the first message of each field we show.
export function fieldErrorsFrom<F extends string>(error: unknown, fields: readonly F[]): Partial<Record<F, string>> {
  const found: Partial<Record<F, string>> = {};
  if (!(error instanceof ApiError) || error.status !== 400) return found;
  if (typeof error.data !== "object" || error.data === null) return found;

  const data = error.data as Record<string, unknown>;
  for (const field of fields) {
    const messages = data[field];
    if (Array.isArray(messages) && typeof messages[0] === "string") {
      found[field] = messageKey(messages[0]);
    }
  }
  return found;
}

// The first message anywhere inside an error value, however deeply nested.
// Nested lists come back on PATCH as {"subjects": {"0": {"max_level": ["..."]}}}.
function firstMessage(value: unknown): string | undefined {
  if (typeof value === "string") return value;
  const items = Array.isArray(value) ? value : value && typeof value === "object" ? Object.values(value) : [];
  for (const item of items) {
    const found = firstMessage(item);
    if (found) return found;
  }
  return undefined;
}

// Like fieldErrorsFrom, but also finds messages inside nested lists (a tutor's subjects).
export function nestedFieldErrorsFrom<F extends string>(error: unknown, fields: readonly F[]): Partial<Record<F, string>> {
  const found: Partial<Record<F, string>> = {};
  if (!(error instanceof ApiError) || error.status !== 400) return found;
  if (typeof error.data !== "object" || error.data === null) return found;

  const data = error.data as Record<string, unknown>;
  for (const field of fields) {
    const message = firstMessage(data[field]);
    if (message) found[field] = messageKey(message);
  }
  return found;
}

// The message of an answer like {"detail": "This slot is booked, so it can't be deleted."},
// translated when we know it.
export function detailErrorFrom(error: unknown): string | undefined {
  if (!(error instanceof ApiError) || typeof error.data !== "object" || error.data === null) return undefined;
  const detail = (error.data as Record<string, unknown>).detail;
  return typeof detail === "string" ? messageKey(detail) : undefined;
}

// Errors that belong to the whole form, shown above the submit button.
export type FormError = "wrongCredentials" | "tooManyAttempts" | "invalid" | "server" | "network";

export function formErrorFor(error: unknown): FormError {
  // fetch() itself failed: no internet, or the server is not running.
  if (!(error instanceof ApiError)) return "network";
  if (error.status === 401) return "wrongCredentials";
  if (error.status === 429) return "tooManyAttempts"; // the login/register rate limit
  if (error.status === 400) return "invalid";
  return "server";
}

// The text for a field error: translated if it is one of our keys.
export function fieldErrorText(t: Translate, value: string | undefined): string | undefined {
  if (value === undefined) return undefined;
  return isFieldError(value) ? t(`auth.errors.${value}`) : value;
}
