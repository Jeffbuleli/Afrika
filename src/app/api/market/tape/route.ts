import { NextResponse } from "next/server";
import { buildMarketSnapshot } from "@/lib/market-tape";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { items, crypto } = await buildMarketSnapshot();
    return NextResponse.json(
      { items, crypto, updatedAt: new Date().toISOString() },
      {
        headers: {
          "Cache-Control": "public, s-maxage=90, stale-while-revalidate=300",
        },
      },
    );
  } catch (e) {
    console.error("market tape failed", e);
    return NextResponse.json({ items: [] }, { status: 502 });
  }
}