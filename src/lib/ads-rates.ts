export type AdDuration = "7" | "30" | "90";

export type AdOffer = {
  id: string;
  codes: string[];
  placementFr: string;
  placementEn: string;
  formatFr: string;
  formatEn: string;
  prices: Record<AdDuration, number>;
};

/** Direct-sold rates in USDT. 1 USDT = 1 USD. Prepaid, flat fee, no promised clicks. */
export const AD_OFFERS: AdOffer[] = [
  {
    id: "home-leaderboard",
    codes: ["Ads001"],
    placementFr: "Accueil · bandeau",
    placementEn: "Homepage · leaderboard",
    formatFr: "728 × 90 · responsive",
    formatEn: "728 × 90 · responsive",
    prices: { "7": 25, "30": 79, "90": 199 },
  },
  {
    id: "home-rectangle",
    codes: ["Ads002", "Ads003"],
    placementFr: "Accueil · rectangle",
    placementEn: "Homepage · rectangle",
    formatFr: "300 × 250",
    formatEn: "300 × 250",
    prices: { "7": 15, "30": 49, "90": 129 },
  },
  {
    id: "home-rail",
    codes: ["Ads004"],
    placementFr: "Accueil · rectangle colonne une",
    placementEn: "Homepage · top stories rail",
    formatFr: "300 × 250",
    formatEn: "300 × 250",
    prices: { "7": 15, "30": 49, "90": 129 },
  },
  {
    id: "home-mid",
    codes: ["Ads005"],
    placementFr: "Accueil · bandeau après les dernières",
    placementEn: "Homepage · leaderboard after latest",
    formatFr: "728 × 90 · responsive",
    formatEn: "728 × 90 · responsive",
    prices: { "7": 19, "30": 59, "90": 149 },
  },
  {
    id: "home-feed",
    codes: ["Ads006", "Ads007"],
    placementFr: "Accueil · bandeau entre rubriques",
    placementEn: "Homepage · in-feed leaderboard",
    formatFr: "728 × 90 · deux emplacements",
    formatEn: "728 × 90 · two placements",
    prices: { "7": 16, "30": 49, "90": 129 },
  },
  {
    id: "home-bottom",
    codes: ["Ads008"],
    placementFr: "Accueil · bandeau avant contact",
    placementEn: "Homepage · leaderboard before contact",
    formatFr: "728 × 90 · responsive",
    formatEn: "728 × 90 · responsive",
    prices: { "7": 14, "30": 45, "90": 119 },
  },
  {
    id: "article-rail",
    codes: ["Ads009", "Ads010", "Ads011", "Ads012"],
    placementFr: "Article · un rail",
    placementEn: "Article · one rail",
    formatFr: "160 × 600 · selon la page",
    formatEn: "160 × 600 · adapts to the page",
    prices: { "7": 12, "30": 39, "90": 99 },
  },
  {
    id: "article-inline",
    codes: ["Ads013", "Ads014"],
    placementFr: "Article · rectangle bas",
    placementEn: "Article · bottom rectangle",
    formatFr: "300 × 250 · mobile et tablette",
    formatEn: "300 × 250 · mobile and tablet",
    prices: { "7": 14, "30": 45, "90": 119 },
  },
  {
    id: "article-pack",
    codes: ["Ads009", "Ads010", "Ads011", "Ads012"],
    placementFr: "Article · pack 4 rails",
    placementEn: "Article · 4-rail pack",
    formatFr: "Rotation gauche / droite",
    formatEn: "Left / right rotation",
    prices: { "7": 29, "30": 99, "90": 249 },
  },
];

export const AD_DURATIONS: { id: AdDuration; fr: string; en: string }[] = [
  { id: "7", fr: "7 jours", en: "7 days" },
  { id: "30", fr: "30 jours", en: "30 days" },
  { id: "90", fr: "90 jours", en: "90 days" },
];
