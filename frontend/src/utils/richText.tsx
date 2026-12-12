import { Fragment } from "react";
import type { ReactNode } from "react";

// Headlines mix thin and bold words, and the bold words differ per language,
// so the translation files mark them: "Learn at <b>your level</b>".
// This turns that string into React elements. It only understands <b>,
// and never injects HTML, so a translation can not break the page.
export function withBold(text: string): ReactNode {
  // split() with a capture group keeps the bold parts at the odd positions:
  // "a <b>b</b> c" -> ["a ", "b", " c"]
  const parts = text.split(/<b>(.*?)<\/b>/);
  return parts.map((part, index) =>
    index % 2 === 1 ? <b key={index}>{part}</b> : <Fragment key={index}>{part}</Fragment>
  );
}
