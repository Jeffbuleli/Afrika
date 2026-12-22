export const AD_SLOT_IDS = [
  "home-leaderboard",
  "home-rectangle-a",
  "home-rectangle-b",
  "article-rail-left-top",
  "article-rail-left-bottom",
  "article-rail-right-top",
  "article-rail-right-bottom",
  "article-inline-a",
  "article-inline-b",
  "article-popup",
  "ads-page",
] as const;

export type AdSlotId = (typeof AD_SLOT_IDS)[number];

export const AD_EVENT_TYPES = [
  "impression",
  "click",
  "popup_show",
  "popup_later",
  "popup_cta",
  "page_view",
] as const;

export type AdEventType = (typeof AD_EVENT_TYPES)[number];

export const AD_SLOT_LABELS: Record<
  AdSlotId,
  { fr: string; en: string; format: string }
> = {
  "home-leaderboard": {
    fr: "Accueil · bandeau",
    en: "Homepage · leaderboard",
    format: "728 × 90",
  },
  "home-rectangle-a": {
    fr: "Accueil · rectangle gauche",
    en: "Homepage · left rectangle",
    format: "300 × 250",
  },
  "home-rectangle-b": {
    fr: "Accueil · rectangle droit",
    en: "Homepage · right rectangle",
    format: "300 × 250",
  },
  "article-rail-left-top": {
    fr: "Article · rail gauche haut",
    en: "Article · left rail top",
    format: "160–200 × 280",
  },
  "article-rail-left-bottom": {
    fr: "Article · rail gauche bas",
    en: "Article · left rail bottom",
    format: "160–200 × 280",
  },
  "article-rail-right-top": {
    fr: "Article · rail droit haut",
    en: "Article · right rail top",
    format: "160–200 × 280",
  },
  "article-rail-right-bottom": {
    fr: "Article · rail droit bas",
    en: "Article · right rail bottom",
    format: "160–200 × 280",
  },
  "article-inline-a": {
    fr: "Article · rectangle bas",
    en: "Article · bottom rectangle",
    format: "300 × 250",
  },
  "article-inline-b": {
    fr: "Article · rectangle bas tablette",
    en: "Article · tablet bottom rectangle",
    format: "300 × 250",
  },
  "article-popup": {
    fr: "Article · popup d’ouverture",
    en: "Article · open popup",
    format: "Popup",
  },
  "ads-page": {
    fr: "Page /ads",
    en: "/ads page",
    format: "Page",
  },
};

export function isAdSlotId(value: string): value is AdSlotId {
  return (AD_SLOT_IDS as readonly string[]).includes(value);
}

export function isAdEventType(value: string): value is AdEventType {
  return (AD_EVENT_TYPES as readonly string[]).includes(value);
}
