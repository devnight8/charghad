export interface PricableVariant {
  id?: string;
  price: number;
  compareAtPrice?: number | null;
  stock: number;
}

export interface PricableProduct {
  basePrice: number;
  compareAtPrice?: number | null;
  totalStock?: number;
  variants?: PricableVariant[];
}

/**
 * Computes the effective purchasable display price matching ProductCard.tsx:
 * 1) Cheapest in-stock variant with price > 0
 * 2) Otherwise cheapest variant with price > 0
 * 3) Otherwise product.basePrice (> 0) else 0
 */
export function effectiveProductPrice(product: PricableProduct): number {
  const variants = Array.isArray(product.variants) ? product.variants : [];
  const priced = variants.filter((v) => Number.isFinite(v.price) && v.price > 0);
  const inStockPriced = priced.filter((v) => Number.isFinite(v.stock) && v.stock > 0);
  if (inStockPriced.length > 0) {
    return Math.min(...inStockPriced.map((v) => v.price));
  }
  if (priced.length > 0) {
    return Math.min(...priced.map((v) => v.price));
  }
  return Number.isFinite(product.basePrice) && product.basePrice > 0 ? product.basePrice : 0;
}

export interface ProductOfferSummary {
  lowPrice: number;
  highPrice: number;
  offerCount: number;
  inStock: boolean;
  isAggregate: boolean;
}

/**
 * Computes Schema.org Offer / AggregateOffer bounds in Toman from priced variants
 * (preferring in-stock priced variants when available).
 */
export function productOfferSummary(product: PricableProduct): ProductOfferSummary {
  const variants = Array.isArray(product.variants) ? product.variants : [];
  const priced = variants.filter((v) => Number.isFinite(v.price) && v.price > 0);
  const inStockPriced = priced.filter((v) => Number.isFinite(v.stock) && v.stock > 0);
  const source = inStockPriced.length > 0 ? inStockPriced : priced;

  if (source.length > 0) {
    const prices = source.map((v) => v.price);
    const lowPrice = Math.min(...prices);
    const highPrice = Math.max(...prices);
    return {
      lowPrice,
      highPrice,
      offerCount: source.length,
      inStock: inStockPriced.length > 0,
      isAggregate: source.length >= 2 && highPrice > lowPrice,
    };
  }

  const base = Number.isFinite(product.basePrice) && product.basePrice > 0 ? product.basePrice : 0;
  return {
    lowPrice: base,
    highPrice: base,
    offerCount: base > 0 ? 1 : 0,
    inStock: (product.totalStock ?? 0) > 0 && base > 0,
    isAggregate: false,
  };
}
