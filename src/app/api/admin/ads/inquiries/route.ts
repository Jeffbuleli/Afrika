import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { listAdInquiries, setAdInquiryStatus } from "@/lib/ads-inquiry";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return NextResponse.json({ inquiries: listAdInquiries(200) });
}

export async function PATCH(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const parsed = z
    .object({
      id: z.number().int().positive(),
      status: z.enum(["new", "read", "archived", "spam"]),
    })
    .safeParse(await request.json().catch(() => null));

  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  setAdInquiryStatus(parsed.data.id, parsed.data.status);
  return NextResponse.json({ ok: true });
}
