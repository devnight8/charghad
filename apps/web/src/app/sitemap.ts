import type { MetadataRoute } from 'next';
import { FALLBACK_CATEGORIES } from '@/lib/catalog';
import { fetchLiveCategoryTree, fetchLiveTags, type LiveCategoryNode } from '@/lib/api';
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

export const revalidate = 300;

async function fetchSitemapProducts(): Promise<Array<{ slug: string; imageUrl?: string | null; gallery?: string[]; updatedAt?: string | null }>> {
  const apiBase = (
    (typeof window === 'undefined' && process.env.SERVER_API_URL) ||
    process.env.NEXT_PUBLIC_API_URL ||
    'https://api-v2.charghadhejab.com/api/v1'
  ).replace(/\/+$/, '');
  try {
    const res = await fetch(`${apiBase}/products?limit=500`, {
      next: { revalidate: 300 },
      signal: AbortSignal.timeout?.(15000),
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return [];
    const data = (await res.json()) as {
      items?: Array<{
        slug?: string;
        imageUrl?: string | null;
        images?: Array<{ url?: string }>;
        updatedAt?: string | null;
      }>;
    };
    if (!Array.isArray(data?.items)) return [];
    return data.items
      .filter((item) => typeof item?.slug === 'string' && item.slug.trim() !== '')
      .map((item) => ({
        slug: item.slug!.trim(),
        imageUrl: item.imageUrl ?? item.images?.[0]?.url ?? null,
        gallery: Array.isArray(item.images)
          ? item.images.map((img) => img?.url).filter((u): u is string => typeof u === 'string' && u.trim() !== '')
          : [],
        updatedAt: item.updatedAt ?? null,
      }));
  } catch {
    return [];
  }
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

  const liveProducts = await fetchSitemapProducts();
  const productRoutes: MetadataRoute.Sitemap = liveProducts.map((prod) => {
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
