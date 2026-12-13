import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";

import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import DataState from "./DataState";
import { Section } from "./ui";

// Wraps a page that needs a logged-in user.
// Not logged in: go to /login, and remember this page in the router state,
// so the login page can send the user back here afterwards.
export default function RequireAuth({ children }: { children: ReactNode }) {
  const { user, checking } = useAuth();
  const { t } = useLanguage();
  const location = useLocation();

  // On a page reload the saved login is still being checked: wait for it.
  if (checking) {
    return (
      <Section first cornerLeft={t("auth.corner")}>
        <DataState loading error={false} onRetry={() => {}}>
          {null}
        </DataState>
      </Section>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  }

  return <>{children}</>;
}
