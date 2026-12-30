'use client';

import { useState } from 'react';
import Link from 'next/link';
import { WishlistButton } from '@/components/shop/WishlistButton';
import { motion } from 'framer-motion';
import { Check, Plus } from 'lucide-react';
import { StoreProduct, formatToman } from '@/lib/catalog';
import { useCart } from '@/context/CartContext';
import { useSiteConfig } from '@/context/SiteConfigContext';
import { optimizedMediaUrl } from '@/lib/media-settings';

export function ProductCard({ product }: { product: StoreProduct }) {
  const { addItem } = useCart();
  const { media } = useSiteConfig();
  const inStockVariants = product.variants.filter((v) => v.stock > 0 && v.price > 0);
  const sortedVariants = [...product.variants].sort(
    (a, b) => Number(b.stock > 0 && b.price > 0) - Number(a.stock > 0 && a.price > 0),
  );
  const [selectedVariantId, setSelectedVariantId] = useState<string>(
    inStockVariants[0]?.id || product.variants[0]?.id || '',
  );
  const [justAdded, setJustAdded] = useState(false);

  const selectedVariant =
    product.variants.find((v) => v.id === selectedVariantId) || inStockVariants[0];
  const canQuickAddSimple =
    product.variants.length === 0 && product.totalStock > 0 && product.basePrice > 0;
  const canQuickAdd = inStockVariants.length > 0 || canQuickAddSimple;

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

  return (
    <motion.div
      whileHover={{ y: -4 }}
      transition={{ duration: 0.25 }}
      className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-stone-200/90 bg-white transition duration-300 hover:-translate-y-1 hover:shadow-xl"
    >
      {/* Exact 3:4 Portrait Thumbnail (Matches 257x342 Full Fit) */}
      <div className="relative aspect-[3/4] w-full overflow-hidden bg-surface">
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

        {/* Subtle Editorial Badges */}
        <div className="absolute top-3 right-3 flex flex-col gap-1.5">
          {product.discountPercent ? (
            <span className="rounded-full bg-brand px-2.5 py-1 text-[10px] font-bold text-white shadow-sm">
              {product.discountPercent.toLocaleString('fa-IR')}٪ تخفیف
            </span>
          ) : null}
        </div>

        <WishlistButton product={product} />

        {/* Hover-Reveal Single-Line Size/Color Bar */}
        {product.variants.length > 0 && (
          <div className="pointer-events-none absolute inset-x-2 bottom-2.5 hidden translate-y-3 justify-center opacity-0 transition-all duration-300 ease-out group-hover:pointer-events-auto group-hover:translate-y-0 group-hover:opacity-100 lg:flex">
            <div className="inline-flex w-fit max-w-full flex-nowrap items-center justify-center gap-1 overflow-hidden rounded-full border border-stone-200/80 bg-white/95 px-2 py-1 shadow-lg backdrop-blur-md">
              {sortedVariants.slice(0, 3).map((v) => {
                const disabled = v.stock <= 0;
                const active = v.id === selectedVariant?.id;
                const colorAttr = v.attributes.find((a) => a.displayType === 'COLOR_SWATCH');
                const nonColorLabels = v.attributes
                  .filter((a) => a.displayType !== 'COLOR_SWATCH')
                  .map((a) => a.label)
                  .join('/');
                const fullTooltip = v.attributes.map((a) => `${a.attributeName}: ${a.label}`).join(' | ');

                return (
                  <button
                    key={v.id}
                    type="button"
                    disabled={disabled}
                    title={fullTooltip}
                    onClick={() => setSelectedVariantId(v.id)}
                    className={`flex shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[10px] font-bold transition ${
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
                    {nonColorLabels ? (
                      <span>{nonColorLabels}</span>
                    ) : !colorAttr?.hexColor ? (
                      <span>{v.attributes.map((a) => a.label).join('/')}</span>
                    ) : null}
                  </button>
                );
              })}

              {product.variants.length > 3 && (
                <Link
                  href={`/product/${product.slug}`}
                  title="مشاهده همه سایزها"
                  className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-brand/10 text-xs font-black text-brand transition hover:bg-brand hover:text-white"
                >
                  +
                </Link>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Product Info */}
      <div className="flex flex-1 flex-col p-2.5 sm:p-4">
        <span className="text-[10px] font-medium text-stone-600 sm:text-[11px]">{product.categoryName}</span>
        <Link
          href={`/product/${product.slug}`}
          draggable={false}
          className="mt-1 line-clamp-2 text-xs font-bold leading-5 text-[#1C1917] transition hover:text-brand sm:line-clamp-1 sm:text-sm"
        >
          {product.title}
        </Link>

        {/* Price */}
        <div className="mt-auto pt-2 sm:pt-3">
          {product.totalStock > 0 ? (
            (selectedVariant?.price ?? product.basePrice) > 0 ? (
              <div className="flex flex-wrap items-baseline justify-between gap-1 sm:gap-2">
                {product.compareAtPrice ? (
                  <span className="text-[10px] text-stone-400 line-through sm:text-xs">
                    {formatToman(product.compareAtPrice)}
                  </span>
                ) : (
                  <span />
                )}
                <span className="text-xs font-black text-[#1C1917] sm:text-sm tabular-nums">
                  {formatToman(selectedVariant?.price ?? product.basePrice)}{' '}
                  <span className="text-[10px] font-normal text-stone-500 sm:text-[11px]">تومان</span>
                </span>
              </div>
            ) : (
              <span className="inline-flex rounded-lg bg-amber-50 px-2 py-0.5 text-xs font-bold text-amber-700">
                استعلام قیمت
              </span>
            )
          ) : (
            <span className="text-sm font-bold text-stone-600">ناموجود</span>
          )}
        </div>

        {/* Touch-friendly inline variant pills on mobile */}
        {product.variants.length > 1 && inStockVariants.length > 0 && (
          <div className="mt-2.5 flex flex-wrap gap-1 lg:hidden">
            {inStockVariants.slice(0, 4).map((v) => {
              const active = v.id === selectedVariant?.id;
              const label = v.attributes.map((a) => a.label).join('/');
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setSelectedVariantId(v.id)}
                  className={`min-h-[28px] min-w-[32px] rounded-md px-2.5 py-1 text-[10px] font-bold transition ${
                    active ? 'bg-[#1C1917] text-white' : 'bg-stone-100 text-stone-700'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        )}

        {/* Quick-Add CTA Button */}
        {canQuickAdd ? (
          <motion.button
            whileTap={{ scale: 0.96 }}
            type="button"
            onClick={handleQuickAdd}
            className={`mt-3 flex w-full cursor-pointer items-center justify-center gap-1 whitespace-nowrap rounded-lg px-2 py-2.5 text-[11px] font-bold transition sm:gap-1.5 sm:px-3 sm:text-xs ${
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
        ) : (
          <Link
            href={`/product/${product.slug}`}
            aria-label={`مشاهده جزئیات ${product.title}`}
            className="mt-3 block w-full rounded-lg bg-surface py-2.5 text-center text-xs font-bold text-stone-800 transition hover:bg-stone-200"
          >
            مشاهده جزئیات
          </Link>
        )}
      </div>
    </motion.div>
  );
}
