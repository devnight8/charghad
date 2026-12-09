import {
  FALLBACK_CATEGORIES,
  FALLBACK_PRODUCTS,
  StoreCategory,
  StoreProduct,
} from './catalog';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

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
  images?: { url: string }[];
  categories?: { category: { slug: string; name: string } }[];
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
  const primaryCat = raw.categories?.[0]?.category;
  const images = raw.images?.map((i) => i.url) || [];
  const mainImage = images[0] || fallbackMatch?.imageUrl || '/images/products/laya-2.webp';

  return {
    id: raw.id,
    title: raw.title,
    slug: raw.slug,
    sku: raw.sku,
    imageUrl: mainImage,
    gallery: images.length > 0 ? images : fallbackMatch?.gallery || [mainImage],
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

export async function fetchLiveCategories(): Promise<StoreCategory[]> {
  try {
    const res = await fetch(`${API_BASE}/categories?featured=true`, {
      next: { revalidate: 30 },
    });
    if (!res.ok) return FALLBACK_CATEGORIES;
    const data = await res.json();
    if (!Array.isArray(data) || data.length === 0) return FALLBACK_CATEGORIES;
    return data.map((c: StoreCategory) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      imageUrl: c.imageUrl || FALLBACK_CATEGORIES.find((f) => f.slug === c.slug)?.imageUrl || '',
      badgeText: c.badgeText,
      description: c.description,
      children: c.children,
    }));
  } catch {
    return FALLBACK_CATEGORIES;
  }
}

export async function fetchLiveProducts(params?: {
  category?: string;
  search?: string;
  specialOffer?: boolean;
  length?: string;
  dimension?: string;
  maxPrice?: number;
  sort?: string;
  limit?: number;
}): Promise<StoreProduct[]> {
  try {
    const qs = new URLSearchParams();
    if (params?.category) qs.set('category', params.category);
    if (params?.search) qs.set('search', params.search);
    if (params?.specialOffer) qs.set('specialOffer', 'true');
    if (params?.length) qs.set('length', params.length);
    if (params?.dimension) qs.set('dimension', params.dimension);
    if (params?.maxPrice) qs.set('maxPrice', String(params.maxPrice));
    if (params?.sort) qs.set('sort', params.sort);
    qs.set('limit', String(params?.limit || 48));

    const res = await fetch(`${API_BASE}/products?${qs.toString()}`, {
      cache: 'no-store',
    });
    if (!res.ok) return FALLBACK_PRODUCTS;
    const data = await res.json();
    if (!Array.isArray(data?.items) || data.items.length === 0) {
      return FALLBACK_PRODUCTS;
    }
    return data.items.map(mapApiProduct);
  } catch {
    return FALLBACK_PRODUCTS;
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
