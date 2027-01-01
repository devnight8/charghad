'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { WishlistButton } from '@/components/shop/WishlistButton';
import { motion } from 'framer-motion';
import { Check, Plus } from 'lucide-react';
import { StoreProduct, formatToman } from '@/lib/catalog';
import { useCart } from '@/context/CartContext';
import { useSiteConfig } from '@/context/SiteConfigContext';
import { optimizedMediaUrl } from '@/lib/media-settings';

interface DimSummary {
  key: string;
  name: string;
  slug: string;
  displayType: 'PILL' | 'COLOR_SWATCH' | 'TEXT';
  values: Array<{ label: string; hexColor?: string | null; inStock: boolean; firstVariantId: string }>;
}

export function ProductCard({ product }: { product: StoreProduct }) {
  const { addItem } = useCart();
  const { media } = useSiteConfig();
  const inStockVariants = useMemo(
    () => product.variants.filter((v) => v.stock > 0 && v.price > 0),
    [product.variants],
  );
  const sortedVariants = useMemo(
    () =>
      [...product.variants].sort((a, b) => {
        const stockDiff = Number(b.stock > 0 && b.price > 0) - Number(a.stock > 0 && a.price > 0);
        if (stockDiff !== 0) return stockDiff;
        const la = a.attributes.map((x) => x.label).join(' ');
        const lb = b.attributes.map((x) => x.label).join(' ');
        return la.localeCompare(lb, 'fa', { numeric: true });
      }),
    [product.variants],
  );

  // Extract ordered attribute dimensions to distinguish 2D+ products (e.g. قدبندی × سایز لباس)
  const dimensions = useMemo<DimSummary[]>(() => {
    const dimMap = new Map<string, DimSummary>();
    for (const v of product.variants) {
      const vAvailable = v.stock > 0 && v.price > 0;
      for (const attr of v.attributes) {
        const key = attr.attributeSlug || attr.attributeName;
        let dim = dimMap.get(key);
        if (!dim) {
          dim = {
            key,
            name: attr.attributeName,
            slug: attr.attributeSlug,
            displayType: attr.displayType,
            values: [],
          };
          dimMap.set(key, dim);
        }
        const existing = dim.values.find((x) => x.label === attr.label);
        if (existing) {
          if (vAvailable) existing.inStock = true;
        } else {
          dim.values.push({
            label: attr.label,
            hexColor: attr.hexColor,
            inStock: vAvailable,
            firstVariantId: v.id,
          });
        }
      }
    }
    const rank = (d: DimSummary) => {
      const s = `${d.slug} ${d.name}`;
      if (s.includes('ghad') || s.includes('قد')) return 0;
      if (s.includes('color') || s.includes('رنگ')) return 1;
      if (s.includes('size') || s.includes('سایز') || s.includes('قواره')) return 2;
      return 3;
    };
    return Array.from(dimMap.values())
      .map((d) => ({
        ...d,
        values: [...d.values].sort((a, b) => a.label.localeCompare(b.label, 'fa', { numeric: true })),
      }))
      .sort((a, b) => rank(a) - rank(b));
  }, [product.variants]);

  const isMultiDim = dimensions.length >= 2;
  const primaryDim = dimensions[0] ?? null;
  const isHeightPrimary = Boolean(
    primaryDim && (`${primaryDim.slug} ${primaryDim.name}`.includes('ghad') || `${primaryDim.slug} ${primaryDim.name}`.includes('قد')),
  );

  const [selectedVariantId, setSelectedVariantId] = useState<string>(
    inStockVariants[0]?.id || product.variants[0]?.id || '',
  );
  const [justAdded, setJustAdded] = useState(false);

  const selectedVariant =
    product.variants.find((v) => v.id === selectedVariantId) || inStockVariants[0];
  const canQuickAddSimple =
    product.variants.length === 0 && product.totalStock > 0 && product.basePrice > 0;
  const canQuickAddSingle = !isMultiDim && inStockVariants.length > 0;
  const needsMobileVariantChoice = !isMultiDim && inStockVariants.length > 1;
  const canQuickAdd = canQuickAddSingle || canQuickAddSimple;
  const hasAnyInStock = inStockVariants.length > 0 || canQuickAddSimple;

  // Compute min/max price across available variants for honest "از ..." prefix
  const priceStats = useMemo(() => {
    const prices = inStockVariants.map((v) => v.price).filter((p) => p > 0);
    if (prices.length === 0) {
      return { min: product.basePrice, multi: false };
    }
    const min = Math.min(...prices);
    const max = Math.max(...prices);
    return { min, multi: max > min };
  }, [inStockVariants, product.basePrice]);

  const displayPrice = isMultiDim
    ? priceStats.min
    : (selectedVariant?.price ?? product.basePrice);
  const showFromPrefix = isMultiDim && priceStats.multi && displayPrice > 0;

  // Compact single-line summary for mobile/tablet (< lg) so 2-column grids never jump in height
  const compactMetaLine = useMemo(() => {
    if (!primaryDim || primaryDim.values.length === 0) return '';
    const availableVals = primaryDim.values.filter((v) => v.inStock);
    const source = availableVals.length > 0 ? availableVals : primaryDim.values;
    const shown = source.slice(0, 3).map((v) => v.label);
    const extra = source.length - shown.length;
    const prefix = isHeightPrimary ? 'قد ' : '';
    return `${prefix}${shown.join(' · ')}${extra > 0 ? ` +${extra.toLocaleString('fa-IR')}` : ''}`;
  }, [primaryDim, isHeightPrimary]);

  const handleQuickAdd = () => {
    if (selectedVariant && selectedVariant.stock > 0 && selectedVariant.price > 0) {
      const variantLabel = selectedVariant.attributes
        .map((a) => `${a.attributeName}: ${a.label}`)
        .join(' | ');

      addItem({
        productId: product.id,
        slug: product.slug,
        title: product.title,
        imageUrl: product.imageUrl,
        variantId: selectedVariant.id,
        variantLabel,
        unitPrice: selectedVariant.price,
        quantity: 1,
        maxStock: selectedVariant.stock,
      });
    } else if (canQuickAddSimple) {
      addItem({
        productId: product.id,
        slug: product.slug,
        title: product.title,
        imageUrl: product.imageUrl,
        unitPrice: product.basePrice,
        quantity: 1,
        maxStock: product.totalStock,
      });
    } else {
      return;
    }

    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1600);
  };

  const remainingMultiCount = primaryDim ? Math.max(0, primaryDim.values.length - 4) : 0;
  const remainingSingleCount = Math.max(0, sortedVariants.length - 3);

  return (
    <motion.div
      whileHover={{ y: -3 }}
      transition={{ duration: 0.22 }}
      className="group relative flex h-full min-w-0 flex-col overflow-hidden rounded-2xl border border-stone-200/90 bg-white transition duration-300 hover:shadow-xl"
    >
      {/* Clean 3:4 Portrait Thumbnail */}
      <div className="relative aspect-[3/4] w-full overflow-hidden bg-white">
        <Link href={`/product/${product.slug}`} draggable={false} className="block h-full w-full">
          <img
            src={optimizedMediaUrl(product.imageUrl || '/images/products/laya-2.webp', media.cardThumbWidth, media.enabled)}
            alt={product.imageAlts?.[product.imageUrl] || product.title}
            width={300}
            height={400}
            draggable={false}
            className="h-full w-full object-cover object-center transition duration-500 group-hover:scale-105"
            loading="lazy"
            decoding="async"
          />
        </Link>

        {/* Discount Badge */}
        {product.discountPercent ? (
          <div className="absolute top-2.5 right-2.5">
            <span className="rounded-full bg-brand px-2 py-0.5 text-[10px] font-bold text-white shadow-sm sm:px-2.5 sm:py-1">
              {product.discountPercent.toLocaleString('fa-IR')}٪ تخفیف
            </span>
          </div>
        ) : null}

        <WishlistButton product={product} />

        {/* Desktop Hover Quick Bar: unique heights for 2D+ products, quick-select pills for 1D */}
        {product.variants.length > 0 && primaryDim && (
          <div className="pointer-events-none absolute inset-x-2 bottom-2 hidden translate-y-2 justify-center opacity-0 transition-all duration-200 ease-out group-hover:pointer-events-auto group-hover:translate-y-0 group-hover:opacity-100 lg:flex">
            <div className="inline-flex w-fit max-w-full flex-nowrap items-center justify-center gap-1 overflow-hidden rounded-full border border-stone-200/90 bg-white/95 px-2 py-1 shadow-md backdrop-blur-md">
              {isMultiDim ? (
                <>
                  {primaryDim.values.slice(0, 4).map((val) => {
                    const href = isHeightPrimary
                      ? `/product/${product.slug}?ghad=${encodeURIComponent(val.label)}`
                      : `/product/${product.slug}`;
                    return (
                      <Link
                        key={val.label}
                        href={href}
                        title={`انتخاب سایز برای ${primaryDim.name} ${val.label}`}
                        aria-label={`انتخاب سایز برای ${product.title} ${primaryDim.name} ${val.label}`}
                        className={`flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-bold transition ${
                          !val.inStock
                            ? 'bg-stone-100 text-stone-400 line-through'
                            : 'bg-stone-100 text-stone-800 hover:bg-[#1C1917] hover:text-white'
                        }`}
                      >
                        {val.hexColor && (
                          <span
                            className="h-3 w-3 shrink-0 rounded-full ring-1 ring-black/20"
                            style={{ backgroundColor: val.hexColor }}
                          />
                        )}
                        <span>{val.label}</span>
                      </Link>
                    );
                  })}
                  {remainingMultiCount > 0 && (
                    <Link
                      href={`/product/${product.slug}`}
                      title="مشاهده همه قد و سایزها"
                      aria-label={`مشاهده همه قد و سایزهای ${product.title}`}
                      className="flex shrink-0 items-center justify-center rounded-full bg-brand/10 px-2 py-0.5 text-[10px] font-black text-brand transition hover:bg-brand hover:text-white"
                    >
                      +{remainingMultiCount.toLocaleString('fa-IR')}
                    </Link>
                  )}
                </>
              ) : (
                <>
                  {sortedVariants.slice(0, 3).map((v) => {
                    const disabled = v.stock <= 0;
                    const active = v.id === selectedVariant?.id;
                    const colorAttr = v.attributes.find((a) => a.displayType === 'COLOR_SWATCH');
                    const label = v.attributes
                      .filter((a) => a.displayType !== 'COLOR_SWATCH')
                      .map((a) => a.label)
                      .join(' / ');
                    const fullTooltip = v.attributes.map((a) => `${a.attributeName}: ${a.label}`).join(' | ');

                    return (
                      <button
                        key={v.id}
                        type="button"
                        disabled={disabled}
                        title={fullTooltip}
                        onClick={() => setSelectedVariantId(v.id)}
                        className={`flex shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-bold transition ${
                          disabled
                            ? 'cursor-not-allowed bg-stone-100 text-stone-400 line-through'
                            : active
                              ? 'bg-[#1C1917] text-white shadow-sm'
                              : 'bg-stone-100 text-stone-800 hover:bg-stone-200'
                        }`}
                      >
                        {colorAttr?.hexColor && (
                          <span
                            className="h-3 w-3 shrink-0 rounded-full ring-1 ring-black/25"
                            style={{ backgroundColor: colorAttr.hexColor }}
                          />
                        )}
                        {label ? (
                          <span>{label}</span>
                        ) : !colorAttr?.hexColor ? (
                          <span>{v.attributes.map((a) => a.label).join(' / ')}</span>
                        ) : null}
                      </button>
                    );
                  })}
                  {remainingSingleCount > 0 && (
                    <Link
                      href={`/product/${product.slug}`}
                      title="مشاهده همه گزینه‌ها"
                      aria-label={`مشاهده همه گزینه‌های ${product.title}`}
                      className="flex shrink-0 items-center justify-center rounded-full bg-brand/10 px-2 py-0.5 text-[10px] font-black text-brand transition hover:bg-brand hover:text-white"
                    >
                      +{remainingSingleCount.toLocaleString('fa-IR')}
                    </Link>
                  )}
                </>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Product Info (Strict RTL right-alignment + uniform responsive heights) */}
      <div className="flex flex-1 flex-col border-t border-stone-100 p-2.5 text-right sm:p-3.5">
        <span className="truncate text-[10px] font-medium text-stone-500 sm:text-[11px]">
          {product.categoryName}
        </span>

        <Link
          href={`/product/${product.slug}`}
          draggable={false}
          className="mt-1 line-clamp-2 min-h-[2.25rem] text-xs font-bold leading-[1.125rem] text-[#1C1917] transition hover:text-brand sm:min-h-[1.375rem] sm:line-clamp-1 sm:text-sm sm:leading-[1.375rem]"
        >
          {product.title}
        </Link>

        {/* Single-line clean variant summary on mobile/tablet only (desktop has hover pills) */}
        <p className="mt-1 min-h-[1.25rem] truncate text-[10px] font-medium leading-5 text-stone-500 lg:hidden">
          {compactMetaLine || '\u00A0'}
        </p>

        {/* Right-aligned Price */}
        <div className="mt-auto pt-2">
          {hasAnyInStock ? (
            displayPrice > 0 ? (
              <div className="flex flex-wrap items-baseline justify-start gap-x-1.5 gap-y-0.5">
                <span className="text-xs font-black text-[#1C1917] tabular-nums sm:text-sm">
                  {showFromPrefix && (
                    <span className="ml-1 text-[10px] font-semibold text-stone-500 sm:text-[11px]">از</span>
                  )}
                  {formatToman(displayPrice)}
                  <span className="ms-1 text-[10px] font-normal text-stone-500 sm:text-[11px]">تومان</span>
                </span>
                {(() => {
                  const effectiveCompare = isMultiDim
                    ? product.compareAtPrice
                    : (selectedVariant?.compareAtPrice ?? product.compareAtPrice);
                  return effectiveCompare && effectiveCompare > displayPrice ? (
                    <span className="text-[10px] text-stone-400 line-through tabular-nums sm:text-[11px]">
                      {formatToman(effectiveCompare)}
                    </span>
                  ) : null;
                })()}
              </div>
            ) : (
              <span className="inline-flex rounded-lg bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-amber-700">
                استعلام قیمت
              </span>
            )
          ) : (
            <span className="text-xs font-bold text-stone-500 sm:text-sm">ناموجود</span>
          )}
        </div>

        {/* Uniform-height CTA */}
        {canQuickAdd ? (
          <>
            {needsMobileVariantChoice && (
              <Link
                href={`/product/${product.slug}`}
                aria-label={`${isHeightPrimary ? 'انتخاب قد' : 'انتخاب مدل'} ${product.title}`}
                className="mt-2.5 flex h-9 w-full items-center justify-center whitespace-nowrap rounded-lg bg-[#1C1917] px-2 text-[11px] font-bold text-white transition hover:bg-brand sm:mt-3 sm:h-10 sm:px-3 sm:text-xs lg:hidden"
              >
                {isHeightPrimary ? 'انتخاب قد' : 'انتخاب مدل'}
              </Link>
            )}
            <motion.button
              whileTap={{ scale: 0.97 }}
              type="button"
              onClick={handleQuickAdd}
              className={`mt-2.5 h-9 w-full cursor-pointer items-center justify-center gap-1 whitespace-nowrap rounded-lg px-2 text-[11px] font-bold transition sm:mt-3 sm:h-10 sm:gap-1.5 sm:px-3 sm:text-xs ${
                needsMobileVariantChoice ? 'hidden lg:flex' : 'flex'
              } ${
                justAdded
                  ? 'bg-emerald-600 text-white'
                  : 'bg-[#1C1917] text-white hover:bg-brand'
              }`}
            >
              {justAdded ? (
                <>
                  <Check className="h-3.5 w-3.5 shrink-0" />
                  <span className="sm:hidden">اضافه شد</span>
                  <span className="hidden sm:inline">به سبد خرید اضافه شد</span>
                </>
              ) : (
                <>
                  <Plus className="h-3.5 w-3.5 shrink-0" />
                  <span className="sm:hidden">افزودن به سبد</span>
                  <span className="hidden sm:inline">افزودن سریع به سبد خرید</span>
                </>
              )}
            </motion.button>
          </>
        ) : isMultiDim && hasAnyInStock ? (
          <Link
            href={`/product/${product.slug}`}
            aria-label={`انتخاب قد و سایز ${product.title}`}
            className="mt-2.5 flex h-9 w-full items-center justify-center whitespace-nowrap rounded-lg bg-[#1C1917] px-2 text-[11px] font-bold text-white transition hover:bg-brand sm:mt-3 sm:h-10 sm:px-3 sm:text-xs"
          >
            <span className="sm:hidden">انتخاب سایز</span>
            <span className="hidden sm:inline">انتخاب قد و سایز</span>
          </Link>
        ) : (
          <Link
            href={`/product/${product.slug}`}
            aria-label={`مشاهده جزئیات ${product.title}`}
            className="mt-2.5 flex h-9 w-full items-center justify-center whitespace-nowrap rounded-lg bg-surface px-2 text-[11px] font-bold text-stone-800 transition hover:bg-stone-200 sm:mt-3 sm:h-10 sm:text-xs"
          >
            مشاهده جزئیات
          </Link>
        )}
      </div>
    </motion.div>
  );
}
