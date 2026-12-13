import { useState } from "react";
import type { FormEvent } from "react";
import { Link, Navigate } from "react-router-dom";

import type { RegisterData } from "../api/types";
import AuthLayout from "../components/AuthLayout";
import FormMessage from "../components/FormMessage";
import { Button, Input, Select } from "../components/ui";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import { fieldErrorsFrom, fieldErrorText, FormError, formErrorFor } from "../utils/apiErrors";
import { checkEmail, checkNewPassword, checkRequired, invalidFields } from "../utils/validation";
import styles from "./Auth.module.css";

// The roles a person can pick when they sign up (admins are created by staff).
// The same values as SELF_REGISTER_ROLES in backend/apps/accounts/serializers.py.
const ROLES: RegisterData["role"][] = ["student", "educator", "tutor", "mentor"];

// The fields that can show an error, in form order.
const FIELDS = ["first_name", "last_name", "email", "password"] as const;
type Field = (typeof FIELDS)[number];
type RegisterErrors = Partial<Record<Field, string>>;

export default function Register() {
  const { t, language } = useLanguage();
  const { user, register } = useAuth();
  const [errors, setErrors] = useState<RegisterErrors>({});
  const [formError, setFormError] = useState<FormError | null>(null);
  const [sending, setSending] = useState(false);

  // register() also logs the new user in, so this sends them to their dashboard.
  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  // Typing in a field removes its error message.
  function clearError(name: Field) {
    setErrors((previous) => ({ ...previous, [name]: undefined }));
    setFormError(null);
  }

  // Move the cursor to the first field that needs fixing.
  function focusFirst(form: HTMLFormElement, found: RegisterErrors) {
    const invalid = invalidFields(found);
    if (invalid.length > 0) {
      (form.elements.namedItem(invalid[0]) as HTMLInputElement).focus();
    }
    return invalid.length > 0;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const details: RegisterData = {
      first_name: String(data.get("first_name")).trim(),
      last_name: String(data.get("last_name")).trim(),
      email: String(data.get("email")).trim(),
      password: String(data.get("password")),
      role: String(data.get("role")) as RegisterData["role"],
      // The account starts in the language the visitor is using right now.
      preferred_language: language,
    };

    const found: RegisterErrors = {
      first_name: checkRequired(details.first_name),
      last_name: checkRequired(details.last_name),
      email: checkEmail(details.email),
      password: checkNewPassword(details.password),
    };
    setErrors(found);
    setFormError(null);
    if (focusFirst(form, found)) return;

    setSending(true);
    try {
      await register(details);
      // Success: `user` is set, so the next render redirects (see above).
    } catch (error) {
      // The server's checks: e-mail already used, password too common...
      const fromServer = fieldErrorsFrom(error, FIELDS);
      setErrors(fromServer);
      if (!focusFirst(form, fromServer)) {
        setFormError(formErrorFor(error));
      }
      setSending(false);
    }
  }

  // The error text for a field, in the current language.
  const errorText = (name: Field) => fieldErrorText(t, errors[name]);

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
        {formError && <FormMessage tone="error">{t(`auth.formErrors.${formError}`)}</FormMessage>}
        <Button type="submit" size="lg" fullWidth loading={sending} className={styles.submit}>
          {t("auth.submitRegister")}
        </Button>
      </form>
    </AuthLayout>
  );
}
