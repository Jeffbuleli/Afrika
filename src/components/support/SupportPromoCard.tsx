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
      className="mx-auto my-8 w-full max-w-3xl border border-navy/15 bg-paper-deep shadow-[0_1px_0_rgba(26,43,72,0.06)]"
    >
      <div className="flex flex-col gap-4 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-8 sm:py-6">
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
        <div className="flex shrink-0 flex-col gap-2 sm:items-end">
          <Link
            href={`/${locale}/support`}
            className="inline-block bg-navy px-5 py-2.5 text-center text-sm font-medium text-paper transition-colors hover:bg-accent-deep"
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