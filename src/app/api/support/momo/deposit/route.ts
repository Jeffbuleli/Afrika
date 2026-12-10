import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { supportMomoDeposits } from "@/db/schema";
import {
  detectMomoProvider,
  type MomoProviderId,
} from "@/lib/pawapay/momo-providers";
import {
  isPawapayConfigured,
  mapPawapayStatus,
  pawapayDeposit,
} from "@/lib/pawapay/client";
import { isValidCodMsisdn, normalizeCodPhone } from "@/lib/pawapay/phone";
import { momoAmountPresets } from "@/lib/support-config";

type Body = {
  phone?: string;
  paymentMethod?: string;
  amount?: number;
  currency?: "USD" | "CDF";
};

function parseMethod(
  phone: string,
  explicit?: string,
): MomoProviderId | null {
  if (explicit === "orange" || explicit === "mpesa" || explicit === "airtel") {
    return explicit;
  }
  const d = detectMomoProvider(phone);
  if (d === "africell" || d === null) return null;
  return d;
}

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

  const detected = detectMomoProvider(phone);
  if (detected === "africell") {
    return NextResponse.json(
      {
        error: "africell_unsupported",
        message:
          "Africell / Afrimoney non pris en charge — utilisez Orange, M-Pesa ou Airtel.",
      },
      { status: 400 },
    );
  }

  const method = parseMethod(phone, body.paymentMethod);
  if (!method) {
    return NextResponse.json({ error: "invalid_operator" }, { status: 400 });
  }

  const currency = body.currency === "CDF" ? "CDF" : "USD";
  const amount = Number(body.amount);
  const allowed = momoAmountPresets(currency);
  if (!allowed.includes(amount)) {
    return NextResponse.json({ error: "invalid_amount" }, { status: 400 });
  }

  const depositId = randomUUID();

  await db.insert(supportMomoDeposits).values({
    depositId,
    phone,
    provider: method,
    currency,
    amount: String(amount),
    status: "INITIATED",
  });

  const r = await pawapayDeposit({
    depositId,
    amount,
    currency,
    phoneNumber: phone,
    provider: method,
    customerMessage: "Africa Insight",
  });

  if (!r.accepted) {
    const msg =
      r.response.failureReason?.failureMessage ??
      r.response.failureReason?.failureCode ??
      "payment_rejected";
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
}