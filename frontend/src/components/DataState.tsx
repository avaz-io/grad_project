import type { ReactNode } from "react";

import { useLanguage } from "../context/LanguageContext";
import styles from "./DataState.module.css";
import { Button } from "./ui";

type DataStateProps = {
  loading: boolean;
  error: boolean;
  notFound?: boolean; // the server said 404, so trying again will not help
  empty?: boolean;
  emptyContent?: ReactNode; // replaces the default "Nothing found." text
  onRetry: () => void;
  children: ReactNode;
};

// Shows "Loading...", an error (with a retry button), "not found" or "Nothing found."
// Only when the data is ready does it show its children.
export default function DataState({
  loading,
  error,
  notFound = false,
  empty = false,
  emptyContent,
  onRetry,
  children,
}: DataStateProps) {
  const { t } = useLanguage();

  if (loading) {
    return (
      <div className={styles.loading} role="status">
        <span className={styles.line} aria-hidden="true" />
        {t("common.loading")}
      </div>
    );
  }

  if (notFound) {
    return <p className={styles.message}>{t("common.notFound")}</p>;
  }

  if (error) {
    return (
      <div className={styles.error} role="alert">
        <p>{t("common.error")}</p>
        <Button variant="outline" size="sm" onClick={onRetry}>
          {t("common.retry")}
        </Button>
      </div>
    );
  }

  if (empty) {
    return emptyContent ? <>{emptyContent}</> : <p className={styles.message}>{t("common.empty")}</p>;
  }

  return <>{children}</>;
}
