import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CryptoRailCard } from "@/components/support/CryptoRailCard";
import { isLocale, type Locale } from "@/lib/i18n";
import { pageAlternates } from "@/lib/seo";
import { cryptoRails } from "@/lib/support-config";

type Props = { params: Promise<{ locale: string }> };

const TEXT = {
  fr: {
    title: "Soutenir",
    lead: "Lecture gratuite. Dons volontaires en stablecoins pour serveurs et sécurité — sans influence éditoriale.",
    crypto: "Stablecoins",
    cryptoHint: "USDT ou USDC — vérifiez le réseau avant envoi.",
    back: "Accueil",
  },
  en: {
    title: "Support",
    lead: "Free to read. Voluntary stablecoin gifts for hosting and security — editorial independence unchanged.",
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

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-12 lg:py-14">
      <header className="max-w-2xl">
        <h1 className="text-2xl font-semibold tracking-[-0.03em] text-navy sm:text-3xl lg:text-4xl">
          {text.title}
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-ink-soft sm:mt-4 sm:text-base">
          {text.lead}
        </p>
      </header>

      <section className="mt-10 border-t border-line pt-8 lg:mt-14">
        <h2 className="text-base font-semibold text-navy sm:text-lg">
          {text.crypto}
        </h2>
        <p className="mt-2 text-sm text-ink-soft">{text.cryptoHint}</p>
        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3 xl:gap-6">
          {rails.map((rail) => (
            <CryptoRailCard key={rail.id} rail={rail} locale={locale} />
          ))}
        </div>
      </section>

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