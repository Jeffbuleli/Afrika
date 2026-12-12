"use client";

import Image from "next/image";
import { useCallback, useEffect, useState } from "react";
import type { Locale } from "@/lib/i18n";
import { marketIconUrl } from "@/lib/market-icons";
import type { CryptoMarketRow } from "@/lib/market-tape";

const COPY = {
  fr: {
    title: "Crypto — variation 24 h",
    asset: "Actif",
    price: "Prix (USD)",
    chg: "24 h",
    hint: "Données indicatives (CoinGecko). Pas un conseil financier.",
  },
  en: {
    title: "Crypto — 24h change",
    asset: "Asset",
    price: "Price (USD)",
    chg: "24h",
    hint: "Indicative data (CoinGecko). Not financial advice.",
  },
} as const;

const POLL_MS = 90_000;

function fmtPrice(n: number): string {
  if (n >= 1000) {
    return n.toLocaleString(undefined, {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    });
  }
  if (n >= 1) {
    return n.toLocaleString(undefined, {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  }
  return n.toLocaleString(undefined, {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 4,
    maximumFractionDigits: 6,
  });
}

export function CryptoMarketsTable({ locale }: { locale: Locale }) {
  const t = COPY[locale];
  const [rows, setRows] = useState<CryptoMarketRow[]>([]);

  const pull = useCallback(async () => {
    try {
      const res = await fetch("/api/market/tape", { cache: "no-store" });
      const json = (await res.json()) as { crypto?: CryptoMarketRow[] };
      if (res.ok && Array.isArray(json.crypto) && json.crypto.length) {
        setRows(json.crypto);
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

  if (!rows.length) return null;

  return (
    <section aria-labelledby="crypto-table-heading" className="h-full">
      <div>
        <h2
          id="crypto-table-heading"
          className="text-sm font-semibold tracking-[-0.02em] text-navy sm:text-base"
        >
          {t.title}
        </h2>
        <p className="mt-1 text-xs text-ink-soft">{t.hint}</p>

        <div className="mt-4 overflow-x-auto rounded-md border border-line">
          <table className="w-full min-w-[320px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-line bg-paper-deep text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-ink-soft">
                <th className="px-3 py-2.5 sm:px-4">{t.asset}</th>
                <th className="px-3 py-2.5 sm:px-4">{t.price}</th>
                <th className="px-3 py-2.5 text-right sm:px-4">{t.chg}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const pct = row.change24h;
                const up = pct != null && pct >= 0;
                const name = locale === "fr" ? row.nameFr : row.nameEn;
                return (
                  <tr
                    key={row.id}
                    className="border-b border-line/70 last:border-0 hover:bg-paper-deep/50"
                  >
                    <td className="px-3 py-3 sm:px-4">
                      <div className="flex items-center gap-2.5">
                        {(() => {
                          const src =
                            marketIconUrl(`${row.symbol}USDT`) ??
                            marketIconUrl(row.symbol);
                          return src ? (
                            <Image
                              src={src}
                              alt=""
                              width={32}
                              height={32}
                              className="h-8 w-8 shrink-0 rounded-full"
                              unoptimized
                            />
                          ) : (
                            <span
                              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-navy text-[0.65rem] font-bold text-paper"
                              aria-hidden
                            >
                              {row.symbol.slice(0, 2)}
                            </span>
                          );
                        })()}
                        <span>
                          <span className="font-semibold text-navy">
                            {row.symbol}
                          </span>
                          <span className="mt-0.5 block text-xs text-ink-soft">
                            {name}
                          </span>
                        </span>
                      </div>
                    </td>
                    <td className="px-3 py-3 font-medium tabular-nums text-ink sm:px-4">
                      {row.priceUsd != null ? fmtPrice(row.priceUsd) : "—"}
                    </td>
                    <td className="px-3 py-3 text-right sm:px-4">
                      {pct != null && Number.isFinite(pct) ? (
                        <span
                          className={`inline-flex items-center gap-1 font-semibold tabular-nums ${
                            up ? "text-emerald-600" : "text-rose-600"
                          }`}
                        >
                          <span aria-hidden>{up ? "↑" : "↓"}</span>
                          {up ? "+" : ""}
                          {pct.toFixed(2)}%
                        </span>
                      ) : (
                        <span className="text-ink-soft">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}