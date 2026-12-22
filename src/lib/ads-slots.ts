export const AD_SLOT_IDS = [
  "home-leaderboard",
  "home-rectangle-a",
  "home-rectangle-b",
  "home-rail-rectangle",
  "home-mid-leaderboard",
  "home-feed-leaderboard-a",
  "home-feed-leaderboard-b",
  "home-bottom-leaderboard",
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

export type AdSlotMeta = {
  fr: string;
  en: string;
  format: string;
  /** Public zone id shown on the slot, e.g. Ads001. Null for non-bookable surfaces. */
  code: string | null;
};

export const AD_SLOT_LABELS: Record<AdSlotId, AdSlotMeta> = {
  "home-leaderboard": {
    fr: "Accueil · bandeau",
    en: "Homepage · leaderboard",
    format: "728 × 90",
    code: "Ads001",
  },
  "home-rectangle-a": {
    fr: "Accueil · rectangle gauche",
    en: "Homepage · left rectangle",
    format: "300 × 250",
    code: "Ads002",
  },
  "home-rectangle-b": {
    fr: "Accueil · rectangle droit",
    en: "Homepage · right rectangle",
    format: "300 × 250",
    code: "Ads003",
  },
  "home-rail-rectangle": {
    fr: "Accueil · rectangle colonne une",
    en: "Homepage · top stories rail",
    format: "300 × 250",
    code: "Ads004",
  },
  "home-mid-leaderboard": {
    fr: "Accueil · bandeau après les dernières",
    en: "Homepage · leaderboard after latest",
    format: "728 × 90",
    code: "Ads005",
  },
  "home-feed-leaderboard-a": {
    fr: "Accueil · bandeau rubriques haut",
    en: "Homepage · upper section leaderboard",
    format: "728 × 90",
    code: "Ads006",
  },
  "home-feed-leaderboard-b": {
    fr: "Accueil · bandeau rubriques bas",
    en: "Homepage · lower section leaderboard",
    format: "728 × 90",
    code: "Ads007",
  },
  "home-bottom-leaderboard": {
    fr: "Accueil · bandeau avant contact",
    en: "Homepage · leaderboard before contact",
    format: "728 × 90",
    code: "Ads008",
  },
  "article-rail-left-top": {
    fr: "Article · rail gauche haut",
    en: "Article · left rail top",
    format: "160–200 × 280",
    code: "Ads009",
  },
  "article-rail-left-bottom": {
    fr: "Article · rail gauche bas",
    en: "Article · left rail bottom",
    format: "160–200 × 280",
    code: "Ads010",
  },
  "article-rail-right-top": {
    fr: "Article · rail droit haut",
    en: "Article · right rail top",
    format: "160–200 × 280",
    code: "Ads011",
  },
  "article-rail-right-bottom": {
    fr: "Article · rail droit bas",
    en: "Article · right rail bottom",
    format: "160–200 × 280",
    code: "Ads012",
  },
  "article-inline-a": {
    fr: "Article · rectangle bas",
    en: "Article · bottom rectangle",
    format: "300 × 250",
    code: "Ads013",
  },
  "article-inline-b": {
    fr: "Article · rectangle bas tablette",
    en: "Article · tablet bottom rectangle",
    format: "300 × 250",
    code: "Ads014",
  },
  "article-popup": {
    fr: "Article · popup d’ouverture",
    en: "Article · open popup",
    format: "Popup",
    code: "Ads015",
  },
  "ads-page": {
    fr: "Page /ads",
    en: "/ads page",
    format: "Page",
    code: null,
  },
};

export const SELLABLE_AD_SLOTS = AD_SLOT_IDS.filter(
  (slot) => AD_SLOT_LABELS[slot].code,
);

export function isAdSlotId(value: string): value is AdSlotId {
  return (AD_SLOT_IDS as readonly string[]).includes(value);
}

export function isAdEventType(value: string): value is AdEventType {
  return (AD_EVENT_TYPES as readonly string[]).includes(value);
}

export function adSlotCode(slot: AdSlotId): string | null {
  return AD_SLOT_LABELS[slot].code;
}

export function isAdZoneCode(value: string): boolean {
  return SELLABLE_AD_SLOTS.some((slot) => AD_SLOT_LABELS[slot].code === value);
}

export function adSlotByCode(code: string): AdSlotId | null {
  return (
    SELLABLE_AD_SLOTS.find((slot) => AD_SLOT_LABELS[slot].code === code) ?? null
  );
}
