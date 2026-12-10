"use client";

import { useEffect } from "react";
import type { Locale } from "@/lib/i18n";

declare global {
  interface Window {
    adsbygoogle?: Record<string, unknown>[];
  }
}

export function AdSlot({
  client,
  slot,
  locale,
}: {
  client: string;
  slot: string;
  locale: Locale;
}) {
  useEffect(() => {
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {
      /* AdSense fills the unit when the script is ready */
    }
  }, [client, slot]);

  const label = locale === "fr" ? "Publicité" : "Advertisement";

  return (
    <aside aria-label={label} className="mx-auto my-8 w-full max-w-3xl">
      <p className="mb-2 text-[10px] uppercase tracking-[0.16em] text-ink-soft">
        {label}
      </p>
      <ins
        className="adsbygoogle"
        style={{ display: "block" }}
        data-ad-client={client}
        data-ad-slot={slot}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </aside>
  );
}
