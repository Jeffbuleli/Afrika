import { NextResponse } from "next/server";
import { getTrendingTickerItems } from "@/lib/trending-articles";
import { isLocale, type Locale } from "@/lib/i18n";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const raw = searchParams.get("locale") || "fr";
  const locale: Locale = isLocale(raw) ? raw : "fr";
  const limit = Math.min(
    20,
    Math.max(4, Number(searchParams.get("limit")) || 12),
  );

  try {
    const items = await getTrendingTickerItems(locale, limit);
    return NextResponse.json(
      { items, source: items.length ? "trending_24h" : "empty" },
      {
        headers: {
          "Cache-Control": "public, s-maxage=120, stale-while-revalidate=300",
        },
      },
    );
  } catch (e) {
    console.error("trending failed", e);
    return NextResponse.json({ items: [], source: "error" }, { status: 500 });
  }
}