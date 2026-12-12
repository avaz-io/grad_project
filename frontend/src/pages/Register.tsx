import { useState } from "react";
import type { FormEvent } from "react";
import { Link } from "react-router-dom";

import AuthLayout from "../components/AuthLayout";
import { Button, Input, Select } from "../components/ui";
import { useLanguage } from "../context/LanguageContext";
import { checkEmail, checkNewPassword, checkRequired, FieldError, invalidFields } from "../utils/validation";
import styles from "./Auth.module.css";

// The roles a person can pick when they sign up (admins are created by staff).
// The same values as SELF_REGISTER_ROLES in backend/apps/accounts/serializers.py.
const ROLES = ["student", "educator", "tutor", "mentor"];

type RegisterErrors = {
  first_name?: FieldError;
  last_name?: FieldError;
  email?: FieldError;
  password?: FieldError;
};

// Placeholder: the fields match POST /api/v1/auth/register/, but the form is
// not connected yet (Iteration 1, Week 14). A correct submit shows a note instead.
export default function Register() {
  const { t } = useLanguage();
  const [errors, setErrors] = useState<RegisterErrors>({});
  const [submitted, setSubmitted] = useState(false);

  // Typing in a field removes its error message.
  function clearError(name: keyof RegisterErrors) {
    setErrors((previous) => ({ ...previous, [name]: undefined }));
    setSubmitted(false);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const found: RegisterErrors = {
      first_name: checkRequired(String(data.get("first_name"))),
      last_name: checkRequired(String(data.get("last_name"))),
      email: checkEmail(String(data.get("email"))),
      password: checkNewPassword(String(data.get("password"))),
    };
    setErrors(found);

    const invalid = invalidFields(found);
    setSubmitted(invalid.length === 0);
    // Move the cursor to the first field that needs fixing.
    if (invalid.length > 0) {
      (form.elements.namedItem(invalid[0]) as HTMLInputElement).focus();
    }
  }

  // The error text for a field, in the current language.
  const errorText = (name: keyof RegisterErrors) => errors[name] && t(`auth.errors.${errors[name]}`);

  return (
    <AuthLayout
      cornerRight={t("auth.registerTitle")}
      heading={t("auth.registerHeading")}
      intro={t("auth.registerIntro")}
      footer={
        <>
          {t("auth.haveAccount")}
          <Link to="/login">{t("nav.login")}</Link>
        </>
      }
    >
      {/* noValidate: our own messages are shown instead of the browser's bubbles. */}
      <form className={styles.form} onSubmit={handleSubmit} noValidate>
        <div className={styles.pair}>
          <Input
            label={t("auth.firstName")}
            name="first_name"
            autoComplete="given-name"
            error={errorText("first_name")}
            onChange={() => clearError("first_name")}
          />
          <Input
            label={t("auth.lastName")}
            name="last_name"
            autoComplete="family-name"
            error={errorText("last_name")}
            onChange={() => clearError("last_name")}
          />
        </div>
        <Input
          label={t("auth.email")}
          name="email"
          type="email"
          autoComplete="email"
          error={errorText("email")}
          onChange={() => clearError("email")}
        />
        <Input
          label={t("auth.password")}
          name="password"
          type="password"
          autoComplete="new-password"
          hint={t("auth.passwordHint")}
          error={errorText("password")}
          onChange={() => clearError("password")}
        />
        <Select
          label={t("auth.role")}
          name="role"
          defaultValue="student"
          options={ROLES.map((role) => ({ value: role, label: t(`auth.roles.${role}`) }))}
          hint={t("auth.roleHint")}
        />
        <Button type="submit" size="lg" fullWidth className={styles.submit}>
          {t("auth.submitRegister")}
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
