import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { supportMomoDeposits } from "@/db/schema";
import {
  isPawapayConfigured,
  mapPawapayStatus,
  pawapayCheckDeposit,
  unwrapDepositStatus,
} from "@/lib/pawapay/client";

type Params = { params: Promise<{ depositId: string }> };

export async function GET(_req: Request, { params }: Params) {
  const { depositId } = await params;
  if (!depositId || depositId.length > 64) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  const row = await db
    .select()
    .from(supportMomoDeposits)
    .where(eq(supportMomoDeposits.depositId, depositId))
    .limit(1);

  const local = row[0];
  if (!local) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  let status = local.status;
  if (isPawapayConfigured() && status !== "COMPLETED" && status !== "FAILED") {
    const remote = unwrapDepositStatus(await pawapayCheckDeposit(depositId));
    if (remote?.status) {
      status = mapPawapayStatus(remote.status);
      if (status !== local.status) {
        await db
          .update(supportMomoDeposits)
          .set({ status })
          .where(eq(supportMomoDeposits.depositId, depositId));
      }
    }
  }

  return NextResponse.json({
    depositId,
    status,
    currency: local.currency,
    amount: local.amount,
  });
}