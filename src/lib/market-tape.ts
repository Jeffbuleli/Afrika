import {
  binanceUsdtSymbolToOkxInstId,
  fetchOkxSpotCandleSeries,
  fetchOkxTickerForBinanceSymbol,
} from "@/lib/okx-public";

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
    symbol: "BTCUSDT",
    ticker: "BTC",
    nameEn: "Bitcoin",
    nameFr: "Bitcoin",
  },
  {
    id: "ethereum",
    symbol: "ETHUSDT",
    ticker: "ETH",
    nameEn: "Ethereum",
    nameFr: "Ethereum",
  },
  {
    id: "solana",
    symbol: "SOLUSDT",
    ticker: "SOL",
    nameEn: "Solana",
    nameFr: "Solana",
  },
  {
    id: "ripple",
    symbol: "XRPUSDT",
    ticker: "XRP",
    nameEn: "XRP",
    nameFr: "XRP",
  },
  {
    id: "binancecoin",
    symbol: "BNBUSDT",
    ticker: "BNB",
    nameEn: "BNB",
    nameFr: "BNB",
  },
  {
    id: "pi",
    symbol: "PIUSDT",
    ticker: "PI",
    nameEn: "Pi Network",
    nameFr: "Pi Network",
  },
] as const;

export type CryptoMarketRow = {
  id: string;
  symbol: string;
  nameEn: string;
  nameFr: string;
  priceUsd: number | null;
  change24h: number | null;
};

function fmtUsd(n: number): string {
  if (!Number.isFinite(n)) return "—";
  if (n >= 1000) {
    return `$${n.toLocaleString(undefined, { maximumFractionDigits: 0 })}`;
  }
  if (n >= 1) return `$${n.toFixed(2)}`;
  if (n >= 0.01) return `$${n.toFixed(4)}`;
  return `$${n.toFixed(6)}`;
}

export async function fetchCryptoRows(): Promise<CryptoMarketRow[]> {
  const rows = await Promise.all(
    CRYPTO_ASSETS.map(async (asset) => {
      const t = await fetchOkxTickerForBinanceSymbol(asset.symbol);
      return {
        id: asset.id,
        symbol: asset.ticker,
        nameEn: asset.nameEn,
        nameFr: asset.nameFr,
        priceUsd: t?.last ?? null,
        change24h: t?.changePct24h ?? null,
      };
    }),
  );
  return rows;
}

function rowsToTapeItems(rows: CryptoMarketRow[]): MarketTapeItem[] {
  return rows.map((row) => ({
    id: `crypto-${row.symbol}`,
    group: "crypto" as const,
    label: row.symbol,
    price: row.priceUsd != null ? fmtUsd(row.priceUsd) : "—",
    changePct: row.change24h,
  }));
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
  const crypto = await fetchCryptoRows().catch(() => [] as CryptoMarketRow[]);
  return { items: rowsToTapeItems(crypto), crypto };
}

export async function fetchCryptoSparkline(
  coinId: "bitcoin" | "ethereum",
): Promise<{ prices: number[]; changePct: number | null }> {
  const sym = coinId === "bitcoin" ? "BTCUSDT" : "ETHUSDT";
  const instId = binanceUsdtSymbolToOkxInstId(sym);
  if (!instId) return { prices: [], changePct: null };
  const series = await fetchOkxSpotCandleSeries({
    instId,
    bar: "1H",
    limit: 168,
  });
  if (!series) return { prices: [], changePct: null };
  return {
    prices: series.points.map((p) => p.p),
    changePct: series.changePct,
  };
}