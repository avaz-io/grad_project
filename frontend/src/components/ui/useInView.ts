import { useEffect, useRef, useState } from "react";

// Tells you when an element has scrolled into the screen.
// Used by Reveal (slide/fade in) and Section (divider line draws in).
// It only fires once: after the element has been seen it stays "in view",
// so content never disappears again when the user scrolls back up.
export function useInView<T extends Element>(threshold = 0.15) {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    // Old browsers without IntersectionObserver: just show everything.
    if (!("IntersectionObserver" in window)) {
      setInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          observer.disconnect();
        }
      },
      // The negative bottom margin starts the animation a little after the
      // element appears, so the user actually sees it happen.
      { threshold, rootMargin: "0px 0px -8% 0px" }
    );

    observer.observe(element);
    return () => observer.disconnect();
  }, [threshold]);

  return { ref, inView };
}
