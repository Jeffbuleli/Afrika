"use client";

import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import type {
  AudienceDayRow,
  AudienceReport,
  AuthStats,
  VisitStats,
} from "@/lib/analytics";
import { LOG_RETENTION } from "@/lib/log-retention";

type VisitRow = {
  id: number;
  path: string;
  ip: string | null;
  country: string | null;
  region: string | null;
  city: string | null;
  browser: string | null;
  os: string | null;
  device: string | null;
  userAgent: string | null;
  referrer: string | null;
  locale: string | null;
  createdAt: string;
};

type AuthRow = {
  id: number;
  email: string;
  event: "login_success" | "login_failure" | "logout";
  ip: string | null;
  country: string | null;
  region: string | null;
  city: string | null;
  browser: string | null;
  os: string | null;
  device: string | null;
  userAgent: string | null;
  createdAt: string;
};

type SortDir = "asc" | "desc";

const LOG_LIMIT = LOG_RETENTION;
const PAGE_SIZES = [20, 40, 50] as const;
type PageSize = (typeof PAGE_SIZES)[number];

type AudienceGranularity = "D" | "W" | "M";

type AudienceAggRow = {
  key: string;
  label: string;
  pageviews: number;
  uniques: number;
  refGoogle: number;
  refInternal: number;
  refDirect: number;
  refOther: number;
  pwaStandalone: number;
  pwaInstalls: number;
};

function isoWeekKey(dayStr: string): string {
  const [y, m, d] = dayStr.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  const dow = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - dow);
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(
    ((date.getTime() - yearStart.getTime()) / 86400000 + 1) / 7,
  );
  return `${date.getUTCFullYear()}-W${String(weekNo).padStart(2, "0")}`;
}

function audiencePeriodLabel(
  mode: AudienceGranularity,
  key: string,
  dayStr?: string,
): string {
  if (mode === "D" && dayStr) {
    try {
      return new Intl.DateTimeFormat("fr-FR", {
        weekday: "short",
        day: "numeric",
        month: "short",
        timeZone: "UTC",
      }).format(new Date(`${dayStr}T12:00:00Z`));
    } catch {
      return key;
    }
  }
  if (mode === "W") {
    return key.replace("-W", " · sem. ");
  }
  try {
    const [ys, ms] = key.split("-");
    return new Intl.DateTimeFormat("fr-FR", {
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    }).format(new Date(Date.UTC(Number(ys), Number(ms) - 1, 1)));
  } catch {
    return key;
  }
}

function aggregateAudienceDays(
  days: AudienceDayRow[],
  mode: AudienceGranularity,
): AudienceAggRow[] {
  const map = new Map<string, AudienceAggRow>();
  for (const row of days) {
    const key =
      mode === "D"
        ? row.day
        : mode === "W"
          ? isoWeekKey(row.day)
          : row.day.slice(0, 7);
    const existing = map.get(key);
    const base: AudienceAggRow = existing || {
      key,
      label: audiencePeriodLabel(mode, key, mode === "D" ? row.day : undefined),
      pageviews: 0,
      uniques: 0,
      refGoogle: 0,
      refInternal: 0,
      refDirect: 0,
      refOther: 0,
      pwaStandalone: 0,
      pwaInstalls: 0,
    };
    base.pageviews += row.pageviews;
    base.uniques += row.uniques;
    base.refGoogle += row.refGoogle;
    base.refInternal += row.refInternal;
    base.refDirect += row.refDirect;
    base.refOther += row.refOther;
    base.pwaStandalone += row.pwaStandalone;
    base.pwaInstalls += row.pwaInstalls;
    map.set(key, base);
  }
  return [...map.values()];
}

function sumAudienceRows(rows: AudienceAggRow[]) {
  return rows.reduce(
    (acc, r) => ({
      pageviews: acc.pageviews + r.pageviews,
      uniques: acc.uniques + r.uniques,
      refGoogle: acc.refGoogle + r.refGoogle,
      refInternal: acc.refInternal + r.refInternal,
      refDirect: acc.refDirect + r.refDirect,
      refOther: acc.refOther + r.refOther,
      pwaStandalone: acc.pwaStandalone + r.pwaStandalone,
      pwaInstalls: acc.pwaInstalls + r.pwaInstalls,
    }),
    {
      pageviews: 0,
      uniques: 0,
      refGoogle: 0,
      refInternal: 0,
      refDirect: 0,
      refOther: 0,
      pwaStandalone: 0,
      pwaInstalls: 0,
    },
  );
}

function whereOf(row: {
  city: string | null;
  region: string | null;
  country: string | null;
}) {
  return [row.city, row.region, row.country].filter(Boolean).join(", ") || "-";
}

function formatWhen(iso: string) {
  try {
    const normalized = /Z$|[+-]\d{2}:\d{2}$/.test(iso)
      ? iso
      : `${iso.replace(" ", "T")}Z`;
    return new Intl.DateTimeFormat("fr-FR", {
      dateStyle: "short",
      timeStyle: "medium",
      timeZone: "Africa/Kinshasa",
    }).format(new Date(normalized));
  } catch {
    return iso;
  }
}

function parseWhen(iso: string) {
  const normalized = /Z$|[+-]\d{2}:\d{2}$/.test(iso)
    ? iso
    : `${iso.replace(" ", "T")}Z`;
  return new Date(normalized).getTime();
}

function eventLabel(event: AuthRow["event"]) {
  if (event === "login_success") return "Connexion OK";
  if (event === "login_failure") return "Échec connexion";
  return "Déconnexion";
}

function eventClass(event: AuthRow["event"]) {
  if (event === "login_success") return "bg-emerald-100 text-emerald-900";
  if (event === "login_failure") return "bg-red-100 text-red-900";
  return "bg-paper-deep text-ink-soft";
}

function siteOrigin() {
  if (typeof window !== "undefined") return window.location.origin;
  return "https://www.africa-insight.org";
}

function pageUrl(path: string) {
  if (/^https?:\/\//i.test(path)) return path;
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return `${siteOrigin()}${normalized}`;
}

function isExternalUrl(value: string | null) {
  return Boolean(value && /^https?:\/\//i.test(value));
}

function sortRows<T>(
  rows: T[],
  key: keyof T,
  dir: SortDir,
  valueOf?: (row: T) => string | number,
) {
  const factor = dir === "asc" ? 1 : -1;
  return [...rows].sort((a, b) => {
    const av = valueOf ? valueOf(a) : a[key];
    const bv = valueOf ? valueOf(b) : b[key];
    if (typeof av === "number" && typeof bv === "number") {
      return (av - bv) * factor;
    }
    return String(av ?? "").localeCompare(String(bv ?? ""), "fr") * factor;
  });
}

function StatTile({
  label,
  value,
  hint,
  accent = "bg-navy",
}: {
  label: string;
  value: string | number;
  hint?: string;
  accent?: string;
}) {
  return (
    <div className="border border-line bg-paper-deep/40 p-4">
      <p className="text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-ink-soft">
        {label}
      </p>
      <p className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-ink">
        {value}
      </p>
      {hint ? <p className="mt-1 text-xs text-ink-soft">{hint}</p> : null}
      <div className={`mt-3 h-1 w-10 ${accent}`} />
    </div>
  );
}

function BucketBars({
  title,
  buckets,
  emptyLabel = "Aucune donnée",
}: {
  title: string;
  buckets: Array<{ label: string; value: number }>;
  emptyLabel?: string;
}) {
  const max = Math.max(...buckets.map((b) => b.value), 1);
  return (
    <div className="border border-line bg-white p-4">
      <h3 className="text-sm font-semibold text-ink">{title}</h3>
      {buckets.length === 0 ? (
        <p className="mt-3 text-sm text-ink-soft">{emptyLabel}</p>
      ) : (
        <ul className="mt-3 space-y-2">
          {buckets.map((bucket) => (
            <li key={bucket.label}>
              <div className="mb-1 flex items-center justify-between gap-2 text-xs">
                <span className="truncate text-ink">{bucket.label}</span>
                <span className="shrink-0 font-medium text-navy">
                  {bucket.value}
                </span>
              </div>
              <div className="h-1.5 bg-paper-deep">
                <div
                  className="h-full bg-navy"
                  style={{ width: `${Math.max(8, (bucket.value / max) * 100)}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function ExternalLink({
  href,
  children,
  title,
  className = "",
}: {
  href: string;
  children: ReactNode;
  title?: string;
  className?: string;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      title={title || href}
      className={`inline-flex max-w-full items-center gap-1 text-navy hover:underline ${className}`}
    >
      <span className="truncate">{children}</span>
      <span aria-hidden className="shrink-0 text-[0.65rem] opacity-70">
        ↗
      </span>
    </a>
  );
}

function LogPager({
  page,
  pageCount,
  pageSize,
  total,
  onPage,
  onPageSize,
}: {
  page: number;
  pageCount: number;
  pageSize: PageSize;
  total: number;
  onPage: (page: number) => void;
  onPageSize: (size: PageSize) => void;
}) {
  const from = total === 0 ? 0 : page * pageSize + 1;
  const to = Math.min(total, (page + 1) * pageSize);
  return (
    <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-sm text-ink-soft">
      <p>
        {from}–{to} / {total}
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <div
          className="inline-flex border border-line"
          role="group"
          aria-label="Lignes par page"
        >
          {PAGE_SIZES.map((size) => (
            <button
              key={size}
              type="button"
              onClick={() => onPageSize(size)}
              className={`min-w-10 px-2.5 py-1.5 text-xs ${
                pageSize === size
                  ? "bg-navy text-paper"
                  : "text-ink-soft hover:text-ink"
              }`}
            >
              {size}
            </button>
          ))}
        </div>
        <div className="inline-flex border border-line">
          <button
            type="button"
            aria-label="Page précédente"
            disabled={page <= 0}
            onClick={() => onPage(page - 1)}
            className="min-w-10 px-3 py-1.5 text-base leading-none text-navy disabled:text-ink-soft/40"
          >
            ‹
          </button>
          <span className="border-x border-line px-3 py-1.5 text-xs text-ink">
            {page + 1}/{pageCount}
          </span>
          <button
            type="button"
            aria-label="Page suivante"
            disabled={page >= pageCount - 1}
            onClick={() => onPage(page + 1)}
            className="min-w-10 px-3 py-1.5 text-base leading-none text-navy disabled:text-ink-soft/40"
          >
            ›
          </button>
        </div>
      </div>
    </div>
  );
}

function SortButton({
  label,
  active,
  dir,
  onClick,
}: {
  label: string;
  active: boolean;
  dir: SortDir;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-1 font-medium ${
        active ? "text-navy" : "text-ink-soft hover:text-ink"
      }`}
    >
      {label}
      <span className="text-[0.65rem]">{active ? (dir === "asc" ? "▲" : "▼") : "↕"}</span>
    </button>
  );
}

export function LogsDashboard() {
  const [tab, setTab] = useState<"visits" | "auth">("visits");
  const [visits, setVisits] = useState<VisitRow[]>([]);
  const [auth, setAuth] = useState<AuthRow[]>([]);
  const [visitStats, setVisitStats] = useState<VisitStats | null>(null);
  const [authStats, setAuthStats] = useState<AuthStats | null>(null);
  const [audience, setAudience] = useState<AudienceReport | null>(null);
  const [audienceMode, setAudienceMode] = useState<AudienceGranularity>("D");
  const [audienceSort, setAudienceSort] = useState<SortDir>("desc");
  const [live, setLive] = useState(true);
  const [updatedAt, setUpdatedAt] = useState<string>("");
  const [error, setError] = useState<string>("");
  const [visitSortKey, setVisitSortKey] = useState<keyof VisitRow>("createdAt");
  const [visitSortDir, setVisitSortDir] = useState<SortDir>("desc");
  const [authSortKey, setAuthSortKey] = useState<keyof AuthRow>("createdAt");
  const [authSortDir, setAuthSortDir] = useState<SortDir>("desc");
  const [pageSize, setPageSize] = useState<PageSize>(20);
  const [visitPage, setVisitPage] = useState(0);
  const [authPage, setAuthPage] = useState(0);

  const load = useCallback(async () => {
    try {
      const [vRes, aRes] = await Promise.all([
        fetch(`/api/admin/logs?type=visits&limit=${LOG_LIMIT}`, {
          cache: "no-store",
        }),
        fetch(`/api/admin/logs?type=auth&limit=${LOG_LIMIT}`, {
          cache: "no-store",
        }),
      ]);
      if (!vRes.ok || !aRes.ok) {
        setError("Impossible de charger les logs.");
        return;
      }
      const vJson = await vRes.json();
      const aJson = await aRes.json();
      setVisits(vJson.rows || []);
      setAuth(aJson.rows || []);
      setVisitStats(vJson.stats || null);
      setAuthStats(aJson.stats || null);
      setAudience(vJson.audience || null);
      setUpdatedAt(new Date().toLocaleTimeString("fr-FR"));
      setError("");
    } catch {
      setError("Erreur réseau.");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!live) return;
    const id = window.setInterval(() => {
      void load();
    }, 5000);
    return () => window.clearInterval(id);
  }, [live, load]);

  const sortedVisits = useMemo(() => {
    if (visitSortKey === "createdAt") {
      return sortRows(visits, visitSortKey, visitSortDir, (row) =>
        parseWhen(row.createdAt),
      );
    }
    return sortRows(visits, visitSortKey, visitSortDir);
  }, [visits, visitSortDir, visitSortKey]);

  const sortedAuth = useMemo(() => {
    if (authSortKey === "createdAt") {
      return sortRows(auth, authSortKey, authSortDir, (row) =>
        parseWhen(row.createdAt),
      );
    }
    return sortRows(auth, authSortKey, authSortDir);
  }, [auth, authSortDir, authSortKey]);

  const visitPageCount = Math.max(1, Math.ceil(sortedVisits.length / pageSize));
  const authPageCount = Math.max(1, Math.ceil(sortedAuth.length / pageSize));
  const pagedVisits = sortedVisits.slice(
    visitPage * pageSize,
    visitPage * pageSize + pageSize,
  );
  const pagedAuth = sortedAuth.slice(
    authPage * pageSize,
    authPage * pageSize + pageSize,
  );

  useEffect(() => {
    setVisitPage((page) => Math.min(page, visitPageCount - 1));
  }, [visitPageCount]);

  useEffect(() => {
    setAuthPage((page) => Math.min(page, authPageCount - 1));
  }, [authPageCount]);

  function changePageSize(size: PageSize) {
    setPageSize(size);
    setVisitPage(0);
    setAuthPage(0);
  }

  const audienceRows = useMemo(() => {
    if (!audience?.days.length) return [];
    const agg = aggregateAudienceDays(audience.days, audienceMode);
    return sortRows(agg, "key", audienceSort);
  }, [audience, audienceMode, audienceSort]);

  const audienceTotals = useMemo(
    () => sumAudienceRows(audienceRows),
    [audienceRows],
  );

  const audienceDistinctHint = useMemo(() => {
    if (!audience) return "";
    if (audienceMode === "D") {
      return `30 j distincts (serveur) : ${audience.last30.uniquesDistinct}`;
    }
    return "Uniques = somme des jours sur chaque ligne";
  }, [audience, audienceMode]);

  function toggleVisitSort(key: keyof VisitRow) {
    if (visitSortKey === key) {
      setVisitSortDir((dir) => (dir === "asc" ? "desc" : "asc"));
      setVisitPage(0);
      return;
    }
    setVisitSortKey(key);
    setVisitSortDir(key === "createdAt" ? "desc" : "asc");
    setVisitPage(0);
  }

  function toggleAuthSort(key: keyof AuthRow) {
    if (authSortKey === key) {
      setAuthSortDir((dir) => (dir === "asc" ? "desc" : "asc"));
      setAuthPage(0);
      return;
    }
    setAuthSortKey(key);
    setAuthSortDir(key === "createdAt" ? "desc" : "asc");
    setAuthPage(0);
  }

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-[-0.03em]">
            Logs & visites
          </h1>
          <p className="mt-1 text-sm text-ink-soft">
            Aperçu des {LOG_LIMIT} derniers événements · IP, lieu, navigateur
            {updatedAt ? ` · maj ${updatedAt}` : ""}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setLive((v) => !v)}
            className={`border px-3 py-1.5 text-xs uppercase tracking-[0.12em] ${
              live
                ? "border-emerald-700 bg-emerald-50 text-emerald-900"
                : "border-line text-ink-soft"
            }`}
          >
            {live ? "Live ON · 5s" : "Live OFF"}
          </button>
          <button
            type="button"
            onClick={() => void load()}
            className="border border-line px-3 py-1.5 text-xs uppercase tracking-[0.12em] text-navy hover:border-navy"
          >
            Rafraîchir
          </button>
        </div>
      </div>

      {error ? <p className="mt-4 text-sm text-red-700">{error}</p> : null}

      {tab === "visits" && audience ? (
        <section className="mt-6 border border-line bg-white p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-ink">Audience</h2>
              <p className="mt-1 max-w-xl text-xs text-ink-soft">
                Jusqu’à {audience.retentionDays} j ({audience.timezone}). Choisis
                la granularité ; le tableau et les totaux suivent D / W / M.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div
                className="inline-flex border border-line text-xs"
                role="group"
                aria-label="Granularité"
              >
                {(
                  [
                    ["D", "Jour"],
                    ["W", "Semaine"],
                    ["M", "Mois"],
                  ] as const
                ).map(([mode, label]) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setAudienceMode(mode)}
                    className={`px-3 py-1.5 font-medium uppercase tracking-wide ${
                      audienceMode === mode
                        ? "bg-navy text-white"
                        : "bg-paper-deep/40 text-ink-soft hover:text-ink"
                    }`}
                  >
                    {mode} · {label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() =>
                  setAudienceSort((d) => (d === "desc" ? "asc" : "desc"))
                }
                className="border border-line px-3 py-1.5 text-xs font-medium text-navy hover:border-navy"
              >
                Tri : {audienceSort === "desc" ? "récent → ancien" : "ancien → récent"}
              </button>
            </div>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <StatTile
              label="Pages vues (période affichée)"
              value={audienceTotals.pageviews}
              accent="bg-navy"
            />
            <StatTile
              label="Uniques (somme lignes)"
              value={audienceTotals.uniques}
              hint={audienceDistinctHint}
              accent="bg-emerald-700"
            />
            <StatTile
              label="Google · interne · direct"
              value={`${audienceTotals.refGoogle} / ${audienceTotals.refInternal} / ${audienceTotals.refDirect}`}
              hint={`Autres : ${audienceTotals.refOther}`}
              accent="bg-amber-600"
            />
            <StatTile
              label="PWA"
              value={`${audienceTotals.pwaStandalone} vues`}
              hint={`${audienceTotals.pwaInstalls} installs`}
              accent="bg-slate-700"
            />
          </div>

          <div className="mt-4 overflow-x-auto border border-line">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-paper-deep text-xs uppercase tracking-[0.08em] text-ink-soft">
                <tr>
                  <th className="px-3 py-2">Période</th>
                  <th className="px-3 py-2">Vues</th>
                  <th className="px-3 py-2">Uniques</th>
                  <th className="px-3 py-2">Google</th>
                  <th className="px-3 py-2">Interne</th>
                  <th className="px-3 py-2">Direct</th>
                  <th className="px-3 py-2">Autres</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {audienceRows.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-3 py-8 text-ink-soft">
                      Pas encore de données — le trafic du site alimente ce
                      tableau après déploiement.
                    </td>
                  </tr>
                ) : (
                  audienceRows.map((row) => (
                    <tr key={row.key} className="hover:bg-paper-deep/40">
                      <td className="whitespace-nowrap px-3 py-2 font-medium">
                        {row.label}
                      </td>
                      <td className="px-3 py-2">{row.pageviews}</td>
                      <td className="px-3 py-2">{row.uniques}</td>
                      <td className="px-3 py-2">{row.refGoogle}</td>
                      <td className="px-3 py-2">{row.refInternal}</td>
                      <td className="px-3 py-2">{row.refDirect}</td>
                      <td className="px-3 py-2">{row.refOther}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      {tab === "visits" && visitStats ? (
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <StatTile
            label="Visites enregistrées"
            value={visitStats.total}
            hint={`max ${LOG_LIMIT} conservées`}
          />
          <StatTile
            label="IP uniques"
            value={visitStats.uniqueIps}
            hint="sur la fenêtre active"
            accent="bg-emerald-700"
          />
          <StatTile
            label="Dernières 24 h"
            value={visitStats.last24h}
            hint="pages vues récentes"
            accent="bg-amber-600"
          />
          <StatTile
            label="Pages distinctes"
            value={visitStats.topPages.length}
            hint="dans le top actuel"
            accent="bg-slate-700"
          />
        </div>
      ) : null}

      {tab === "auth" && authStats ? (
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <StatTile
            label="Événements auth"
            value={authStats.total}
            hint={`max ${LOG_LIMIT} conservés`}
          />
          <StatTile
            label="Connexions OK"
            value={authStats.loginSuccess}
            accent="bg-emerald-700"
          />
          <StatTile
            label="Échecs"
            value={authStats.loginFailure}
            accent="bg-red-700"
          />
          <StatTile
            label="IP uniques"
            value={authStats.uniqueIps}
            hint={`${authStats.logout} déconnexions`}
            accent="bg-slate-700"
          />
        </div>
      ) : null}

      {tab === "visits" && visitStats ? (
        <div className="mt-4 grid gap-3 lg:grid-cols-2 xl:grid-cols-4">
          <BucketBars title="Top pages" buckets={visitStats.topPages} />
          <BucketBars title="Top pays" buckets={visitStats.topCountries} />
          <BucketBars title="Navigateurs" buckets={visitStats.topBrowsers} />
          <BucketBars title="Langues" buckets={visitStats.topLocales} />
        </div>
      ) : null}

      {tab === "auth" && authStats ? (
        <div className="mt-4 grid gap-3 lg:grid-cols-2">
          <BucketBars title="Pays (connexions)" buckets={authStats.topCountries} />
        </div>
      ) : null}

      <div className="mt-6 flex gap-2 border-b border-line pb-0">
        <button
          type="button"
          onClick={() => setTab("visits")}
          className={`px-3 py-2 text-sm font-medium ${
            tab === "visits"
              ? "border-b-2 border-navy text-navy"
              : "text-ink-soft hover:text-ink"
          }`}
        >
          Visites site ({visits.length}/{LOG_LIMIT})
        </button>
        <button
          type="button"
          onClick={() => setTab("auth")}
          className={`px-3 py-2 text-sm font-medium ${
            tab === "auth"
              ? "border-b-2 border-navy text-navy"
              : "text-ink-soft hover:text-ink"
          }`}
        >
          Connexions éditeur ({auth.length}/{LOG_LIMIT})
        </button>
      </div>

      {tab === "auth" ? (
        <div className="mt-4 overflow-x-auto border border-line">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-paper-deep text-xs uppercase tracking-[0.08em] text-ink-soft">
              <tr>
                <th className="px-3 py-2">
                  <SortButton
                    label="Quand"
                    active={authSortKey === "createdAt"}
                    dir={authSortDir}
                    onClick={() => toggleAuthSort("createdAt")}
                  />
                </th>
                <th className="px-3 py-2">
                  <SortButton
                    label="Événement"
                    active={authSortKey === "event"}
                    dir={authSortDir}
                    onClick={() => toggleAuthSort("event")}
                  />
                </th>
                <th className="px-3 py-2">
                  <SortButton
                    label="Email"
                    active={authSortKey === "email"}
                    dir={authSortDir}
                    onClick={() => toggleAuthSort("email")}
                  />
                </th>
                <th className="px-3 py-2">
                  <SortButton
                    label="IP"
                    active={authSortKey === "ip"}
                    dir={authSortDir}
                    onClick={() => toggleAuthSort("ip")}
                  />
                </th>
                <th className="px-3 py-2">
                  <SortButton
                    label="Pays"
                    active={authSortKey === "country"}
                    dir={authSortDir}
                    onClick={() => toggleAuthSort("country")}
                  />
                </th>
                <th className="px-3 py-2">
                  <SortButton
                    label="Navigateur"
                    active={authSortKey === "browser"}
                    dir={authSortDir}
                    onClick={() => toggleAuthSort("browser")}
                  />
                </th>
                <th className="px-3 py-2">
                  <SortButton
                    label="OS"
                    active={authSortKey === "os"}
                    dir={authSortDir}
                    onClick={() => toggleAuthSort("os")}
                  />
                </th>
                <th className="px-3 py-2">
                  <SortButton
                    label="Appareil"
                    active={authSortKey === "device"}
                    dir={authSortDir}
                    onClick={() => toggleAuthSort("device")}
                  />
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {sortedAuth.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-3 py-8 text-ink-soft">
                    Aucune connexion enregistrée pour l’instant.
                  </td>
                </tr>
              ) : (
                pagedAuth.map((row) => (
                  <tr key={row.id} className="align-top hover:bg-paper-deep/50">
                    <td className="whitespace-nowrap px-3 py-2 text-xs">
                      {formatWhen(row.createdAt)}
                    </td>
                    <td className="px-3 py-2">
                      <span
                        className={`inline-block px-2 py-0.5 text-[0.7rem] font-medium ${eventClass(row.event)}`}
                      >
                        {eventLabel(row.event)}
                      </span>
                    </td>
                    <td className="px-3 py-2 font-medium">{row.email}</td>
                    <td className="px-3 py-2 font-mono text-xs">
                      {row.ip || "-"}
                    </td>
                    <td className="px-3 py-2">{whereOf(row)}</td>
                    <td className="px-3 py-2">{row.browser || "-"}</td>
                    <td className="px-3 py-2">{row.os || "-"}</td>
                    <td className="px-3 py-2">
                      <span title={row.userAgent || undefined}>
                        {row.device || "-"}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      ) : null}
      {tab === "auth" ? (
        <LogPager
          page={authPage}
          pageCount={authPageCount}
          pageSize={pageSize}
          total={sortedAuth.length}
          onPage={setAuthPage}
          onPageSize={changePageSize}
        />
      ) : (
        <div className="mt-4 overflow-x-auto border border-line">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-paper-deep text-xs uppercase tracking-[0.08em] text-ink-soft">
              <tr>
                <th className="px-3 py-2">
                  <SortButton
                    label="Quand"
                    active={visitSortKey === "createdAt"}
                    dir={visitSortDir}
                    onClick={() => toggleVisitSort("createdAt")}
                  />
                </th>
                <th className="px-3 py-2">
                  <SortButton
                    label="Page"
                    active={visitSortKey === "path"}
                    dir={visitSortDir}
                    onClick={() => toggleVisitSort("path")}
                  />
                </th>
                <th className="px-3 py-2">
                  <SortButton
                    label="IP"
                    active={visitSortKey === "ip"}
                    dir={visitSortDir}
                    onClick={() => toggleVisitSort("ip")}
                  />
                </th>
                <th className="px-3 py-2">
                  <SortButton
                    label="Pays"
                    active={visitSortKey === "country"}
                    dir={visitSortDir}
                    onClick={() => toggleVisitSort("country")}
                  />
                </th>
                <th className="px-3 py-2">
                  <SortButton
                    label="Navigateur"
                    active={visitSortKey === "browser"}
                    dir={visitSortDir}
                    onClick={() => toggleVisitSort("browser")}
                  />
                </th>
                <th className="px-3 py-2">
                  <SortButton
                    label="OS"
                    active={visitSortKey === "os"}
                    dir={visitSortDir}
                    onClick={() => toggleVisitSort("os")}
                  />
                </th>
                <th className="px-3 py-2">
                  <SortButton
                    label="Appareil"
                    active={visitSortKey === "device"}
                    dir={visitSortDir}
                    onClick={() => toggleVisitSort("device")}
                  />
                </th>
                <th className="px-3 py-2">
                  <SortButton
                    label="Référent"
                    active={visitSortKey === "referrer"}
                    dir={visitSortDir}
                    onClick={() => toggleVisitSort("referrer")}
                  />
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {sortedVisits.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-3 py-8 text-ink-soft">
                    Aucune visite enregistrée pour l’instant.
                  </td>
                </tr>
              ) : (
                pagedVisits.map((row) => (
                  <tr key={row.id} className="align-top hover:bg-paper-deep/50">
                    <td className="whitespace-nowrap px-3 py-2 text-xs">
                      {formatWhen(row.createdAt)}
                    </td>
                    <td className="max-w-[240px] px-3 py-2 font-medium">
                      <ExternalLink href={pageUrl(row.path)} title="Ouvrir la page">
                        {row.path}
                      </ExternalLink>
                    </td>
                    <td className="px-3 py-2 font-mono text-xs">
                      {row.ip || "-"}
                    </td>
                    <td className="px-3 py-2">{whereOf(row)}</td>
                    <td className="px-3 py-2">{row.browser || "-"}</td>
                    <td className="px-3 py-2">{row.os || "-"}</td>
                    <td className="px-3 py-2">
                      <span title={row.userAgent || undefined}>
                        {row.device || "-"}
                      </span>
                    </td>
                    <td className="max-w-[220px] px-3 py-2 text-xs text-ink-soft">
                      {isExternalUrl(row.referrer) ? (
                        <ExternalLink href={row.referrer!} title="Ouvrir le référent">
                          {row.referrer}
                        </ExternalLink>
                      ) : (
                        row.referrer || "-"
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
      {tab === "visits" ? (
        <LogPager
          page={visitPage}
          pageCount={visitPageCount}
          pageSize={pageSize}
          total={sortedVisits.length}
          onPage={setVisitPage}
          onPageSize={changePageSize}
        />
      ) : null}
    </div>
  );
}
