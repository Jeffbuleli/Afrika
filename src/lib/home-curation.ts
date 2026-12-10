import fs from "node:fs";
import path from "node:path";

/** Homepage country mix: 40% DRC, 30% Rwanda, 15% Sudan, 10% Uganda, 5% other. */
export const HOME_COUNTRY_SHARE: ReadonlyArray<{
  country: string;
  share: number;
}> = [
  { country: "DRC", share: 0.4 },
  { country: "RWANDA", share: 0.3 },
  { country: "SUDAN", share: 0.15 },
  { country: "UGANDA", share: 0.1 },
  { country: "OTHER", share: 0.05 },
];

export type HomeCurationFile = {
  hero: string;
  ordered: Array<{
    slot: number;
    slug: string;
    country?: string | null;
    category?: string | null;
    title_en?: string;
    image?: string | null;
  }>;
};

export function loadHomeCuration(): HomeCurationFile | null {
  try {
    const file = path.join(process.cwd(), "content", "homepage-curation.json");
    if (!fs.existsSync(file)) return null;
    const raw = fs.readFileSync(file, "utf8");
    const data = JSON.parse(raw) as HomeCurationFile;
    if (!data?.hero || !Array.isArray(data.ordered)) return null;
    return data;
  } catch {
    return null;
  }
}

export function countryBucket(country: string | null | undefined): string {
  const c = (country || "").toUpperCase();
  if (
    c === "DRC" ||
    c === "RWANDA" ||
    c === "SUDAN" ||
    c === "UGANDA"
  ) {
    return c;
  }
  return "OTHER";
}

/** Allocate integer slots from shares (largest remainder). */
export function quotaSlots(total: number): Map<string, number> {
  const order = HOME_COUNTRY_SHARE.map((x) => x.country);
  const raw = HOME_COUNTRY_SHARE.map((x) => ({
    country: x.country,
    exact: total * x.share,
  }));
  const base = new Map<string, number>();
  let used = 0;
  const remainders: Array<{ country: string; rem: number }> = [];
  for (const row of raw) {
    const flo = Math.floor(row.exact);
    base.set(row.country, flo);
    used += flo;
    remainders.push({ country: row.country, rem: row.exact - flo });
  }
  remainders.sort((a, b) => b.rem - a.rem);
  let left = total - used;
  for (const r of remainders) {
    if (left <= 0) break;
    base.set(r.country, (base.get(r.country) || 0) + 1);
    left -= 1;
  }
  // stable order
  const out = new Map<string, number>();
  for (const c of order) {
    out.set(c, base.get(c) || 0);
  }
  return out;
}

export function pickWeighted<T extends { slug: string; country?: string | null }>(
  pool: T[],
  count: number,
  used: Set<string>,
): T[] {
  if (count <= 0 || pool.length === 0) return [];
  const quotas = quotaSlots(count);
  const buckets = new Map<string, T[]>();
  for (const item of pool) {
    if (used.has(item.slug)) continue;
    const key = countryBucket(item.country);
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key)!.push(item);
  }
  // Preserve input order within each country bucket (curator list / date sort).

  const picked: T[] = [];
  const order = HOME_COUNTRY_SHARE.map((x) => x.country);
  const ptr = Object.fromEntries(order.map((c) => [c, 0])) as Record<
    string,
    number
  >;

  while (picked.length < count) {
    let progressed = false;
    for (const c of order) {
      const need = quotas.get(c) || 0;
      const already = picked.filter((p) => countryBucket(p.country) === c).length;
      if (already >= need) continue;
      const list = buckets.get(c) || [];
      while (ptr[c] < list.length) {
        const next = list[ptr[c]++];
        if (used.has(next.slug)) continue;
        picked.push(next);
        used.add(next.slug);
        progressed = true;
        break;
      }
      if (picked.length >= count) break;
    }
    if (!progressed) {
      for (const item of pool) {
        if (used.has(item.slug)) continue;
        picked.push(item);
        used.add(item.slug);
        if (picked.length >= count) break;
      }
      break;
    }
  }
  return picked;
}

export function orderByCurationSlugs<T extends { slug: string }>(
  items: T[],
  slugs: string[],
): T[] {
  const idx = new Map(slugs.map((s, i) => [s, i]));
  return [...items].sort(
    (a, b) => (idx.get(a.slug) ?? 9999) - (idx.get(b.slug) ?? 9999),
  );
}