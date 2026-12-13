import type { ReactNode } from "react";

import styles from "./FormMessage.module.css";

type FormMessageProps = {
  tone: "error" | "success";
  children: ReactNode;
};

// A message about the whole form: "Wrong e-mail or password", "Saved".
// Errors are announced at once (role="alert"); success politely (role="status").
// The colour is never the only signal: there is always a sentence.
export default function FormMessage({ tone, children }: FormMessageProps) {
  return (
    <p className={`${styles.message} ${styles[tone]}`} role={tone === "error" ? "alert" : "status"}>
      {children}
    </p>
  );
}
