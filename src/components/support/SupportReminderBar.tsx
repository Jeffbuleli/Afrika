"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import type { Locale } from "@/lib/i18n";
import { SUPPORT_REMINDER } from "@/lib/support-config";
import {
  getArticleReadCount,
  incrementArticleReadCount,
  isSupportSnoozed,
  snoozeSupportPrompts,
} from "@/lib/support-reminder-client";

const COPY = {
  fr: {
    kicker: "Soutien",
    text: "Africa Insight est gratuit. Un don couvre l’hébergement.",
    cta: "Soutenir",
    later: "Plus tard",
  },
  en: {
    kicker: "Support",
    text: "Africa Insight is free. A gift helps keep it online.",
    cta: "Support",
    later: "Later",
  },
} as const;

function barEligible(pathname: string): boolean {
  if (pathname.includes("/support") || pathname.includes("/admin")) return false;
  if (isSupportSnoozed()) return false;
  const reads = getArticleReadCount();
  if (reads >= SUPPORT_REMINDER.articlesBeforeBar) return true;
  const home = /^\/(fr|en)\/?$/.test(pathname);
  return home && reads >= SUPPORT_REMINDER.articlesBeforeHomeBar;
}

export function SupportReminderBar({ locale }: { locale: Locale }) {
  const pathname = usePathname() || "";
  const [visible, setVisible] = useState(false);
  const t = COPY[locale];

  useEffect(() => {
    if (!barEligible(pathname)) {
      setVisible(false);
      return;
    }
    const delay =
      /^\/(fr|en)\/?$/.test(pathname) ? SUPPORT_REMINDER.homeBarDelayMs : 0;
    const id = window.setTimeout(() => setVisible(true), delay);
    return () => window.clearTimeout(id);
  }, [pathname]);

  if (!visible) return null;

  return (
    <div
      className="fixed bottom-0 left-0 right-0 z-40 border-t border-navy/20 bg-paper px-4 py-3 shadow-[0_-8px_32px_rgba(26,43,72,0.12)] sm:px-6"
      role="region"
      aria-label={t.kicker}
    >
      <div className="mx-auto flex max-w-6xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="text-[10px] uppercase tracking-[0.14em] text-accent-deep">
            {t.kicker}
          </p>
          <p className="text-sm text-ink">{t.text}</p>
        </div>
        <div className="flex shrink-0 gap-2">
          <button
            type="button"
            onClick={() => {
              snoozeSupportPrompts(SUPPORT_REMINDER.snoozeDays);
              setVisible(false);
            }}
            className="border border-line px-4 py-2 text-sm text-ink-soft"
          >
            {t.later}
          </button>
          <Link
            href={`/${locale}/support`}
            className="bg-navy px-4 py-2 text-sm font-medium text-paper"
          >
            {t.cta}
          </Link>
        </div>
      </div>
    </div>
  );
}

export function ArticleReadTracker() {
  useEffect(() => {
    incrementArticleReadCount();
  }, []);
  return null;
}