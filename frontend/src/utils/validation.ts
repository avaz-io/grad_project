// Small checks for the login, registration and profile forms. They only catch
// obvious mistakes before anything is sent; the server checks everything again.
// Each check returns an error key (its text is in auth.errors in the
// translation files), or undefined when the value is fine.

// Every error key a form field can show. The first three come from the checks
// below; the others are messages from the API (see utils/apiErrors.ts).
export const FIELD_ERRORS = [
  "required",
  "email",
  "passwordShort",
  "emailTaken",
  "passwordCommon",
  "passwordNumeric",
  "passwordSimilar",
  // Dashboard: profile and time slots
  "slotPast",
  "slotTooShort",
  "slotTooLong",
  "slotOverlap",
  "slotBooked",
  "repeatMax",
  "priceNegative",
  "levelScale",
  "levelRange",
  "subjectTwice",
  "number",
] as const;

export type FieldError = (typeof FIELD_ERRORS)[number];

export function isFieldError(value: string): value is FieldError {
  return (FIELD_ERRORS as readonly string[]).includes(value);
}

// Something@something.something: enough to catch a typo.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Django's default password rule is "at least 8 characters".
export const MIN_PASSWORD_LENGTH = 8;

export function checkRequired(value: string): FieldError | undefined {
  return value.trim() === "" ? "required" : undefined;
}

export function checkEmail(value: string): FieldError | undefined {
  if (value.trim() === "") return "required";
  return EMAIL_PATTERN.test(value.trim()) ? undefined : "email";
}

export function checkNewPassword(value: string): FieldError | undefined {
  if (value === "") return "required";
  return value.length < MIN_PASSWORD_LENGTH ? "passwordShort" : undefined;
}

// The names of the fields that have an error, in form order.
export function invalidFields(errors: Record<string, string | undefined>): string[] {
  return Object.keys(errors).filter((name) => errors[name] !== undefined);
}
