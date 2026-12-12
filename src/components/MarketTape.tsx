"use client";

import { useCallback, useEffect, useState } from "react";
import type { Locale } from "@/lib/i18n";
import type { MarketTapeItem } from "@/lib/market-tape";

const LABELS = {
  fr: { title: "Marchés", crypto: "Crypto", commodity: "Matières", fx: "Devises" },
  en: { title: "Markets", crypto: "Crypto", commodity: "Commodities", fx: "FX" },
} as const;

const POLL_MS = 90_000;

function ChangeBadge({ pct }: { pct: number | null }) {
  if (pct == null || !Number.isFinite(pct)) {
    return (
      <span className="text-[0.65rem] tabular-nums text-ink-soft/80">—</span>
    );
  }
  const up = pct >= 0;
  return (
    <span
      className={`text-[0.65rem] font-semibold tabular-nums ${
        up ? "text-emerald-700" : "text-rose-600"
      }`}
    >
      {up ? "+" : ""}
      {pct.toFixed(2)}%
    </span>
  );
}

function TapeCard({ item }: { item: MarketTapeItem }) {
  return (
    <div className="mx-2 inline-flex shrink-0 items-center gap-2 rounded-sm border border-line/80 bg-paper px-3 py-2 shadow-[0_1px_0_rgba(26,43,72,0.04)] sm:mx-2.5 sm:gap-2.5 sm:px-3.5">
      <span className="text-[0.65rem] font-bold uppercase tracking-[0.14em] text-navy">
        {item.label}
      </span>
      <span className="max-w-[9rem] truncate text-xs font-medium tabular-nums text-ink sm:max-w-none sm:text-sm">
        {item.price}
      </span>
      <ChangeBadge pct={item.changePct} />
    </div>
  );
}

function groupItems(items: MarketTapeItem[], group: MarketTapeItem["group"]) {
  return items.filter((i) => i.group === group);
}

export function MarketTape({ locale }: { locale: Locale }) {
  const t = LABELS[locale];
  const [items, setItems] = useState<MarketTapeItem[]>([]);

  const pull = useCallback(async () => {
    try {
      const res = await fetch("/api/market/tape", { cache: "no-store" });
      const json = (await res.json()) as { items?: MarketTapeItem[] };
      if (res.ok && Array.isArray(json.items) && json.items.length) {
        setItems(json.items);
      }
    } catch {
      /* keep last tape */
    }
  }, []);

  useEffect(() => {
    void pull();
    const id = window.setInterval(() => void pull(), POLL_MS);
    return () => window.clearInterval(id);
  }, [pull]);

  if (!items.length) return null;

  const ordered = [
    ...groupItems(items, "crypto"),
    ...groupItems(items, "commodity"),
    ...groupItems(items, "fx"),
  ];
  const loopDesktop = [...ordered, ...ordered];

  const groups: { key: MarketTapeItem["group"]; label: string }[] = [
    { key: "crypto", label: t.crypto },
    { key: "commodity", label: t.commodity },
    { key: "fx", label: t.fx },
  ];

  return (
    <div
      className="border-b border-line bg-paper-deep/90 backdrop-blur-sm"
      aria-label={t.title}
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex items-center gap-2 border-b border-line/60 py-2 md:gap-3">
          <span className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-navy md:hidden">
            {t.title}
          </span>
        <div className="hidden items-center gap-3 md:flex md:flex-1">
          <span className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-navy">
            {t.title}
          </span>
          {groups.map((g) => (
            <span
              key={g.key}
              className="text-[0.6rem] uppercase tracking-[0.16em] text-ink-soft"
            >
              {g.label}
            </span>
          ))}
        </div>
      </div>
      <div className="overflow-x-auto overflow-y-hidden pb-1 md:overflow-hidden md:pb-0">
        <div className="tape-track flex w-max min-w-full gap-1 py-2.5 md:gap-0 md:py-3">
          <div className="flex md:hidden">
            {ordered.map((item) => (
              <TapeCard key={item.id} item={item} />
            ))}
          </div>
          <div className="hidden md:flex">
            {loopDesktop.map((item, i) => (
              <TapeCard key={`${item.id}-${i}`} item={item} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}