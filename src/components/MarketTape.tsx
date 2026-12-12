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

/** Refresh spot prices often so the tape feels live. */
const POLL_MS = 5_000;

function ChangePill({ pct }: { pct: number | null }) {
  if (pct == null || !Number.isFinite(pct)) {
    return <span className="text-[0.7rem] text-ink-soft">—</span>;
  }
  const up = pct >= 0;
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-0.5 text-[0.7rem] font-semibold tabular-nums sm:text-xs ${
        up ? "text-emerald-600" : "text-rose-600"
      }`}
    >
      <span aria-hidden>{up ? "▲" : "▼"}</span>
      {up ? "+" : ""}
      {pct.toFixed(2)}%
    </span>
  );
}

function fmtPrice(n: number): string {
  if (n >= 10_000) {
    return `$${n.toLocaleString(undefined, { maximumFractionDigits: 0 })}`;
  }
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
      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-navy text-[0.55rem] font-bold text-paper sm:h-7 sm:w-7">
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
      className="h-6 w-6 shrink-0 rounded-full sm:h-7 sm:w-7"
      unoptimized
    />
  );
}

function CryptoTapeCell({ row }: { row: CryptoMarketRow }) {
  return (
    <div className="flex shrink-0 items-center gap-1.5 whitespace-nowrap px-4 sm:gap-2 sm:px-5">
      <CryptoIcon symbol={row.symbol} />
      <span className="text-[0.7rem] font-bold text-navy sm:text-xs">
        {row.symbol}
      </span>
      <span className="text-[0.7rem] font-semibold tabular-nums text-ink sm:text-sm">
        {row.priceUsd != null ? fmtPrice(row.priceUsd) : "—"}
      </span>
      <ChangePill pct={row.change24h} />
    </div>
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

  const loop = [...show, ...show];

  return (
    <div className="px-4 pb-2 pt-2 sm:px-6">
      <div className="mx-auto flex max-w-6xl items-stretch overflow-hidden rounded-md border border-line bg-paper shadow-[0_4px_20px_rgba(26,43,72,0.06)]">
        <div className="flex shrink-0 items-center gap-2 border-r border-line/80 bg-paper px-3 py-2.5 sm:px-4">
          <span className="relative flex h-2 w-2 shrink-0">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-40" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
          </span>
          <p className="whitespace-nowrap text-[0.65rem] font-bold uppercase tracking-[0.14em] text-navy sm:text-xs">
            {t.crypto}
          </p>
          <span className="hidden text-[0.6rem] text-ink-soft sm:inline">
            {t.live}
          </span>
        </div>
        <div className="relative min-w-0 flex-1 overflow-hidden py-2.5">
          <div className="tape-track flex items-center divide-x divide-line/80">
            {loop.map((row, i) => (
              <CryptoTapeCell key={`${row.id}-${i}`} row={row} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}