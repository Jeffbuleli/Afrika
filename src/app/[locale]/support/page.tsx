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
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-12 lg:py-14">
      <header className="max-w-2xl">
        <h1 className="text-2xl font-semibold tracking-[-0.03em] text-navy sm:text-3xl lg:text-4xl">
          {text.title}
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-ink-soft sm:mt-4 sm:text-base">
          {text.lead}
        </p>
      </header>

      <div className="mt-10 grid grid-cols-1 gap-10 lg:mt-14 lg:grid-cols-12 lg:gap-12">
        <section className="border-t border-line pt-8 lg:col-span-5 lg:sticky lg:top-24 lg:self-start lg:border-t-0 lg:pt-0">
          <div>
            <h2 className="text-base font-semibold text-navy sm:text-lg">
              {text.mobile}
            </h2>
            <p className="mt-2 text-sm text-ink-soft">{text.mobileHint}</p>
            <div className="mt-5 border border-line bg-paper-deep p-4 sm:p-6">
              {momoLive ? (
                <MobileMoneySupportForm locale={locale} />
              ) : (
                <p className="text-sm text-ink-soft">
                  {text.mobileFallback}{" "}
                  <a
                    href="mailto:info@africa-insight.org?subject=Support%20Africa%20Insight"
                    className="font-medium text-accent-deep hover:underline"
                  >
                    info@africa-insight.org
                  </a>
                </p>
              )}
            </div>
          </div>
        </section>

        <section className="border-t border-line pt-8 lg:col-span-7 lg:border-t-0 lg:pt-0">
          <div>
            <h2 className="text-base font-semibold text-navy sm:text-lg">
              {text.crypto}
            </h2>
            <p className="mt-2 text-sm text-ink-soft">{text.cryptoHint}</p>
            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 xl:grid-cols-3 xl:gap-6">
              {rails.map((rail) => (
                <CryptoRailCard key={rail.id} rail={rail} locale={locale} />
              ))}
            </div>
          </div>
        </section>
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