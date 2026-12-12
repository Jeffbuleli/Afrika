"use client";

import Image from "next/image";
import { useCallback, useEffect, useState } from "react";
import type { Locale } from "@/lib/i18n";
import { marketIconUrl } from "@/lib/market-icons";
import type { CryptoMarketRow } from "@/lib/market-tape";

const COPY = {
  fr: { live: "En direct", crypto: "Marchés crypto" },
  en: { live: "Live", crypto: "Crypto markets" },
} as const;

const POLL_MS = 60_000;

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

function fmtPrice(n: number): string {
  if (n >= 1000) {
    return `$${n.toLocaleString(undefined, { maximumFractionDigits: 0 })}`;
  }
  if (n >= 1) return `$${n.toFixed(2)}`;
  return `$${n.toFixed(4)}`;
}

function CryptoIcon({ symbol }: { symbol: string }) {
  const src = marketIconUrl(`${symbol}USDT`) ?? marketIconUrl(symbol);
  if (!src) {
    return (
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-navy text-[0.6rem] font-bold text-paper">
        {symbol.slice(0, 1)}
      </span>
    );
  }
  return (
    <Image
      src={src}
      alt=""
      width={28}
      height={28}
      className="h-7 w-7 shrink-0 rounded-full"
      unoptimized
    />
  );
}

export function MarketTape({ locale }: { locale: Locale }) {
  const t = COPY[locale];
  const [crypto, setCrypto] = useState<CryptoMarketRow[]>([]);

  const pull = useCallback(async () => {
    try {
      const res = await fetch("/api/market/tape", { cache: "no-store" });
      const json = (await res.json()) as { crypto?: CryptoMarketRow[] };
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

  const show = crypto.filter((r) => r.priceUsd != null);
  if (!show.length) return null;

  return (
    <div className="px-4 pb-2 pt-2 sm:px-6">
      <div className="mx-auto max-w-6xl overflow-hidden rounded-md border border-line bg-paper shadow-[0_4px_20px_rgba(26,43,72,0.06)]">
        <div className="flex items-center gap-2 border-b border-line/80 px-3 py-2 sm:px-4">
          <span className="relative flex h-2 w-2 shrink-0">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-40" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
          </span>
          <p className="text-[0.65rem] font-bold uppercase tracking-[0.16em] text-navy sm:text-xs">
            {t.crypto}
          </p>
          <span className="ml-auto text-[0.6rem] text-ink-soft">{t.live}</span>
        </div>
        <div className="flex min-w-0 items-stretch divide-x divide-line overflow-x-auto">
          {show.map((row) => (
            <div
              key={row.id}
              className="flex min-w-[9.5rem] flex-1 items-center gap-2.5 px-3 py-2.5 sm:min-w-0 sm:px-5"
            >
              <CryptoIcon symbol={row.symbol} />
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
      </div>
    </div>
  );
}