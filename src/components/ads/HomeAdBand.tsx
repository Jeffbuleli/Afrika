import { HouseAdSlot } from "@/components/ads/HouseAdSlot";
import type { AdSlotId } from "@/lib/ads-slots";
import type { Locale } from "@/lib/i18n";

const LEADERBOARD_SLOTS = {
  mid: "home-mid-leaderboard",
  "feed-a": "home-feed-leaderboard-a",
  "feed-b": "home-feed-leaderboard-b",
  bottom: "home-bottom-leaderboard",
} as const satisfies Record<string, AdSlotId>;

export function HomeAdBand({
  locale,
  variant = "hero",
}: {
  locale: Locale;
  variant?: "hero" | keyof typeof LEADERBOARD_SLOTS;
}) {
  const title = locale === "fr" ? "Espace publicitaire" : "Advertising space";

  if (variant !== "hero") {
    return (
      <section
        aria-label={title}
        className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8"
      >
        <p className="mb-3 text-[0.62rem] font-semibold uppercase tracking-[0.16em] text-ink-soft">
          {title}
        </p>
        <HouseAdSlot
          locale={locale}
          slot={LEADERBOARD_SLOTS[variant]}
          hint="728 × 90"
          className="min-h-[5.25rem] sm:min-h-[5.75rem]"
        />
      </section>
    );
  }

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
