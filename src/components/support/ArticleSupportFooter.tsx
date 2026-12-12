import Link from "next/link";
import type { Locale } from "@/lib/i18n";

const COPY = {
  fr: {
    kicker: "Soutien éditorial",
    line: "Africa Insight est gratuit. Un don volontaire aide à financer l’hébergement et la sécurité, sans influence sur le reportage.",
    cta: "Soutenir le média →",
  },
  en: {
    kicker: "Reader support",
    line: "Africa Insight is free to read. Voluntary gifts help cover hosting and security—with no effect on our reporting.",
    cta: "Support the newsroom →",
  },
} as const;

/** Always-on, discreet support line at the end of articles (in-house, not AdSense). */
export function ArticleSupportFooter({ locale }: { locale: Locale }) {
  const t = COPY[locale];
  return (
    <aside
      aria-label={t.kicker}
      className="not-prose mt-10 border-t border-line/90 pt-6"
    >
      <p className="text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-ink-soft">
        {t.kicker}
      </p>
      <p className="mt-2 max-w-[52ch] text-sm leading-relaxed text-ink-soft">
        {t.line}{" "}
        <Link
          href={`/${locale}/support`}
          className="font-medium text-accent-deep underline-offset-2 hover:text-navy hover:underline"
        >
          {t.cta}
        </Link>
      </p>
    </aside>
  );
}