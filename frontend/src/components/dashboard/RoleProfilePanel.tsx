import { useState } from "react";
import type { FormEvent } from "react";

import { getMyProfile, getSubjects, updateMyProfile } from "../../api/client";
import type { ProfileRole } from "../../api/client";
import type { ContentLanguage, MyTutorSubject, Subject } from "../../api/types";
import { useApi } from "../../api/useApi";
import { useLanguage } from "../../context/LanguageContext";
import { fieldErrorText, formErrorFor, nestedFieldErrorsFrom } from "../../utils/apiErrors";
import type { FormError } from "../../utils/apiErrors";
import { subjectName } from "../../utils/format";
import { invalidFields } from "../../utils/validation";
import DataState from "../DataState";
import FormMessage from "../FormMessage";
import { Button, Input, Select, Textarea } from "../ui";
import LanguageChips from "./LanguageChips";
import styles from "./RoleProfilePanel.module.css";

// The fields of every role's profile in one shape. Each role saves only its own
// fields (FIELDS_OF below); the others just stay empty.
type Values = {
  bio: string;
  expertise: string; // educator
  topics: string; // mentor
  hourly_rate: string; // tutor
  default_price: string; // mentor
  languages: ContentLanguage[]; // tutor, mentor
  subjects: MyTutorSubject[]; // tutor
};
type Field = keyof Values;

const FIELDS_OF: Record<ProfileRole, Field[]> = {
  tutor: ["bio", "hourly_rate", "languages", "subjects"],
  mentor: ["bio", "topics", "default_price", "languages"],
  educator: ["bio", "expertise"],
};

// The two level scales, easiest first (the same lists as the backend).
const GENERAL_LEVELS = ["beginner", "intermediate", "advanced"];
const CEFR_LEVELS = ["a1", "a2", "b1", "b2", "c1", "c2"];

function toValues(profile: Partial<Values>): Values {
  return {
    bio: profile.bio ?? "",
    expertise: profile.expertise ?? "",
    topics: profile.topics ?? "",
    hourly_rate: profile.hourly_rate ?? "0",
    default_price: profile.default_price ?? "0",
    languages: profile.languages ?? [],
    subjects: profile.subjects ?? [],
  };
}

// "" -> "required", "-3" -> "priceNegative", "abc" -> "number"
function checkPrice(value: string): string | undefined {
  if (value.trim() === "") return "required";
  const amount = Number(value);
  if (Number.isNaN(amount)) return "number";
  return amount < 0 ? "priceNegative" : undefined;
}

// The role's own profile: what students see on the public tutor/mentor page.
export default function RoleProfilePanel({ role }: { role: ProfileRole }) {
  const { t } = useLanguage();
  const profile = useApi(() => getMyProfile(role), [role]);
  // Only tutors pick subjects; everyone else skips the request.
  const subjects = useApi(() => (role === "tutor" ? getSubjects() : Promise.resolve([])), [role]);

  return (
    <div className={styles.wrap}>
      <h2 className={styles.title}>{t(`dashboard.profile.title.${role}`)}</h2>
      <p className={styles.intro}>{t(`dashboard.profile.intro.${role}`)}</p>
      <DataState
        loading={profile.loading || subjects.loading}
        error={profile.error || subjects.error}
        onRetry={() => {
          profile.retry();
          subjects.retry();
        }}
      >
        {profile.data && (
          <ProfileForm role={role} initial={toValues(profile.data as Partial<Values>)} subjects={subjects.data ?? []} />
        )}
      </DataState>
    </div>
  );
}

type ProfileFormProps = {
  role: ProfileRole;
  initial: Values;
  subjects: Subject[];
};

function ProfileForm({ role, initial, subjects }: ProfileFormProps) {
  const { t, language } = useLanguage();
  const [values, setValues] = useState<Values>(initial);
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [result, setResult] = useState<"saved" | FormError | null>(null);
  const [saving, setSaving] = useState(false);
  const fields = FIELDS_OF[role];

  // Any change hides the old "Saved" message and that field's error.
  function change<F extends Field>(field: F, value: Values[F]) {
    setValues((previous) => ({ ...previous, [field]: value }));
    setErrors((previous) => ({ ...previous, [field]: undefined }));
    setResult(null);
  }

  function check(): Partial<Record<Field, string>> {
    const found: Partial<Record<Field, string>> = {};
    if (role === "tutor") found.hourly_rate = checkPrice(values.hourly_rate);
    if (role === "mentor") found.default_price = checkPrice(values.default_price);
    if (role === "tutor" && values.subjects.some((row) => row.subject === "")) found.subjects = "required";
    return found;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const found = check();
    setErrors(found);
    setResult(null);
    if (invalidFields(found).length > 0) return;

    // Send only this role's fields, and only what the server needs of each subject row.
    const changes: Record<string, unknown> = {};
    for (const field of fields) {
      changes[field] =
        field === "subjects"
          ? values.subjects.map(({ subject, min_level, max_level }) => ({ subject, min_level, max_level }))
          : typeof values[field] === "string"
            ? (values[field] as string).trim()
            : values[field];
    }

    setSaving(true);
    try {
      const saved = await updateMyProfile(role, changes);
      setValues(toValues(saved as Partial<Values>));
      setResult("saved");
    } catch (error) {
      const fromServer = nestedFieldErrorsFrom(error, fields);
      setErrors(fromServer);
      if (invalidFields(fromServer).length === 0) setResult(formErrorFor(error));
    } finally {
      setSaving(false);
    }
  }

  const error = (field: Field) => fieldErrorText(t, errors[field]);

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      <Textarea
        label={t("dashboard.profile.bio")}
        hint={t("dashboard.profile.bioHint")}
        value={values.bio}
        maxLength={2000}
        error={error("bio")}
        onChange={(e) => change("bio", e.target.value)}
      />

      {role === "educator" && (
        <Input
          label={t("dashboard.profile.expertise")}
          hint={t("dashboard.profile.expertiseHint")}
          value={values.expertise}
          maxLength={255}
          error={error("expertise")}
          onChange={(e) => change("expertise", e.target.value)}
        />
      )}

      {role === "mentor" && (
        <Input
          label={t("fields.topics")}
          hint={t("dashboard.profile.topicsHint")}
          value={values.topics}
          maxLength={255}
          error={error("topics")}
          onChange={(e) => change("topics", e.target.value)}
        />
      )}

      {role === "tutor" && (
        <PriceInput
          label={t("dashboard.profile.hourlyRate")}
          hint={t("dashboard.profile.hourlyRateHint")}
          value={values.hourly_rate}
          error={error("hourly_rate")}
          onChange={(value) => change("hourly_rate", value)}
        />
      )}

      {role === "mentor" && (
        <PriceInput
          label={t("fields.sessionPrice")}
          hint={t("dashboard.profile.sessionPriceHint")}
          value={values.default_price}
          error={error("default_price")}
          onChange={(value) => change("default_price", value)}
        />
      )}

      {role !== "educator" && (
        <LanguageChips
          label={t("dashboard.profile.languages")}
          value={values.languages}
          error={error("languages")}
          onChange={(languages) => change("languages", languages)}
        />
      )}

      {role === "tutor" && (
        <SubjectsEditor
          rows={values.subjects}
          subjects={subjects}
          error={error("subjects")}
          onChange={(rows) => change("subjects", rows)}
          nameOf={(subject) => subjectName(subject, language)}
        />
      )}

      {result === "saved" && <FormMessage tone="success">{t("dashboard.profile.saved")}</FormMessage>}
      {result && result !== "saved" && <FormMessage tone="error">{t(`auth.formErrors.${result}`)}</FormMessage>}
      <div>
        <Button type="submit" loading={saving}>
          {t("dashboard.profile.save")}
        </Button>
      </div>
    </form>
  );
}

type PriceInputProps = {
  label: string;
  hint: string;
  value: string;
  error?: string;
  onChange: (value: string) => void;
};

// A US-dollar amount. type="number" gives phones a number keyboard.
function PriceInput({ label, hint, value, error, onChange }: PriceInputProps) {
  return (
    <Input
      className={styles.price}
      label={label}
      hint={hint}
      type="number"
      inputMode="decimal"
      min={0}
      step={0.5}
      value={value}
      error={error}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}

// ---------- Subjects (tutors): one row per subject, with a level range ----------

type SubjectsEditorProps = {
  rows: MyTutorSubject[];
  subjects: Subject[];
  error?: string;
  onChange: (rows: MyTutorSubject[]) => void;
  nameOf: (subject: Subject) => string;
};

function SubjectsEditor({ rows, subjects, error, onChange, nameOf }: SubjectsEditorProps) {
  const { t } = useLanguage();
  const scaleOf = (slug: string) => (subjects.find((s) => s.slug === slug)?.uses_cefr ? CEFR_LEVELS : GENERAL_LEVELS);
  const levelOptions = (slug: string) => scaleOf(slug).map((level) => ({ value: level, label: t(`levels.${level}`) }));

  function update(index: number, row: MyTutorSubject) {
    onChange(rows.map((old, i) => (i === index ? row : old)));
  }

  // A new subject starts with its whole level range (easiest to hardest).
  function pickSubject(index: number, slug: string) {
    const scale = scaleOf(slug);
    update(index, { subject: slug, min_level: scale[0], max_level: scale[scale.length - 1] });
  }

  // Each subject can be picked once, so a row only offers the subjects not used elsewhere.
  function optionsFor(index: number) {
    const usedElsewhere = new Set(rows.filter((_, i) => i !== index).map((row) => row.subject));
    return subjects
      .filter((subject) => !usedElsewhere.has(subject.slug))
      .map((subject) => ({ value: subject.slug, label: nameOf(subject) }));
  }

  const canAdd = rows.length < subjects.length;

  return (
    <fieldset className={styles.subjects}>
      <legend className={styles.legend}>{t("dashboard.profile.subjects")}</legend>
      <p className={styles.hint}>{t("dashboard.profile.subjectsHint")}</p>

      {rows.length === 0 && <p className={styles.empty}>{t("dashboard.profile.noSubjects")}</p>}

      <ul className={styles.rows}>
        {rows.map((row, index) => (
          // Rows have no id of their own; the index is fine because rows are only added at the end.
          <li key={index} className={styles.row}>
            <Select
              label={t("fields.subject")}
              value={row.subject}
              placeholder={t("dashboard.profile.chooseSubject")}
              options={optionsFor(index)}
              onChange={(e) => pickSubject(index, e.target.value)}
            />
            <Select
              label={t("dashboard.profile.fromLevel")}
              value={row.min_level}
              options={levelOptions(row.subject)}
              disabled={row.subject === ""}
              onChange={(e) => update(index, { ...row, min_level: e.target.value })}
            />
            <Select
              label={t("dashboard.profile.toLevel")}
              value={row.max_level}
              options={levelOptions(row.subject)}
              disabled={row.subject === ""}
              onChange={(e) => update(index, { ...row, max_level: e.target.value })}
            />
            <Button
              variant="ghost"
              size="sm"
              className={styles.remove}
              aria-label={t("dashboard.profile.removeSubject", { n: index + 1 })}
              onClick={() => onChange(rows.filter((_, i) => i !== index))}
            >
              {t("dashboard.profile.remove")}
            </Button>
          </li>
        ))}
      </ul>

      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}

      {canAdd && (
        <div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => onChange([...rows, { subject: "", min_level: "", max_level: "" }])}
          >
            {t("dashboard.profile.addSubject")}
          </Button>
        </div>
      )}
    </fieldset>
  );
}
