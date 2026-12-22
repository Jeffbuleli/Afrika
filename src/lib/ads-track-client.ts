import type { AdEventType, AdSlotId } from "@/lib/ads-slots";

export function trackAdEvent(input: {
  event: AdEventType;
  slot: AdSlotId;
  locale?: string;
  path?: string;
}) {
  if (typeof window === "undefined") return;
  const payload = JSON.stringify({
    event: input.event,
    slot: input.slot,
    locale: input.locale || null,
    path: input.path || window.location.pathname,
  });

  try {
    if (navigator.sendBeacon) {
      navigator.sendBeacon(
        "/api/analytics/ads",
        new Blob([payload], { type: "application/json" }),
      );
      return;
    }
  } catch {
    // fall through
  }

  void fetch("/api/analytics/ads", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: payload,
    keepalive: true,
  });
}
