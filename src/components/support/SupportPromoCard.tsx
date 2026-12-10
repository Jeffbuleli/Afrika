"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { Locale } from "@/lib/i18n";
import {
  hidePromoThisSession,
  isPromoHiddenThisSession,
  isSupportSnoozed,
} from "@/lib/support-reminder-client";

const COPY = {
  fr: {
    kicker: "Soutien éditorial",
    title: "Gratuit à lire — un don couvre serveurs et sécurité.",
    body: "Mobile Money (RDC) ou stablecoins. Aucune influence sur la ligne éditoriale.",
    cta: "Soutenir",
    close: "Masquer pour cette visite",
  },
  en: {
    kicker: "Reader support",
    title: "Free to read — gifts help pay for hosting and security.",
    body: "Mobile money (DRC) or stablecoins. No effect on editorial independence.",
    cta: "Support",
    close: "Hide for this visit",
  },
} as const;

export function SupportPromoCard({
  locale,
  placement,
}: {
  locale: Locale;
  placement: "article" | "home";
}) {
  const t = COPY[locale];
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (isSupportSnoozed() || isPromoHiddenThisSession()) return;
    setVisible(true);
  }, [placement]);

  if (!visible) return null;

  return (
    <aside
      aria-label={t.kicker}
      className="mx-auto my-6 w-full max-w-3xl border border-navy/15 bg-paper-deep px-4 py-5 shadow-[0_1px_0_rgba(26,43,72,0.06)] sm:my-8 sm:px-6 sm:py-6 md:flex md:items-center md:justify-between md:gap-6 lg:px-8"
    >
      <div className="flex min-w-0 flex-1 flex-col gap-4 md:flex-row md:items-center md:justify-between md:gap-6">
        <div className="min-w-0 flex-1">
          <p className="text-[10px] uppercase tracking-[0.16em] text-ink-soft">
            {t.kicker}
          </p>
          <p className="mt-2 text-base font-semibold leading-snug text-navy">
            {t.title}
          </p>
          <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">
            {t.body}
          </p>
        </div>
        <div className="flex w-full shrink-0 flex-col gap-2 sm:w-auto md:items-end">
          <Link
            href={`/${locale}/support`}
            className="inline-flex min-h-11 w-full items-center justify-center bg-navy px-5 py-2.5 text-center text-sm font-medium text-paper transition-colors hover:bg-accent-deep sm:w-auto"
          >
            {t.cta}
          </Link>
          <button
            type="button"
            onClick={() => {
              hidePromoThisSession();
              setVisible(false);
            }}
            className="text-xs text-ink-soft underline-offset-2 hover:text-ink hover:underline"
          >
            {t.close}
          </button>
        </div>
      </div>
    </aside>
  );
}