import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { ensureAdsSchema, getAdsReport } from "@/lib/ads-analytics";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  ensureAdsSchema();
  return NextResponse.json(getAdsReport());
}
