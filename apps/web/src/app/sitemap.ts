import type { MetadataRoute } from 'next';
import { FALLBACK_CATEGORIES } from '@/lib/catalog';
import { fetchAllCategoriesWithCounts, fetchLiveCategoryTree, fetchLiveTags, type LiveCategoryNode } from '@/lib/api';
import { fetchMagazineArticles } from '@/lib/magazine-api';
import { fetchSiteSeo, isSiteNoIndex } from '@/lib/site-seo';
import { fetchProductDirectoryStrict } from '@/lib/product-directory';
import { resolveCanonicalSettings, resolveProductCanonical } from '@/lib/product-canonicals';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://charghadhejab.com';

function flattenCategories(nodes: LiveCategoryNode[]): string[] {
  const out: string[] = [];
  for (const n of nodes) {
    if (n.slug && !n.seoNoIndex) out.push(n.slug);
    if (Array.isArray(n.children) && n.children.length > 0) {
      out.push(...flattenCategories(n.children));
    }
  }
  return out;
}

function hasAnyCountField(nodes: LiveCategoryNode[]): boolean {
  for (const n of nodes) {
    if (typeof n._count?.products === 'number') return true;
    if (Array.isArray(n.children) && hasAnyCountField(n.children)) return true;
  }
  return false;
}

function collectPopulatedFromFlat(rows: LiveCategoryNode[]): string[] {
  const byId = new Map<string, LiveCategoryNode>();
  for (const r of rows) {
    if (r.id && r.isActive !== false) byId.set(String(r.id), r);
  }
  const keep = new Set<string>();
  for (const r of byId.values()) {
    if ((r._count?.products ?? 0) > 0) {
      let cur: LiveCategoryNode | undefined = r;
      const seen = new Set<string>();
      while (cur && !seen.has(String(cur.id))) {
        seen.add(String(cur.id));
        if (cur.slug && !cur.seoNoIndex) keep.add(cur.slug);
        cur = cur.parentId ? byId.get(String(cur.parentId)) : undefined;
      }
    }
  }
  return Array.from(keep);
}

// Always generate on request (never bake an empty sitemap during offline Docker build),
// backed by a 10-minute in-memory SWR cache so Googlebot gets instant responses even if api-v2 blips.
export const dynamic = 'force-dynamic';

const SITEMAP_CACHE_TTL_MS = 10 * 60 * 1000;
let cachedSitemap: { items: MetadataRoute.Sitemap; ts: number } | null = null;
let inflightSitemap: Promise<MetadataRoute.Sitemap> | null = null;

async function buildSitemap(): Promise<MetadataRoute.Sitemap> {
  const seo = await fetchSiteSeo();
  if (isSiteNoIndex(seo)) return [];
  const canonicalSettings = resolveCanonicalSettings(seo.canonical);

  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, lastModified: now, changeFrequency: 'daily', priority: 1.0 },
    { url: `${SITE_URL}/shop`, lastModified: now, changeFrequency: 'daily', priority: 0.9 },
    { url: `${SITE_URL}/mag`, lastModified: now, changeFrequency: 'weekly', priority: 0.85 },
    { url: `${SITE_URL}/about-us`, lastModified: now, changeFrequency: 'monthly', priority: 0.6 },
    { url: `${SITE_URL}/contact-us`, lastModified: now, changeFrequency: 'monthly', priority: 0.6 },
    { url: `${SITE_URL}/refund-returns`, lastModified: now, changeFrequency: 'monthly', priority: 0.6 },
  ];

  const [flatCats, liveTree] = await Promise.all([
    fetchAllCategoriesWithCounts().catch(() => null),
    fetchLiveCategoryTree().catch(() => null),
  ]);
  let categorySlugs: string[] = [];
  if (flatCats && flatCats.length > 0 && hasAnyCountField(flatCats)) {
    categorySlugs = collectPopulatedFromFlat(flatCats);
  } else if (liveTree && liveTree.length > 0) {
    categorySlugs = Array.from(new Set(flattenCategories(liveTree)));
  } else if (process.env.NODE_ENV !== 'production') {
    categorySlugs = Array.from(new Set(FALLBACK_CATEGORIES.map((c) => c.slug)));
  } else {
    throw new Error('Categories unavailable for sitemap rebuild');
  }
  const categoryRoutes: MetadataRoute.Sitemap = categorySlugs.map((slug) => ({
    url: `${SITE_URL}/${slug}`,
    lastModified: now,
    changeFrequency: 'daily',
    priority: 0.85,
  }));

  const liveProducts = await fetchProductDirectoryStrict();
  const sitemapProducts = canonicalSettings.excludeFromSitemap
    ? liveProducts.filter((prod) => resolveProductCanonical(prod.slug, liveProducts, canonicalSettings, SITE_URL).isSelf)
    : liveProducts;
  const productRoutes: MetadataRoute.Sitemap = sitemapProducts.map((prod) => {
    const rawImgs = Array.isArray(prod.gallery) && prod.gallery.length > 0 ? prod.gallery : prod.imageUrl ? [prod.imageUrl] : [];
    const images = Array.from(
      new Set(
        rawImgs
          .filter((u): u is string => typeof u === 'string' && u.trim().length > 0 && !/\.(mp4|webm|mov)(\?|$)/i.test(u))
          .map((u) => (/^https?:\/\//i.test(u) ? u : `${SITE_URL}${u.startsWith('/') ? '' : '/'}${u}`)),
      ),
    ).slice(0, 8);
    const updatedRaw = (prod as { updatedAt?: string | null }).updatedAt;
    const lastMod = updatedRaw ? new Date(updatedRaw) : now;
    return {
      url: `${SITE_URL}/product/${prod.slug}`,
      lastModified: Number.isNaN(lastMod.getTime()) ? now : lastMod,
      changeFrequency: 'weekly',
      priority: 0.8,
      ...(images.length > 0 ? { images } : {}),
    };
  });

  const articleRoutes: MetadataRoute.Sitemap = (await fetchMagazineArticles(true)).map((art) => ({
    url: `${SITE_URL}/mag/${art.slug}`,
    lastModified: art.updatedAt || now,
    changeFrequency: 'monthly',
    priority: 0.75,
  }));

  const indexableTags = await fetchLiveTags({ indexable: true, strict: true });
  const tagRoutes: MetadataRoute.Sitemap = indexableTags.map((tag) => ({
    url: `${SITE_URL}/tag/${tag.slug}`,
    lastModified: tag.updatedAt ? new Date(tag.updatedAt) : now,
    changeFrequency: 'weekly',
    priority: 0.78,
  }));

  return [...staticRoutes, ...categoryRoutes, ...tagRoutes, ...productRoutes, ...articleRoutes];
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = Date.now();
  if (cachedSitemap && now - cachedSitemap.ts < SITEMAP_CACHE_TTL_MS) {
    return cachedSitemap.items;
  }
  const run = () => {
    if (!inflightSitemap) {
      inflightSitemap = buildSitemap()
        .then((items) => {
          cachedSitemap = { items, ts: Date.now() };
          return items;
        })
        .finally(() => {
          inflightSitemap = null;
        });
    }
    return inflightSitemap;
  };
  if (cachedSitemap) {
    // Return stale good sitemap immediately while refreshing in background
    void run().catch(() => {});
    return cachedSitemap.items;
  }
  return run();
}
