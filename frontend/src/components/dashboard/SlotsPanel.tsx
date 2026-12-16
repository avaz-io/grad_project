import { useEffect, useState } from "react";
import type { FormEvent } from "react";

import { createSlots, deleteSlot, getMySlots } from "../../api/client";
import type { MySlot, User } from "../../api/types";
import { useApi } from "../../api/useApi";
import { useLanguage } from "../../context/LanguageContext";
import { detailErrorFrom, fieldErrorText, formErrorFor, nestedFieldErrorsFrom } from "../../utils/apiErrors";
import type { FormError } from "../../utils/apiErrors";
import { countText, formatDay, formatPrice, formatTime, tashkentDate, tashkentIso, tashkentToday } from "../../utils/format";
import { invalidFields } from "../../utils/validation";
import DataState from "../DataState";
import FormMessage from "../FormMessage";
import { Badge, Button, Input, Modal, Select, Switch } from "../ui";
import styles from "./SlotsPanel.module.css";

const DURATIONS = [30, 45, 60, 90, 120]; // minutes; the server allows 30-120
const REPEAT_WEEKS = [2, 3, 4, 5, 6, 7, 8]; // the server allows at most 8

type Day = { key: string; slots: MySlot[] };

// Slots sorted by start time -> one group per Tashkent day.
function groupByDay(slots: MySlot[]): Day[] {
  const days: Day[] = [];
  for (const slot of slots) {
    const key = tashkentDate(slot.starts_at);
    const last = days[days.length - 1];
    if (last && last.key === key) last.slots.push(slot);
    else days.push({ key, slots: [slot] });
  }
  return days;
}

const byStart = (a: MySlot, b: MySlot) => a.starts_at.localeCompare(b.starts_at);
const timeRange = (slot: MySlot) => `${formatTime(slot.starts_at)} – ${formatTime(slot.ends_at)}`;

// A tutor's or mentor's own time slots: the upcoming ones as time chips grouped
// by day, a form to add new ones and a confirmation before deleting one.
export default function SlotsPanel({ user }: { user: User }) {
  const { t, language } = useLanguage();
  const loaded = useApi(getMySlots);
  // A local copy, so adding and deleting update the list without loading it again.
  const [slots, setSlots] = useState<MySlot[]>([]);
  const [newIds, setNewIds] = useState<Set<number>>(new Set()); // these chips play the "added" animation
  const [toDelete, setToDelete] = useState<MySlot | null>(null);

  useEffect(() => {
    if (loaded.data) setSlots(loaded.data);
  }, [loaded.data]);

  const now = Date.now();
  const upcoming = slots.filter((slot) => new Date(slot.starts_at).getTime() > now).sort(byStart);

  function handleCreated(created: MySlot[]) {
    setSlots((previous) => [...previous, ...created]);
    setNewIds(new Set(created.map((slot) => slot.id)));
  }

  function handleDeleted(id: number) {
    setSlots((previous) => previous.filter((slot) => slot.id !== id));
    setToDelete(null);
  }

  return (
    <div className={styles.wrap}>
      <div className={styles.header}>
        <h2 className={styles.title}>{t("dashboard.mySlots")}</h2>
        {!loaded.loading && (
          <Badge variant="outline">
            <span className="tabular">{countText(t, "dashboard.slots.upcoming", upcoming.length)}</span>
          </Badge>
        )}
      </div>

      {/* Unverified hosts are not listed publicly, so their slots are not either. */}
      {user.verification_status !== "verified" && (
        <p className={styles.note}>
          <Badge variant="accent">{t("dashboard.pending")}</Badge>
          <span>{t("dashboard.slots.pendingNote")}</span>
        </p>
      )}

      <DataState loading={loaded.loading} error={loaded.error} onRetry={loaded.retry}>
        {upcoming.length === 0 ? (
          <p className={styles.empty}>{t("dashboard.slots.empty")}</p>
        ) : (
          <div className={styles.days}>
            {groupByDay(upcoming).map((day) => (
              <div key={day.key} className={styles.day}>
                <h3 className={styles.dayName}>{formatDay(day.slots[0].starts_at, language)}</h3>
                <ul className={styles.chips}>
                  {day.slots.map((slot, i) => (
                    <li
                      key={slot.id}
                      className={newIds.has(slot.id) ? styles.added : undefined}
                      style={{ ["--i" as string]: Math.min(i, 6) }}
                    >
                      <SlotChip slot={slot} onDelete={() => setToDelete(slot)} />
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </DataState>

      <AddSlotForm role={user.role} onCreated={handleCreated} />

      <DeleteSlotModal slot={toDelete} onClose={() => setToDelete(null)} onDeleted={handleDeleted} />
    </div>
  );
}

// ---------- One slot ----------

function SlotChip({ slot, onDelete }: { slot: MySlot; onDelete: () => void }) {
  const { t, language } = useLanguage();
  const time = <span className={`${styles.time} tabular`}>{timeRange(slot)}</span>;
  const price = <span className={`${styles.price} tabular`}>{formatPrice(slot.price, t)}</span>;

  // A booked slot can't be deleted, so it is not a button.
  if (slot.is_booked) {
    return (
      <div className={`${styles.chip} ${styles.booked}`}>
        {time}
        <span className={styles.bookedLabel}>{t("dashboard.slots.booked")}</span>
      </div>
    );
  }

  return (
    <button
      type="button"
      className={styles.chip}
      onClick={onDelete}
      aria-label={t("dashboard.slots.deleteLabel", {
        time: `${formatDay(slot.starts_at, language)}, ${timeRange(slot)}`,
      })}
    >
      {time}
      {price}
      <svg className={styles.cross} viewBox="0 0 16 16" width="12" height="12" fill="none" aria-hidden="true">
        <path d="M4 4l8 8M12 4 4 12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    </button>
  );
}

// ---------- Adding slots ----------

type AddField = "date" | "time" | "duration" | "price" | "repeat";

// API field -> the form field that shows its error.
const API_FIELDS = { starts_at: "time", duration_minutes: "duration", price: "price", repeat_weeks: "repeat" } as const;

function AddSlotForm({ role, onCreated }: { role: User["role"]; onCreated: (slots: MySlot[]) => void }) {
  const { t } = useLanguage();
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [duration, setDuration] = useState("60");
  const [price, setPrice] = useState("");
  const [repeat, setRepeat] = useState(false);
  const [weeks, setWeeks] = useState("4");
  const [errors, setErrors] = useState<Partial<Record<AddField, string>>>({});
  const [result, setResult] = useState<{ added: number } | FormError | null>(null);
  const [saving, setSaving] = useState(false);

  // Any change hides the old message and the changed field's error.
  function changed(field: AddField) {
    setErrors((previous) => ({ ...previous, [field]: undefined }));
    setResult(null);
  }

  function check(): Partial<Record<AddField, string>> {
    const found: Partial<Record<AddField, string>> = {};
    if (!date) found.date = "required";
    if (!time) found.time = "required";
    else if (date && new Date(tashkentIso(date, time)).getTime() <= Date.now()) found.time = "slotPast";
    if (price.trim() !== "" && Number(price) < 0) found.price = "priceNegative";
    return found;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const found = check();
    setErrors(found);
    setResult(null);
    if (invalidFields(found).length > 0) return;

    setSaving(true);
    try {
      const created = await createSlots({
        starts_at: tashkentIso(date, time), // the user types Tashkent time
        duration_minutes: Number(duration),
        // Empty price: the server uses the hourly rate or the session price.
        ...(price.trim() !== "" && { price: price.trim() }),
        repeat_weeks: repeat ? Number(weeks) : 1,
      });
      onCreated(created);
      setResult({ added: created.length });
      setTime(""); // ready for the next time on the same day
    } catch (error) {
      const fromServer = nestedFieldErrorsFrom(error, Object.keys(API_FIELDS) as (keyof typeof API_FIELDS)[]);
      const mapped: Partial<Record<AddField, string>> = {};
      for (const [apiField, message] of Object.entries(fromServer)) {
        mapped[API_FIELDS[apiField as keyof typeof API_FIELDS]] = message;
      }
      setErrors(mapped);
      if (invalidFields(mapped).length === 0) setResult(formErrorFor(error));
    } finally {
      setSaving(false);
    }
  }

  const error = (field: AddField) => fieldErrorText(t, errors[field]);
  const count = repeat ? Number(weeks) : 1;

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      <h3 className={styles.formTitle}>{t("dashboard.slots.addTitle")}</h3>
      <p className={styles.hint}>{t("dashboard.slots.timeZoneHint")}</p>

      <div className={styles.pair}>
        <Input
          label={t("dashboard.slots.date")}
          type="date"
          min={tashkentToday()}
          value={date}
          error={error("date")}
          onChange={(e) => {
            setDate(e.target.value);
            changed("date");
          }}
        />
        <Input
          label={t("dashboard.slots.start")}
          type="time"
          step={900} /* 15-minute steps in the browser's time picker */
          value={time}
          error={error("time")}
          onChange={(e) => {
            setTime(e.target.value);
            changed("time");
          }}
        />
      </div>

      <div className={styles.pair}>
        <Select
          label={t("fields.duration")}
          value={duration}
          options={DURATIONS.map((m) => ({ value: String(m), label: t("common.minutes", { count: m }) }))}
          error={error("duration")}
          onChange={(e) => {
            setDuration(e.target.value);
            changed("duration");
          }}
        />
        <Input
          label={t("fields.price")}
          type="number"
          inputMode="decimal"
          min={0}
          step={0.5}
          placeholder={t("dashboard.slots.pricePlaceholder")}
          hint={t(role === "tutor" ? "dashboard.slots.priceHintTutor" : "dashboard.slots.priceHintMentor")}
          value={price}
          error={error("price")}
          onChange={(e) => {
            setPrice(e.target.value);
            changed("price");
          }}
        />
      </div>

      <div className={styles.repeat}>
        <Switch
          checked={repeat}
          label={t("dashboard.slots.repeat")}
          onChange={(on) => {
            setRepeat(on);
            changed("repeat");
          }}
        />
        {repeat && (
          <Select
            className={styles.weeks}
            label={t("dashboard.slots.weeks")}
            value={weeks}
            options={REPEAT_WEEKS.map((n) => ({ value: String(n), label: t("dashboard.slots.forWeeks", { count: n }) }))}
            error={error("repeat")}
            onChange={(e) => {
              setWeeks(e.target.value);
              changed("repeat");
            }}
          />
        )}
      </div>

      {result && typeof result === "object" && (
        <FormMessage tone="success">{countText(t, "dashboard.slots.added", result.added)}</FormMessage>
      )}
      {typeof result === "string" && <FormMessage tone="error">{t(`auth.formErrors.${result}`)}</FormMessage>}

      <div>
        <Button type="submit" loading={saving}>
          {countText(t, "dashboard.slots.addButton", count)}
        </Button>
      </div>
    </form>
  );
}

// ---------- Deleting a slot ----------

type DeleteSlotModalProps = {
  slot: MySlot | null; // null = closed
  onClose: () => void;
  onDeleted: (id: number) => void;
};

function DeleteSlotModal({ slot, onClose, onDeleted }: DeleteSlotModalProps) {
  const { t, language } = useLanguage();
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Keep showing the last slot while the modal plays its closing animation.
  const [shown, setShown] = useState<MySlot | null>(slot);

  useEffect(() => {
    if (slot) {
      setShown(slot);
      setError(null);
    }
  }, [slot]);

  async function handleDelete() {
    if (!slot) return;
    setDeleting(true);
    setError(null);
    try {
      await deleteSlot(slot.id);
      onDeleted(slot.id);
    } catch (err) {
      // 409: it was booked in the meantime. Anything else: a general error.
      const detail = detailErrorFrom(err);
      setError(detail ? fieldErrorText(t, detail) ?? detail : t(`auth.formErrors.${formErrorFor(err)}`));
    } finally {
      setDeleting(false);
    }
  }

  return (
    <Modal
      open={slot !== null}
      onClose={onClose}
      title={t("dashboard.slots.deleteTitle")}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            {t("dashboard.slots.keep")}
          </Button>
          <Button onClick={handleDelete} loading={deleting}>
            {t("dashboard.slots.delete")}
          </Button>
        </>
      }
    >
      {shown && (
        <p className={styles.modalText}>
          {t("dashboard.slots.deleteText", {
            time: `${formatDay(shown.starts_at, language)}, ${timeRange(shown)}`,
          })}
        </p>
      )}
      {error && <FormMessage tone="error">{error}</FormMessage>}
    </Modal>
  );
}
