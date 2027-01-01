import { cache } from 'react';
import { readStorefront } from './storefront-read';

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

type RawProductRow = {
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
};

function getApiBase(): string {
  return (
    (typeof window === 'undefined' && process.env.SERVER_API_URL) ||
    process.env.NEXT_PUBLIC_API_URL ||
    'https://api-v2.charghadhejab.com/api/v1'
  ).replace(/\/+$/, '');
}

/**
 * Fetches ALL published products across every API page (limit=100).
 * Throws on any partial page failure so callers like sitemap.ts never overwrite healthy cache with incomplete data.
 */
export async function fetchProductDirectoryStrict(): Promise<ProductDirectoryItem[]> {
  const all: ProductDirectoryItem[] = [];
  const seen = new Set<string>();
  let page = 1;
  let totalPages = 1;
  let total: number | undefined;

  while (page <= totalPages) {
    const res = await fetch(`${getApiBase()}/products?limit=100&page=${page}`, {
      next: { revalidate: 300 },
      signal: AbortSignal.timeout?.(15000),
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) {
      throw new Error(`Product directory fetch failed on page ${page}: HTTP ${res.status}`);
    }
    const data = (await res.json()) as {
      items?: RawProductRow[];
      meta?: { totalPages?: number; total?: number; page?: number };
    };
    if (!Array.isArray(data?.items)) {
      throw new Error(`Product directory returned invalid payload on page ${page}`);
    }
    if (data.meta?.page !== page || !Number.isSafeInteger(data.meta.total) || !Number.isSafeInteger(data.meta.totalPages)
        || (page > 1 && (total !== data.meta.total || totalPages !== data.meta.totalPages))) {
      throw new Error('Invalid or changing product pagination');
    }
    total = data.meta.total;
    totalPages = Number(data.meta.totalPages);
    if (totalPages !== Math.ceil(Number(total) / 100)) throw new Error('Incomplete product pagination');
    for (const item of data.items) {
      if (typeof item?.slug !== 'string' || item.slug.trim() === '') throw new Error('Missing product slug');
      const slug = item.slug.trim();
      if (seen.has(slug)) throw new Error('Repeated product slug');
      seen.add(slug);
      all.push({
        id: item.id,
        slug,
        title: typeof item.title === 'string' ? item.title.trim() : slug,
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
      });
    }
    if (!data.items.length && total) throw new Error('Empty product page');
    page++;
  }

  if (total !== all.length) throw new Error('Incomplete product directory');
  return all;
}

export const fetchProductDirectory = cache(async (): Promise<ProductDirectoryItem[]> => {
  try {
    return await fetchProductDirectoryStrict();
  } catch {
    return [];
  }
});

/**
 * Lightweight single-request canonical & sibling directory used by /product/[slug] SSR
 * instead of paging the full multi-page /products endpoint on every request (T22).
 */
export const fetchCanonicalDirectory = cache(async (): Promise<ProductDirectoryItem[]> => {
  try {
    const res = await readStorefront<{ items?: RawProductRow[] }>(
      'canonical-index',
      '/products/canonical-index',
      { revalidate: 300, budgetMs: 4000 },
    );
    if (res.ok && Array.isArray(res.data?.items)) {
      return res.data.items
        .filter((item): item is RawProductRow & { slug: string } => typeof item?.slug === 'string' && item.slug.trim() !== '')
        .map((item) => {
          const slug = item.slug.trim();
          return {
            id: item.id,
            slug,
            title: typeof item.title === 'string' ? item.title.trim() : slug,
            status: item.status ?? 'PUBLISHED',
            basePrice: typeof item.basePrice === 'number' ? item.basePrice : 0,
            totalStock: typeof item.totalStock === 'number' ? item.totalStock : 0,
          imageUrl: item.imageUrl ?? null,
          seoTitle: item.seoTitle ?? null,
          seoDescription: item.seoDescription ?? null,
          };
        });
    }
    if (!res.ok && res.status === 404) {
      return await fetchProductDirectory();
    }
  } catch {
    // Graceful empty fallback if index unavailable
  }
  return [];
});
