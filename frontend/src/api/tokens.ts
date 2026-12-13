// Where the two login tokens are kept between visits.
//
// access:  a short-lived key (30 minutes) sent with every API request.
// refresh: a long-lived key (7 days) used only to get a new access token.
//
// They live in localStorage, so the user stays logged in after closing the
// tab. The trade-off: any script running on our page could read them, which
// is why the site never inserts HTML from users or loads third-party scripts.

const ACCESS_KEY = "mentoria.access";
const REFRESH_KEY = "mentoria.refresh";

export function getAccessToken(): string | null {
  return localStorage.getItem(ACCESS_KEY);
}

export function getRefreshToken(): string | null {
  return localStorage.getItem(REFRESH_KEY);
}

export function saveTokens(access: string, refresh: string) {
  localStorage.setItem(ACCESS_KEY, access);
  localStorage.setItem(REFRESH_KEY, refresh);
}

export function saveAccessToken(access: string) {
  localStorage.setItem(ACCESS_KEY, access);
}

export function clearTokens() {
  localStorage.removeItem(ACCESS_KEY);
  localStorage.removeItem(REFRESH_KEY);
}
