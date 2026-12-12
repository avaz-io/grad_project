import { useState } from "react";
import type { FormEvent } from "react";
import { Link } from "react-router-dom";

import AuthLayout from "../components/AuthLayout";
import { Button, Input } from "../components/ui";
import { useLanguage } from "../context/LanguageContext";
import { checkEmail, checkRequired, FieldError, invalidFields } from "../utils/validation";
import styles from "./Auth.module.css";

type LoginErrors = {
  email?: FieldError;
  password?: FieldError;
};

// Placeholder: the form checks its fields, but is not connected to the JWT
// login API yet (Iteration 1, Week 14). A correct submit shows a note instead.
export default function Login() {
  const { t } = useLanguage();
  const [errors, setErrors] = useState<LoginErrors>({});
  const [submitted, setSubmitted] = useState(false);

  // Typing in a field removes its error message.
  function clearError(name: keyof LoginErrors) {
    setErrors((previous) => ({ ...previous, [name]: undefined }));
    setSubmitted(false);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const found: LoginErrors = {
      email: checkEmail(String(data.get("email"))),
      password: checkRequired(String(data.get("password"))),
    };
    setErrors(found);

    const invalid = invalidFields(found);
    setSubmitted(invalid.length === 0);
    // Move the cursor to the first field that needs fixing.
    if (invalid.length > 0) {
      (form.elements.namedItem(invalid[0]) as HTMLInputElement).focus();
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
          error={errors.email && t(`auth.errors.${errors.email}`)}
          onChange={() => clearError("email")}
        />
        <Input
          label={t("auth.password")}
          name="password"
          type="password"
          autoComplete="current-password"
          error={errors.password && t(`auth.errors.${errors.password}`)}
          onChange={() => clearError("password")}
        />
        <Button type="submit" size="lg" fullWidth className={styles.submit}>
          {t("auth.submitLogin")}
        </Button>
        {submitted && (
          <p className={styles.notice} role="status">
            {t("auth.notConnected")}
          </p>
        )}
      </form>
    </AuthLayout>
  );
}
