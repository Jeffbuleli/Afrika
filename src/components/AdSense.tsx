import { adsenseClient, adsenseSlot } from "@/lib/adsense";
import { AdSlot } from "@/components/AdSlot";
import type { Locale } from "@/lib/i18n";

export function AdSenseScript() {
  const client = adsenseClient();
  if (!client) return null;
  return (
    <script
      async
      src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${client}`}
      crossOrigin="anonymous"
    />
  );
}

export function AdPlacement({
  locale,
  slotName,
}: {
  locale: Locale;
  slotName: "ADSENSE_SLOT_HOME" | "ADSENSE_SLOT_ARTICLE";
}) {
  const client = adsenseClient();
  const slot = adsenseSlot(slotName);
  if (!client || !slot) return null;
  return <AdSlot client={client} slot={slot} locale={locale} />;
}
