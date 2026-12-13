import { Link } from "react-router-dom";

import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import styles from "./Footer.module.css";

const EXPLORE_LINKS = [
  { to: "/courses", key: "nav.courses" },
  { to: "/tutors", key: "nav.tutors" },
  { to: "/mentors", key: "nav.mentors" },
  { to: "/lectures", key: "nav.lectures" },
];

const GUEST_LINKS = [
  { to: "/login", key: "nav.login" },
  { to: "/register", key: "nav.register" },
];

const USER_LINKS = [{ to: "/dashboard", key: "nav.dashboard" }];

// Editorial footer: the name large and thin, two link columns, and a thin
// bottom row with the copyright and the project credit.
export default function Footer() {
  const { t } = useLanguage();
  const { user } = useAuth();
  const accountLinks = user ? USER_LINKS : GUEST_LINKS;
  const year = new Date().getFullYear();

  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <div className={styles.brand}>
          <Link to="/" className={styles.wordmark}>
            {t("appName")}
          </Link>
          <p className={styles.about}>{t("footer.about")}</p>
        </div>

        <nav className={styles.column} aria-label={t("footer.explore")}>
          <h2 className={styles.heading}>{t("footer.explore")}</h2>
          {EXPLORE_LINKS.map((link) => (
            <Link key={link.to} to={link.to} className="grow-line">
              {t(link.key)}
            </Link>
          ))}
        </nav>

        <nav className={styles.column} aria-label={t("footer.account")}>
          <h2 className={styles.heading}>{t("footer.account")}</h2>
          {accountLinks.map((link) => (
            <Link key={link.to} to={link.to} className="grow-line">
              {t(link.key)}
            </Link>
          ))}
        </nav>

        <div className={styles.bottom}>
          <span>
            © {year} {t("appName")} · {t("footer.madeIn")}
          </span>
          <span>{t("footer.project")}</span>
        </div>
      </div>
    </footer>
  );
}
