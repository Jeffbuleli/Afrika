"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import type { Locale } from "@/lib/i18n";
import { SUPPORT_REMINDER } from "@/lib/support-config";

const STORAGE = {
  reads: "ai-sr-reads",
  snooze: "ai-sr-snooze",
  dismissed: "ai-sr-dismissed",
};

const COPY = {
  fr: {
    text: "Africa Insight est gratuit. Un petit don aide l’hébergement.",
    cta: "Soutenir",
    later: "Plus tard",
  },
  en: {
    text: "Africa Insight is free to read. A small tip helps keep it online.",
    cta: "Support",
    later: "Later",
  },
} as const;

function shouldShow(): boolean {
  try {
    const snooze = Number(localStorage.getItem(STORAGE.snooze) || 0);
    if (snooze && Date.now() < snooze) return false;
    const reads = Number(localStorage.getItem(STORAGE.reads) || 0);
    return reads >= SUPPORT_REMINDER.articlesBeforePrompt;
  } catch {
    return false;
  }
}

function snooze() {
  const ms = SUPPORT_REMINDER.snoozeDays * 24 * 60 * 60 * 1000;
  try {
    localStorage.setItem(STORAGE.snooze, String(Date.now() + ms));
    localStorage.setItem(STORAGE.dismissed, String(Date.now()));
  } catch {
    /* ignore */
  }
}

export function SupportReminderBar({ locale }: { locale: Locale }) {
  const pathname = usePathname() || "";
  const [visible, setVisible] = useState(false);
  const t = COPY[locale];

  useEffect(() => {
    if (pathname.includes("/support") || pathname.includes("/admin")) {
      setVisible(false);
      return;
    }
    setVisible(shouldShow());
  }, [pathname]);

  if (!visible) return null;

  return (
    <div
      className="fixed bottom-0 left-0 right-0 z-40 border-t border-line bg-paper-deep px-4 py-3 shadow-[0_-4px_24px_rgba(26,43,72,0.08)] sm:px-6"
      role="region"
      aria-label={t.cta}
    >
      <div className="mx-auto flex max-w-6xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-ink">{t.text}</p>
        <div className="flex shrink-0 gap-2">
          <button
            type="button"
            onClick={() => {
              snooze();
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
    try {
      const n = Number(localStorage.getItem(STORAGE.reads) || 0) + 1;
      localStorage.setItem(STORAGE.reads, String(n));
    } catch {
      /* ignore */
    }
  }, []);
  return null;
}