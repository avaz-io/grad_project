import { useState } from "react";
import type { FormEvent } from "react";
import { Link } from "react-router-dom";

import { ADMIN_URL } from "../api/client";
import type { ProfileRole } from "../api/client";
import type { InterfaceLanguage, Role, User, VerificationStatusValue } from "../api/types";
import RoleProfilePanel from "../components/dashboard/RoleProfilePanel";
import SlotsPanel from "../components/dashboard/SlotsPanel";
import FormMessage from "../components/FormMessage";
import { Avatar, Badge, Button, buttonClassName, Input, Reveal, Section, Select } from "../components/ui";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import { fieldErrorsFrom, fieldErrorText } from "../utils/apiErrors";
import { checkRequired, invalidFields } from "../utils/validation";
import styles from "./Dashboard.module.css";

// Educators, tutors and mentors also have a role profile (bio, prices, subjects...).
function hasRoleProfile(role: Role): role is ProfileRole {
  return role === "educator" || role === "tutor" || role === "mentor";
}

// The user's own page: their account and role profile on the left, and on the
// right the part that depends on their role (courses, time slots, or the admin link).
// Only reachable when logged in (RequireAuth in App.tsx).
export default function Dashboard() {
  const { t } = useLanguage();
  const { user } = useAuth();
  if (!user) return null; // never happens: RequireAuth checked it

  return (
    <Section
      first
      titleAs="h1"
      cornerLeft={t("dashboard.corner")}
      cornerRight={t(`auth.roles.${user.role}`)}
      // Built here, not in the translation, so a name can never change the markup.
      title={
        <>
          {t("dashboard.hello")} <b>{user.first_name}</b>
        </>
      }
      intro={t(`dashboard.intro.${user.role}`)}
    >
      <div className={styles.grid}>
        <div className={styles.column}>
          <Reveal from="side" index={0}>
            <ProfilePanel user={user} />
          </Reveal>
          {hasRoleProfile(user.role) && (
            <Reveal from="side" index={1}>
              <div className={styles.panel}>
                <RoleProfilePanel role={user.role} />
              </div>
            </Reveal>
          )}
        </div>
        <Reveal from="side" index={1}>
          <RolePanel user={user} />
        </Reveal>
      </div>
    </Section>
  );
}

// ---------- Profile: who you are, and the form to change it ----------

const LANGUAGE_OPTIONS: { value: InterfaceLanguage; label: string }[] = [
  { value: "en", label: "English" },
  { value: "uz", label: "Oʻzbekcha" },
];

const FIELDS = ["first_name", "last_name"] as const;
type Field = (typeof FIELDS)[number];

function ProfilePanel({ user }: { user: User }) {
  const { t } = useLanguage();
  const { updateProfile } = useAuth();
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [result, setResult] = useState<"saved" | "failed" | null>(null);
  const [saving, setSaving] = useState(false);
  const fullName = `${user.first_name} ${user.last_name}`;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const changes = {
      first_name: String(data.get("first_name")).trim(),
      last_name: String(data.get("last_name")).trim(),
      preferred_language: String(data.get("preferred_language")) as InterfaceLanguage,
    };

    const found = {
      first_name: checkRequired(changes.first_name),
      last_name: checkRequired(changes.last_name),
    };
    setErrors(found);
    setResult(null);
    const invalid = invalidFields(found);
    if (invalid.length > 0) {
      (form.elements.namedItem(invalid[0]) as HTMLInputElement).focus();
      return;
    }

    setSaving(true);
    try {
      // Saves on the server and, if the language changed, switches the site to it.
      await updateProfile(changes);
      setResult("saved");
    } catch (error) {
      const fromServer = fieldErrorsFrom(error, FIELDS);
      setErrors(fromServer);
      if (invalidFields(fromServer).length === 0) setResult("failed");
    } finally {
      setSaving(false);
    }
  }

  // Changing a field hides the old "Saved" message and that field's error.
  function handleChange(name?: Field) {
    setResult(null);
    if (name) setErrors((previous) => ({ ...previous, [name]: undefined }));
  }

  return (
    <div className={styles.panel}>
      <div className={styles.identity}>
        <Avatar name={fullName} size="md" />
        <div className={styles.identityText}>
          <h2 className={styles.name}>{fullName}</h2>
          <p className={styles.email}>{user.email}</p>
        </div>
      </div>

      <dl className={styles.facts}>
        <div>
          <dt>{t("dashboard.role")}</dt>
          <dd>
            <Badge variant="outline">{t(`auth.roles.${user.role}`)}</Badge>
          </dd>
        </div>
        {/* Only tutors and mentors have a status; for everyone else it is null. */}
        {user.verification_status && (
          <div>
            <dt>{t("dashboard.verification")}</dt>
            <dd>
              <VerificationStatus status={user.verification_status} />
            </dd>
          </div>
        )}
      </dl>

      <form className={styles.form} onSubmit={handleSubmit} noValidate>
        <h3 className={styles.formTitle}>{t("dashboard.editProfile")}</h3>
        <div className={styles.pair}>
          <Input
            label={t("auth.firstName")}
            name="first_name"
            autoComplete="given-name"
            defaultValue={user.first_name}
            error={fieldErrorText(t, errors.first_name)}
            onChange={() => handleChange("first_name")}
          />
          <Input
            label={t("auth.lastName")}
            name="last_name"
            autoComplete="family-name"
            defaultValue={user.last_name}
            error={fieldErrorText(t, errors.last_name)}
            onChange={() => handleChange("last_name")}
          />
        </div>
        <Select
          label={t("dashboard.language")}
          name="preferred_language"
          defaultValue={user.preferred_language}
          options={LANGUAGE_OPTIONS}
          hint={t("dashboard.languageHint")}
          onChange={() => handleChange()}
        />
        {result === "saved" && <FormMessage tone="success">{t("dashboard.saved")}</FormMessage>}
        {result === "failed" && <FormMessage tone="error">{t("dashboard.saveFailed")}</FormMessage>}
        <div>
          <Button type="submit" loading={saving}>
            {t("dashboard.save")}
          </Button>
        </div>
      </form>
    </div>
  );
}

// ---------- Verification (tutors and mentors) ----------

// The status comes with the user from /me/: "verified" or "pending".
function VerificationStatus({ status }: { status: VerificationStatusValue }) {
  const { t } = useLanguage();
  const verified = status === "verified";

  return (
    <span className={styles.status}>
      <Badge variant={verified ? "solid" : "accent"}>{t(`dashboard.${status}`)}</Badge>
      <span className={styles.muted}>{t(verified ? "dashboard.verifiedText" : "dashboard.pendingText")}</span>
    </span>
  );
}

// ---------- The role part ----------

// What students and educators see on the right. The placeholders are filled in
// spring (Iteration 2: courses).
const ROLE_PANELS = {
  student: { title: "dashboard.myCourses", text: "dashboard.studentEmpty", link: "/courses", linkText: "home.hero.ctaCourses" },
  educator: { title: "dashboard.myCourses", text: "dashboard.educatorEmpty", link: "/courses", linkText: "dashboard.seeMarketplace" },
};

function RolePanel({ user }: { user: User }) {
  const { t } = useLanguage();

  if (user.role === "admin") {
    return (
      <div className={`${styles.panel} ${styles.rolePanel}`}>
        <h2 className={styles.panelTitle}>{t("dashboard.adminTitle")}</h2>
        <p className={styles.text}>{t("dashboard.adminText")}</p>
        {/* A normal link, not a router <Link>: the Django admin is a different site. */}
        <a href={ADMIN_URL} className={buttonClassName({ size: "lg" })} target="_blank" rel="noopener noreferrer">
          {t("dashboard.openAdmin")}
        </a>
        <p className={styles.hint}>{t("dashboard.adminHint")}</p>
      </div>
    );
  }

  // Tutors and mentors manage their time slots here.
  if (user.role === "tutor" || user.role === "mentor") {
    return (
      <div className={styles.panel}>
        <SlotsPanel user={user} />
      </div>
    );
  }

  const panel = ROLE_PANELS[user.role];
  return (
    <div className={`${styles.panel} ${styles.rolePanel}`}>
      <div className={styles.panelHeader}>
        <h2 className={styles.panelTitle}>{t(panel.title)}</h2>
        <Badge variant="outline">{t("dashboard.spring")}</Badge>
      </div>
      <div className={styles.placeholder}>
        <p className={styles.text}>{t(panel.text)}</p>
        <Link to={panel.link} className={buttonClassName({ variant: "outline" })}>
          {t(panel.linkText)}
        </Link>
      </div>
    </div>
  );
}
