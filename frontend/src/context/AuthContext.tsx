import { createContext, ReactNode, useContext, useEffect, useState } from "react";

import * as api from "../api/client";
import { clearTokens, getAccessToken } from "../api/tokens";
import type { ProfileChanges, RegisterData, User } from "../api/types";
import { useLanguage } from "./LanguageContext";

type AuthContextValue = {
  user: User | null; // null: nobody is logged in
  // true while the saved login is being checked on startup. Protected pages
  // wait for it, so a logged-in user is not sent to /login on a page reload.
  checking: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (data: RegisterData) => Promise<void>;
  logout: () => void;
  updateProfile: (changes: ProfileChanges) => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const { setLanguage } = useLanguage();
  const [user, setUser] = useState<User | null>(null);
  // Only check if a token was saved; otherwise we already know nobody is logged in.
  const [checking, setChecking] = useState(() => getAccessToken() !== null);

  useEffect(() => {
    // The API client calls this when the refresh token stops working.
    api.setSessionExpiredHandler(() => setUser(null));

    if (getAccessToken() === null) return;
    // A token was saved on an earlier visit: ask the server who it belongs to.
    // If it has expired, the client refreshes it first; if that fails too,
    // the tokens are cleared and the user is simply logged out.
    api
      .getMe()
      .then(setUser)
      .catch(() => setUser(null))
      .finally(() => setChecking(false));
  }, []);

  async function login(email: string, password: string) {
    await api.login(email, password);
    const me = await api.getMe();
    setUser(me);
    setLanguage(me.preferred_language); // show the site in the user's language
  }

  // After signing up the user is logged in straight away.
  async function register(data: RegisterData) {
    await api.register(data);
    await login(data.email, data.password);
  }

  function logout() {
    clearTokens();
    setUser(null);
  }

  async function updateProfile(changes: ProfileChanges) {
    const me = await api.updateMe(changes);
    setUser(me);
    setLanguage(me.preferred_language);
  }

  return (
    <AuthContext.Provider value={{ user, checking, login, register, logout, updateProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (context === null) {
    throw new Error("useAuth must be used inside <AuthProvider>");
  }
  return context;
}
