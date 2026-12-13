import { useState } from "react";
import type { FormEvent } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";

import AuthLayout from "../components/AuthLayout";
import FormMessage from "../components/FormMessage";
import { Button, Input } from "../components/ui";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import { fieldErrorText, FormError, formErrorFor } from "../utils/apiErrors";
import { checkEmail, checkRequired, invalidFields } from "../utils/validation";
import styles from "./Auth.module.css";

type LoginErrors = {
  email?: string;
  password?: string;
};

// RequireAuth puts the page the user wanted in the router state ({ from: "/dashboard" }).
function pageToReturnTo(state: unknown): string {
  const from = (state as { from?: unknown } | null)?.from;
  return typeof from === "string" ? from : "/dashboard";
}

export default function Login() {
  const { t } = useLanguage();
  const { user, login } = useAuth();
  const location = useLocation();
  const [errors, setErrors] = useState<LoginErrors>({});
  const [formError, setFormError] = useState<FormError | null>(null);
  const [sending, setSending] = useState(false);

  // Logged in (just now, or already before opening this page): go on to the
  // page the user wanted, or to the dashboard.
  if (user) {
    return <Navigate to={pageToReturnTo(location.state)} replace />;
  }

  // Typing in a field removes its error message.
  function clearError(name: keyof LoginErrors) {
    setErrors((previous) => ({ ...previous, [name]: undefined }));
    setFormError(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const email = String(data.get("email")).trim();
    const password = String(data.get("password"));

    const found: LoginErrors = {
      email: checkEmail(email),
      password: checkRequired(password),
    };
    setErrors(found);
    setFormError(null);

    // Move the cursor to the first field that needs fixing.
    const invalid = invalidFields(found);
    if (invalid.length > 0) {
      (form.elements.namedItem(invalid[0]) as HTMLInputElement).focus();
      return;
    }

    setSending(true);
    try {
      await login(email, password);
      // Success: `user` is set, so the next render redirects (see above).
    } catch (error) {
      setFormError(formErrorFor(error));
      setSending(false);
    }
  }

  return (
    <AuthLayout
      cornerRight={t("auth.loginTitle")}
      heading={t("auth.loginHeading")}
      intro={t("auth.loginIntro")}
      footer={
        <>
          {t("auth.noAccount")}
          <Link to="/register">{t("nav.register")}</Link>
        </>
      }
    >
      {/* noValidate: our own messages are shown instead of the browser's bubbles. */}
      <form className={styles.form} onSubmit={handleSubmit} noValidate>
        <Input
          label={t("auth.email")}
          name="email"
          type="email"
          autoComplete="email"
          error={fieldErrorText(t, errors.email)}
          onChange={() => clearError("email")}
        />
        <Input
          label={t("auth.password")}
          name="password"
          type="password"
          autoComplete="current-password"
          error={fieldErrorText(t, errors.password)}
          onChange={() => clearError("password")}
        />
        {formError && <FormMessage tone="error">{t(`auth.formErrors.${formError}`)}</FormMessage>}
        <Button type="submit" size="lg" fullWidth loading={sending} className={styles.submit}>
          {t("auth.submitLogin")}
        </Button>
      </form>
    </AuthLayout>
  );
}
