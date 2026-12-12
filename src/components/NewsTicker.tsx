"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { Locale } from "@/lib/i18n";

export type TickerItem = {
  slug: string;
  title: string;
  categoryLabel: string;
};

const TREND_POLL_MS = 5 * 60_000;
const ROTATE_MS = 8_000;

const COPY = {
  fr: { label: "Tendances", more: "Lire plus" },
  en: { label: "Trends", more: "Read more" },
} as const;

export function NewsTicker({
  fallbackItems,
  locale,
}: {
  fallbackItems: TickerItem[];
  locale: Locale;
}) {
  const t = COPY[locale];
  const [top, setTop] = useState(0);
  const [items, setItems] = useState<TickerItem[]>(fallbackItems);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    setItems(fallbackItems);
    setIndex(0);
  }, [fallbackItems]);

  useEffect(() => {
    const header = document.querySelector<HTMLElement>("[data-site-header]");
    if (!header) return;
    const sync = () => setTop(header.getBoundingClientRect().height);
    sync();
    const observer = new ResizeObserver(sync);
    observer.observe(header);
    window.addEventListener("resize", sync);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", sync);
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    const pull = async () => {
      try {
        const res = await fetch(
          `/api/analytics/trending?locale=${encodeURIComponent(locale)}&limit=12`,
          { cache: "no-store" },
        );
        const json = (await res.json()) as { items?: TickerItem[] };
        if (
          !cancelled &&
          res.ok &&
          Array.isArray(json.items) &&
          json.items.length >= 3
        ) {
          setItems(json.items);
          setIndex(0);
        }
      } catch {
        /* keep */
      }
    };
    void pull();
    const id = window.setInterval(() => void pull(), TREND_POLL_MS);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, [locale]);

  useEffect(() => {
    if (items.length < 2) return;
    const id = window.setInterval(() => {
      setIndex((i) => (i + 1) % items.length);
    }, ROTATE_MS);
    return () => window.clearInterval(id);
  }, [items.length]);

  if (!items.length) return null;

  const current = items[index] ?? items[0];
  const href = `/${locale}/article/${current.slug}`;

  return (
    <div
      className="sticky z-30 px-4 pt-3 sm:px-6"
      style={{ top }}
    >
      <div className="mx-auto flex max-w-6xl items-center gap-3 rounded-md bg-[#141c28] px-3 py-2.5 text-paper shadow-[0_8px_24px_rgba(0,0,0,0.18)] sm:gap-4 sm:px-4 sm:py-3">
        <span className="shrink-0 rounded-sm bg-accent-deep px-2.5 py-1 text-[0.65rem] font-bold uppercase tracking-[0.14em] text-paper sm:px-3 sm:text-[0.7rem]">
          {t.label}
        </span>
        <span className="hidden h-5 w-px shrink-0 bg-paper/20 sm:block" aria-hidden />
        <Link
          href={href}
          className="min-w-0 flex-1 truncate text-sm text-paper/95 transition-opacity hover:text-paper sm:text-[0.95rem]"
          key={current.slug}
        >
          <span className="sr-only">{current.categoryLabel}: </span>
          {current.title}
        </Link>
        <Link
          href={href}
          className="shrink-0 text-xs font-semibold text-gold hover:text-gold/90 sm:text-sm"
        >
          {t.more} →
        </Link>
      </div>
    </div>
  );
}