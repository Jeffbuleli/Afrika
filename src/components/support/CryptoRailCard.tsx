"use client";

import Image from "next/image";
import { useCallback, useState } from "react";
import type { CryptoRail } from "@/lib/support-config";
import type { Locale } from "@/lib/i18n";

const COPY = {
  fr: {
    copy: "Copier l'adresse",
    copied: "Copié",
    explorer: "Vérifier sur l'explorateur",
    warnTrc20: "USDT sur TRON (TRC-20) uniquement.",
    warnEvm: "Bon réseau et bon actif avant envoi.",
  },
  en: {
    copy: "Copy address",
    copied: "Copied",
    explorer: "View on explorer",
    warnTrc20: "USDT on TRON (TRC-20) only.",
    warnEvm: "Match network and asset before sending.",
  },
} as const;

export function CryptoRailCard({
  rail,
  locale,
}: {
  rail: CryptoRail;
  locale: Locale;
}) {
  const t = COPY[locale];
  const [copied, setCopied] = useState(false);

  const onCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(rail.address);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      /* fallback */
    }
  }, [rail.address]);

  const warn = rail.warnKey === "trc20" ? t.warnTrc20 : t.warnEvm;

  return (
    <article className="flex flex-col border border-line bg-paper shadow-[0_1px_0_rgba(26,43,72,0.06)]">
      <div className="border-b border-line bg-paper-deep px-4 py-3 sm:px-5">
        <div className="flex items-baseline justify-between gap-2">
          <p className="text-xs uppercase tracking-[0.14em] text-accent-deep">
            {rail.asset}
          </p>
          <span className="rounded-sm border border-navy/15 bg-paper px-2 py-0.5 text-[0.65rem] font-medium uppercase tracking-wider text-navy">
            {rail.networkShort}
          </span>
        </div>
        <p className="mt-1 text-sm text-ink-soft">{rail.networkLabel}</p>
      </div>

      <div className="flex flex-1 flex-col items-center px-4 py-5 sm:px-5 sm:py-6">
        <div className="relative w-full max-w-[11rem] rounded-sm border-4 border-navy bg-white p-2 shadow-[inset_0_0_0_1px_rgba(26,43,72,0.08)] sm:max-w-[12.5rem] sm:p-3 lg:max-w-[13rem]">
          <Image
            src={rail.qrSrc}
            alt={`${rail.asset} ${rail.networkShort}`}
            width={200}
            height={200}
            className="aspect-square h-auto w-full object-contain"
            unoptimized
          />
        </div>

        <p className="mt-4 w-full break-all rounded-sm border border-line bg-paper-deep px-3 py-2.5 font-mono text-[0.65rem] leading-relaxed text-navy sm:mt-5 sm:text-xs">
          {rail.address}
        </p>

        <div className="mt-4 flex w-full flex-col gap-2 md:flex-row">
          <button
            type="button"
            onClick={onCopy}
            className="min-h-11 flex-1 bg-navy px-4 py-2.5 text-sm font-medium text-paper transition-colors hover:bg-accent-deep"
          >
            {copied ? t.copied : t.copy}
          </button>
          <a
            href={rail.explorerUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-11 flex-1 items-center justify-center border border-navy/25 bg-paper px-4 py-2.5 text-center text-sm font-medium text-navy transition-colors hover:border-accent hover:text-accent-deep"
          >
            {t.explorer}
          </a>
        </div>

        <p className="mt-4 text-xs leading-relaxed text-ink-soft">{warn}</p>
      </div>
    </article>
  );
}