import { HouseAdSlot } from "@/components/ads/HouseAdSlot";
import type { Locale } from "@/lib/i18n";

export function HomeAdBand({ locale }: { locale: Locale }) {
  const title = locale === "fr" ? "Espace publicitaire" : "Advertising space";
  return (
    <section
      aria-label={title}
      className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8"
    >
      <p className="mb-3 text-[0.62rem] font-semibold uppercase tracking-[0.16em] text-ink-soft">
        {title}
      </p>
      <div className="grid gap-3 md:grid-cols-2">
        <HouseAdSlot
          locale={locale}
          slot="home-leaderboard"
          hint="728 × 90"
          className="min-h-[5.25rem] sm:min-h-[5.75rem] md:col-span-2"
        />
        <HouseAdSlot
          locale={locale}
          slot="home-rectangle-a"
          hint="300 × 250"
          className="min-h-[12.5rem] sm:min-h-[15.5rem]"
        />
        <HouseAdSlot
          locale={locale}
          slot="home-rectangle-b"
          hint="300 × 250"
          className="min-h-[12.5rem] sm:min-h-[15.5rem]"
        />
      </div>
    </section>
  );
}
