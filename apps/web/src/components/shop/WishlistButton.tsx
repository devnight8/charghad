'use client';

import { Heart } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import type { StoreProduct } from '@/lib/catalog';

export function WishlistButton({ product }: { product: Pick<StoreProduct, 'id' | 'title' | 'slug' | 'imageUrl' | 'basePrice'> }) {
  const { wishlistIds, toggleWishlist, isLoading } = useAuth();
  const saved = wishlistIds.includes(product.id);
  const label = saved ? 'حذف از علاقه‌مندی‌ها' : 'افزودن به علاقه‌مندی‌ها';

  return (
    <button
      type="button"
      disabled={isLoading}
      aria-pressed={saved}
      aria-label={label + '؛ ' + product.title}
      title={label}
      onClick={() => toggleWishlist(product.id, product.title, product)}
      className={`absolute left-3 top-3 z-10 grid size-10 place-items-center rounded-full bg-white/95 shadow-sm ring-1 ring-black/5 transition hover:text-brand focus-visible:outline-2 focus-visible:outline-brand active:scale-90 ${saved ? 'text-brand' : 'text-stone-700'}`}
    >
      <Heart aria-hidden="true" size={19} fill={saved ? 'currentColor' : 'none'} />
    </button>
  );
}
