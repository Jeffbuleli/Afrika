import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CryptoRailCard } from "@/components/support/CryptoRailCard";
import { isLocale, type Locale } from "@/lib/i18n";
import { pageAlternates } from "@/lib/seo";
import { cryptoRails, pawapaySupportUrl } from "@/lib/support-config";

type Props = { params: Promise<{ locale: string }> };

const TEXT = {
  fr: {
    title: "Soutenir Africa Insight",
    kicker: "Hébergement & sécurité",
    lead:
      "Africa Insight reste gratuit. Les contributions volontaires aident à payer les serveurs, la protection et la publication — sans influencer la ligne éditoriale.",
    ads:
      "Si des annonces Google sont affichées, elles complètent ce modèle pour les lecteurs à l'étranger.",
    intl: "Lecteurs internationaux (stablecoin)",
    intlBody:
      "USDT ou USDC uniquement. Choisissez le bon réseau ci-dessous. Aucun remboursement automatique : vérifiez l'adresse sur ce site avant d'envoyer.",
    local: "RDC & Mobile Money",
    localBody:
      "Orange Money, Airtel Money et M-Pesa via notre passerelle PawaPay (McBuleli). Indiquez « Africa Insight — hébergement » dans votre message.",
    pawapayCta: "Payer en Mobile Money",
    pawapayNote:
      "Vous serez redirigé vers un flux sécurisé McBuleli.org ; les fonds sont affectés aux frais d'infrastructure du média.",
    email: "Autre moyen",
    emailBody: "Virement, institution ou question :",
    back: "Retour à l'accueil",
  },
  en: {
    title: "Support Africa Insight",
    kicker: "Hosting & security",
    lead:
      "Africa Insight stays free to read. Voluntary contributions help pay for servers, protection, and publishing — without affecting editorial independence.",
    ads:
      "Where Google ads are shown, they complement this model for international readers.",
    intl: "International readers (stablecoins)",
    intlBody:
      "USDT or USDC only. Pick the correct network below. No automatic refunds — confirm the address on this site before sending.",
    local: "DRC & mobile money",
    localBody:
      "Orange Money, Airtel Money, and M-Pesa through our PawaPay gateway (McBuleli). Mention “Africa Insight — hosting” in your message.",
    pawapayCta: "Pay with mobile money",
    pawapayNote:
      "You will open a secure flow on McBuleli.org; funds are earmarked for the outlet's infrastructure.",
    email: "Other options",
    emailBody: "Bank transfer, institutions, or questions:",
    back: "Back to home",
  },
} as const;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale: raw } = await params;
  if (!isLocale(raw)) return {};
  const locale = raw as Locale;
  const title = TEXT[locale].title;
  return {
    title,
    description: TEXT[locale].lead,
    alternates: pageAlternates(locale, "/support"),
    robots: { index: true, follow: true },
  };
}

export default async function SupportPage({ params }: Props) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  const locale = raw as Locale;
  const text = TEXT[locale];
  const rails = cryptoRails();
  const pawapayUrl = pawapaySupportUrl();

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      <p className="text-xs uppercase tracking-[0.16em] text-accent-deep">
        {text.kicker}
      </p>
      <h1 className="mt-2 max-w-2xl text-3xl font-semibold tracking-[-0.03em] text-navy sm:text-4xl">
        {text.title}
      </h1>
      <p className="mt-6 max-w-2xl text-base leading-relaxed text-ink">
        {text.lead}
      </p>
      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink-soft">
        {text.ads}
      </p>

      <section className="mt-14">
        <h2 className="text-lg font-semibold text-navy">{text.intl}</h2>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-ink-soft">
          {text.intlBody}
        </p>
        <div className="mt-8 grid gap-6 md:grid-cols-3">
          {rails.map((rail) => (
            <CryptoRailCard key={rail.id} rail={rail} locale={locale} />
          ))}
        </div>
      </section>

      <section className="mt-14 border-t border-line pt-12">
        <h2 className="text-lg font-semibold text-navy">{text.local}</h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-soft">
          {text.localBody}
        </p>
        <div className="mt-6 max-w-xl border border-line bg-paper-deep p-6 sm:p-8">
          <p className="text-xs uppercase tracking-[0.14em] text-accent-deep">
            PawaPay · USD / CDF
          </p>
          <p className="mt-3 text-sm leading-relaxed text-ink-soft">
            {text.pawapayNote}
          </p>
          <a
            href={pawapayUrl}
            className="mt-6 inline-block bg-navy px-6 py-3 text-sm font-medium text-paper transition-colors hover:bg-accent-deep"
          >
            {text.pawapayCta}
          </a>
        </div>
      </section>

      <section className="mt-12 border-t border-line pt-10">
        <h2 className="text-lg font-semibold text-navy">{text.email}</h2>
        <p className="mt-2 text-sm text-ink-soft">{text.emailBody}</p>
        <a
          href="mailto:info@africa-insight.org?subject=Africa%20Insight%20support"
          className="mt-2 inline-block text-sm font-medium text-accent-deep hover:underline"
        >
          info@africa-insight.org
        </a>
      </section>

      <p className="mt-12">
        <Link
          href={`/${locale}`}
          className="text-sm font-medium text-navy hover:text-accent-deep"
        >
          ← {text.back}
        </Link>
      </p>
    </div>
  );
}