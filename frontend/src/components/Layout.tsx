import { useEffect, useLayoutEffect, useRef } from "react";
import { Outlet, useLocation, useNavigationType } from "react-router-dom";

import Footer from "./Footer";
import styles from "./Layout.module.css";
import Navbar from "./Navbar";
import { supportsViewTransitions, usePageTransitions } from "./usePageTransitions";

// The frame around every page. <Outlet /> is where the current page is shown.
// Pages are full width and set their own column: a <Section> or the
// detail-page frame centres the content and adds the side margins.
export default function Layout() {
  const { pathname } = useLocation();
  const navigationType = useNavigationType(); // "POP" = Back/Forward button (or the first load)
  const firstPage = useRef(true);

  usePageTransitions();

  // A new page starts at the top. Without this, opening a course from the
  // bottom of the list would show the course page already scrolled down.
  // A layout effect runs before the browser paints, so during a page
  // transition the "after" picture is already scrolled to the top.
  // "instant" overrides the smooth scrolling set in index.css.
  useLayoutEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname]);

  useEffect(() => {
    firstPage.current = false;
  }, []);

  // The fallback animation: a simple fade for browsers without the View
  // Transitions API, and for Back/Forward, which the click listener in
  // usePageTransitions cannot catch. Never on the very first page.
  const fadeIn = !firstPage.current && (!supportsViewTransitions || navigationType === "POP");

  return (
    <div className={styles.layout}>
      <Navbar />
      <main className={styles.main}>
        {/* key: a new page gets a new wrapper, so its fade-in plays again. */}
        <div key={pathname} className={fadeIn ? styles.fadeIn : undefined}>
          <Outlet />
        </div>
      </main>
      <Footer />
    </div>
  );
}
