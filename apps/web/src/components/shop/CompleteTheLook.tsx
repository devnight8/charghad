'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Check, Plus, ShoppingBag, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { useCart } from '@/context/CartContext';
import { formatToman, StoreProduct } from '@/lib/catalog';

export function CompleteTheLook({
  mainProduct,
  complementary,
  title = 'محصولاتی که توی این ست استفاده شدن',
}: {
  mainProduct: StoreProduct;
  complementary: StoreProduct[];
  title?: string;
}) {
  const { addItem } = useCart();
  const candidates = complementary
    .filter(
      (p) =>
        p.id !== mainProduct.id &&
        (p.variants.some((v) => v.stock > 0 && v.price > 0) ||
          (p.variants.length === 0 && p.totalStock > 0 && p.basePrice > 0)),
    )
    .slice(0, 3);

  const [selectedIds, setSelectedIds] = useState<string[]>(() => candidates.slice(0, 2).map((p) => p.id));

  if (candidates.length === 0) return null;

  const activeSelection = candidates.filter((p) => selectedIds.includes(p.id));
  const bundleTotal = activeSelection.reduce((sum, p) => {
    const v = p.variants.find((item) => item.stock > 0 && item.price > 0);
    return sum + (v?.price ?? p.basePrice);
  }, 0);

  const toggle = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  const handleAddBundle = () => {
    if (activeSelection.length === 0) return;
    for (const p of activeSelection) {
      const v = p.variants.find((item) => item.stock > 0 && item.price > 0);
      if (v) {
        const variantLabel = v.attributes.map((a) => `${a.attributeName}: ${a.label}`).join(' | ');
        addItem({
          productId: p.id,
          slug: p.slug,
          title: p.title,
          imageUrl: p.imageUrl,
          variantId: v.id,
          variantLabel,
          unitPrice: v.price,
          quantity: 1,
          maxStock: v.stock,
        });
      } else if (p.variants.length === 0 && p.totalStock > 0 && p.basePrice > 0) {
        addItem({
          productId: p.id,
          slug: p.slug,
          title: p.title,
          imageUrl: p.imageUrl,
          unitPrice: p.basePrice,
          quantity: 1,
          maxStock: p.totalStock,
        });
      }
    }
    toast.success(`${activeSelection.length.toLocaleString('fa-IR')} محصول ست به سبد خرید اضافه شد.`);
  };

  return (
    <section className="mt-10 rounded-3xl border border-stone-200/90 bg-gradient-to-l from-stone-50 to-white p-5 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand/10 text-brand">
            <Sparkles className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-sm font-black text-[#1C1917] sm:text-base">{title}</h2>
            <p className="text-[11px] text-stone-500">محصولات هماهنگ را انتخاب و یک‌جا به سبد خرید اضافه کنید</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {candidates.map((item) => {
          const checked = selectedIds.includes(item.id);
          const v = item.variants.find((variant) => variant.stock > 0);
          return (
            <div
              key={item.id}
              onClick={() => toggle(item.id)}
              className={`flex cursor-pointer items-center gap-3 rounded-2xl border p-3 transition ${
                checked ? 'border-brand bg-pink-50/40 shadow-2xs' : 'border-stone-200 bg-white hover:border-stone-300'
              }`}
            >
              <button
                type="button"
                aria-label={`انتخاب ${item.title}`}
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition ${
                  checked ? 'border-brand bg-brand text-white' : 'border-stone-300 bg-white'
                }`}
              >
                {checked && <Check className="h-3.5 w-3.5" />}
              </button>
              <img src={item.imageUrl} alt={item.title} className="h-14 w-14 shrink-0 rounded-xl object-cover object-top" />
              <div className="min-w-0 flex-1">
                <Link
                  href={`/product/${item.slug}`}
                  onClick={(e) => e.stopPropagation()}
                  className="block truncate text-xs font-bold text-[#1C1917] hover:text-brand"
                >
                  {item.title}
                </Link>
                <span className="text-[11px] text-stone-400">{item.categoryName}</span>
                <div className="mt-0.5 text-xs font-black text-brand">
                  {formatToman(v?.price ?? item.basePrice)} تومان
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-stone-200/80 pt-4">
        <div className="text-xs text-stone-600">
          مجموع {activeSelection.length.toLocaleString('fa-IR')} قلم انتخاب‌شده:{' '}
          <strong className="text-sm font-black text-[#1C1917]">{formatToman(bundleTotal)} تومان</strong>
        </div>
        <button
          type="button"
          disabled={activeSelection.length === 0}
          onClick={handleAddBundle}
          className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#1C1917] px-5 py-2.5 text-xs font-bold text-white transition hover:bg-brand disabled:opacity-40"
        >
          <ShoppingBag className="h-4 w-4" />
          <span>افزودن ست انتخاب‌شده به سبد</span>
          <Plus className="h-3.5 w-3.5" />
        </button>
      </div>
    </section>
  );
}
