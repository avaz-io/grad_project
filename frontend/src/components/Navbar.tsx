import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";

import { useAuth } from "../context/AuthContext";
import { Language, useLanguage } from "../context/LanguageContext";
import styles from "./Navbar.module.css";
import { buttonClassName } from "./ui";
import UserMenu from "./UserMenu";

const SECTION_LINKS = [
  { to: "/courses", key: "nav.courses" },
  { to: "/tutors", key: "nav.tutors" },
  { to: "/mentors", key: "nav.mentors" },
  { to: "/lectures", key: "nav.lectures" },
];

// Each language is named in itself, so a visitor who can't read the current
// language still finds their own. Screen readers hear the full name.
const LANGUAGES: { code: Language; name: string }[] = [
  { code: "en", name: "English" },
  { code: "uz", name: "Oʻzbekcha" },
];

// Below this width the links move into the full-screen menu.
// Keep it the same as the @media rule in Navbar.module.css.
const MOBILE_QUERY = "(max-width: 1000px)";

// NavLink tells us if its page is open (also on its detail pages,
// e.g. /courses/3), so the active link can be marked.
function linkClass({ isActive }: { isActive: boolean }) {
  return isActive ? `${styles.link} ${styles.active}` : styles.link;
}

// EN / UZ: a cream marker slides behind the chosen language.
// --active (0 or 1) tells the CSS where to put the marker.
function LanguageSwitch() {
  const { language, setLanguage, t } = useLanguage();
  const active = LANGUAGES.findIndex((item) => item.code === language);

  return (
    <div
      className={styles.languageSwitch}
      role="group"
      aria-label={t("nav.language")}
      style={{ "--active": active } as CSSProperties}
    >
      <span className={styles.marker} aria-hidden="true" />
      {LANGUAGES.map((item) => (
        <button
          key={item.code}
          type="button"
          lang={item.code}
          className={styles.languageButton}
          aria-pressed={item.code === language}
          onClick={() => setLanguage(item.code)}
        >
          <span aria-hidden="true">{item.code.toUpperCase()}</span>
          <span className="visually-hidden">{item.name}</span>
        </button>
      ))}
    </div>
  );
}

export default function Navbar() {
  const { t } = useLanguage();
  const { user } = useAuth();
  const { pathname } = useLocation();
  // On narrow screens the links are behind the "Menu" button.
  const [menuOpen, setMenuOpen] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const closeMenu = () => setMenuOpen(false);

  // A new page (also the browser's Back button) closes the menu.
  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  // While the menu is open: the page behind it does not scroll, Escape closes
  // it, and it closes by itself if the window gets wide enough for the full bar.
  useEffect(() => {
    if (!menuOpen) return;

    const narrow = window.matchMedia(MOBILE_QUERY);
    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMenuOpen(false);
        toggleRef.current?.focus();
      }
    }
    function handleResize(event: MediaQueryListEvent) {
      if (!event.matches) setMenuOpen(false);
    }

    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKey);
    narrow.addEventListener("change", handleResize);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", handleKey);
      narrow.removeEventListener("change", handleResize);
    };
  }, [menuOpen]);

  return (
    <header className={styles.header} data-menu-open={menuOpen || undefined}>
      <nav className={styles.inner} aria-label={t("nav.label")}>
        <Link to="/" className={styles.logo}>
          {t("appName")}
        </Link>

        <button
          ref={toggleRef}
          type="button"
          className={styles.toggle}
          aria-expanded={menuOpen}
          aria-controls="site-menu"
          onClick={() => setMenuOpen(!menuOpen)}
        >
          <span className={styles.bars} aria-hidden="true">
            <span />
            <span />
          </span>
          {menuOpen ? t("nav.close") : t("nav.menu")}
        </button>

        {/* On wide screens this is the row of links; on narrow screens the
            same element becomes the full-screen menu (see the CSS). */}
        <div id="site-menu" className={styles.menu} data-open={menuOpen || undefined}>
          <ul className={styles.links}>
            {SECTION_LINKS.map((link, index) => (
              <li key={link.to} style={{ "--i": index } as CSSProperties}>
                <NavLink to={link.to} className={linkClass} onClick={closeMenu}>
                  {t(link.key)}
                </NavLink>
              </li>
            ))}
          </ul>

          <div className={styles.actions}>
            {/* Logged in: the first name with a small menu. Otherwise: Log in / Register. */}
            {user ? (
              <UserMenu onNavigate={closeMenu} />
            ) : (
              <>
                <NavLink to="/login" className={linkClass} onClick={closeMenu}>
                  {t("nav.login")}
                </NavLink>
                <Link
                  to="/register"
                  className={`${buttonClassName({ variant: "outline", size: "sm" })} ${styles.register}`}
                  onClick={closeMenu}
                >
                  {t("nav.register")}
                </Link>
              </>
            )}
            <LanguageSwitch />
          </div>
        </div>
      </nav>
    </header>
  );
}
