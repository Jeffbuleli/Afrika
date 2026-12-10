export type CryptoRail = {
  id: "usdt-trc20" | "usdt-bep20" | "usdc-base";
  asset: "USDT" | "USDC";
  networkLabel: string;
  networkShort: string;
  address: string;
  qrSrc: string;
  explorerUrl: string;
  warnKey: "trc20" | "evm";
};

const EVM_DEFAULT = "0x2d2bb686e52bd85057adbfd1cd0a2b5a1e6ac4cd";
const TRC20_DEFAULT = "TKvQpcNsTQQJJkLHhtYDWn3q5kFN1Lm495";

function env(key: string, fallback: string): string {
  const v = process.env[key]?.trim();
  return v || fallback;
}

export function cryptoRails(): CryptoRail[] {
  const evm = env("NEXT_PUBLIC_SUPPORT_EVM_ADDRESS", EVM_DEFAULT);
  const trc20 = env("NEXT_PUBLIC_SUPPORT_USDT_TRC20", TRC20_DEFAULT);

  return [
    {
      id: "usdt-trc20",
      asset: "USDT",
      networkLabel: "TRON (TRC-20)",
      networkShort: "TRC-20",
      address: trc20,
      qrSrc: "/support/qr-usdt-bep20.jpg",
      explorerUrl: `https://tronscan.org/#/address/${trc20}`,
      warnKey: "trc20",
    },
    {
      id: "usdt-bep20",
      asset: "USDT",
      networkLabel: "BNB Smart Chain (BEP-20)",
      networkShort: "BEP-20",
      address: evm,
      qrSrc: "/support/qr-usdt-trc20.jpg",
      explorerUrl: `https://bscscan.com/address/${evm}`,
      warnKey: "evm",
    },
    {
      id: "usdc-base",
      asset: "USDC",
      networkLabel: "Base",
      networkShort: "Base",
      address: evm,
      qrSrc: "/support/qr-usdc-base.jpg",
      explorerUrl: `https://basescan.org/address/${evm}`,
      warnKey: "evm",
    },
  ];
}

export function momoAmountPresets(currency: "USD" | "CDF"): number[] {
  return currency === "CDF" ? [5000, 10000, 25000] : [5, 10, 20];
}

export function mobileMoneySupportEnabled(): boolean {
  return Boolean(process.env.PAWAPAY_API_TOKEN?.trim());
}

/** Client-side support reminder (localStorage). */
export const SUPPORT_REMINDER = {
  articlesBeforePrompt: 3,
  snoozeDays: 14,
  storageVersion: 1,
} as const;