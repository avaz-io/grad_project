import { useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";

import Footer from "./Footer";
import styles from "./Layout.module.css";
import Navbar from "./Navbar";

// The frame around every page. <Outlet /> is where the current page is shown.
// Pages are full width and set their own column: a <Section> or the
// detail-page frame centres the content and adds the side margins.
export default function Layout() {
  const { pathname } = useLocation();

  // A new page starts at the top. Without this, opening a course from the
  // bottom of the list would show the course page already scrolled down.
  // "instant" overrides the smooth scrolling set in index.css.
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname]);

  return (
    <div className={styles.layout}>
      <Navbar />
      <main className={styles.main}>
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
