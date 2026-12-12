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

  useEffect(() => {
    setItems(fallbackItems);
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

  if (!items.length) return null;

  const loop = [...items, ...items];
  const moreHref = `/${locale}/article/${items[0].slug}`;

  return (
    <div className="sticky z-30 px-4 pt-3 sm:px-6" style={{ top }}>
      <div className="mx-auto flex max-w-6xl items-stretch gap-2 overflow-hidden rounded-md bg-[#141c28] text-paper shadow-[0_8px_24px_rgba(0,0,0,0.18)] sm:gap-3">
        <div className="flex shrink-0 items-center gap-2 px-3 py-2.5 sm:px-4 sm:py-3">
          <span className="rounded-sm bg-accent-deep px-2.5 py-1 text-[0.65rem] font-bold uppercase tracking-[0.14em] text-paper sm:text-[0.7rem]">
            {t.label}
          </span>
        </div>
        <span
          className="my-3 w-px shrink-0 bg-paper/20 sm:my-3.5"
          aria-hidden
        />
        <div className="min-w-0 flex-1 overflow-hidden py-2.5 sm:py-3">
          <div className="ticker-track flex items-center gap-8">
            {loop.map((item, i) => (
              <Link
                key={`${item.slug}-${i}`}
                href={`/${locale}/article/${item.slug}`}
                className="shrink-0 whitespace-nowrap text-sm text-paper/95 transition-opacity hover:text-paper sm:text-[0.95rem]"
              >
                <span className="sr-only">{item.categoryLabel}: </span>
                {item.title}
                <span className="mx-4 text-paper/35" aria-hidden>
                  |
                </span>
              </Link>
            ))}
          </div>
        </div>
        <Link
          href={moreHref}
          className="flex shrink-0 items-center self-center px-3 text-xs font-semibold text-gold hover:text-gold/90 sm:px-4 sm:text-sm"
        >
          {t.more} →
        </Link>
      </div>
    </div>
  );
}