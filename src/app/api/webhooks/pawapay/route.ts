import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { supportMomoDeposits } from "@/db/schema";
import { isPawapayConfigured } from "@/lib/pawapay/client";
import { parseSupportMomoDepositCallback } from "@/lib/pawapay/callback";

export const dynamic = "force-dynamic";

/**
 * PawaPay deposit callbacks for Africa Insight support gifts.
 * Dashboard URL: https://www.africa-insight.org/api/webhooks/pawapay
 */
export async function POST(req: Request) {
  if (!isPawapayConfigured()) {
    return NextResponse.json({ error: "pawapay_unconfigured" }, { status: 503 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  if (body.payoutId && !body.depositId) {
    return NextResponse.json({ status: "ignored_payout" });
  }

  try {
    const parsed = parseSupportMomoDepositCallback(req, body);
    const existing = await db
      .select({ depositId: supportMomoDeposits.depositId })
      .from(supportMomoDeposits)
      .where(eq(supportMomoDeposits.depositId, parsed.depositId))
      .limit(1);
    if (!existing[0]) {
      return NextResponse.json({ status: "unknown_deposit" }, { status: 404 });
    }
    await db
      .update(supportMomoDeposits)
      .set({ status: parsed.status })
      .where(eq(supportMomoDeposits.depositId, parsed.depositId));
    return NextResponse.json({ status: "Callback received successfully" });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "callback_error";
    if (msg === "callback_ip_denied" || msg === "callback_secret_denied") {
      return NextResponse.json({ error: msg }, { status: 401 });
    }
    if (msg === "missing_deposit_id") {
      return NextResponse.json({ error: msg }, { status: 400 });
    }
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}