import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AdsBookingForm } from "@/components/ads/AdsBookingForm";
import { AdsPageBeacon } from "@/components/ads/AdsPageBeacon";
import { CryptoRailCard } from "@/components/support/CryptoRailCard";
import { AD_DURATIONS, AD_OFFERS } from "@/lib/ads-rates";
import { isAdZoneCode } from "@/lib/ads-slots";
import { isLocale, type Locale } from "@/lib/i18n";
import { pageAlternates } from "@/lib/seo";
import { cryptoRails } from "@/lib/support-config";

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ zone?: string }>;
};

const TEXT = {
  fr: {
    kicker: "Régie",
    title: "Publicité",
    lead: "Espaces directs sur Africa Insight. Formats IAB, tarifs forfaitaires en USDT, publicité toujours séparée de la rédaction.",
    placements: "Emplacements",
    placementsLead:
      "Chaque zone porte un identifiant visible, par exemple Publicité · Ads001. Les dimensions affichées sur le site sont celles de l’espace réel. Les chiffres ci-dessous suivent les formats IAB, adaptés à la page.",
    rates: "Tarifs",
    ratesLead:
      "Prix abordables pour une régie directe, en USDT. 1 USDT = 1 USD. Forfait, sans engagement de clics ni d’impressions.",
    duration: "Durée",
    payment: "Paiement",
    paymentLead:
      "Paiement intégral en USDT avant mise en ligne, sur TRON (TRC-20) ou BNB Smart Chain (BEP-20). Les frais de réseau sont à la charge de l’annonceur.",
    procedure: "Procédure",
    specs: "Créations",
    conditions: "Conditions",
    contact: "Réserver",
    contactLead:
      "Indiquez la société, les zones Ads, la durée et l’URL. La régie reçoit la demande et vous recevez une confirmation.",
    mail: "Envoyer la demande",
    back: "Accueil",
  },
  en: {
    kicker: "Advertising",
    title: "Advertise",
    lead: "Direct placements on Africa Insight. IAB formats, flat USDT rates, advertising kept separate from the newsroom.",
    placements: "Placements",
    placementsLead:
      "Each zone carries a visible id, for example Advertisement · Ads001. Sizes shown on the site are the live slot. The figures below follow IAB formats, adapted to the page.",
    rates: "Rates",
    ratesLead:
      "Affordable direct-sold rates, in USDT. 1 USDT = 1 USD. Flat fee, with no promised clicks or impressions.",
    duration: "Duration",
    payment: "Payment",
    paymentLead:
      "Full payment in USDT before launch, on TRON (TRC-20) or BNB Smart Chain (BEP-20). Network fees are paid by the advertiser.",
    procedure: "Procedure",
    specs: "Creative",
    conditions: "Terms",
    contact: "Book",
    contactLead:
      "Enter the company, Ads zone ids, duration, and URL. Advertising receives the request and you get a confirmation.",
    mail: "Send request",
    back: "Home",
  },
} as const;

const STEPS = {
  fr: [
    "Repérez le code de zone sur le site, par exemple Ads001, puis envoyez le formulaire.",
    "Nous confirmons la disponibilité, le prix et les dates par email.",
    "Envoyez la création et l’URL au moins 3 jours ouvrés avant le début.",
    "Après validation, réglez le montant exact en USDT sur le réseau indiqué.",
    "La bannière est en ligne sous 2 jours ouvrés après paiement et création validée.",
  ],
  en: [
    "Note the zone code on the site, for example Ads001, then send the form.",
    "We confirm availability, price, and dates by email.",
    "Send the creative and URL at least 3 business days before the start date.",
    "After approval, pay the exact USDT amount on the named network.",
    "The banner goes live within 2 business days of payment and approved creative.",
  ],
} as const;

const SPECS = {
  fr: [
    "Formats de référence IAB : 728×90, 300×250, 160×600. Les rails d’article suivent la largeur réelle de la page, souvent proche de 200 px.",
    "Fichiers JPG, PNG, WebP ou GIF. Pas de HTML5, pas de vidéo, pas d’extension automatique.",
    "Poids initial conseillé : 150 Ko pour un bandeau ou un rectangle, 250 Ko pour un demi-page.",
    "Une URL de destination HTTPS, sans redirection trompeuse.",
  ],
  en: [
    "IAB reference sizes: 728×90, 300×250, 160×600. Article rails follow the live page width, often close to 200 px.",
    "JPG, PNG, WebP, or GIF. No HTML5, no video, no auto-expanding units.",
    "Suggested initial weight: 150 KB for a leaderboard or rectangle, 250 KB for a half-page.",
    "One HTTPS destination URL, with no misleading redirect.",
  ],
} as const;

const TERMS = {
  fr: [
    "Chaque emplacement porte la mention Publicité. Ce libellé n’est jamais retiré.",
    "La rédaction refuse une création illégale, trompeuse, haineuse, pour adultes, ou contraire à l’ordre public. Un refus avant diffusion donne lieu à un remboursement intégral.",
    "La publicité n’achète ni article, ni classement, ni ligne éditoriale.",
    "Les liens sortants portent rel=\"sponsored\".",
    "Si le site est indisponible plus de 24 heures d’affilée, la durée manquante est ajoutée en fin de campagne.",
    "Aucun remboursement après mise en ligne, sauf faute de notre part. Un report est possible si la création arrive en retard.",
    "Paiement envoyé sur un mauvais réseau ou une mauvaise adresse : irrécupérable.",
  ],
  en: [
    "Every placement is labelled Advertisement. That label is never removed.",
    "The newsroom refuses unlawful, misleading, hateful, adult, or otherwise harmful creative. A refusal before launch is refunded in full.",
    "Advertising does not buy a story, a ranking, or editorial slant.",
    "Outbound links carry rel=\"sponsored\".",
    "If the site is unavailable for more than 24 hours in a row, the lost time is added at the end of the flight.",
    "No refund after launch, except where we fail to run the placement. A late creative may be rescheduled.",
    "Payment sent on the wrong network or address cannot be recovered.",
  ],
} as const;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale: raw } = await params;
  if (!isLocale(raw)) return {};
  const locale = raw as Locale;
  return {
    title: TEXT[locale].title,
    description: TEXT[locale].lead,
    alternates: pageAlternates(locale, "/ads"),
    robots: { index: true, follow: true },
  };
}

export default async function AdsPage({ params, searchParams }: Props) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  const locale = raw as Locale;
  const text = TEXT[locale];
  const rails = cryptoRails().filter((rail) => rail.asset === "USDT");
  const zoneRaw = (await searchParams).zone?.trim() || "";
  const initialZone = isAdZoneCode(zoneRaw) ? zoneRaw : null;

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-12 lg:py-14">
      <AdsPageBeacon locale={locale} />
      <header className="max-w-2xl">
        <p className="text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-accent-deep">
          {text.kicker}
        </p>
        <h1 className="mt-3 text-2xl font-semibold tracking-[-0.03em] text-navy sm:text-3xl lg:text-4xl">
          {text.title}
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-ink-soft sm:mt-4 sm:text-base">
          {text.lead}
        </p>
      </header>

      <section className="mt-10 border-t border-line pt-8">
        <h2 className="text-base font-semibold text-navy sm:text-lg">
          {text.placements}
        </h2>
        <p className="mt-2 max-w-2xl text-sm text-ink-soft">{text.placementsLead}</p>
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          {AD_OFFERS.map((offer) => (
            <article key={offer.id} className="border border-line bg-paper px-4 py-4">
              <p className="font-mono text-[0.7rem] font-semibold tracking-[0.08em] text-accent-deep">
                {offer.codes.join(" · ")}
              </p>
              <p className="mt-1 text-sm font-semibold text-navy">
                {locale === "fr" ? offer.placementFr : offer.placementEn}
              </p>
              <p className="mt-1 font-mono text-xs text-ink-soft">
                {locale === "fr" ? offer.formatFr : offer.formatEn}
              </p>
            </article>
          ))}
        </div>
      </section>

      <section className="mt-10 border-t border-line pt-8">
        <h2 className="text-base font-semibold text-navy sm:text-lg">{text.rates}</h2>
        <p className="mt-2 max-w-2xl text-sm text-ink-soft">{text.ratesLead}</p>
        <div className="mt-5 overflow-x-auto border border-line">
          <table className="min-w-[36rem] w-full text-left text-sm">
            <thead className="bg-paper-deep text-xs uppercase tracking-[0.08em] text-ink-soft">
              <tr>
                <th className="px-3 py-2 font-medium">
                  {locale === "fr" ? "Emplacement" : "Placement"}
                </th>
                {AD_DURATIONS.map((duration) => (
                  <th key={duration.id} className="px-3 py-2 font-medium">
                    {locale === "fr" ? duration.fr : duration.en}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {AD_OFFERS.map((offer) => (
                <tr key={offer.id}>
                  <td className="px-3 py-3 font-medium text-navy">
                    <span className="block font-mono text-[0.7rem] text-accent-deep">
                      {offer.codes.join(" · ")}
                    </span>
                    {locale === "fr" ? offer.placementFr : offer.placementEn}
                  </td>
                  {AD_DURATIONS.map((duration) => (
                    <td key={duration.id} className="px-3 py-3 tabular-nums">
                      {offer.prices[duration.id]} USDT
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="mt-10 border-t border-line pt-8">
        <h2 className="text-base font-semibold text-navy sm:text-lg">
          {text.payment}
        </h2>
        <p className="mt-2 max-w-2xl text-sm text-ink-soft">{text.paymentLead}</p>
        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {rails.map((rail) => (
            <CryptoRailCard key={rail.id} rail={rail} locale={locale} />
          ))}
        </div>
      </section>

      <section className="mt-10 grid gap-10 border-t border-line pt-8 lg:grid-cols-2">
        <div>
          <h2 className="text-base font-semibold text-navy sm:text-lg">
            {text.procedure}
          </h2>
          <ol className="mt-4 space-y-3 text-sm leading-relaxed text-ink-soft">
            {STEPS[locale].map((step, index) => (
              <li key={step} className="flex gap-3">
                <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center bg-navy text-[0.7rem] font-semibold text-paper">
                  {index + 1}
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        </div>
        <div>
          <h2 className="text-base font-semibold text-navy sm:text-lg">{text.specs}</h2>
          <ul className="mt-4 space-y-3 text-sm leading-relaxed text-ink-soft">
            {SPECS[locale].map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      </section>

      <section className="mt-10 border-t border-line pt-8">
        <h2 className="text-base font-semibold text-navy sm:text-lg">
          {text.conditions}
        </h2>
        <ul className="mt-4 max-w-3xl space-y-3 text-sm leading-relaxed text-ink-soft">
          {TERMS[locale].map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </section>

      <div className="mt-10">
        <AdsBookingForm locale={locale} initialZone={initialZone} />
      </div>

      <p className="mt-10 sm:mt-12">
        <Link
          href={`/${locale}`}
          className="inline-flex min-h-11 items-center text-sm font-medium text-navy hover:text-accent-deep"
        >
          ← {text.back}
        </Link>
      </p>
    </div>
  );
}
