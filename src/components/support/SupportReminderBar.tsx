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

  useEffect(() => {
    const root = document.documentElement;
    if (!visible) {
      root.style.removeProperty("--support-reminder-inset");
      return;
    }
    root.style.setProperty(
      "--support-reminder-inset",
      "calc(5.5rem + env(safe-area-inset-bottom, 0px))"
    );
    return () => {
      root.style.removeProperty("--support-reminder-inset");
    };
  }, [visible]);

  if (!visible) return null;

  return (
    <div
      className="fixed bottom-0 left-0 right-0 z-40 border-t border-navy/20 bg-paper/95 px-4 py-3 shadow-[0_-8px_32px_rgba(26,43,72,0.12)] backdrop-blur-sm sm:px-6 md:py-4"
      style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
      role="region"
      aria-label={t.kicker}
    >
      <div className="mx-auto flex max-w-6xl flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="min-w-0 pr-0 md:pr-4">
          <p className="text-[10px] uppercase tracking-[0.14em] text-accent-deep">
            {t.kicker}
          </p>
          <p className="text-sm leading-snug text-ink md:text-base">{t.text}</p>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:flex sm:shrink-0 sm:gap-2">
          <button
            type="button"
            onClick={() => {
              snoozeSupportPrompts(SUPPORT_REMINDER.snoozeDays);
              setVisible(false);
            }}
            className="min-h-11 border border-line px-3 py-2 text-sm text-ink-soft sm:px-4"
          >
            {t.later}
          </button>
          <Link
            href={`/${locale}/support`}
            className="inline-flex min-h-11 items-center justify-center bg-navy px-3 py-2 text-center text-sm font-medium text-paper sm:px-5"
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