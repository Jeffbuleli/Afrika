import { sqlite } from "@/db";
import { getPublishedArticlesBySlugs } from "@/lib/articles";
import type { Locale } from "@/lib/i18n";

export type TrendingTickerItem = {
  slug: string;
  title: string;
  categoryLabel: string;
  views24h?: number;
};

function slugRowsFromVisits(limit: number): { slug: string; views: number }[] {
  const rows = sqlite
    .prepare(
      `
    SELECT
      CASE
        WHEN instr(raw_slug, '?') > 0 THEN substr(raw_slug, 1, instr(raw_slug, '?') - 1)
        ELSE raw_slug
      END AS slug,
      COUNT(*) AS views
    FROM (
      SELECT trim(substr(path, instr(path, '/article/') + 9)) AS raw_slug
      FROM visit_logs
      WHERE datetime(created_at) >= datetime('now', '-24 hours')
        AND instr(path, '/article/') > 0
    )
    WHERE length(raw_slug) > 4
    GROUP BY slug
    ORDER BY views DESC
    LIMIT ?
  `,
    )
    .all(limit) as { slug: string; views: number }[];

  return rows.filter((r) => r.slug && !r.slug.includes("/"));
}

/** Most-read article pages in the last 24 hours (from visit_logs). */
export async function getTrendingTickerItems(
  locale: Locale,
  limit = 12,
): Promise<TrendingTickerItem[]> {
  const hits = slugRowsFromVisits(limit * 2);
  if (!hits.length) return [];

  const slugs = hits.map((h) => h.slug);
  const articles = await getPublishedArticlesBySlugs(locale, slugs);
  const viewsBySlug = new Map(hits.map((h) => [h.slug, h.views]));

  return articles.slice(0, limit).map((a) => ({
    slug: a.slug,
    title: a.title,
    categoryLabel:
      locale === "en" ? a.categoryLabelEn : a.categoryLabelFr,
    views24h: viewsBySlug.get(a.slug),
  }));
}