"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { trackAdEvent } from "@/lib/ads-track-client";
import type { Locale } from "@/lib/i18n";

export const ADS_POPUP_EVENT = "ai-ads-popup";

const COPY = {
  fr: {
    kicker: "Publicité · Ads015",
    title: "Faites connaître votre activité à nos lecteurs",
    body: "Africa Insight est lu par des milliers de lecteurs. Présentez votre entreprise dans un espace clairement identifié, distinct de la rédaction.",
    later: "Plus tard",
    more: "En savoir plus",
    close: "Fermer",
  },
  en: {
    kicker: "Advertisement · Ads015",
    title: "Present your business to our readers",
    body: "Africa Insight is read by thousands of readers. Place your organisation in a clearly labelled space, kept separate from the newsroom.",
    later: "Later",
    more: "Learn more",
    close: "Close",
  },
} as const;

function setAdsPopupOpen(open: boolean) {
  window.dispatchEvent(new CustomEvent(ADS_POPUP_EVENT, { detail: { open } }));
}

export function ArticleAdsPopup({ locale }: { locale: Locale }) {
  const t = COPY[locale];
  const titleId = useId();
  const bodyId = useId();
  const moreRef = useRef<HTMLAnchorElement>(null);
  const [open, setOpen] = useState(false);
  const shown = useRef(false);

  useEffect(() => {
    const id = window.setTimeout(() => setOpen(true), 900);
    return () => window.clearTimeout(id);
  }, []);

  useEffect(() => {
    if (!open) {
      setAdsPopupOpen(false);
      return;
    }

    setAdsPopupOpen(true);
    if (!shown.current) {
      shown.current = true;
      trackAdEvent({ event: "popup_show", slot: "article-popup", locale });
      trackAdEvent({ event: "impression", slot: "article-popup", locale });
    }
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    moreRef.current?.focus();

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        trackAdEvent({ event: "popup_later", slot: "article-popup", locale });
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);

    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
      setAdsPopupOpen(false);
    };
  }, [locale, open]);

  function dismiss() {
    trackAdEvent({ event: "popup_later", slot: "article-popup", locale });
    setOpen(false);
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:items-center sm:p-6 md:p-8">
      <button
        type="button"
        aria-label={t.close}
        className="absolute inset-0 bg-[rgba(18,14,10,0.52)]"
        onClick={dismiss}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={bodyId}
        className="relative z-10 w-full max-w-[26.5rem] border border-line bg-paper shadow-[0_24px_64px_rgba(26,43,72,0.28)] sm:max-w-md md:max-w-[28rem]"
      >
        <div className="h-1 bg-navy" />
        <div className="px-5 pb-5 pt-5 sm:px-7 sm:pb-6 sm:pt-6">
          <div className="flex items-start justify-between gap-4">
            <p className="text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-accent-deep">
              {t.kicker}
            </p>
            <button
              type="button"
              onClick={dismiss}
              className="-mr-1 -mt-1 inline-flex h-9 w-9 items-center justify-center text-lg leading-none text-ink-soft hover:text-ink"
              aria-label={t.close}
            >
              ×
            </button>
          </div>
          <h2
            id={titleId}
            className="mt-3 text-[1.2rem] font-semibold leading-snug tracking-[-0.03em] text-navy sm:text-[1.4rem] md:text-[1.5rem]"
          >
            {t.title}
          </h2>
          <p
            id={bodyId}
            className="mt-3 text-sm leading-relaxed text-ink-soft sm:text-[0.95rem]"
          >
            {t.body}
          </p>
          <div className="mt-6 grid grid-cols-1 gap-2 min-[380px]:grid-cols-2 sm:gap-3">
            <button
              type="button"
              onClick={dismiss}
              className="inline-flex min-h-11 items-center justify-center border border-line bg-paper px-3 text-sm font-medium text-ink-soft hover:border-navy hover:text-navy"
            >
              {t.later}
            </button>
            <Link
              ref={moreRef}
              href={`/${locale}/ads?zone=Ads015#book`}
              onClick={() =>
                trackAdEvent({
                  event: "popup_cta",
                  slot: "article-popup",
                  locale,
                })
              }
              className="inline-flex min-h-11 items-center justify-center bg-navy px-3 text-sm font-medium text-paper hover:bg-navy/90"
            >
              {t.more}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
