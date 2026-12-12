"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { Locale } from "@/lib/i18n";

type Coin = "bitcoin" | "ethereum";

const COPY = {
  fr: {
    title: "Crypto (indicatif)",
    hint: "7 derniers jours — non conseil financier.",
    btc: "Bitcoin",
    eth: "Ethereum",
    empty: "Marché indisponible.",
  },
  en: {
    title: "Crypto snapshot",
    hint: "Last 7 days — not financial advice.",
    btc: "Bitcoin",
    eth: "Ethereum",
    empty: "Market data unavailable.",
  },
} as const;

function sparkPath(values: number[], w: number, h: number, pad: number): string {
  if (values.length < 2) return "";
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const step = (w - pad * 2) / (values.length - 1);
  return values
    .map((v, i) => {
      const x = pad + i * step;
      const y = pad + (1 - (v - min) / span) * (h - pad * 2);
      return `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
}

export function ContactMarketPanel({ locale }: { locale: Locale }) {
  const t = COPY[locale];
  const [coin, setCoin] = useState<Coin>("bitcoin");
  const [prices, setPrices] = useState<number[]>([]);
  const [changePct, setChangePct] = useState<number | null>(null);

  const load = useCallback(async (c: Coin) => {
    try {
      const res = await fetch(`/api/market/chart?coin=${c}`, { cache: "no-store" });
      const json = (await res.json()) as {
        prices?: number[];
        changePct?: number | null;
      };
      if (res.ok && Array.isArray(json.prices) && json.prices.length > 1) {
        setPrices(json.prices);
        setChangePct(
          json.changePct != null && Number.isFinite(json.changePct)
            ? json.changePct
            : null,
        );
      }
    } catch {
      setPrices([]);
      setChangePct(null);
    }
  }, []);

  useEffect(() => {
    void load(coin);
    const id = window.setInterval(() => void load(coin), 5 * 60_000);
    return () => window.clearInterval(id);
  }, [coin, load]);

  const path = useMemo(() => sparkPath(prices, 320, 120, 8), [prices]);
  const up = (changePct ?? 0) >= 0;

  return (
    <div className="flex h-full min-h-[280px] flex-col border border-line bg-paper p-4 sm:p-5 lg:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-navy">
            {t.title}
          </p>
          <p className="mt-1 text-xs text-ink-soft">{t.hint}</p>
        </div>
        <div className="flex gap-1 rounded-sm border border-line p-0.5">
          {(
            [
              ["bitcoin", t.btc],
              ["ethereum", t.eth],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setCoin(id)}
              className={
                coin === id
                  ? "bg-navy px-2.5 py-1 text-[0.65rem] font-semibold uppercase tracking-wider text-paper"
                  : "px-2.5 py-1 text-[0.65rem] font-semibold uppercase tracking-wider text-ink-soft hover:text-ink"
              }
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 flex flex-1 flex-col justify-center">
        {path ? (
          <>
            {changePct != null ? (
              <p
                className={`mb-2 text-sm font-semibold tabular-nums ${
                  up ? "text-emerald-700" : "text-rose-600"
                }`}
              >
                {up ? "+" : ""}
                {changePct.toFixed(2)}% · 7d
              </p>
            ) : null}
            <svg
              viewBox="0 0 320 120"
              className="h-auto w-full max-h-36 text-accent-deep"
              role="img"
              aria-hidden
            >
              <defs>
                <linearGradient id="spark-fill" x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0%" stopColor="currentColor" stopOpacity="0.18" />
                  <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path
                d={`${path} L312,112 L8,112 Z`}
                fill="url(#spark-fill)"
                stroke="none"
              />
              <path
                d={path}
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </>
        ) : (
          <p className="text-sm text-ink-soft">{t.empty}</p>
        )}
      </div>
    </div>
  );
}