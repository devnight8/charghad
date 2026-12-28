import { cache } from 'react';

export interface ProductDirectoryItem {
  id?: string;
  slug: string;
  title: string;
  status?: string;
  basePrice?: number;
  totalStock?: number;
  seoTitle?: string | null;
  seoDescription?: string | null;
  imageUrl?: string | null;
  gallery?: string[];
  updatedAt?: string | null;
}

function getApiBase(): string {
  return (
    (typeof window === 'undefined' && process.env.SERVER_API_URL) ||
    process.env.NEXT_PUBLIC_API_URL ||
    'https://api-v2.charghadhejab.com/api/v1'
  ).replace(/\/+$/, '');
}

/**
 * Cached directory of published storefront products used by sitemap.ts and
 * product/[slug]/page.tsx for canonical resolution and sibling model chips.
 * Uses a generous 15s timeout so large catalogs never silently drop to [].
 */
export const fetchProductDirectory = cache(async (): Promise<ProductDirectoryItem[]> => {
  try {
    const res = await fetch(`${getApiBase()}/products?limit=500`, {
      next: { revalidate: 300 },
      signal: AbortSignal.timeout?.(15000),
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return [];
    const data = (await res.json()) as {
      items?: Array<{
        id?: string;
        slug?: string;
        title?: string;
        status?: string;
        basePrice?: number;
        totalStock?: number;
        seoTitle?: string | null;
        seoDescription?: string | null;
        imageUrl?: string | null;
        images?: Array<{ url?: string }>;
        updatedAt?: string | null;
      }>;
    };
    if (!Array.isArray(data?.items)) return [];
    return data.items
      .filter((item) => typeof item?.slug === 'string' && item.slug.trim() !== '')
      .map((item) => ({
        id: item.id,
        slug: item.slug!.trim(),
        title: typeof item.title === 'string' ? item.title.trim() : item.slug!.trim(),
        status: item.status ?? 'PUBLISHED',
        basePrice: typeof item.basePrice === 'number' ? item.basePrice : 0,
        totalStock: typeof item.totalStock === 'number' ? item.totalStock : 0,
        seoTitle: item.seoTitle ?? null,
        seoDescription: item.seoDescription ?? null,
        imageUrl: item.imageUrl ?? item.images?.[0]?.url ?? null,
        gallery: Array.isArray(item.images)
          ? item.images.map((img) => img?.url).filter((u): u is string => typeof u === 'string' && u.trim() !== '')
          : [],
        updatedAt: item.updatedAt ?? null,
      }));
  } catch {
    return [];
  }
});
