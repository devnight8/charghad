'use client';

import { useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import { Check, Eye, Heart, Plus, Scale, Star } from 'lucide-react';
import { StoreProduct, formatToman } from '@/lib/catalog';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';

export function ProductCard({ product }: { product: StoreProduct }) {
  const { addItem } = useCart();
  const { wishlistIds, toggleWishlist } = useAuth();
  const isSaved = wishlistIds.includes(product.id);
  const inStockVariants = product.variants.filter((v) => v.stock > 0);
  const [selectedVariantId, setSelectedVariantId] = useState<string>(
    inStockVariants[0]?.id || product.variants[0]?.id || '',
  );
  const [justAdded, setJustAdded] = useState(false);

  const selectedVariant =
    product.variants.find((v) => v.id === selectedVariantId) || inStockVariants[0];

  const handleQuickAdd = () => {
    if (!selectedVariant || selectedVariant.stock <= 0) return;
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

    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1600);
  };

  return (
    <motion.div
      whileHover={{ y: -4 }}
      transition={{ duration: 0.25 }}
      className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-line-light/90 bg-white shadow-sm transition-shadow hover:shadow-xl"
    >
      {/* Exact 3:4 Portrait Thumbnail (Matches 257x342 Full Fit) */}
      <div className="relative aspect-[3/4] w-full overflow-hidden bg-surface">
        <Link href={`/product/${product.slug}`} className="block h-full w-full">
          <img
            src={product.imageUrl}
            alt={product.title}
            className="h-full w-full object-cover object-center transition duration-500 group-hover:scale-105"
            loading="lazy"
          />
        </Link>

        {/* Discount Badge */}
        {product.discountPercent ? (
          <span className="absolute top-3 left-3 rounded-md bg-brand px-2.5 py-0.5 text-[11px] font-bold text-white shadow-sm">
            -{product.discountPercent.toLocaleString('fa-IR')}٪
          </span>
        ) : null}

        {/* Top-Right Hover Action Icons (Compare, Quick View, Wishlist) */}
        <div className="absolute top-3 right-3 flex flex-col gap-1.5 opacity-0 transition duration-200 group-hover:opacity-100">
          <button
            type="button"
            onClick={() => toggleWishlist(product.id, product.title)}
            title="افزودن به علاقه‌مندی"
            aria-label="افزودن به علاقه‌مندی"
            className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-full shadow transition ${
              isSaved
                ? 'bg-brand text-white'
                : 'bg-white text-ink-title hover:bg-brand hover:text-white'
            }`}
          >
            <Heart className={`h-4 w-4 ${isSaved ? 'fill-current' : ''}`} />
          </button>
          <Link
            href={`/product/${product.slug}`}
            title="مشاهده سریع"
            aria-label="مشاهده سریع"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-ink-title shadow hover:bg-brand hover:text-white"
          >
            <Eye className="h-4 w-4" />
          </Link>
          <button
            type="button"
            onClick={() => toast.info(`«${product.title}» به لیست مقایسه اضافه شد`)}
            title="مقایسه"
            aria-label="مقایسه"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-white text-ink-title shadow hover:bg-brand hover:text-white"
          >
            <Scale className="h-4 w-4" />
          </button>
        </div>

        {/* Hover-Reveal Single-Line Size/Color Bar */}
        {product.variants.length > 0 && (
          <div className="pointer-events-none absolute inset-x-2.5 bottom-2.5 flex translate-y-3 justify-center opacity-0 transition-all duration-300 ease-out group-hover:pointer-events-auto group-hover:translate-y-0 group-hover:opacity-100">
            <div className="inline-flex w-fit max-w-full flex-nowrap items-center justify-center gap-1.5 overflow-hidden rounded-full border border-stone-200/80 bg-white/95 px-2.5 py-1.5 shadow-lg backdrop-blur-md">
              {product.variants.slice(0, 5).map((v) => {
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
                    className={`flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg px-2 py-1 text-[11px] font-bold transition ${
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

              {product.variants.length > 5 && (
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
      <div className="flex flex-1 flex-col p-4">
        <span className="text-[11px] font-medium text-ink-muted">{product.categoryName}</span>
        <Link
          href={`/product/${product.slug}`}
          className="mt-0.5 line-clamp-2 text-sm font-bold text-ink-title transition hover:text-brand"
        >
          {product.title}
        </Link>

        {/* 5-Star Rating */}
        <div className="mt-2 flex items-center gap-1">
          <div className="flex items-center text-star">
            {Array.from({ length: 5 }).map((_, i) => (
              <Star
                key={i}
                className={`h-3.5 w-3.5 ${
                  i < Math.round(product.ratingAvg) ? 'fill-current' : 'text-gray-300'
                }`}
              />
            ))}
          </div>
          <span className="text-[11px] text-ink-muted">
            ({product.ratingCount.toLocaleString('fa-IR')})
          </span>
        </div>

        {/* Price */}
        <div className="mt-auto pt-3">
          {product.totalStock > 0 ? (
            <div className="flex items-baseline justify-between gap-2">
              {product.compareAtPrice ? (
                <span className="text-xs text-ink-muted line-through">
                  {formatToman(product.compareAtPrice)}
                </span>
              ) : (
                <span />
              )}
              <span className="text-sm font-extrabold text-brand">
                {formatToman(selectedVariant?.price ?? product.basePrice)}{' '}
                <span className="text-[11px] font-normal">تومان</span>
              </span>
            </div>
          ) : (
            <span className="text-sm font-bold text-ink-muted">ناموجود</span>
          )}
        </div>

        {/* Quick-Add CTA Button */}
        {inStockVariants.length > 0 ? (
          <motion.button
            whileTap={{ scale: 0.96 }}
            type="button"
            onClick={handleQuickAdd}
            className={`mt-3 flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg py-2.5 text-xs font-bold transition ${
              justAdded
                ? 'bg-emerald-600 text-white'
                : 'bg-surface text-ink-heading hover:bg-brand hover:text-white'
            }`}
          >
            {justAdded ? (
              <>
                <Check className="h-3.5 w-3.5" />
                <span>به سبد خرید اضافه شد</span>
              </>
            ) : (
              <>
                <Plus className="h-3.5 w-3.5" />
                <span>افزودن سریع به سبد خرید</span>
              </>
            )}
          </motion.button>
        ) : (
          <Link
            href={`/product/${product.slug}`}
            className="mt-3 block w-full rounded-lg bg-surface py-2.5 text-center text-xs font-bold text-ink-muted"
          >
            مشاهده جزئیات
          </Link>
        )}
      </div>
    </motion.div>
  );
}
