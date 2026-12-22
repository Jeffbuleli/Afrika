"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AD_OFFERS } from "@/lib/ads-rates";
import type { AdsEventRow, AdsReport } from "@/lib/ads-analytics";
import type { AdInquiryRow } from "@/lib/ads-inquiry";
import { AD_SLOT_LABELS, type AdSlotId } from "@/lib/ads-slots";

const PAGE_SIZES = [20, 40, 50] as const;
type PageSize = (typeof PAGE_SIZES)[number];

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

function eventLabel(event: string) {
  if (event === "impression") return "Impression";
  if (event === "click") return "Clic";
  if (event === "popup_show") return "Popup ouvert";
  if (event === "popup_later") return "Plus tard";
  if (event === "popup_cta") return "En savoir plus";
  if (event === "page_view") return "Page /ads";
  return event;
}

function slotLabel(slot: string) {
  const known = AD_SLOT_LABELS[slot as AdSlotId];
  if (!known) return slot;
  return known.code ? `${known.code} · ${known.fr}` : known.fr;
}

function StatTile({
  label,
  value,
  hint,
}: {
  label: string;
  value: string | number;
  hint?: string;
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
      <div className="mt-3 h-1 w-10 bg-navy" />
    </div>
  );
}

function Pager({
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
    <div className="mt-3 flex flex-col gap-3 text-sm text-ink-soft sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
      <p>
        {from}–{to} / {total}
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <div className="inline-flex border border-line" role="group" aria-label="Lignes par page">
          {PAGE_SIZES.map((size) => (
            <button
              key={size}
              type="button"
              onClick={() => onPageSize(size)}
              className={`min-w-10 px-2.5 py-1.5 text-xs ${
                pageSize === size ? "bg-navy text-paper" : "text-ink-soft hover:text-ink"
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

export function AdsDashboard() {
  const [report, setReport] = useState<AdsReport | null>(null);
  const [error, setError] = useState("");
  const [updatedAt, setUpdatedAt] = useState("");
  const [pageSize, setPageSize] = useState<PageSize>(20);
  const [page, setPage] = useState(0);
  const [inquiries, setInquiries] = useState<AdInquiryRow[]>([]);

  const load = useCallback(async () => {
    try {
      const [res, inquiryRes] = await Promise.all([
        fetch("/api/admin/ads", { cache: "no-store" }),
        fetch("/api/admin/ads/inquiries", { cache: "no-store" }),
      ]);
      if (!res.ok) {
        setError("Impossible de charger le rapport publicitaire.");
        return;
      }
      const json = (await res.json()) as AdsReport;
      setReport(json);
      if (inquiryRes.ok) {
        const inquiryJson = (await inquiryRes.json()) as {
          inquiries?: AdInquiryRow[];
        };
        setInquiries(inquiryJson.inquiries || []);
      }
      setUpdatedAt(new Date().toLocaleTimeString("fr-FR"));
      setError("");
    } catch {
      setError("Erreur réseau.");
    }
  }, []);

  async function setInquiryStatus(
    id: number,
    status: AdInquiryRow["status"],
  ) {
    const res = await fetch("/api/admin/ads/inquiries", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    if (!res.ok) return;
    setInquiries((current) =>
      current.map((row) => (row.id === id ? { ...row, status } : row)),
    );
  }

  useEffect(() => {
    void load();
  }, [load]);

  const recent = report?.recent || [];
  const pageCount = Math.max(1, Math.ceil(recent.length / pageSize));
  const paged = useMemo(
    () => recent.slice(page * pageSize, page * pageSize + pageSize),
    [page, pageSize, recent],
  );

  useEffect(() => {
    setPage((current) => Math.min(current, pageCount - 1));
  }, [pageCount]);

  return (
    <div>
      <div className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-[-0.03em]">
            Publicité
          </h1>
          <p className="mt-1 text-sm text-ink-soft">
            Suivi des espaces, du popup article et de la page /ads
            {updatedAt ? ` · maj ${updatedAt}` : ""}
          </p>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          className="self-start border border-line px-3 py-1.5 text-xs uppercase tracking-[0.12em] text-navy hover:border-navy"
        >
          Rafraîchir
        </button>
      </div>

      {error ? <p className="mt-4 text-sm text-red-700">{error}</p> : null}

      <section className="mt-8">
        <h2 className="text-sm font-semibold text-ink">Demandes de réservation</h2>
        <p className="mt-1 text-xs text-ink-soft">
          Copies des formulaires /ads. Les notifications partent vers
          info@africa-insight.org et hi@mcbuleli.org.
        </p>
        <div className="mt-4 overflow-x-auto border border-line">
          <table className="min-w-[48rem] w-full text-left text-sm">
            <thead className="bg-paper-deep text-xs uppercase tracking-[0.08em] text-ink-soft">
              <tr>
                <th className="px-3 py-2">Quand</th>
                <th className="px-3 py-2">Réf.</th>
                <th className="px-3 py-2">Société</th>
                <th className="px-3 py-2">Zones</th>
                <th className="px-3 py-2">Durée</th>
                <th className="px-3 py-2">Email</th>
                <th className="px-3 py-2">Statut</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {inquiries.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-3 py-8 text-ink-soft">
                    Aucune demande pour l’instant.
                  </td>
                </tr>
              ) : (
                inquiries.map((row) => (
                  <tr key={row.id} className="align-top hover:bg-paper-deep/40">
                    <td className="whitespace-nowrap px-3 py-2 text-xs">
                      {formatWhen(row.createdAt)}
                    </td>
                    <td className="px-3 py-2 font-mono text-xs">{row.reference}</td>
                    <td className="px-3 py-2">
                      <p className="font-medium">{row.company}</p>
                      <p className="text-xs text-ink-soft">{row.name}</p>
                    </td>
                    <td className="px-3 py-2 font-mono text-xs">
                      {row.zones.join(", ")}
                    </td>
                    <td className="px-3 py-2">{row.duration} j</td>
                    <td className="px-3 py-2 text-xs">
                      <a href={`mailto:${row.email}`} className="text-navy hover:underline">
                        {row.email}
                      </a>
                      <p className="mt-1 text-ink-soft">
                        user {row.userEmailStatus || "—"} · staff{" "}
                        {row.staffEmailStatus || "—"}
                      </p>
                    </td>
                    <td className="px-3 py-2">
                      <select
                        value={row.status}
                        onChange={(event) =>
                          void setInquiryStatus(
                            row.id,
                            event.target.value as AdInquiryRow["status"],
                          )
                        }
                        className="border border-line bg-paper px-2 py-1 text-xs"
                      >
                        <option value="new">Nouveau</option>
                        <option value="read">Lu</option>
                        <option value="archived">Archivé</option>
                        <option value="spam">Spam</option>
                      </select>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {report ? (
        <>
          <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <StatTile
              label="Impressions 30 j"
              value={report.last30.impressions}
              hint={`7 j : ${report.last7.impressions}`}
            />
            <StatTile
              label="Clics 30 j"
              value={report.last30.clicks}
              hint={`CTR ${report.last30.ctr} %`}
            />
            <StatTile
              label="Popup article 30 j"
              value={report.last30.popupShow}
              hint={`${report.last30.popupCta} vers /ads · ${report.last30.popupLater} plus tard`}
            />
            <StatTile
              label="Pages /ads 30 j"
              value={report.last30.adsPageViews}
              hint={`${report.retentionDays} j conservés · ${report.timezone}`}
            />
          </div>

          <section className="mt-8">
            <h2 className="text-sm font-semibold text-ink">Inventaire</h2>
            <p className="mt-1 text-xs text-ink-soft">
              Emplacements vendus en direct. Les chiffres suivent les 30 derniers
              jours.
            </p>
            <div className="mt-4 overflow-x-auto border border-line">
              <table className="min-w-[40rem] w-full text-left text-sm">
                <thead className="bg-paper-deep text-xs uppercase tracking-[0.08em] text-ink-soft">
                  <tr>
                    <th className="px-3 py-2">Emplacement</th>
                    <th className="px-3 py-2">Format</th>
                    <th className="px-3 py-2">Impressions</th>
                    <th className="px-3 py-2">Clics</th>
                    <th className="px-3 py-2">CTR</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {report.bySlot.map((row) => {
                    const meta = AD_SLOT_LABELS[row.slot];
                    const impressions =
                      row.slot === "article-popup"
                        ? row.popupShow
                        : row.slot === "ads-page"
                          ? row.pageViews
                          : row.impressions;
                    const clicks =
                      row.slot === "article-popup" ? row.popupCta : row.clicks;
                    const ctr =
                      impressions > 0
                        ? `${Math.round((clicks / impressions) * 1000) / 10} %`
                        : "—";
                    return (
                      <tr key={row.slot} className="hover:bg-paper-deep/40">
                        <td className="px-3 py-2 font-medium">
                          {meta.code ? `${meta.code} · ` : ""}
                          {meta.fr}
                        </td>
                        <td className="px-3 py-2 font-mono text-xs text-ink-soft">
                          {meta.format}
                        </td>
                        <td className="px-3 py-2">{impressions}</td>
                        <td className="px-3 py-2">{clicks}</td>
                        <td className="px-3 py-2">{ctr}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          <section className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,0.8fr)]">
            <div>
              <h2 className="text-sm font-semibold text-ink">Journal quotidien</h2>
              <div className="mt-4 overflow-x-auto border border-line">
                <table className="min-w-[36rem] w-full text-left text-sm">
                  <thead className="bg-paper-deep text-xs uppercase tracking-[0.08em] text-ink-soft">
                    <tr>
                      <th className="px-3 py-2">Jour</th>
                      <th className="px-3 py-2">Impr.</th>
                      <th className="px-3 py-2">Clics</th>
                      <th className="px-3 py-2">Popup</th>
                      <th className="px-3 py-2">/ads</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {report.days.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-3 py-8 text-ink-soft">
                          Pas encore de données. Le trafic public alimente ce
                          tableau après déploiement.
                        </td>
                      </tr>
                    ) : (
                      report.days.map((row) => (
                        <tr key={row.day} className="hover:bg-paper-deep/40">
                          <td className="whitespace-nowrap px-3 py-2 font-medium">
                            {row.day}
                          </td>
                          <td className="px-3 py-2">{row.impressions}</td>
                          <td className="px-3 py-2">{row.clicks}</td>
                          <td className="px-3 py-2">{row.popupShow}</td>
                          <td className="px-3 py-2">{row.adsPageViews}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
            <div>
              <h2 className="text-sm font-semibold text-ink">Appareils</h2>
              <div className="mt-4 border border-line bg-white p-4">
                {report.byDevice.length === 0 ? (
                  <p className="text-sm text-ink-soft">Aucune donnée</p>
                ) : (
                  <ul className="space-y-2">
                    {report.byDevice.map((bucket) => (
                      <li
                        key={bucket.label}
                        className="flex items-center justify-between gap-3 text-sm"
                      >
                        <span>{bucket.label}</span>
                        <span className="font-medium text-navy">{bucket.value}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <h2 className="mt-6 text-sm font-semibold text-ink">Tarifs 30 j</h2>
              <ul className="mt-3 space-y-2 text-sm text-ink-soft">
                {AD_OFFERS.map((offer) => (
                  <li key={offer.id} className="flex justify-between gap-3">
                    <span>{offer.placementFr}</span>
                    <span className="font-medium text-navy">
                      {offer.prices["30"]} USDT
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          <section className="mt-8">
            <h2 className="text-sm font-semibold text-ink">Événements récents</h2>
            <div className="mt-4 overflow-x-auto border border-line">
              <table className="min-w-[40rem] w-full text-left text-sm">
                <thead className="bg-paper-deep text-xs uppercase tracking-[0.08em] text-ink-soft">
                  <tr>
                    <th className="px-3 py-2">Quand</th>
                    <th className="px-3 py-2">Événement</th>
                    <th className="px-3 py-2">Emplacement</th>
                    <th className="px-3 py-2">Page</th>
                    <th className="px-3 py-2">Appareil</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {paged.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-3 py-8 text-ink-soft">
                        Aucun événement pour l’instant.
                      </td>
                    </tr>
                  ) : (
                    paged.map((row: AdsEventRow) => (
                      <tr key={row.id} className="hover:bg-paper-deep/40">
                        <td className="whitespace-nowrap px-3 py-2 text-xs">
                          {formatWhen(row.createdAt)}
                        </td>
                        <td className="px-3 py-2">{eventLabel(row.event)}</td>
                        <td className="px-3 py-2">{slotLabel(row.slot)}</td>
                        <td className="max-w-[220px] truncate px-3 py-2 text-xs text-ink-soft">
                          {row.path || "—"}
                        </td>
                        <td className="px-3 py-2">{row.device || "—"}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            <Pager
              page={page}
              pageCount={pageCount}
              pageSize={pageSize}
              total={recent.length}
              onPage={setPage}
              onPageSize={(size) => {
                setPageSize(size);
                setPage(0);
              }}
            />
          </section>
        </>
      ) : null}
    </div>
  );
}
