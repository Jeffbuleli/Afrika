/** Local icons under public/assets/crypto (aligned with McBuleli). */

const SLUG: Record<string, string> = {
  BTC: "btc",
  ETH: "eth",
  BNB: "bnb",
  SOL: "sol",
  XRP: "xrp",
};

export function marketIconUrl(symbol: string): string | null {
  const upper = symbol.toUpperCase();
  const base = upper.replace(/USDT$/i, "");
  if (base === "PI" || upper === "PI") return "/assets/crypto/pi.png";
  const slug = SLUG[base];
  if (!slug) return null;
  return `/assets/crypto/${slug}.png`;
}