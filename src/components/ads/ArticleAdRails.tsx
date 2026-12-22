import { HouseAdSlot } from "@/components/ads/HouseAdSlot";
import type { AdSlotId } from "@/lib/ads-slots";
import type { Locale } from "@/lib/i18n";

const SLOTS: Record<"left" | "right", [AdSlotId, AdSlotId]> = {
  left: ["article-rail-left-top", "article-rail-left-bottom"],
  right: ["article-rail-right-top", "article-rail-right-bottom"],
};

export function ArticleAdRails({
  locale,
  side,
}: {
  locale: Locale;
  side: "left" | "right";
}) {
  const label = locale === "fr" ? "Espaces publicitaires" : "Advertising spaces";
  const [top, bottom] = SLOTS[side];
  return (
    <aside
      aria-label={`${label} ${side === "left" ? (locale === "fr" ? "gauche" : "left") : locale === "fr" ? "droite" : "right"}`}
      className="sticky top-24 hidden h-fit flex-col gap-3 lg:flex xl:gap-4"
    >
      <HouseAdSlot locale={locale} slot={top} hint="200 × 280" tall />
      <HouseAdSlot locale={locale} slot={bottom} hint="200 × 280" tall />
    </aside>
  );
}
