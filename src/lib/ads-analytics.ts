import { sqlite } from "@/db";
import { isBotUserAgent, parseUserAgent } from "@/lib/client-info";
import {
  AD_SLOT_IDS,
  type AdEventType,
  type AdSlotId,
  isAdEventType,
  isAdSlotId,
} from "@/lib/ads-slots";
import { LOG_RETENTION } from "@/lib/log-retention";

export const ADS_RETENTION_DAYS = 90;

export type AdsSlotRow = {
  slot: AdSlotId;
  impressions: number;
  clicks: number;
  popupShow: number;
  popupLater: number;
  popupCta: number;
  pageViews: number;
};

export type AdsDayRow = {
  day: string;
  impressions: number;
  clicks: number;
  popupShow: number;
  popupLater: number;
  popupCta: number;
  adsPageViews: number;
};

export type AdsEventRow = {
  id: number;
  event: string;
  slot: string;
  path: string | null;
  locale: string | null;
  device: string | null;
  createdAt: string;
};

export type AdsReport = {
  retentionDays: number;
  timezone: string;
  totals: {
    impressions: number;
    clicks: number;
    ctr: number;
    popupShow: number;
    popupLater: number;
    popupCta: number;
    adsPageViews: number;
  };
  last7: AdsReport["totals"];
  last30: AdsReport["totals"];
  bySlot: AdsSlotRow[];
  byDevice: Array<{ label: string; value: number }>;
  days: AdsDayRow[];
  recent: AdsEventRow[];
};

let schemaReady = false;

function dayKey(from = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Kinshasa",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(from);
}

function dayKeyDaysAgo(n: number): string {
  const today = dayKey();
  const [y, m, d] = today.split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1, d));
  t.setUTCDate(t.getUTCDate() - n);
  const ys = t.getUTCFullYear();
  const ms = String(t.getUTCMonth() + 1).padStart(2, "0");
  const ds = String(t.getUTCDate()).padStart(2, "0");
  return `${ys}-${ms}-${ds}`;
}

function emptyTotals(): AdsReport["totals"] {
  return {
    impressions: 0,
    clicks: 0,
    ctr: 0,
    popupShow: 0,
    popupLater: 0,
    popupCta: 0,
    adsPageViews: 0,
  };
}

function withCtr(totals: Omit<AdsReport["totals"], "ctr">): AdsReport["totals"] {
  const ctr =
    totals.impressions > 0
      ? Math.round((totals.clicks / totals.impressions) * 1000) / 10
      : 0;
  return { ...totals, ctr };
}

export function ensureAdsSchema() {
  if (schemaReady) return;
  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS ad_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      event TEXT NOT NULL,
      slot TEXT NOT NULL,
      path TEXT,
      locale TEXT,
      device TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS ad_events_created_idx ON ad_events (created_at DESC);
    CREATE INDEX IF NOT EXISTS ad_events_slot_idx ON ad_events (slot, event);
    CREATE TABLE IF NOT EXISTS ad_daily_stats (
      day TEXT NOT NULL,
      slot TEXT NOT NULL,
      impressions INTEGER NOT NULL DEFAULT 0,
      clicks INTEGER NOT NULL DEFAULT 0,
      popup_show INTEGER NOT NULL DEFAULT 0,
      popup_later INTEGER NOT NULL DEFAULT 0,
      popup_cta INTEGER NOT NULL DEFAULT 0,
      page_views INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (day, slot)
    );
    CREATE TABLE IF NOT EXISTS ad_inquiries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      reference TEXT NOT NULL UNIQUE,
      company TEXT NOT NULL,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT,
      zones TEXT NOT NULL,
      duration TEXT NOT NULL,
      start_date TEXT,
      destination_url TEXT,
      message TEXT,
      locale TEXT,
      ip TEXT,
      user_agent TEXT,
      staff_email_status TEXT,
      user_email_status TEXT,
      status TEXT NOT NULL DEFAULT 'new',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS ad_inquiries_created_idx
      ON ad_inquiries (created_at DESC);
    CREATE INDEX IF NOT EXISTS ad_inquiries_status_idx
      ON ad_inquiries (status);
  `);
  schemaReady = true;
}

function pruneAds() {
  sqlite.exec(`
    DELETE FROM ad_events
    WHERE id NOT IN (
      SELECT id FROM ad_events
      ORDER BY datetime(created_at) DESC
      LIMIT ${LOG_RETENTION}
    )
  `);
  sqlite
    .prepare("DELETE FROM ad_daily_stats WHERE day < ?")
    .run(dayKeyDaysAgo(ADS_RETENTION_DAYS));
}

function bumpDaily(day: string, slot: AdSlotId, event: AdEventType) {
  sqlite
    .prepare(
      `INSERT INTO ad_daily_stats (day, slot) VALUES (?, ?)
       ON CONFLICT(day, slot) DO NOTHING`,
    )
    .run(day, slot);

  const column =
    event === "impression"
      ? "impressions"
      : event === "click"
        ? "clicks"
        : event === "popup_show"
          ? "popup_show"
          : event === "popup_later"
            ? "popup_later"
            : event === "popup_cta"
              ? "popup_cta"
              : "page_views";

  sqlite
    .prepare(
      `UPDATE ad_daily_stats SET ${column} = ${column} + 1 WHERE day = ? AND slot = ?`,
    )
    .run(day, slot);
}

export function recordAdEvent(input: {
  request: Request;
  event: string;
  slot: string;
  path?: string | null;
  locale?: string | null;
}) {
  ensureAdsSchema();
  const ua = input.request.headers.get("user-agent");
  if (isBotUserAgent(ua)) return;
  if (!isAdEventType(input.event) || !isAdSlotId(input.slot)) return;

  const path = (input.path || "").slice(0, 500) || null;
  if (path && (path.startsWith("/admin") || path.startsWith("/api/"))) return;

  const device = parseUserAgent(ua).device;
  const locale = input.locale ? String(input.locale).slice(0, 8) : null;
  const day = dayKey();

  sqlite
    .prepare(
      `INSERT INTO ad_events (event, slot, path, locale, device)
       VALUES (?, ?, ?, ?, ?)`,
    )
    .run(input.event, input.slot, path, locale, device);

  bumpDaily(day, input.slot, input.event);
  pruneAds();
}

function sumDays(cutoff: string): AdsReport["totals"] {
  const row = sqlite
    .prepare(
      `SELECT
        COALESCE(SUM(impressions), 0) AS impressions,
        COALESCE(SUM(clicks), 0) AS clicks,
        COALESCE(SUM(popup_show), 0) AS popupShow,
        COALESCE(SUM(popup_later), 0) AS popupLater,
        COALESCE(SUM(popup_cta), 0) AS popupCta,
        COALESCE(SUM(page_views), 0) AS adsPageViews
      FROM ad_daily_stats WHERE day >= ?`,
    )
    .get(cutoff) as Omit<AdsReport["totals"], "ctr">;
  return withCtr(row);
}

export function getAdsReport(): AdsReport {
  ensureAdsSchema();
  pruneAds();

  const bySlotRaw = sqlite
    .prepare(
      `SELECT slot,
        COALESCE(SUM(impressions), 0) AS impressions,
        COALESCE(SUM(clicks), 0) AS clicks,
        COALESCE(SUM(popup_show), 0) AS popupShow,
        COALESCE(SUM(popup_later), 0) AS popupLater,
        COALESCE(SUM(popup_cta), 0) AS popupCta,
        COALESCE(SUM(page_views), 0) AS pageViews
      FROM ad_daily_stats
      WHERE day >= ?
      GROUP BY slot`,
    )
    .all(dayKeyDaysAgo(30)) as AdsSlotRow[];

  const bySlotMap = new Map(bySlotRaw.map((row) => [row.slot, row]));
  const bySlot = AD_SLOT_IDS.map((slot) => {
    const row = bySlotMap.get(slot);
    return {
      slot,
      impressions: row?.impressions || 0,
      clicks: row?.clicks || 0,
      popupShow: row?.popupShow || 0,
      popupLater: row?.popupLater || 0,
      popupCta: row?.popupCta || 0,
      pageViews: row?.pageViews || 0,
    };
  });

  const days = sqlite
    .prepare(
      `SELECT day,
        COALESCE(SUM(impressions), 0) AS impressions,
        COALESCE(SUM(clicks), 0) AS clicks,
        COALESCE(SUM(popup_show), 0) AS popupShow,
        COALESCE(SUM(popup_later), 0) AS popupLater,
        COALESCE(SUM(popup_cta), 0) AS popupCta,
        COALESCE(SUM(page_views), 0) AS adsPageViews
      FROM ad_daily_stats
      WHERE day >= ?
      GROUP BY day
      ORDER BY day DESC`,
    )
    .all(dayKeyDaysAgo(30)) as AdsDayRow[];

  const byDevice = sqlite
    .prepare(
      `SELECT COALESCE(device, 'Autre') AS label, COUNT(*) AS value
       FROM ad_events
       WHERE event IN ('impression', 'popup_show', 'page_view')
       GROUP BY COALESCE(device, 'Autre')
       ORDER BY value DESC`,
    )
    .all() as Array<{ label: string; value: number }>;

  const recent = sqlite
    .prepare(
      `SELECT id, event, slot, path, locale, device, created_at AS createdAt
       FROM ad_events
       ORDER BY datetime(created_at) DESC
       LIMIT ${LOG_RETENTION}`,
    )
    .all() as AdsEventRow[];

  return {
    retentionDays: ADS_RETENTION_DAYS,
    timezone: "Africa/Kinshasa",
    totals: sumDays(dayKeyDaysAgo(ADS_RETENTION_DAYS)),
    last7: sumDays(dayKeyDaysAgo(7)),
    last30: sumDays(dayKeyDaysAgo(30)),
    bySlot,
    byDevice,
    days,
    recent,
  };
}
