"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { Locale } from "@/lib/i18n";

const COPY = {
  fr: {
    wait: "En attente de confirmation…",
    ok: "Merci — contribution reçue.",
    fail: "Paiement non abouti.",
    miss: "Référence introuvable.",
    back: "Retour",
  },
  en: {
    wait: "Waiting for confirmation…",
    ok: "Thank you — contribution received.",
    fail: "Payment not completed.",
    miss: "Reference not found.",
    back: "Back",
  },
} as const;

export function SupportPaymentStatus({
  locale,
  depositId,
}: {
  locale: Locale;
  depositId: string;
}) {
  const t = COPY[locale];
  const [status, setStatus] = useState<string | null>(null);
  const [gone, setGone] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;

    async function poll() {
      try {
        const res = await fetch(
          `/api/support/momo/status/${encodeURIComponent(depositId)}`,
          { cache: "no-store" },
        );
        if (res.status === 404) {
          if (!cancelled) setGone(true);
          return;
        }
        const json = (await res.json()) as { status?: string };
        if (cancelled) return;
        setStatus(json.status || "PROCESSING");
        if (json.status !== "COMPLETED" && json.status !== "FAILED") {
          timer = setTimeout(poll, 4000);
        }
      } catch {
        if (!cancelled) timer = setTimeout(poll, 6000);
      }
    }

    void poll();
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [depositId]);

  let message: string = t.wait;
  if (gone) message = t.miss;
  else if (status === "COMPLETED") message = t.ok;
  else if (status === "FAILED") message = t.fail;

  return (
    <div className="mx-auto max-w-md px-4 py-12 text-center sm:py-16 sm:text-left">
      <p className="text-base font-medium text-navy sm:text-lg">{message}</p>
      <Link
        href={`/${locale}/support`}
        className="mt-6 inline-block text-sm font-medium text-accent-deep hover:underline"
      >
        ← {t.back}
      </Link>
    </div>
  );
}