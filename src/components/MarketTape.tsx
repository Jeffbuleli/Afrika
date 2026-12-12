"use client";

import { useCallback, useEffect, useState } from "react";
import type { Locale } from "@/lib/i18n";
import type { CryptoMarketRow, MarketTapeItem } from "@/lib/market-tape";

const COPY = {
  fr: {
    live: "En direct",
    crypto: "Marchés crypto",
    macro: "Matières & devises",
  },
  en: {
    live: "Live",
    crypto: "Crypto markets",
    macro: "Commodities & FX",
  },
} as const;

const POLL_MS = 90_000;
const FLIP_MS = 60_000;

function groupItems(items: MarketTapeItem[], group: MarketTapeItem["group"]) {
  return items.filter((i) => i.group === group);
}

function ChangePill({ pct }: { pct: number | null }) {
  if (pct == null || !Number.isFinite(pct)) {
    return <span className="text-xs text-ink-soft">—</span>;
  }
  const up = pct >= 0;
  return (
    <span
      className={`inline-flex items-center gap-0.5 text-xs font-semibold tabular-nums ${
        up ? "text-emerald-600" : "text-rose-600"
      }`}
    >
      <span aria-hidden>{up ? "↑" : "↓"}</span>
      {up ? "+" : ""}
      {pct.toFixed(2)}%
    </span>
  );
}

function CoinDot({
  row,
}: {
  row: Pick<CryptoMarketRow, "symbol" | "color">;
}) {
  return (
    <span
      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[0.6rem] font-bold text-white"
      style={{ backgroundColor: row.color }}
      aria-hidden
    >
      {row.symbol.slice(0, 1)}
    </span>
  );
}

function fmtPrice(n: number): string {
  if (n >= 1000) {
    return `$${n.toLocaleString(undefined, { maximumFractionDigits: 0 })}`;
  }
  if (n >= 1) return `$${n.toFixed(2)}`;
  return `$${n.toFixed(4)}`;
}

function CryptoStrip({ rows }: { rows: CryptoMarketRow[] }) {
  const show = rows.filter((r) => r.priceUsd != null).slice(0, 6);
  if (!show.length) return null;
  return (
    <div className="flex min-w-0 flex-1 items-stretch divide-x divide-line overflow-x-auto">
      {show.map((row) => (
        <div
          key={row.id}
          className="flex min-w-[9.5rem] flex-1 items-center gap-2.5 px-3 py-2 sm:min-w-0 sm:px-5 sm:py-2.5"
        >
          <CoinDot row={row} />
          <div className="min-w-0 text-left">
            <p className="text-xs font-bold text-navy">{row.symbol}</p>
            <p className="truncate text-sm font-semibold tabular-nums text-ink">
              {row.priceUsd != null ? fmtPrice(row.priceUsd) : "—"}
            </p>
          </div>
          <ChangePill pct={row.change24h} />
        </div>
      ))}
    </div>
  );
}

function MacroStrip({ items }: { items: MarketTapeItem[] }) {
  if (!items.length) return null;
  return (
    <div className="flex min-w-0 flex-1 items-stretch divide-x divide-line overflow-x-auto">
      {items.map((item) => (
        <div
          key={item.id}
          className="flex min-w-[10rem] flex-1 flex-col justify-center px-3 py-2 sm:px-5 sm:py-2.5"
        >
          <p className="text-[0.65rem] font-bold uppercase tracking-[0.12em] text-navy">
            {item.label}
          </p>
          <p className="truncate text-sm font-medium tabular-nums text-ink">
            {item.price}
          </p>
          <ChangePill pct={item.changePct} />
        </div>
      ))}
    </div>
  );
}

export function MarketTape({ locale }: { locale: Locale }) {
  const t = COPY[locale];
  const [items, setItems] = useState<MarketTapeItem[]>([]);
  const [crypto, setCrypto] = useState<CryptoMarketRow[]>([]);
  const [mode, setMode] = useState<"crypto" | "macro">("crypto");

  const pull = useCallback(async () => {
    try {
      const res = await fetch("/api/market/tape", { cache: "no-store" });
      const json = (await res.json()) as {
        items?: MarketTapeItem[];
        crypto?: CryptoMarketRow[];
      };
      if (res.ok && Array.isArray(json.items)) setItems(json.items);
      if (res.ok && Array.isArray(json.crypto) && json.crypto.length) {
        setCrypto(json.crypto);
      }
    } catch {
      /* keep */
    }
  }, []);

  useEffect(() => {
    void pull();
    const id = window.setInterval(() => void pull(), POLL_MS);
    return () => window.clearInterval(id);
  }, [pull]);

  useEffect(() => {
    const id = window.setInterval(() => {
      setMode((m) => (m === "crypto" ? "macro" : "crypto"));
    }, FLIP_MS);
    return () => window.clearInterval(id);
  }, []);

  const macroItems = [
    ...groupItems(items, "commodity"),
    ...groupItems(items, "fx"),
  ];

  if (!crypto.length && !macroItems.length) return null;

  const heading = mode === "crypto" ? t.crypto : t.macro;

  return (
    <div className="px-4 pb-2 pt-2 sm:px-6">
      <div className="mx-auto max-w-6xl overflow-hidden rounded-md border border-line bg-paper shadow-[0_4px_20px_rgba(26,43,72,0.06)]">
        <div className="flex items-center gap-2 border-b border-line/80 px-3 py-2 sm:px-4">
          <span className="relative flex h-2 w-2 shrink-0">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-40" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
          </span>
          <p className="text-[0.65rem] font-bold uppercase tracking-[0.16em] text-navy sm:text-xs">
            {heading}
          </p>
          <span className="ml-auto text-[0.6rem] text-ink-soft">{t.live}</span>
        </div>
        <div className="relative min-h-[3.25rem]">
          <div
            className={`transition-opacity duration-500 ${
              mode === "crypto"
                ? "opacity-100"
                : "pointer-events-none absolute inset-0 opacity-0"
            }`}
            aria-hidden={mode !== "crypto"}
          >
            <CryptoStrip rows={crypto} />
          </div>
          <div
            className={`transition-opacity duration-500 ${
              mode === "macro"
                ? "opacity-100"
                : "pointer-events-none absolute inset-0 opacity-0"
            }`}
            aria-hidden={mode !== "macro"}
          >
            <MacroStrip items={macroItems} />
          </div>
        </div>
      </div>
    </div>
  );
}