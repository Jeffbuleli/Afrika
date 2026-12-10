/** Public publisher id (also printed in ads.txt). Env overrides it. */
const ADSENSE_CLIENT = "ca-pub-6054779032539514";

/** Google AdSense publisher id, read at request time (not baked into the client bundle). */
export function adsenseClient(): string | null {
  const raw = (
    process.env.ADSENSE_CLIENT ||
    process.env.NEXT_PUBLIC_ADSENSE_CLIENT ||
    ADSENSE_CLIENT
  ).trim();
  return /^ca-pub-\d+$/.test(raw) ? raw : null;
}

export function adsenseSlot(name: "ADSENSE_SLOT_HOME" | "ADSENSE_SLOT_ARTICLE"): string | null {
  const raw = (process.env[name] || "").trim();
  return /^\d{6,}$/.test(raw) ? raw : null;
}

/** ads.txt publisher field is `pub-…`, the script client is `ca-pub-…`. */
export function adsenseAdsTxtLine(client: string): string {
  const pub = client.replace(/^ca-/, "");
  return `google.com, ${pub}, DIRECT, f08c47fec0942fa0`;
}
