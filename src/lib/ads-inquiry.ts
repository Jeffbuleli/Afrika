import { sqlite } from "@/db";
import { ensureAdsSchema } from "@/lib/ads-analytics";
import {
  AD_SLOT_LABELS,
  adSlotByCode,
  isAdZoneCode,
} from "@/lib/ads-slots";
import type { AdDuration } from "@/lib/ads-rates";

export type AdInquiryStatus = "new" | "read" | "archived" | "spam";

export type AdInquiryRow = {
  id: number;
  reference: string;
  company: string;
  name: string;
  email: string;
  phone: string | null;
  zones: string[];
  duration: AdDuration;
  startDate: string | null;
  destinationUrl: string | null;
  message: string | null;
  locale: string | null;
  ip: string | null;
  userAgent: string | null;
  staffEmailStatus: string | null;
  userEmailStatus: string | null;
  status: AdInquiryStatus;
  createdAt: string;
};

type InquiryDbRow = {
  id: number;
  reference: string;
  company: string;
  name: string;
  email: string;
  phone: string | null;
  zones: string;
  duration: string;
  start_date: string | null;
  destination_url: string | null;
  message: string | null;
  locale: string | null;
  ip: string | null;
  user_agent: string | null;
  staff_email_status: string | null;
  user_email_status: string | null;
  status: AdInquiryStatus;
  created_at: string;
};

function parseZones(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is string => typeof item === "string");
  } catch {
    return [];
  }
}

function mapRow(row: InquiryDbRow): AdInquiryRow {
  return {
    id: row.id,
    reference: row.reference,
    company: row.company,
    name: row.name,
    email: row.email,
    phone: row.phone,
    zones: parseZones(row.zones),
    duration: (["7", "30", "90"].includes(row.duration)
      ? row.duration
      : "30") as AdDuration,
    startDate: row.start_date,
    destinationUrl: row.destination_url,
    message: row.message,
    locale: row.locale,
    ip: row.ip,
    userAgent: row.user_agent,
    staffEmailStatus: row.staff_email_status,
    userEmailStatus: row.user_email_status,
    status: row.status,
    createdAt: row.created_at,
  };
}

function dayStamp(from = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Kinshasa",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  })
    .format(from)
    .replaceAll("-", "");
}

export function zoneSummary(codes: string[], locale: "fr" | "en" = "fr"): string {
  return codes
    .map((code) => {
      const slot = adSlotByCode(code);
      if (!slot) return code;
      const meta = AD_SLOT_LABELS[slot];
      return `${code} · ${locale === "en" ? meta.en : meta.fr}`;
    })
    .join(", ");
}

export function createAdInquiry(input: {
  company: string;
  name: string;
  email: string;
  phone?: string | null;
  zones: string[];
  duration: AdDuration;
  startDate?: string | null;
  destinationUrl?: string | null;
  message?: string | null;
  locale?: string | null;
  ip?: string | null;
  userAgent?: string | null;
  status?: AdInquiryStatus;
}): AdInquiryRow {
  ensureAdsSchema();
  const zones = [...new Set(input.zones.filter(isAdZoneCode))];
  const result = sqlite
    .prepare(
      `INSERT INTO ad_inquiries (
        reference, company, name, email, phone, zones, duration,
        start_date, destination_url, message, locale, ip, user_agent, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      `TMP-${Date.now()}`,
      input.company,
      input.name,
      input.email,
      input.phone || null,
      JSON.stringify(zones),
      input.duration,
      input.startDate || null,
      input.destinationUrl || null,
      input.message || null,
      input.locale || null,
      input.ip || null,
      input.userAgent || null,
      input.status ?? "new",
    );

  const id = Number(result.lastInsertRowid);
  const reference = `AI-${dayStamp()}-${String(id).padStart(4, "0")}`;
  sqlite
    .prepare("UPDATE ad_inquiries SET reference = ? WHERE id = ?")
    .run(reference, id);

  const row = sqlite
    .prepare("SELECT * FROM ad_inquiries WHERE id = ?")
    .get(id) as InquiryDbRow;
  return mapRow(row);
}

export function setAdInquiryEmailStatus(
  id: number,
  staffEmailStatus: string,
  userEmailStatus: string,
) {
  ensureAdsSchema();
  sqlite
    .prepare(
      `UPDATE ad_inquiries
       SET staff_email_status = ?, user_email_status = ?
       WHERE id = ?`,
    )
    .run(staffEmailStatus, userEmailStatus, id);
}

export function listAdInquiries(limit = 100): AdInquiryRow[] {
  ensureAdsSchema();
  const rows = sqlite
    .prepare(
      `SELECT * FROM ad_inquiries
       ORDER BY datetime(created_at) DESC
       LIMIT ?`,
    )
    .all(Math.min(Math.max(limit, 1), 300)) as InquiryDbRow[];
  return rows.map(mapRow);
}

export function setAdInquiryStatus(id: number, status: AdInquiryStatus) {
  ensureAdsSchema();
  sqlite.prepare("UPDATE ad_inquiries SET status = ? WHERE id = ?").run(status, id);
}
