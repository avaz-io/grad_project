import { clearTokens, getAccessToken, getRefreshToken, saveAccessToken, saveTokens } from "./tokens";
import type {
  Course,
  CourseDetail,
  Lecture,
  Mentor,
  MentorDetail,
  MyEducatorProfile,
  MyMentorProfile,
  MySlot,
  MyTutorProfile,
  NewSlot,
  ProfileChanges,
  RegisterData,
  Subject,
  Tutor,
  TutorDetail,
  User,
} from "./types";

// Base URL of the backend API. Set VITE_API_URL in a .env file to change it.
const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:8000/api/v1";

// The Django admin runs on the same server as the API: http://localhost:8000/admin/
export const ADMIN_URL = `${new URL(API_URL).origin}/admin/`;

// Thrown when the server answers with an error. Keeps the HTTP status,
// so a page can tell "not found" (404) apart from other problems, and the
// JSON body, which holds DRF's error messages, e.g. {"email": ["..."]}.
export class ApiError extends Error {
  status: number;
  data: unknown;

  constructor(status: number, data: unknown = null) {
    super(`API error: ${status}`);
    this.status = status;
    this.data = data;
  }
}

// ---------- Session expiry ----------

// The auth context registers a function here. The client calls it when the
// refresh token no longer works, so the whole app learns the user is logged out.
let onSessionExpired: () => void = () => {};

export function setSessionExpiredHandler(handler: () => void) {
  onSessionExpired = handler;
}

// ---------- Refreshing the access token ----------

// If several requests get a 401 at the same moment (a page that loads two
// things at once), they all wait for this one refresh instead of each
// sending their own.
let refreshing: Promise<boolean> | null = null;

// Asks the server for a new access token. Returns true if it worked.
// If the server refuses the refresh token (expired or invalid), the user is
// logged out. A network error (server down) throws and logs nobody out.
async function refreshAccessToken(): Promise<boolean> {
  const refresh = getRefreshToken();
  if (!refresh) return false;

  const response = await fetch(`${API_URL}/auth/refresh/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refresh }),
  });
  if (!response.ok) {
    clearTokens();
    onSessionExpired();
    return false;
  }
  const data = (await response.json()) as { access: string };
  saveAccessToken(data.access);
  return true;
}

function refreshOnce(): Promise<boolean> {
  if (!refreshing) {
    refreshing = refreshAccessToken().finally(() => {
      refreshing = null;
    });
  }
  return refreshing;
}

// ---------- Sending requests ----------

type RequestOptions = {
  method?: "GET" | "POST" | "PATCH" | "DELETE";
  body?: unknown; // sent as JSON
  auth?: boolean; // false: never send the token (login, register)
};

// Reads the JSON body of an answer, or null if there is none or it is not JSON
// (for example an HTML error page from a proxy).
async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

// Sends one request. When the user is logged in, the access token goes in
// the Authorization header. If the server answers 401 (the access token has
// expired), the token is refreshed once and the request is sent again.
async function request<T>(path: string, options: RequestOptions = {}, isRetry = false): Promise<T> {
  const { method = "GET", body, auth = true } = options;
  const headers: Record<string, string> = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";

  const token = auth ? getAccessToken() : null;
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(`${API_URL}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  // Only refresh when we sent a token: a 401 from the login form means
  // "wrong password", not "token expired". isRetry stops an endless loop.
  if (response.status === 401 && token && !isRetry && (await refreshOnce())) {
    return request<T>(path, options, true);
  }

  const data = await readJson(response);
  if (!response.ok) {
    throw new ApiError(response.status, data);
  }
  return data as T;
}

// Public pages also send the token when there is one: the server rejects an
// expired token even on public pages, and request() then refreshes it.
function getJson<T>(path: string): Promise<T> {
  return request<T>(path);
}

// ---------- Account ----------

type TokenPair = { access: string; refresh: string };

// Checks e-mail + password and stores the two tokens.
export async function login(email: string, password: string): Promise<void> {
  const tokens = await request<TokenPair>("/auth/login/", {
    method: "POST",
    body: { email, password },
    auth: false,
  });
  saveTokens(tokens.access, tokens.refresh);
}

// Creates the account. It does not log in: call login() afterwards.
export function register(data: RegisterData): Promise<User> {
  return request<User>("/auth/register/", { method: "POST", body: data, auth: false });
}

export function getMe(): Promise<User> {
  return request<User>("/me/");
}

export function updateMe(changes: ProfileChanges): Promise<User> {
  return request<User>("/me/", { method: "PATCH", body: changes });
}

// ---------- Dashboard: own role profile and time slots ----------

// The address of each role's own profile. Only that role may use it (403 otherwise).
const PROFILE_PATHS = {
  tutor: "/me/tutor-profile/",
  mentor: "/me/mentor-profile/",
  educator: "/me/educator-profile/",
} as const;

export type ProfileRole = keyof typeof PROFILE_PATHS;
type MyProfiles = { tutor: MyTutorProfile; mentor: MyMentorProfile; educator: MyEducatorProfile };

export function getMyProfile<R extends ProfileRole>(role: R): Promise<MyProfiles[R]> {
  return request<MyProfiles[R]>(PROFILE_PATHS[role]);
}

export function updateMyProfile<R extends ProfileRole>(role: R, changes: Partial<MyProfiles[R]>): Promise<MyProfiles[R]> {
  return request<MyProfiles[R]>(PROFILE_PATHS[role], { method: "PATCH", body: changes });
}

export function getMySlots(): Promise<MySlot[]> {
  return request<MySlot[]>("/me/slots/");
}

// Returns every slot created: one, or one per week when repeating.
export function createSlots(slot: NewSlot): Promise<MySlot[]> {
  return request<MySlot[]>("/me/slots/", { method: "POST", body: slot });
}

export function deleteSlot(id: number): Promise<void> {
  return request<void>(`/me/slots/${id}/`, { method: "DELETE" });
}

// ---------- Public catalogue ----------

export type CourseFilters = {
  subject: string; // subject slug, "" means all subjects
  level: string; // level value, "" means all levels
};

export function getCourses(filters: CourseFilters): Promise<Course[]> {
  // Only send the filters the user actually picked.
  const params = new URLSearchParams();
  if (filters.subject) params.set("subject", filters.subject);
  if (filters.level) params.set("level", filters.level);
  const query = params.toString();
  return getJson<Course[]>(query ? `/courses/?${query}` : "/courses/");
}

// The id comes from the page address (/courses/:id), so it is a string.
// encodeURIComponent stops odd addresses like /courses/a%2Fb from changing the API path.
export function getCourse(id: string): Promise<CourseDetail> {
  return getJson<CourseDetail>(`/courses/${encodeURIComponent(id)}/`);
}

export function getSubjects(): Promise<Subject[]> {
  return getJson<Subject[]>("/subjects/");
}

export function getTutors(): Promise<Tutor[]> {
  return getJson<Tutor[]>("/tutors/");
}

export function getTutor(id: string): Promise<TutorDetail> {
  return getJson<TutorDetail>(`/tutors/${encodeURIComponent(id)}/`);
}

export function getMentors(): Promise<Mentor[]> {
  return getJson<Mentor[]>("/mentors/");
}

export function getMentor(id: string): Promise<MentorDetail> {
  return getJson<MentorDetail>(`/mentors/${encodeURIComponent(id)}/`);
}

export function getLectures(): Promise<Lecture[]> {
  return getJson<Lecture[]>("/lectures/");
}

export function getLecture(id: string): Promise<Lecture> {
  return getJson<Lecture>(`/lectures/${encodeURIComponent(id)}/`);
}
