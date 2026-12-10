import { normalizeCodPhone } from "@/lib/pawapay/phone";

export const MOMO_OPTIONS = [
  { id: "airtel", label: "Airtel Money", pawapay: "AIRTEL_COD" },
  { id: "orange", label: "Orange Money", pawapay: "ORANGE_COD" },
  { id: "mpesa", label: "M-Pesa", pawapay: "VODACOM_MPESA_COD" },
] as const;

export type MomoProviderId = (typeof MOMO_OPTIONS)[number]["id"];

const PREFIX: { prefix: string; id: MomoProviderId | "africell" }[] = [
  { prefix: "81", id: "mpesa" },
  { prefix: "82", id: "mpesa" },
  { prefix: "83", id: "mpesa" },
  { prefix: "86", id: "mpesa" },
  { prefix: "80", id: "orange" },
  { prefix: "84", id: "orange" },
  { prefix: "85", id: "orange" },
  { prefix: "89", id: "orange" },
  { prefix: "97", id: "airtel" },
  { prefix: "98", id: "airtel" },
  { prefix: "99", id: "airtel" },
  { prefix: "96", id: "airtel" },
  { prefix: "90", id: "africell" },
  { prefix: "91", id: "africell" },
];
PREFIX.sort((a, b) => b.prefix.length - a.prefix.length);

export function detectMomoProvider(
  msisdn: string,
): MomoProviderId | "africell" | null {
  const n = normalizeCodPhone(msisdn);
  const local = n.startsWith("243") ? n.slice(3) : n;
  for (const row of PREFIX) {
    if (local.startsWith(row.prefix)) return row.id;
  }
  return null;
}

function toMethodKey(provider: string): MomoProviderId | "africell" | string {
  const u = provider.trim().toUpperCase();
  if (u === "AIRTEL" || u.includes("AIRTEL")) return "airtel";
  if (u === "ORANGE" || u.includes("ORANGE")) return "orange";
  if (u.includes("MPESA") || u.includes("VODACOM")) return "mpesa";
  if (u.includes("AFRICELL") || u.includes("AFRIMONEY")) return "africell";
  const low = provider.trim().toLowerCase();
  if (low === "airtel" || low === "orange" || low === "mpesa") return low;
  return low;
}

/**
 * PawaPay rejects when provider id ≠ phone network — prefer MSISDN detection.
 */
export function resolveMomoProvider(
  phone: string,
  selectedProvider: string,
): {
  method: MomoProviderId | "africell";
  detected: MomoProviderId | "africell" | null;
  matched: boolean;
} {
  const detected = detectMomoProvider(phone);
  const selected = toMethodKey(selectedProvider);
  if (detected === "africell") {
    return { method: "africell", detected, matched: false };
  }
  if (detected === "orange" || detected === "mpesa" || detected === "airtel") {
    const sel =
      selected === "orange" || selected === "mpesa" || selected === "airtel"
        ? selected
        : detected;
    return { method: detected, detected, matched: sel === detected };
  }
  if (selected === "orange" || selected === "mpesa" || selected === "airtel") {
    return { method: selected, detected: null, matched: true };
  }
  return { method: "orange", detected: null, matched: true };
}

export function toPawapayProviderId(provider: string): string {
  const m = toMethodKey(provider);
  if (m === "airtel") return "AIRTEL_COD";
  if (m === "orange") return "ORANGE_COD";
  if (m === "mpesa") return "VODACOM_MPESA_COD";
  const hit = MOMO_OPTIONS.find(
    (o) => o.id === m || o.pawapay === provider.toUpperCase(),
  );
  if (hit) return hit.pawapay;
  const upper = provider.trim().toUpperCase();
  if (upper.includes("AIRTEL")) return "AIRTEL_COD";
  if (upper.includes("ORANGE")) return "ORANGE_COD";
  if (upper.includes("MPESA") || upper.includes("VODACOM")) return "VODACOM_MPESA_COD";
  return provider.trim();
}