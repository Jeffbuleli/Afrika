"use client";

import { useEffect, useRef } from "react";
import { trackAdEvent } from "@/lib/ads-track-client";
import type { Locale } from "@/lib/i18n";

export function AdsPageBeacon({ locale }: { locale: Locale }) {
  const sent = useRef(false);

  useEffect(() => {
    if (sent.current) return;
    sent.current = true;
    trackAdEvent({ event: "page_view", slot: "ads-page", locale });
  }, [locale]);

  return null;
}
