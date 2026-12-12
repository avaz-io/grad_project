import { useEffect, useId, useRef } from "react";
import type { MouseEvent, ReactNode, SyntheticEvent } from "react";

import { useLanguage } from "../../context/LanguageContext";
import styles from "./Modal.module.css";

type ModalProps = {
  open: boolean;
  onClose: () => void; // called on Escape, the close button or a click outside
  title: string;
  children: ReactNode;
  footer?: ReactNode; // usually the action buttons
};

const prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Built on the native <dialog> element: the browser traps keyboard focus
// inside it, makes the page behind it inert and handles Escape for us.
// The parent owns the open/closed state, so the modal is fully controlled.
export default function Modal({ open, onClose, title, children, footer }: ModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const { t } = useLanguage();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
      // Focus the panel, not the close button, so screen readers start at
      // the title and no focus ring flashes on open. Tab still reaches it.
      panelRef.current?.focus();
      document.body.style.overflow = "hidden"; // stop the page scrolling behind
      return;
    }

    if (!open && dialog.open) {
      document.body.style.overflow = "";
      if (prefersReducedMotion()) {
        dialog.close();
        return;
      }
      // Play the closing animation first, then really close.
      dialog.dataset.closing = "true";
      const finish = () => {
        delete dialog.dataset.closing;
        dialog.close();
      };
      dialog.addEventListener("animationend", finish, { once: true });
    }
  }, [open]);

  // If the page changes while the modal is open, give the scroll back.
  useEffect(() => () => void (document.body.style.overflow = ""), []);

  // Escape fires "cancel". We stop the browser closing it on its own and let
  // the parent decide, so the closing animation still plays.
  function handleCancel(event: SyntheticEvent<HTMLDialogElement>) {
    event.preventDefault();
    onClose();
  }

  // A click on the dialog element itself (not its content) is a click on the backdrop.
  function handleClick(event: MouseEvent<HTMLDialogElement>) {
    if (event.target === event.currentTarget) onClose();
  }

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-labelledby={titleId}
      onCancel={handleCancel}
      onClick={handleClick}
    >
      <div ref={panelRef} className={styles.panel} tabIndex={-1}>
        <header className={styles.header}>
          <h2 id={titleId} className={styles.title}>
            {title}
          </h2>
          <button type="button" className={styles.close} onClick={onClose} aria-label={t("common.close")}>
            <svg viewBox="0 0 16 16" width="16" height="16" fill="none" aria-hidden="true">
              <path d="M3 3l10 10M13 3 3 13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </button>
        </header>
        <div className={styles.body}>{children}</div>
        {footer && <footer className={styles.footer}>{footer}</footer>}
      </div>
    </dialog>
  );
}
