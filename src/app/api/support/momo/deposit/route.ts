import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { supportMomoDeposits } from "@/db/schema";
import {
  resolveMomoProvider,
  toPawapayProviderId,
  type MomoProviderId,
} from "@/lib/pawapay/momo-providers";
import {
  isPawapayConfigured,
  mapPawapayStatus,
  pawapayDeposit,
  pawapayFailureMessage,
} from "@/lib/pawapay/client";
import { isValidCodMsisdn, normalizeCodPhone } from "@/lib/pawapay/phone";
import { momoAmountPresets } from "@/lib/support-config";

type Body = {
  phone?: string;
  paymentMethod?: string;
  amount?: number;
  currency?: "USD" | "CDF";
};

export async function POST(req: Request) {
  if (!isPawapayConfigured()) {
    return NextResponse.json(
      { error: "payment_unconfigured" },
      { status: 503 },
    );
  }

  let body: Body;
  try {
    body = (await req.json()) as Body;
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  const phone = normalizeCodPhone(body.phone || "");
  if (!isValidCodMsisdn(phone)) {
    return NextResponse.json({ error: "invalid_phone" }, { status: 400 });
  }

  const network = resolveMomoProvider(phone, body.paymentMethod || "orange");
  if (network.method === "africell") {
    return NextResponse.json(
      {
        error: "africell_unsupported",
        message:
          "Africell / Afrimoney non pris en charge — utilisez Orange, M-Pesa ou Airtel.",
      },
      { status: 400 },
    );
  }

  // Always bill the MSISDN-detected network (same as McBuleli wallet).
  const method = network.method as MomoProviderId;

  const currency = body.currency === "CDF" ? "CDF" : "USD";
  const amount = Number(body.amount);
  const allowed = momoAmountPresets(currency);
  if (!Number.isFinite(amount) || !allowed.includes(amount)) {
    return NextResponse.json(
      {
        error: "invalid_amount",
        message:
          currency === "CDF"
            ? `Montant CDF invalide. Choisissez : ${allowed.join(", ")} FC.`
            : `Invalid USD amount. Choose: $${allowed.join(", $")}.`,
      },
      { status: 400 },
    );
  }

  const depositId = randomUUID();

  try {
    await db.insert(supportMomoDeposits).values({
      depositId,
      phone,
      provider: method,
      currency,
      amount: String(amount),
      status: "INITIATED",
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "db_error";
    console.error("[support-momo] db insert failed", depositId, msg);
    if (/no such table|support_momo_deposits/i.test(msg)) {
      return NextResponse.json(
        {
          error: "payment_unconfigured",
          message:
            "Service paiement en maintenance (base de données) — réessayez plus tard.",
        },
        { status: 503 },
      );
    }
    return NextResponse.json(
      { error: "server_error", message: msg },
      { status: 500 },
    );
  }

  try {
    const providerId = toPawapayProviderId(method);
    const r = await pawapayDeposit({
      depositId,
      amount,
      currency,
      phoneNumber: phone,
      provider: providerId,
      customerMessage: "Africa Insight",
    });

    if (!r.accepted) {
      const msg =
        pawapayFailureMessage(r.response) ??
        r.response.status ??
        "payment_rejected";
      console.error("[support-momo] init rejected", depositId, msg);
      await db
        .update(supportMomoDeposits)
        .set({ status: "FAILED" })
        .where(eq(supportMomoDeposits.depositId, depositId));
      return NextResponse.json(
        { error: "payment_rejected", message: msg },
        { status: 402 },
      );
    }

    await db
      .update(supportMomoDeposits)
      .set({ status: mapPawapayStatus(r.response.status) })
      .where(eq(supportMomoDeposits.depositId, depositId));

    return NextResponse.json({ depositId });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "pawapay_error";
    console.error("[support-momo] init error", depositId, msg);
    await db
      .update(supportMomoDeposits)
      .set({ status: "FAILED" })
      .where(eq(supportMomoDeposits.depositId, depositId));
    if (msg === "pawapay_not_configured") {
      return NextResponse.json({ error: "payment_unconfigured" }, { status: 503 });
    }
    return NextResponse.json(
      {
        error: "payment_rejected",
        message:
          msg.startsWith("pawapay_http_") || msg.startsWith("pawapay_invalid_json")
            ? "Service paiement indisponible — réessayez plus tard."
            : msg.startsWith("pawapay_api:")
              ? msg.slice("pawapay_api:".length)
              : msg,
      },
      { status: 502 },
    );
  }
}