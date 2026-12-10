import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CryptoRailCard } from "@/components/support/CryptoRailCard";
import { MobileMoneySupportForm } from "@/components/support/MobileMoneySupportForm";
import { isLocale, type Locale } from "@/lib/i18n";
import { pageAlternates } from "@/lib/seo";
import { cryptoRails, mobileMoneySupportEnabled } from "@/lib/support-config";

type Props = { params: Promise<{ locale: string }> };

const TEXT = {
  fr: {
    title: "Soutenir",
    lead: "Lecture gratuite. Dons volontaires pour serveurs et sécurité — sans influence éditoriale.",
    mobile: "Mobile Money (RDC)",
    mobileHint: "Orange Money, Airtel Money, M-Pesa — paiement sur votre téléphone.",
    mobileFallback: "Mobile Money indisponible ici pour le moment :",
    crypto: "Stablecoins",
    cryptoHint: "USDT ou USDC — vérifiez le réseau avant envoi.",
    back: "Accueil",
  },
  en: {
    title: "Support",
    lead: "Free to read. Voluntary gifts for hosting and security — editorial independence unchanged.",
    mobile: "Mobile money (DRC)",
    mobileHint: "Orange Money, Airtel Money, M-Pesa — pay on your phone.",
    mobileFallback: "Mobile money is not enabled here yet:",
    crypto: "Stablecoins",
    cryptoHint: "USDT or USDC — check the network before sending.",
    back: "Home",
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
  const momoLive = mobileMoneySupportEnabled();

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <h1 className="text-3xl font-semibold tracking-[-0.03em] text-navy sm:text-4xl">
        {text.title}
      </h1>
      <p className="mt-4 max-w-xl text-sm leading-relaxed text-ink-soft">
        {text.lead}
      </p>

      <section className="mt-12 border-t border-line pt-10">
        <h2 className="text-base font-semibold text-navy">{text.mobile}</h2>
        <p className="mt-2 text-sm text-ink-soft">{text.mobileHint}</p>
        {momoLive ? (
          <div className="mt-6">
            <MobileMoneySupportForm locale={locale} />
          </div>
        ) : (
          <p className="mt-3 text-sm text-ink-soft">
            {text.mobileFallback}{" "}
            <a
              href="mailto:info@africa-insight.org?subject=Support%20Africa%20Insight"
              className="font-medium text-accent-deep hover:underline"
            >
              info@africa-insight.org
            </a>
          </p>
        )}
      </section>

      <section className="mt-12 border-t border-line pt-10">
        <h2 className="text-base font-semibold text-navy">{text.crypto}</h2>
        <p className="mt-2 text-sm text-ink-soft">{text.cryptoHint}</p>
        <div className="mt-6 grid gap-6 md:grid-cols-3">
          {rails.map((rail) => (
            <CryptoRailCard key={rail.id} rail={rail} locale={locale} />
          ))}
        </div>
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