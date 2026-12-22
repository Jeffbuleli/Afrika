import { NextResponse } from "next/server";
import { recordAdEvent } from "@/lib/ads-analytics";

export async function POST(request: Request) {
  let body: {
    event?: string;
    slot?: string;
    locale?: string;
    path?: string;
  } | null = null;
  const contentType = request.headers.get("content-type") || "";
  try {
    if (contentType.includes("application/json")) {
      body = await request.json();
    } else {
      const text = await request.text();
      body = text ? JSON.parse(text) : null;
    }
  } catch {
    body = null;
  }

  try {
    recordAdEvent({
      request,
      event: String(body?.event || ""),
      slot: String(body?.slot || ""),
      path: body?.path ? String(body.path) : null,
      locale: body?.locale ? String(body.locale) : null,
    });
  } catch (err) {
    console.error("ads log failed", err);
  }

  return NextResponse.json({ ok: true });
}
