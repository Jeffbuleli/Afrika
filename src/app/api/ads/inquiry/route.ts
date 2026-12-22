import { NextResponse } from "next/server";
import { z } from "zod";
import { sendAdInquiryEmails } from "@/lib/ads-email";
import {
  createAdInquiry,
  setAdInquiryEmailStatus,
} from "@/lib/ads-inquiry";
import { isAdZoneCode } from "@/lib/ads-slots";
import { getClientIp } from "@/lib/client-info";
import { isLocale } from "@/lib/i18n";
import { assertRateLimit, RateLimitError } from "@/lib/rate-limit";

const bodySchema = z.object({
  company: z.string().trim().min(2).max(120),
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().max(120),
  phone: z.string().trim().max(40).optional().default(""),
  zones: z.array(z.string()).min(1).max(15),
  duration: z.enum(["7", "30", "90"]),
  startDate: z.string().trim().max(20).optional().default(""),
  destinationUrl: z.string().trim().max(300).optional().default(""),
  message: z.string().trim().max(2000).optional().default(""),
  locale: z.string().optional(),
  website: z.string().max(80).optional().default(""),
  formOpenedAt: z.number().int().positive().optional(),
  accepted: z.literal(true),
});

export async function POST(request: Request) {
  const ip = getClientIp(request) || "unknown";
  try {
    assertRateLimit(`ads-inquiry:${ip}`, 4, 15 * 60 * 1000);
  } catch (err) {
    if (err instanceof RateLimitError) {
      return NextResponse.json(
        { error: "Trop de demandes. Réessayez plus tard." },
        { status: 429, headers: { "Retry-After": String(err.retryAfterSec) } },
      );
    }
    throw err;
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Demande invalide. Vérifiez les champs." },
      { status: 400 },
    );
  }

  const data = parsed.data;
  if (data.website) {
    return NextResponse.json({ ok: true, reference: "AI-OK" });
  }

  const zones = [...new Set(data.zones.filter(isAdZoneCode))];
  if (!zones.length) {
    return NextResponse.json(
      { error: "Choisissez au moins une zone publicitaire." },
      { status: 400 },
    );
  }

  if (data.destinationUrl) {
    try {
      const url = new URL(data.destinationUrl);
      if (url.protocol !== "https:") {
        return NextResponse.json(
          { error: "L’URL de destination doit être en HTTPS." },
          { status: 400 },
        );
      }
    } catch {
      return NextResponse.json(
        { error: "L’URL de destination est invalide." },
        { status: 400 },
      );
    }
  }

  const formAgeMs =
    typeof data.formOpenedAt === "number" ? Date.now() - data.formOpenedAt : null;
  if (formAgeMs != null && (formAgeMs < 1200 || formAgeMs > 24 * 60 * 60 * 1000)) {
    return NextResponse.json({ ok: true, reference: "AI-OK" });
  }

  const email = data.email.toLowerCase();
  try {
    assertRateLimit(`ads-inquiry-email:${email}`, 4, 60 * 60 * 1000);
  } catch (err) {
    if (err instanceof RateLimitError) {
      return NextResponse.json(
        { error: "Trop de demandes. Réessayez plus tard." },
        { status: 429, headers: { "Retry-After": String(err.retryAfterSec) } },
      );
    }
    throw err;
  }

  const inquiry = createAdInquiry({
    company: data.company,
    name: data.name,
    email,
    phone: data.phone || null,
    zones,
    duration: data.duration,
    startDate: data.startDate || null,
    destinationUrl: data.destinationUrl || null,
    message: data.message || null,
    locale: data.locale && isLocale(data.locale) ? data.locale : "fr",
    ip,
    userAgent: request.headers.get("user-agent")?.slice(0, 400) || null,
  });

  const emails = await sendAdInquiryEmails(inquiry);
  setAdInquiryEmailStatus(inquiry.id, emails.staff, emails.user);

  return NextResponse.json({
    ok: true,
    reference: inquiry.reference,
    emailSent: emails.user === "sent",
  });
}
