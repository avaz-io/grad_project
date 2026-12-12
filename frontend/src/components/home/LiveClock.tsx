import { useEffect, useState } from "react";

// Tashkent time is always GMT+5 (Uzbekistan has no summer time).
const formatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Tashkent",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hour12: false,
});

// "17:17:03 GMT+5", ticking every second.
export default function LiveClock({ label }: { label: string }) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer); // stop when the page closes
  }, []);

  return (
    // <time> tells the browser this is a time; aria-label gives it a meaning.
    // No aria-live: a screen reader must not announce every second.
    <time className="tabular" dateTime={now.toISOString()} aria-label={label}>
      {formatter.format(now)} GMT+5
    </time>
  );
}
