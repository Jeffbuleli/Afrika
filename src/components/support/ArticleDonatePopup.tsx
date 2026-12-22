"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import type { Locale } from "@/lib/i18n";

export const DONATE_POPUP_EVENT = "ai-donate-popup";

const COPY = {
  fr: {
    kicker: "Don",
    title: "Gardez Africa Insight en ligne",
    body: "La lecture reste gratuite. Un don volontaire finance l’hébergement et la sécurité, sans influence sur le reportage.",
    later: "Plus tard",
    donate: "Faire un don",
    close: "Fermer",
  },
  en: {
    kicker: "Donate",
    title: "Keep Africa Insight online",
    body: "Reading stays free. A voluntary gift covers hosting and security, with no influence on our reporting.",
    later: "Later",
    donate: "Donate",
    close: "Close",
  },
} as const;

function setDonatePopupOpen(open: boolean) {
  window.dispatchEvent(
    new CustomEvent(DONATE_POPUP_EVENT, { detail: { open } }),
  );
}

export function ArticleDonatePopup({ locale }: { locale: Locale }) {
  const t = COPY[locale];
  const titleId = useId();
  const bodyId = useId();
  const donateRef = useRef<HTMLAnchorElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const id = window.setTimeout(() => setOpen(true), 900);
    return () => window.clearTimeout(id);
  }, []);

  useEffect(() => {
    if (!open) {
      setDonatePopupOpen(false);
      return;
    }

    setDonatePopupOpen(true);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    donateRef.current?.focus();

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);

    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
      setDonatePopupOpen(false);
    };
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center p-4 sm:items-center sm:p-6">
      <button
        type="button"
        aria-label={t.close}
        className="absolute inset-0 bg-[rgba(18,14,10,0.52)]"
        onClick={() => setOpen(false)}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={bodyId}
        className="relative z-10 w-full max-w-[26.5rem] border border-line bg-paper shadow-[0_24px_64px_rgba(26,43,72,0.28)]"
      >
        <div className="h-1 bg-navy" />
        <div className="px-5 pb-5 pt-5 sm:px-7 sm:pb-6 sm:pt-6">
          <div className="flex items-start justify-between gap-4">
            <p className="text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-accent-deep">
              {t.kicker}
            </p>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="-mr-1 -mt-1 inline-flex h-9 w-9 items-center justify-center text-lg leading-none text-ink-soft hover:text-ink"
              aria-label={t.close}
            >
              ×
            </button>
          </div>
          <h2
            id={titleId}
            className="mt-3 text-[1.35rem] font-semibold leading-snug tracking-[-0.03em] text-navy sm:text-[1.5rem]"
          >
            {t.title}
          </h2>
          <p
            id={bodyId}
            className="mt-3 text-sm leading-relaxed text-ink-soft sm:text-[0.95rem]"
          >
            {t.body}
          </p>
          <div className="mt-6 grid grid-cols-2 gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="inline-flex min-h-11 items-center justify-center border border-line bg-paper px-3 text-sm font-medium text-ink-soft hover:border-navy hover:text-navy"
            >
              {t.later}
            </button>
            <Link
              ref={donateRef}
              href={`/${locale}/support`}
              className="inline-flex min-h-11 items-center justify-center bg-navy px-3 text-sm font-medium text-paper hover:bg-navy/90"
            >
              {t.donate}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
