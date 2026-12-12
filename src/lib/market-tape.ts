export type MarketTapeItem = {
  id: string;
  group: "crypto" | "commodity" | "fx";
  label: string;
  price: string;
  changePct: number | null;
};

export const CRYPTO_ASSETS = [
  {
    id: "bitcoin",
    symbol: "BTC",
    nameEn: "Bitcoin",
    nameFr: "Bitcoin",
    color: "#F7931A",
  },
  {
    id: "ethereum",
    symbol: "ETH",
    nameEn: "Ethereum",
    nameFr: "Ethereum",
    color: "#627EEA",
  },
  {
    id: "solana",
    symbol: "SOL",
    nameEn: "Solana",
    nameFr: "Solana",
    color: "#9945FF",
  },
  {
    id: "ripple",
    symbol: "XRP",
    nameEn: "XRP",
    nameFr: "XRP",
    color: "#23292F",
  },
  {
    id: "binancecoin",
    symbol: "BNB",
    nameEn: "BNB",
    nameFr: "BNB",
    color: "#F3BA2F",
  },
  {
    id: "pi-network",
    symbol: "PI",
    nameEn: "Pi Network",
    nameFr: "Pi Network",
    color: "#F4AF47",
  },
] as const;

export type CryptoMarketRow = {
  id: string;
  symbol: string;
  nameEn: string;
  nameFr: string;
  color: string;
  priceUsd: number | null;
  change24h: number | null;
};

const CRYPTO_IDS = CRYPTO_ASSETS.map((c) => ({ id: c.id, label: c.symbol }));

function fmtUsd(n: number, compact = false): string {
  if (!Number.isFinite(n)) return "—";
  if (n >= 10_000 && compact) {
    return `$${n.toLocaleString(undefined, { maximumFractionDigits: 0 })}`;
  }
  if (n >= 1000) {
    return `$${n.toLocaleString(undefined, { maximumFractionDigits: 0 })}`;
  }
  if (n >= 1) return `$${n.toFixed(2)}`;
  if (n >= 0.01) return `$${n.toFixed(4)}`;
  return `$${n.toFixed(6)}`;
}

function fmtFx(rate: number, code: string): string {
  if (!Number.isFinite(rate)) return "—";
  if (rate >= 100) {
    return `${rate.toLocaleString(undefined, { maximumFractionDigits: 0 })} ${code}`;
  }
  return `${rate.toFixed(4)} ${code}`;
}

async function fetchCrypto(): Promise<MarketTapeItem[]> {
  const ids = CRYPTO_IDS.map((c) => c.id).join(",");
  const url = `https://api.coingecko.com/api/v3/simple/price?ids=${ids}&vs_currencies=usd&include_24hr_change=true`;
  const res = await fetch(url, {
    signal: AbortSignal.timeout(12_000),
    next: { revalidate: 90 },
  });
  if (!res.ok) throw new Error(`coingecko ${res.status}`);
  const json = (await res.json()) as Record<
    string,
    { usd?: number; usd_24h_change?: number }
  >;
  return CRYPTO_IDS.map(({ id, label }) => {
    const row = json[id];
    const usd = row?.usd;
    return {
      id: `crypto-${label}`,
      group: "crypto" as const,
      label,
      price: usd != null ? fmtUsd(usd) : "—",
      changePct:
        row?.usd_24h_change != null && Number.isFinite(row.usd_24h_change)
          ? row.usd_24h_change
          : null,
    };
  });
}

async function fetchMetals(): Promise<MarketTapeItem[]> {
  const res = await fetch("https://api.metals.live/v1/spot", {
    signal: AbortSignal.timeout(10_000),
    next: { revalidate: 300 },
  });
  if (!res.ok) throw new Error(`metals ${res.status}`);
  const rows = (await res.json()) as Array<Record<string, number>>;
  const last = rows[rows.length - 1] || rows[0] || {};
  const pick = (key: string, label: string, mult = 1): MarketTapeItem => {
    const v = last[key];
    const n = typeof v === "number" ? v * mult : NaN;
    return {
      id: `cmd-${label}`,
      group: "commodity",
      label,
      price: Number.isFinite(n) ? fmtUsd(n) : "—",
      changePct: null,
    };
  };
  return [
    pick("gold", "Gold"),
    pick("silver", "Silver"),
    pick("platinum", "Plat."),
    pick("copper", "Copper", 1),
  ];
}

async function fetchFx(): Promise<MarketTapeItem[]> {
  const res = await fetch("https://open.er-api.com/v6/latest/USD", {
    signal: AbortSignal.timeout(12_000),
    next: { revalidate: 3600 },
  });
  if (!res.ok) throw new Error(`fx ${res.status}`);
  const json = (await res.json()) as {
    rates?: Record<string, number>;
  };
  const rates = json.rates || {};
  const codes = [
    { code: "EUR", label: "EUR" },
    { code: "CDF", label: "CDF" },
    { code: "RWF", label: "RWF" },
    { code: "UGX", label: "UGX" },
    { code: "SDG", label: "SDG" },
  ] as const;
  return codes.map(({ code, label }) => {
    const r = rates[code];
    return {
      id: `fx-${code}`,
      group: "fx" as const,
      label,
      price:
        code === "EUR" && r
          ? fmtFx(r, "€/USD")
          : r
            ? `1 USD = ${fmtFx(r, code)}`
            : "—",
      changePct: null,
    };
  });
}

export async function fetchCryptoRows(): Promise<CryptoMarketRow[]> {
  const ids = CRYPTO_ASSETS.map((c) => c.id).join(",");
  const url = `https://api.coingecko.com/api/v3/simple/price?ids=${ids}&vs_currencies=usd&include_24hr_change=true`;
  const res = await fetch(url, {
    signal: AbortSignal.timeout(12_000),
    next: { revalidate: 90 },
  });
  if (!res.ok) throw new Error(`coingecko ${res.status}`);
  const json = (await res.json()) as Record<
    string,
    { usd?: number; usd_24h_change?: number }
  >;
  return CRYPTO_ASSETS.map((asset) => {
    const row = json[asset.id];
    return {
      id: asset.id,
      symbol: asset.symbol,
      nameEn: asset.nameEn,
      nameFr: asset.nameFr,
      color: asset.color,
      priceUsd: row?.usd != null && Number.isFinite(row.usd) ? row.usd : null,
      change24h:
        row?.usd_24h_change != null && Number.isFinite(row.usd_24h_change)
          ? row.usd_24h_change
          : null,
    };
  });
}

export type MarketSnapshot = {
  items: MarketTapeItem[];
  crypto: CryptoMarketRow[];
};

export async function buildMarketTape(): Promise<MarketTapeItem[]> {
  const snap = await buildMarketSnapshot();
  return snap.items;
}

export async function buildMarketSnapshot(): Promise<MarketSnapshot> {
  const [cryptoTape, metals, fx, cryptoRows] = await Promise.all([
    fetchCrypto().catch(() => [] as MarketTapeItem[]),
    fetchMetals().catch(() => [] as MarketTapeItem[]),
    fetchFx().catch(() => [] as MarketTapeItem[]),
    fetchCryptoRows().catch(() => [] as CryptoMarketRow[]),
  ]);
  return {
    items: [...cryptoTape, ...metals, ...fx],
    crypto: cryptoRows,
  };
}

export async function fetchCryptoSparkline(
  coinId: "bitcoin" | "ethereum",
): Promise<{ prices: number[]; changePct: number | null }> {
  const url = `https://api.coingecko.com/api/v3/coins/${coinId}/market_chart?vs_currency=usd&days=7`;
  const res = await fetch(url, {
    signal: AbortSignal.timeout(12_000),
    next: { revalidate: 600 },
  });
  if (!res.ok) throw new Error(`chart ${res.status}`);
  const json = (await res.json()) as { prices?: [number, number][] };
  const prices = (json.prices || []).map((p) => p[1]).filter((n) => Number.isFinite(n));
  if (prices.length < 2) return { prices: [], changePct: null };
  const first = prices[0];
  const last = prices[prices.length - 1];
  const changePct = first ? ((last - first) / first) * 100 : null;
  return { prices, changePct };
}