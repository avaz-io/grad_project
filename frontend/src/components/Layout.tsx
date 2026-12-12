import { Outlet, useLocation } from "react-router-dom";

import Footer from "./Footer";
import styles from "./Layout.module.css";
import Navbar from "./Navbar";

// The frame around every page. <Outlet /> is where the current page is shown.
// The home page is full width (its hero runs edge to edge and its sections
// set their own width); every other page sits in the centred column.
export default function Layout() {
  const { pathname } = useLocation();
  const fullWidth = pathname === "/";

  return (
    <div className={styles.layout}>
      <Navbar />
      <main className={fullWidth ? styles.mainFull : styles.main}>
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
