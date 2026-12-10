"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { Locale } from "@/lib/i18n";
import {
  detectMomoProvider,
  MOMO_OPTIONS,
  type MomoProviderId,
} from "@/lib/pawapay/momo-providers";
import { isValidCodMsisdn, normalizeCodPhone } from "@/lib/pawapay/phone";
import {
  defaultMomoAmount,
  momoAmountPresets,
} from "@/lib/support-config";

const COPY = {
  fr: {
    phone: "Téléphone (243…)",
    operator: "Opérateur",
    amount: "Montant",
    usd: "USD",
    cdf: "CDF",
    pay: "Payer",
    busy: "Envoi…",
    errPhone: "Numéro 243 requis (ex. 24389…).",
    errAfricell: "Orange, M-Pesa ou Airtel uniquement.",
    errPay: "Paiement refusé. Réessayez.",
    errNet: "Réseau indisponible.",
    hint: "Validez le dépôt sur votre téléphone (USSD).",
  },
  en: {
    phone: "Phone (243…)",
    operator: "Operator",
    amount: "Amount",
    usd: "USD",
    cdf: "CDF",
    pay: "Pay",
    busy: "Sending…",
    errPhone: "Use a 243 number (e.g. 24389…).",
    errAfricell: "Orange, M-Pesa or Airtel only.",
    errPay: "Payment declined. Try again.",
    errNet: "Network error.",
    hint: "Confirm the deposit on your phone (USSD).",
  },
} as const;

export function MobileMoneySupportForm({ locale }: { locale: Locale }) {
  const t = COPY[locale];
  const router = useRouter();
  const [phone, setPhone] = useState("");
  const [currency, setCurrency] = useState<"USD" | "CDF">("USD");
  const [amount, setAmount] = useState(10);
  const [paymentMethod, setPaymentMethod] = useState<MomoProviderId>("orange");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const detected = useMemo(() => {
    const n = normalizeCodPhone(phone);
    return n ? detectMomoProvider(n) : null;
  }, [phone]);

  const amounts = momoAmountPresets(currency);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    const normalized = normalizeCodPhone(phone);
    if (!isValidCodMsisdn(normalized)) {
      setErr(t.errPhone);
      return;
    }
    if (detected === "africell") {
      setErr(t.errAfricell);
      return;
    }
    const method =
      detected === "orange" || detected === "mpesa" || detected === "airtel"
        ? detected
        : paymentMethod;

    setBusy(true);
    try {
      const res = await fetch("/api/support/momo/deposit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone: normalized,
          paymentMethod: method,
          amount,
          currency,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        depositId?: string;
        message?: string;
      };
      if (!res.ok || !json.depositId) {
        setErr(json.message || t.errPay);
        return;
      }
      router.push(
        `/${locale}/support/payment/${encodeURIComponent(json.depositId)}`,
      );
    } catch {
      setErr(t.errNet);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="max-w-md space-y-4">
      <p className="text-xs text-ink-soft">{t.hint}</p>
      <label className="block text-sm">
        <span className="text-ink-soft">{t.phone}</span>
        <input
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          className="mt-1 w-full border border-line bg-paper px-3 py-2.5 text-sm text-navy"
          placeholder="243890000000"
        />
      </label>
      <label className="block text-sm">
        <span className="text-ink-soft">{t.operator}</span>
        <select
          value={
            detected === "orange" || detected === "mpesa" || detected === "airtel"
              ? detected
              : paymentMethod
          }
          onChange={(e) =>
            setPaymentMethod(e.target.value as MomoProviderId)
          }
          className="mt-1 w-full border border-line bg-paper px-3 py-2.5 text-sm text-navy"
        >
          {MOMO_OPTIONS.map((o) => (
            <option key={o.id} value={o.id}>
              {o.label}
            </option>
          ))}
        </select>
      </label>
      <fieldset>
        <legend className="text-sm text-ink-soft">{t.amount}</legend>
        <div className="mt-2 flex gap-2">
          <button
            type="button"
            onClick={() => {
              setCurrency("USD");
              setAmount(defaultMomoAmount("USD"));
            }}
            className={`px-3 py-1.5 text-xs font-medium ${
              currency === "USD"
                ? "bg-navy text-paper"
                : "border border-line text-navy"
            }`}
          >
            {t.usd}
          </button>
          <button
            type="button"
            onClick={() => {
              setCurrency("CDF");
              setAmount(defaultMomoAmount("CDF"));
            }}
            className={`px-3 py-1.5 text-xs font-medium ${
              currency === "CDF"
                ? "bg-navy text-paper"
                : "border border-line text-navy"
            }`}
          >
            {t.cdf}
          </button>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {amounts.map((a) => (
            <button
              key={a}
              type="button"
              onClick={() => setAmount(a)}
              className={`min-w-[4rem] px-3 py-2 text-sm ${
                amount === a
                  ? "bg-accent-deep text-paper"
                  : "border border-line text-navy"
              }`}
            >
              {currency === "USD" ? `$${a}` : `${a.toLocaleString()} FC`}
            </button>
          ))}
        </div>
      </fieldset>
      {err ? (
        <p className="text-sm text-red-700" role="alert">
          {err}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={busy}
        className="bg-navy px-6 py-3 text-sm font-medium text-paper hover:bg-accent-deep disabled:opacity-60"
      >
        {busy ? t.busy : t.pay}
      </button>
    </form>
  );
}