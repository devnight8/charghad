import {
  FALLBACK_PRODUCTS,
  FALLBACK_CATEGORIES,
  getCategoryBySlug,
  StoreCategory,
  StoreProduct,
} from './catalog';
import { productImageUrls } from './product-images';
import { readStorefront } from './storefront-read';

export interface ApiProductRaw {
  id: string;
  title: string;
  slug: string;
  sku?: string | null;
  accountingCode?: string | null;
  productType?: 'SIMPLE' | 'VARIABLE';
  videoUrl?: string | null;
  shortDescription?: string | null;
  description?: string | null;
  specs?: { label?: string | null; key?: string | null; value?: string | null }[] | Record<string, unknown> | null;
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
  tags?: { id: string; name: string; slug: string }[];
  sizeGuide?: { title: string; tableJson?: { height: string; size: string }[] } | null;
  reviews?: {
    id: string;
    authorName: string;
    rating: number;
    title?: string | null;
    body: string;
    isRecommended: boolean;
    isVerifiedBuyer: boolean;
    helpfulYes: number;
    helpfulNo: number;
    createdAt: string;
  }[];
  createdAt?: string | null;
  updatedAt?: string | null;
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

export function mapApiProduct(raw: ApiProductRaw): StoreProduct {
  const fallbackMatch = FALLBACK_PRODUCTS.find((p) => p.slug === raw.slug);
  const primaryCat = (raw.categories?.find((item) => item.isPrimary) ?? raw.categories?.[0])?.category;
  const images = productImageUrls(raw.images);
  const mainImage = images[0] || fallbackMatch?.imageUrl || '/images/products/laya-2.webp';

  return {
    id: raw.id,
    title: raw.title,
    slug: raw.slug,
    sku: raw.sku,
    accountingCode: raw.accountingCode ?? null,
    productType: raw.productType === 'VARIABLE' ? 'VARIABLE' : 'SIMPLE',
    imageUrl: mainImage,
    videoUrl: raw.videoUrl || null,
    gallery: images.length > 0 ? images : fallbackMatch?.gallery || [mainImage],
    imageAlts: Object.fromEntries((raw.images ?? []).filter((image) => image.alt?.trim()).map((image) => [image.url, image.alt!])),
    shortDescription: raw.shortDescription || fallbackMatch?.shortDescription,
    description: raw.description || fallbackMatch?.description,
    specs: (() => {
      if (Array.isArray(raw.specs)) {
        return raw.specs
          .filter((spec): spec is { label?: string | null; key?: string | null; value?: string | null } => Boolean(spec && typeof spec === 'object'))
          .map((spec) => ({
            label: typeof spec.label === 'string' ? spec.label : typeof spec.key === 'string' ? spec.key : '',
            value: spec.value != null ? String(spec.value) : '',
          }))
          .filter((spec) => spec.label && spec.value);
      }
      if (raw.specs && typeof raw.specs === 'object') {
        const mapped = Object.entries(raw.specs as Record<string, unknown>)
          .filter(([k, v]) => k && !k.startsWith('__') && v != null && (typeof v === 'string' || typeof v === 'number'))
          .map(([k, v]) => ({ label: k.trim(), value: String(v).trim() }))
          .filter((spec) => spec.label && spec.value);
        if (mapped.length > 0) return mapped;
      }
      return fallbackMatch?.specs;
    })(),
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
    categorySlugs: raw.categories?.map((item) => item?.category?.slug).filter((s): s is string => typeof s === 'string'),
    categoryName: primaryCat?.name || fallbackMatch?.categoryName || 'چادر',
    tags: Array.isArray(raw.tags)
      ? raw.tags.map((t) => ({ id: String(t.id), name: String(t.name), slug: String(t.slug) }))
      : [],
    sizeGuideTitle: raw.sizeGuide?.title || fallbackMatch?.sizeGuideTitle,
    sizeGuideRows: Array.isArray(raw.sizeGuide?.tableJson)
      ? raw.sizeGuide.tableJson
      : fallbackMatch?.sizeGuideRows,
    createdAt: raw.createdAt || null,
    updatedAt: raw.updatedAt || null,
    reviews: Array.isArray(raw.reviews) ? raw.reviews : [],
    variants:
      raw.variants?.map((v) => ({
        id: v.id,
        sku: v.sku,
        price: v.price,
        compareAtPrice: v.compareAtPrice,
        stock: v.stock,
        attributes:
          v.attributes
            ?.filter((a) => Boolean(a?.attributeValue?.attribute))
            .map((a) => ({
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
  const result = await readStorefront<StoreCategory>('category', '/categories/' + encodeURIComponent(slug), {
    revalidate: 120,
    budgetMs: 3500,
    signal: typeof window !== 'undefined' ? AbortSignal.timeout?.(10000) : undefined,
  });
  if (!result.ok && result.missing) return { status: 'missing' };
  if (result.ok) {
    const resolved = categoryResult(result.data, slug);
    if (resolved.status === 'found') return resolved;
  }

  // Only a positive match is useful: not every category is featured.
  const index = await readStorefront<StoreCategory[]>('category-index', '/categories?all=true', {
    revalidate: 120, budgetMs: 2500,
    signal: typeof window !== 'undefined' ? AbortSignal.timeout?.(6000) : undefined,
  });
  if (index.ok && Array.isArray(index.data)) {
    const match = index.data.find((row) => row?.slug === slug);
    if (match) return categoryResult(match, slug);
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
  seoNoIndex?: boolean;
  children?: LiveCategoryNode[];
  _count?: { products: number };
}

async function requestCategories(suffix: string): Promise<LiveCategoryNode[] | null> {
  const result = await readStorefront<LiveCategoryNode[] | LiveCategoryNode>('category-index', '/categories' + suffix, {
    revalidate: 120,
    signal: AbortSignal.timeout?.(suffix ? 5000 : 10000),
  });
  if (!result.ok) return null;
  const rows = Array.isArray(result.data) ? result.data : result.data?.children;
  return Array.isArray(rows) ? rows : null;
}

export async function fetchAllCategoriesWithCounts(): Promise<LiveCategoryNode[] | null> {
  return requestCategories('?all=true');
}

export async function fetchLiveCategoryTree(): Promise<LiveCategoryNode[] | null> {
  // Laravel lists only immediate children. The full index also contains
  // branches below the roots. Use it for enrichment, never to decide visibility.
  const [roots, index] = await Promise.all([
    requestCategories(''), requestCategories('?all=true'),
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
  const isProd = process.env.NODE_ENV === 'production';
  try {
    type CategoryImage = { slug: string; imageUrl?: string | null };
    const result = await readStorefront<Array<CategoryImage & { children?: CategoryImage[] }>>(
      'category-index', '/categories', { revalidate: 60 },
    );
    if (!result.ok) return isProd ? [] : FALLBACK_CATEGORIES;
    const categories = result.data;
    const bySlug = new Map(categories.flatMap((category) => [category, ...(category.children ?? [])])
      .map((category) => [category.slug, category]));
    return FALLBACK_CATEGORIES.map((category) => {
      const live = bySlug.get(category.slug);
      return live ? { ...category, imageUrl: live.imageUrl ?? category.imageUrl } : category;
    });
  } catch {
    return isProd ? [] : FALLBACK_CATEGORIES;
  }
}

type ProductQuery = {
  facets?: boolean;
  category?: string;
  tag?: string;
  includeDescendants?: boolean;
  search?: string;
  specialOffer?: boolean;
  available?: boolean;
  length?: string;
  dimension?: string;
  minPrice?: number;
  maxPrice?: number;
  attrs?: Record<string, string>;
  sort?: string;
  page?: number;
  limit?: number;
};

export async function fetchLiveProducts(
  params?: ProductQuery,
  fallback?: StoreProduct[],
  revalidate?: number,
) {
  const safeFallback = fallback ?? (process.env.NODE_ENV === 'production' ? [] : FALLBACK_PRODUCTS);
  return (await fetchCatalogProducts(params, undefined, revalidate)) ?? safeFallback;
}

// An empty catalog is a valid result. Keep it distinct from a failed request.
export interface CatalogProductsPageResult {
  facets?: Array<{ slug: string; name: string; displayType: string;
    options: Array<{ slug: string; label: string; count: number; hexColor?: string | null }> }>;
  items: StoreProduct[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export async function fetchCatalogProductsPage(
  params?: ProductQuery,
  signal?: AbortSignal,
  revalidate?: number,
): Promise<CatalogProductsPageResult | null> {
  try {
    const qs = new URLSearchParams();
    if (params?.facets) qs.set('facets', 'true');
    if (params?.category) qs.set('category', params.category);
    if (params?.tag) qs.set('tag', params.tag);
    if (params?.includeDescendants) qs.set('includeDescendants', 'true');
    if (params?.search) qs.set('search', params.search);
    if (params?.specialOffer) qs.set('specialOffer', 'true');
    if (params?.available) qs.set('available', 'true');
    if (params?.length) qs.set('length', params.length);
    if (params?.dimension) qs.set('dimension', params.dimension);
    if (params?.minPrice !== undefined) qs.set('minPrice', String(params.minPrice));
    if (params?.maxPrice !== undefined) qs.set('maxPrice', String(params.maxPrice));
    if (params?.attrs) {
      for (const [k, v] of Object.entries(params.attrs)) {
        if (k && v) qs.set(`attr_${k}`, v);
      }
    }
    if (params?.sort) qs.set('sort', params.sort);
    if (params?.page && params.page > 1) qs.set('page', String(params.page));
    const requestedLimit = params?.limit || 100;
    qs.set('limit', String(requestedLimit));

    const result = await readStorefront<{
      items: ApiProductRaw[];
      facets?: CatalogProductsPageResult['facets'];
      meta?: { total?: number; page?: number; limit?: number; totalPages?: number };
    }>('products', '/products?' + qs, {
      signal,
      budgetMs: 4000,
      revalidate,
    });
    if (!result.ok || !Array.isArray(result.data?.items)) return null;
    const mapped = result.data.items.map(mapApiProduct);
    const metaRaw = result.data.meta;
    const limit = Math.max(1, Number(metaRaw?.limit ?? requestedLimit));
    const total = Math.max(mapped.length, Number(metaRaw?.total ?? mapped.length));
    const page = Math.max(1, Number(metaRaw?.page ?? params?.page ?? 1));
    const totalPages = Math.max(1, Number(metaRaw?.totalPages ?? Math.ceil(total / limit)));
    return {
      items: mapped,
      meta: { total, page, limit, totalPages },
      facets: Array.isArray(result.data.facets) ? result.data.facets : undefined,
    };
  } catch {
    return null;
  }
}

export async function fetchCatalogProducts(
  params?: ProductQuery,
  signal?: AbortSignal,
  revalidate?: number,
): Promise<StoreProduct[] | null> {
  const res = await fetchCatalogProductsPage(params, signal, revalidate);
  return res ? res.items : null;
}

export interface StoreTag {
  id: string;
  name: string;
  slug: string;
  imageUrl?: string | null;
  description?: string | null;
  seoTitle?: string | null;
  seoDescription?: string | null;
  seoH1?: string | null;
  seoFocusKeyword?: string | null;
  seoCanonical?: string | null;
  seoNoIndex?: boolean;
  seoFaqs?: { question: string; answer: string }[];
  productCount?: number;
  updatedAt?: string | null;
}

export type TagResult =
  | { status: 'found'; tag: StoreTag }
  | { status: 'missing' }
  | { status: 'unavailable' };

export async function fetchLiveTags(opts?: { indexable?: boolean; strict?: boolean }): Promise<StoreTag[]> {
  try {
    const qs = opts?.indexable ? '?indexable=true' : '';
    const result = await readStorefront<StoreTag[]>('tags', `/tags${qs}`, { revalidate: 120, budgetMs: 4000 });
    if (result.ok && Array.isArray(result.data)) return result.data;
    if (opts?.strict) throw new Error('Tags unavailable');
    return [];
  } catch (error) {
    if (opts?.strict) throw error;
    return [];
  }
}

export async function fetchLiveTagBySlug(slug: string): Promise<TagResult> {
  try {
    const result = await readStorefront<StoreTag>('tag', `/tags/${encodeURIComponent(slug)}`, { revalidate: 120, budgetMs: 4000 });
    if (result.ok && result.data?.id) return { status: 'found', tag: result.data };
    if (!result.ok && result.missing) return { status: 'missing' };
    return { status: 'unavailable' };
  } catch {
    return { status: 'unavailable' };
  }
}

export type ProductResult =
  | { status: 'found'; product: StoreProduct }
  | { status: 'missing' }
  | { status: 'unavailable' };

export async function fetchLiveProductResult(slug: string): Promise<ProductResult> {
  const isProd = process.env.NODE_ENV === 'production';
  try {
    const result = await readStorefront<ApiProductRaw>('product', '/products/' + encodeURIComponent(slug), {
      revalidate: 60,
    });
    if (result.ok && result.data?.id) {
      return { status: 'found', product: mapApiProduct(result.data) };
    }
    if (!result.ok && result.missing) {
      return { status: 'missing' };
    }
  } catch {
    // fallback only outside production
  }
  if (!isProd) {
    const fallback = FALLBACK_PRODUCTS.find((p) => p.slug === slug);
    if (fallback) return { status: 'found', product: fallback };
  }
  return { status: 'unavailable' };
}

export async function fetchLiveProductBySlug(slug: string): Promise<StoreProduct | undefined> {
  const res = await fetchLiveProductResult(slug);
  return res.status === 'found' ? res.product : undefined;
}

export async function fetchProductContext(slug: string): Promise<{
  reviews: NonNullable<ApiProductRaw['reviews']>;
  related: StoreProduct[];
} | null> {
  try {
    const res = await readStorefront<{
      reviews?: NonNullable<ApiProductRaw['reviews']>;
      related?: ApiProductRaw[];
    }>('product-context', `/products/${encodeURIComponent(slug)}/context`, { revalidate: 60, budgetMs: 3500 });
    if (!res.ok) return null;
    return {
      reviews: Array.isArray(res.data.reviews) ? res.data.reviews : [],
      related: Array.isArray(res.data.related) ? res.data.related.map(mapApiProduct) : [],
    };
  } catch {
    return null;
  }
}
