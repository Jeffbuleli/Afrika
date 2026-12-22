"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { adSlotCode, type AdSlotId } from "@/lib/ads-slots";
import { trackAdEvent } from "@/lib/ads-track-client";
import type { Locale } from "@/lib/i18n";

const COPY = {
  fr: {
    kicker: "Publicité",
    example: "exemple",
    cta: "Réserver cet espace",
  },
  en: {
    kicker: "Advertisement",
    example: "example",
    cta: "Book this space",
  },
} as const;

export function HouseAdSlot({
  locale,
  slot,
  hint,
  className = "",
  tall = false,
}: {
  locale: Locale;
  slot: AdSlotId;
  hint?: string;
  className?: string;
  tall?: boolean;
}) {
  const t = COPY[locale];
  const code = adSlotCode(slot);
  const ref = useRef<HTMLAnchorElement>(null);
  const seen = useRef(false);
  const [size, setSize] = useState<string>(hint || "");

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const update = () => {
      const w = Math.round(node.clientWidth);
      const h = Math.round(node.clientHeight);
      if (w > 0 && h > 0) setSize(`${w} × ${h}`);
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.some(
          (entry) => entry.isIntersecting && entry.intersectionRatio >= 0.45,
        );
        if (!visible || seen.current) return;
        seen.current = true;
        trackAdEvent({ event: "impression", slot, locale });
      },
      { threshold: [0.45] },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [locale, slot]);

  return (
    <Link
      ref={ref}
      href={`/${locale}/ads${code ? `?zone=${code}` : ""}#book`}
      onClick={() => trackAdEvent({ event: "click", slot, locale })}
      className={`group flex flex-col items-center justify-center border border-dashed border-line bg-paper-deep/40 px-3 text-center transition-colors hover:border-navy/40 hover:bg-paper-deep/70 ${
        tall ? "min-h-[12.5rem] lg:min-h-[15.5rem] xl:min-h-[17.5rem]" : "min-h-[5.5rem]"
      } ${className}`}
    >
      <span className="text-[0.62rem] font-semibold uppercase tracking-[0.16em] text-ink-soft">
        {t.kicker} · {code || "Ads"}
      </span>
      <span className="mt-1 font-mono text-[0.7rem] text-navy">
        {size || hint || "—"}{" "}
        <span className="font-sans text-ink-soft">({t.example})</span>
      </span>
      <span className="mt-2 text-[0.7rem] font-medium text-accent-deep group-hover:text-navy">
        {t.cta}
      </span>
    </Link>
  );
}
