import { useEffect, useRef, useState } from "react";
import type { FocusEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";

import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import { Avatar } from "./ui";
import styles from "./UserMenu.module.css";

type UserMenuProps = {
  onNavigate: () => void; // closes the full-screen menu on phones
};

// Shown in the navbar instead of "Log in / Register" when someone is logged in.
// Wide screens: the first name opens a small panel with Dashboard and Log out.
// Phones (inside the full-screen menu): the name and both items are always visible.
export default function UserMenu({ onNavigate }: UserMenuProps) {
  const { t } = useLanguage();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);

  // A new page closes the panel.
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  // While open: a click outside or Escape closes it.
  useEffect(() => {
    if (!open) return;

    function handlePointer(event: PointerEvent) {
      if (!wrapRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    }

    document.addEventListener("pointerdown", handlePointer);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("pointerdown", handlePointer);
      document.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  // Tabbing out of the panel closes it too.
  function handleBlur(event: FocusEvent<HTMLDivElement>) {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOpen(false);
  }

  function handleLogout() {
    logout();
    setOpen(false);
    onNavigate();
    navigate("/");
  }

  if (!user) return null;
  const fullName = `${user.first_name} ${user.last_name}`;

  return (
    <div ref={wrapRef} className={styles.user} onBlur={handleBlur}>
      <button
        ref={buttonRef}
        type="button"
        className={styles.button}
        aria-expanded={open}
        aria-controls="user-menu"
        onClick={() => setOpen(!open)}
      >
        <Avatar name={fullName} size="sm" className={styles.avatar} />
        <span className={styles.name}>{user.first_name}</span>
        <svg className={styles.chevron} viewBox="0 0 12 12" fill="none" aria-hidden="true">
          <path d="M2 4.5 6 8.5l4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {/* Phones only: the name as a heading above the two items. */}
      <p className={styles.mobileName}>{user.first_name}</p>

      <div id="user-menu" className={styles.panel} data-open={open || undefined}>
        <p className={styles.email}>{user.email}</p>
        <Link to="/dashboard" className={styles.item} onClick={onNavigate}>
          {t("nav.dashboard")}
        </Link>
        <button type="button" className={styles.item} onClick={handleLogout}>
          {t("nav.logout")}
        </button>
      </div>
    </div>
  );
}
