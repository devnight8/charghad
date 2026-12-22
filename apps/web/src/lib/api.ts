import {
  FALLBACK_PRODUCTS,
  FALLBACK_CATEGORIES,
  getCategoryBySlug,
  StoreCategory,
  StoreProduct,
} from './catalog';
import { productImageUrls } from './product-images';

const API_BASE = (typeof window === 'undefined' && process.env.SERVER_API_URL)
  || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

interface ApiProductRaw {
  id: string;
  title: string;
  slug: string;
  sku?: string | null;
  shortDescription?: string | null;
  description?: string | null;
  specs?: { label: string; value: string }[] | null;
  seoTitle?: string | null;
  seoDescription?: string | null;
  basePrice: number;
  compareAtPrice?: number | null;
  discountPercent?: number | null;
  totalStock: number;
  isSpecialOffer?: boolean;
  ratingAvg: number;
  ratingCount: number;
  soldCount?: number;
  images?: { url: string; isPrimary?: boolean; alt?: string | null }[];
  categories?: { isPrimary?: boolean; category: { slug: string; name: string } }[];
  sizeGuide?: { title: string; tableJson?: { height: string; size: string }[] } | null;
  variants?: {
    id: string;
    sku: string;
    price: number;
    compareAtPrice?: number | null;
    stock: number;
    attributes?: {
      attributeValue: {
        label: string;
        slug: string;
        hexColor?: string | null;
        attribute: {
          name: string;
          slug: string;
          displayType: 'PILL' | 'COLOR_SWATCH' | 'TEXT';
        };
      };
    }[];
  }[];
}

function mapApiProduct(raw: ApiProductRaw): StoreProduct {
  const fallbackMatch = FALLBACK_PRODUCTS.find((p) => p.slug === raw.slug);
  const primaryCat = (raw.categories?.find((item) => item.isPrimary) ?? raw.categories?.[0])?.category;
  const images = productImageUrls(raw.images);
  const mainImage = images[0] || fallbackMatch?.imageUrl || '/images/products/laya-2.webp';

  return {
    id: raw.id,
    title: raw.title,
    slug: raw.slug,
    sku: raw.sku,
    imageUrl: mainImage,
    gallery: images.length > 0 ? images : fallbackMatch?.gallery || [mainImage],
    imageAlts: Object.fromEntries((raw.images ?? []).filter((image) => image.alt?.trim()).map((image) => [image.url, image.alt!])),
    shortDescription: raw.shortDescription || fallbackMatch?.shortDescription,
    description: raw.description || fallbackMatch?.description,
    specs: Array.isArray(raw.specs) ? raw.specs : fallbackMatch?.specs,
    seoTitle: raw.seoTitle || fallbackMatch?.seoTitle,
    seoDescription: raw.seoDescription || fallbackMatch?.seoDescription,
    basePrice: raw.basePrice,
    compareAtPrice: raw.compareAtPrice,
    discountPercent: raw.discountPercent,
    totalStock: raw.totalStock,
    isSpecialOffer: raw.isSpecialOffer,
    ratingAvg: raw.ratingAvg || 5.0,
    ratingCount: raw.ratingCount || 0,
    soldCount: raw.soldCount || 0,
    categorySlug: primaryCat?.slug || fallbackMatch?.categorySlug || 'chador',
    categorySlugs: raw.categories?.map(({ category }) => category.slug),
    categoryName: primaryCat?.name || fallbackMatch?.categoryName || 'چادر',
    sizeGuideTitle: raw.sizeGuide?.title || fallbackMatch?.sizeGuideTitle,
    sizeGuideRows: Array.isArray(raw.sizeGuide?.tableJson)
      ? raw.sizeGuide.tableJson
      : fallbackMatch?.sizeGuideRows,
    reviews: fallbackMatch?.reviews,
    variants:
      raw.variants?.map((v) => ({
        id: v.id,
        sku: v.sku,
        price: v.price,
        compareAtPrice: v.compareAtPrice,
        stock: v.stock,
        attributes:
          v.attributes?.map((a) => ({
            attributeName: a.attributeValue.attribute.name,
            attributeSlug: a.attributeValue.attribute.slug,
            displayType: a.attributeValue.attribute.displayType,
            label: a.attributeValue.label,
            slug: a.attributeValue.slug,
            hexColor: a.attributeValue.hexColor,
          })) || [],
      })) ||
      fallbackMatch?.variants ||
      [],
  };
}

export type CategoryResult =
  | { status: 'found'; category: StoreCategory }
  | { status: 'missing' }
  | { status: 'unavailable' };

function categoryResult(data: StoreCategory & { isActive?: boolean }, slug: string): CategoryResult {
  if (!data?.id || data.slug !== slug || !data.name || data.isActive === false) {
    return { status: 'unavailable' };
  }
  const imageUrl = data.imageUrl ?? getCategoryBySlug(slug)?.imageUrl ?? '';
  return { status: 'found', category: { ...data, imageUrl } };
}

export async function fetchLiveCategoryBySlug(slug: string): Promise<CategoryResult> {
  const server = typeof window === 'undefined';
  try {
    const res = await fetch(`${API_BASE}/categories/${encodeURIComponent(slug)}`, {
      cache: 'no-store',
      signal: AbortSignal.timeout?.(server ? 3500 : 10000),
    });
    // A gateway error or HTML error page is not evidence of a deleted category.
    if (res.status === 404 && res.headers.get('content-type')?.includes('application/json')) {
      const error = await res.json();
      if (error?.message) return { status: 'missing' };
    }
    if (res.ok) {
      const result = categoryResult(await res.json(), slug);
      if (result.status === 'found') return result;
    }
  } catch {
    // Try the public index below if the detail endpoint is unreachable.
  }

  try {
    // Only a positive match is useful: not every category is featured.
    const index = await fetch(`${API_BASE}/categories?featured=true`, {
      ...(server ? { next: { revalidate: 60 } } : { cache: 'no-store' as const }),
      signal: AbortSignal.timeout?.(server ? 2500 : 6000),
    });
    if (index.ok) {
      const rows = await index.json();
      if (Array.isArray(rows)) return categoryResult(rows.find((row) => row.slug === slug), slug);
    }
  } catch {
    // The page can retry in the browser rather than returning a false 404.
  }
  return { status: 'unavailable' };
}

export interface LiveCategoryNode {
  id: string;
  name: string;
  slug: string;
  parentId?: string | null;
  imageUrl?: string | null;
  badgeText?: string | null;
  sortOrder?: number;
  isFeatured?: boolean;
  isActive?: boolean;
  children?: LiveCategoryNode[];
  _count?: { products: number };
}

async function requestCategories(suffix: string): Promise<LiveCategoryNode[] | null> {
  try {
    const response = await fetch(`${API_BASE}/categories${suffix}`, {
      cache: 'no-store',
      signal: AbortSignal.timeout?.(suffix ? 5000 : 10000),
    });
    if (!response.ok) return null;
    const data = await response.json();
    const rows = Array.isArray(data) ? data : data?.children;
    return Array.isArray(rows) ? rows : null;
  } catch {
    return null;
  }
}

export async function fetchLiveCategoryTree(): Promise<LiveCategoryNode[] | null> {
  // Laravel lists only immediate children. The featured index also contains
  // branches below the roots. Use it for enrichment, never to decide visibility.
  const [roots, index] = await Promise.all([
    requestCategories(''), requestCategories('?featured=true'),
  ]);
  if (!roots?.length || !index?.length) return roots;
  const byId = new Map(index.filter((row) => row.id && row.isActive !== false).map((row) => [row.id, row]));
  function expand(node: LiveCategoryNode, parents: string[]): LiveCategoryNode {
    const children = node.children ?? byId.get(node.id)?.children;
    if (!Array.isArray(children)) return { ...node, children: undefined };
    const path = [...parents, node.slug];
    return {
      ...node,
      children: children.filter((child) => child.isActive !== false && !path.includes(child.slug))
        .map((child) => expand(child, path)),
    };
  }
  return roots.map((node) => expand(node, []));
}

const branchRequests = new Map<string, Promise<LiveCategoryNode[] | null>>();

export function fetchMenuChildren(slug: string) {
  const pending = branchRequests.get(slug);
  if (pending) return pending;
  const request = requestCategories('/' + encodeURIComponent(slug));
  branchRequests.set(slug, request);
  void request.then((rows) => {
    if (!rows) branchRequests.delete(slug);
    else setTimeout(() => branchRequests.delete(slug), 120_000);
  });
  return request;
}

export async function fetchHomeCategories(): Promise<StoreCategory[]> {
  try {
    const response = await fetch(`${API_BASE}/categories`, { cache: 'no-store' });
    if (!response.ok) return FALLBACK_CATEGORIES;
    type CategoryImage = { slug: string; imageUrl?: string | null };
    const categories: Array<CategoryImage & { children?: CategoryImage[] }> = await response.json();
    const bySlug = new Map(categories.flatMap((category) => [category, ...(category.children ?? [])])
      .map((category) => [category.slug, category]));
    return FALLBACK_CATEGORIES.map((category) => {
      const live = bySlug.get(category.slug);
      return live ? { ...category, imageUrl: live.imageUrl ?? category.imageUrl } : category;
    });
  } catch {
    return FALLBACK_CATEGORIES;
  }
}

type ProductQuery = {
  category?: string;
  includeDescendants?: boolean;
  search?: string;
  specialOffer?: boolean;
  length?: string;
  dimension?: string;
  maxPrice?: number;
  sort?: string;
  limit?: number;
};

export async function fetchLiveProducts(params?: ProductQuery, fallback: StoreProduct[] = FALLBACK_PRODUCTS) {
  return (await fetchCatalogProducts(params)) ?? fallback;
}

// An empty catalog is a valid result. Keep it distinct from a failed request.
export async function fetchCatalogProducts(params?: ProductQuery, signal?: AbortSignal): Promise<StoreProduct[] | null> {
  try {
    const qs = new URLSearchParams();
    if (params?.category) qs.set('category', params.category);
    if (params?.includeDescendants) qs.set('includeDescendants', 'true');
    if (params?.search) qs.set('search', params.search);
    if (params?.specialOffer) qs.set('specialOffer', 'true');
    if (params?.length) qs.set('length', params.length);
    if (params?.dimension) qs.set('dimension', params.dimension);
    if (params?.maxPrice) qs.set('maxPrice', String(params.maxPrice));
    if (params?.sort) qs.set('sort', params.sort);
    qs.set('limit', String(params?.limit || 48));

    const res = await fetch(`${API_BASE}/products?${qs.toString()}`, {
      cache: 'no-store', signal,
    });
    if (!res.ok) return null;
    const data = await res.json();
    if (!Array.isArray(data?.items)) {
      return null;
    }
    return data.items.map(mapApiProduct);
  } catch {
    return null;
  }
}

export async function fetchLiveProductBySlug(slug: string): Promise<StoreProduct | undefined> {
  try {
    const res = await fetch(`${API_BASE}/products/${encodeURIComponent(slug)}`, {
      cache: 'no-store',
    });
    if (res.ok) {
      const raw = await res.json();
      if (raw?.id) return mapApiProduct(raw);
    }
  } catch {
    // fallback below
  }
  return FALLBACK_PRODUCTS.find((p) => p.slug === slug);
}
