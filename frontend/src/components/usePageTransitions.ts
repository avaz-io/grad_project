import { useEffect } from "react";
import { flushSync } from "react-dom";
import { useNavigate } from "react-router-dom";

// Can this browser animate between pages with the View Transitions API?
export const supportsViewTransitions = typeof document !== "undefined" && "startViewTransition" in document;

// How deep a path is: "/" 0, "/courses" 1, "/courses/2" 2.
function depth(pathname: string) {
  return pathname.split("/").filter(Boolean).length;
}

// Smooth page changes. One click listener catches clicks on links to other
// pages of this site and wraps the move in document.startViewTransition():
// the browser takes a picture of the old page, React draws the new one, and
// the CSS in index.css animates between the two pictures.
//
// It does nothing (normal navigation) when the browser has no View
// Transitions API or the user prefers reduced motion; Layout fades the new
// page in for those browsers instead.
export function usePageTransitions() {
  const navigate = useNavigate();

  useEffect(() => {
    if (!supportsViewTransitions) return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    function handleClick(event: MouseEvent) {
      // Only a plain left click: Ctrl/Cmd/Shift-click still opens a new tab or window.
      if (reduceMotion.matches || event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

      const link = (event.target as Element | null)?.closest("a");
      if (!link || (link.target && link.target !== "_self") || link.hasAttribute("download")) return;
      // A component can mark a click as "not a real click" (the carousel does
      // after a drag); leave those to the component.
      if (link.closest("[data-ignore-click]")) return;

      const url = new URL(link.href);
      if (url.origin !== window.location.origin) return; // another website
      if (url.pathname === window.location.pathname) return; // same page, e.g. "#slots"

      // react-router's <Link> sees defaultPrevented and leaves the move to us.
      event.preventDefault();

      const from = depth(window.location.pathname);
      const to = depth(url.pathname);
      const root = document.documentElement;
      root.dataset.pageDirection = to > from ? "forward" : to < from ? "back" : "same";

      const transition = document.startViewTransition(() => {
        // flushSync makes React draw the new page right now, inside this
        // callback, so the browser's "after" picture shows it.
        flushSync(() => navigate(url.pathname + url.search + url.hash));
      });
      // If the browser has to skip the animation (for example the phone's
      // address bar resized the screen), the page has still changed: nothing to do.
      transition.ready.catch(() => {});
      transition.finished.finally(() => delete root.dataset.pageDirection);
    }

    // Capture phase: runs before react-router's own click handler on <Link>.
    document.addEventListener("click", handleClick, true);
    return () => document.removeEventListener("click", handleClick, true);
  }, [navigate]);
}
