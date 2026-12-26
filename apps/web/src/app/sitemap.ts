import type { MetadataRoute } from 'next';
import { FALLBACK_CATEGORIES } from '@/lib/catalog';
import { fetchLiveCategoryTree, fetchLiveProducts, fetchLiveTags, type LiveCategoryNode } from '@/lib/api';
import { fetchMagazineArticles } from '@/lib/magazine-api';
import { fetchSiteSeo, isSiteNoIndex } from '@/lib/site-seo';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://charghadhejab.com';

function flattenCategories(nodes: LiveCategoryNode[]): string[] {
  const out: string[] = [];
  for (const n of nodes) {
    if (n.slug) out.push(n.slug);
    if (Array.isArray(n.children) && n.children.length > 0) {
      out.push(...flattenCategories(n.children));
    }
  }
  return out;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (isSiteNoIndex(await fetchSiteSeo())) return [];

  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, lastModified: now, changeFrequency: 'daily', priority: 1.0 },
    { url: `${SITE_URL}/shop`, lastModified: now, changeFrequency: 'daily', priority: 0.9 },
    { url: `${SITE_URL}/mag`, lastModified: now, changeFrequency: 'weekly', priority: 0.85 },
    { url: `${SITE_URL}/about-us`, lastModified: now, changeFrequency: 'monthly', priority: 0.6 },
    { url: `${SITE_URL}/contact-us`, lastModified: now, changeFrequency: 'monthly', priority: 0.6 },
    { url: `${SITE_URL}/refund-returns`, lastModified: now, changeFrequency: 'monthly', priority: 0.6 },
  ];

  const liveTree = await fetchLiveCategoryTree().catch(() => null);
  const categorySlugs = Array.from(
    new Set(
      liveTree && liveTree.length > 0
        ? flattenCategories(liveTree)
        : FALLBACK_CATEGORIES.map((c) => c.slug),
    ),
  );
  const categoryRoutes: MetadataRoute.Sitemap = categorySlugs.map((slug) => ({
    url: `${SITE_URL}/${slug}`,
    lastModified: now,
    changeFrequency: 'daily',
    priority: 0.85,
  }));

  const liveProducts = await fetchLiveProducts({ limit: 500 }, []).catch(() => []);
  const productRoutes: MetadataRoute.Sitemap = liveProducts.map((prod) => ({
    url: `${SITE_URL}/product/${prod.slug}`,
    lastModified: now,
    changeFrequency: 'weekly',
    priority: 0.8,
  }));

  const articleRoutes: MetadataRoute.Sitemap = (await fetchMagazineArticles()).map((art) => ({
    url: `${SITE_URL}/mag/${art.slug}`,
    lastModified: art.updatedAt || now,
    changeFrequency: 'monthly',
    priority: 0.75,
  }));

  const indexableTags = await fetchLiveTags({ indexable: true }).catch(() => []);
  const tagRoutes: MetadataRoute.Sitemap = indexableTags.map((tag) => ({
    url: `${SITE_URL}/tag/${tag.slug}`,
    lastModified: tag.updatedAt ? new Date(tag.updatedAt) : now,
    changeFrequency: 'weekly',
    priority: 0.78,
  }));

  return [...staticRoutes, ...categoryRoutes, ...tagRoutes, ...productRoutes, ...articleRoutes];
}
