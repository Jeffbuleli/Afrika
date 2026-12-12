import { NextResponse } from "next/server";
import { fetchCryptoSparkline } from "@/lib/market-tape";

export const dynamic = "force-dynamic";

const ALLOWED = new Set(["bitcoin", "ethereum"]);

export async function GET(req: Request) {
  const coin = new URL(req.url).searchParams.get("coin") || "bitcoin";
  if (!ALLOWED.has(coin)) {
    return NextResponse.json({ error: "invalid_coin" }, { status: 400 });
  }
  try {
    const data = await fetchCryptoSparkline(coin as "bitcoin" | "ethereum");
    return NextResponse.json(data, {
      headers: {
        "Cache-Control": "public, s-maxage=600, stale-while-revalidate=1800",
      },
    });
  } catch (e) {
    console.error("market chart failed", e);
    return NextResponse.json({ prices: [], changePct: null }, { status: 502 });
  }
}