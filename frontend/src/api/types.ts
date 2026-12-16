// Shapes of the JSON returned by the public API (see the backend serializers).
// Decimal fields (prices, ratings) arrive as strings, for example "15.00".
// All prices are in US dollars.

export type SubjectShort = {
  slug: string;
  name_en: string;
  name_uz: string;
};

export type Subject = SubjectShort & {
  id: number;
  uses_cefr: boolean;
};

export type Course = {
  id: number;
  title: string;
  subject: SubjectShort;
  level: string;
  language: string;
  price: string;
  educator_name: string;
  lesson_count: number;
  created_at: string;
};

export type LessonOutline = {
  id: number;
  order: number;
  title: string;
  lesson_type: "video" | "pdf" | "quiz";
  duration_minutes: number | null;
  is_free_preview: boolean;
};

// GET /courses/<id>/ returns the list fields plus these.
export type CourseDetail = Course & {
  description: string;
  lessons: LessonOutline[];
};

// A time slot nobody has booked yet (tutors and mentors share them).
export type FreeSlot = {
  id: number;
  starts_at: string;
  ends_at: string;
  price: string;
};

export type TutorSubject = SubjectShort & {
  min_level: string;
  max_level: string;
};

export type Tutor = {
  id: number;
  name: string;
  hourly_rate: string;
  languages: string[];
  subjects: TutorSubject[];
  rating_avg: string;
  rating_count: number;
};

export type TutorDetail = Tutor & {
  bio: string;
  free_slots: FreeSlot[];
};

export type Mentor = {
  id: number;
  name: string;
  topics: string;
  default_price: string;
  languages: string[];
  rating_avg: string;
  rating_count: number;
};

export type MentorDetail = Mentor & {
  bio: string;
  free_slots: FreeSlot[];
};

// The list and the detail endpoint return the same fields for lectures.
export type Lecture = {
  id: number;
  title: string;
  description: string;
  subject: SubjectShort;
  language: string;
  lecture_type: "recorded" | "live";
  video_file: string | null;
  starts_at: string | null;
  duration_minutes: number | null;
  speaker_name: string;
  created_at: string;
};

// All level values the backend accepts (Level in backend/apps/courses/models.py).
export const LEVELS = [
  "beginner", "intermediate", "advanced", "a1", "a2", "b1", "b2", "c1", "c2",
];

// ---------- Accounts ----------

export type Role = "student" | "educator" | "tutor" | "mentor" | "admin";
export type InterfaceLanguage = "en" | "uz";
// Tutors and mentors are checked by an admin before they are listed publicly.
export type VerificationStatusValue = "pending" | "verified";

// GET /me/ (MeSerializer in backend/apps/accounts/serializers.py).
export type User = {
  id: number;
  email: string;
  first_name: string;
  last_name: string;
  role: Role;
  preferred_language: InterfaceLanguage;
  verification_status: VerificationStatusValue | null; // null for students, educators and admins
};

// PATCH /me/: id, email and role are read-only on the server.
export type ProfileChanges = Partial<Pick<User, "first_name" | "last_name" | "preferred_language">>;

// ---------- The dashboard: the user's own role profile and time slots ----------

export type ContentLanguage = "en" | "uz" | "ru";
export const CONTENT_LANGUAGES: ContentLanguage[] = ["uz", "en", "ru"];

// One subject a tutor teaches. `subject` is the subject's slug.
export type MyTutorSubject = {
  subject: string;
  name_en?: string; // sent by the server, not needed when saving
  name_uz?: string;
  min_level: string;
  max_level: string;
};

// GET/PATCH /me/tutor-profile/ (verification_status is read-only)
export type MyTutorProfile = {
  bio: string;
  hourly_rate: string;
  languages: ContentLanguage[];
  subjects: MyTutorSubject[];
  verification_status: VerificationStatusValue;
};

// GET/PATCH /me/mentor-profile/ (default_price "0.00" = free sessions)
export type MyMentorProfile = {
  bio: string;
  topics: string;
  default_price: string;
  languages: ContentLanguage[];
  verification_status: VerificationStatusValue;
};

// GET/PATCH /me/educator-profile/
export type MyEducatorProfile = {
  bio: string;
  expertise: string;
};

// GET /me/slots/: the host's own slots, upcoming first.
export type MySlot = FreeSlot & {
  duration_minutes: number;
  is_booked: boolean; // has an active booking, so it can't be deleted
};

// POST /me/slots/. Without a price the server uses the profile's price.
export type NewSlot = {
  starts_at: string; // e.g. "2026-12-20T10:00:00+05:00"
  duration_minutes: number;
  price?: string;
  repeat_weeks: number; // 1 = only this week, at most 8
};

// POST /auth/register/ (admins can not sign up themselves).
export type RegisterData = {
  email: string;
  password: string;
  first_name: string;
  last_name: string;
  role: Exclude<Role, "admin">;
  preferred_language: InterfaceLanguage;
};
