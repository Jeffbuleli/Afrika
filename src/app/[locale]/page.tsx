import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { AdPlacement } from "@/components/AdSense";
import { HomeAdBand } from "@/components/ads/HomeAdBand";
import { CategorySections } from "@/components/CategorySections";
import { ContactSuggestions } from "@/components/ContactSuggestions";
import { MarketTape } from "@/components/MarketTape";
import { NewsTicker } from "@/components/NewsTicker";
import { SecondaryTrio } from "@/components/SecondaryTrio";
import { TopStoriesGrid } from "@/components/TopStoriesGrid";
import {
  getArticlesByCategory,
  getCategories,
  getFeaturedArticles,
  getPublishedArticles,
  getPublishedArticlesBySlugs,
} from "@/lib/articles";
import { isLocale, type Locale } from "@/lib/i18n";
import { SITE_NAME, siteDescription, siteUrl } from "@/lib/site";
import { pageAlternates, pageShareImageUrl, shareImages } from "@/lib/seo";
import { homeKeywords } from "@/lib/seo-keywords";
import {
  loadHomeCuration,
  orderByCurationSlugs,
  pickWeighted,
} from "@/lib/home-curation";

/** Homepage country importance: DRC first, then Rwanda, Sudan, Uganda, Mali, Djibouti, Burkina. */
const COUNTRY_PRIORITY = [
  "DRC",
  "RWANDA",
  "SUDAN",
  "UGANDA",
  "MALI",
  "DJIBOUTI",
  "BURKINA",
] as const;

const HOME_PRIORITY = new Set<string>(COUNTRY_PRIORITY);
/** Cap home payload - was loading ALL published articles (~3k) into HTML. */
const TOP_FEED = 48;
const PER_CATEGORY = 10;

type Props = {
  params: Promise<{ locale: string }>;
};

export const dynamic = "force-dynamic";

type HomeArticle = Awaited<ReturnType<typeof getPublishedArticles>>[number];

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale: raw } = await params;
  if (!isLocale(raw)) return {};
  const locale = raw as Locale;
  const description = siteDescription(locale);
  const url = `${siteUrl()}/${locale}`;

  return {
    title: SITE_NAME,
    description,
    keywords: homeKeywords(locale),
    alternates: pageAlternates(locale, "/"),
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      title: SITE_NAME,
      description,
      url,
      locale: locale === "en" ? "en_GB" : "fr_FR",
      images: shareImages(pageShareImageUrl(locale), SITE_NAME),
    },
    twitter: {
      card: "summary_large_image",
      title: SITE_NAME,
      description,
      images: [pageShareImageUrl(locale)],
    },
  };
}

function countryScore(country: string | null | undefined) {
  if (!country) return 99;
  const idx = COUNTRY_PRIORITY.indexOf(
    country.toUpperCase() as (typeof COUNTRY_PRIORITY)[number],
  );
  return idx === -1 ? 50 : idx;
}

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  const locale = raw as Locale;

  const curationPreview = loadHomeCuration();
  const curationSlugsPreview = curationPreview?.ordered.map((r) => r.slug) ?? [];

  const [featuredList, articles, curatedRows, categories] = await Promise.all([
    getFeaturedArticles(locale, 20),
    getPublishedArticles(locale, TOP_FEED),
    getPublishedArticlesBySlugs(locale, curationSlugsPreview),
    getCategories(),
  ]);

  const categoryFeeds = await Promise.all(
    categories.map(async (category) => ({
      slug: category.slug,
      items: await getArticlesByCategory(locale, category.slug, PER_CATEGORY),
    })),
  );

  // Merge curated featured into the home feed so Mali/Djibouti slots are not dropped by date cap.
  const bySlug = new Map<string, HomeArticle>();
  for (const a of [...curatedRows, ...featuredList, ...articles]) {
    if (!bySlug.has(a.slug)) bySlug.set(a.slug, a);
  }
  const feed = [...bySlug.values()];

  const curation = curationPreview;
  const curationSlugs = curationSlugsPreview;

  const ranked = orderByCurationSlugs(
    [...feed].sort((a, b) => {
      const byDate = (b.publishedAt || "").localeCompare(a.publishedAt || "");
      if (byDate !== 0) return byDate;
      const fa = a.featured ? 0 : 1;
      const fb = b.featured ? 0 : 1;
      if (fa !== fb) return fa - fb;
      return countryScore(a.country) - countryScore(b.country);
    }),
    curationSlugs.length ? curationSlugs : [],
  );

  const bySlugFeed = new Map(feed.map((a) => [a.slug, a]));
  const curatedRail =
    curationSlugs.length > 0
      ? curationSlugs
          .map((slug) => bySlugFeed.get(slug))
          .filter((a): a is HomeArticle => Boolean(a))
      : [];

  const lead =
    (curation?.hero && bySlugFeed.get(curation.hero)) ||
    curatedRail[0] ||
    ranked[0];

  if (!lead) {
    return (
      <section className="mx-auto max-w-6xl px-4 py-24">
        <h1 className="text-3xl font-semibold">Africa Insight</h1>
      </section>
    );
  }

  const usedSlugs = new Set<string>([lead.slug]);
  const poolAfterLead =
    curatedRail.length > 1
      ? curatedRail.filter((a) => a.slug !== lead.slug)
      : ranked.filter((a) => a.slug !== lead.slug);

  const curatedAfterLead = curatedRail.filter((a) => a.slug !== lead.slug);
  const side =
    curationSlugs.length > 0 && curatedAfterLead.length >= 4
      ? curatedAfterLead.slice(0, 4)
      : pickWeighted(poolAfterLead, 4, usedSlugs);
  for (const a of side) usedSlugs.add(a.slug);

  const curatedAfterSide = curatedAfterLead.filter((a) => !usedSlugs.has(a.slug));
  const trio =
    curationSlugs.length > 0 && curatedAfterSide.length >= 3
      ? curatedAfterSide.slice(0, 3)
      : pickWeighted(
          poolAfterLead.filter((a) => !usedSlugs.has(a.slug)),
          3,
          usedSlugs,
        );
  for (const a of trio) usedSlugs.add(a.slug);

  const tickerPool =
    curatedRail.length > 0
      ? curatedRail
      : ranked.filter(
          (a) =>
            a.featured ||
            HOME_PRIORITY.has((a.country || "").toUpperCase()),
        );
  const tickerPicked = [
    lead,
    ...pickWeighted(
      tickerPool.filter((a) => a.slug !== lead.slug),
      11,
      new Set([lead.slug]),
    ),
  ];
  const tickerItems = tickerPicked.slice(0, 12).map((a) => ({
    slug: a.slug,
    title: a.title,
    categoryLabel: locale === "en" ? a.categoryLabelEn : a.categoryLabelFr,
  }));

  const byCategory: Record<string, HomeArticle[]> = {};
  for (const feed of categoryFeeds) {
    byCategory[feed.slug] = feed.items;
  }

  return (
    <>
      <NewsTicker fallbackItems={tickerItems} locale={locale} />
      <MarketTape locale={locale} />
      <TopStoriesGrid lead={lead} side={side} locale={locale} />
      <HomeAdBand locale={locale} />
      <AdPlacement locale={locale} slotName="ADSENSE_SLOT_HOME" />
      <SecondaryTrio articles={trio} locale={locale} />
      <HomeAdBand locale={locale} variant="mid" />
      <CategorySections
        categories={categories}
        byCategory={byCategory}
        locale={locale}
      />
      <HomeAdBand locale={locale} variant="bottom" />
      <ContactSuggestions locale={locale} />
    </>
  );
}
