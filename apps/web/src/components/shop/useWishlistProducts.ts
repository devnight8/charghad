'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { clientApiUrl } from '@/lib/client-api-url';
import { FALLBACK_PRODUCTS } from '@/lib/catalog';

type LiveProduct = { id: string; slug: string; title: string; basePrice: number; images: { url: string }[] };

export function useWishlistProducts(enabled = true) {
  const { wishlistIds, wishlistProducts, isLoading } = useAuth();
  const saved = wishlistIds.map(id => ({
    id,
    snapshot: wishlistProducts.find(item => item.id === id) ?? FALLBACK_PRODUCTS.find(item => item.id === id),
  }));
  const batches: string[] = [];
  for (let offset = 0; offset < saved.length; offset += 40) {
    const batch = saved.slice(offset, offset + 40);
    batches.push(new URLSearchParams({
      ids: batch.map(item => item.id).join(','),
      slugs: batch.flatMap(item => item.snapshot?.slug ?? []).join(','),
    }).toString());
  }
  const queryKey = batches.join('\n');
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{ key: string; attempt: number; products?: LiveProduct[] }>();
  const current = result?.key === queryKey && result.attempt === attempt ? result : undefined;

  useEffect(() => {
    if (!enabled || isLoading || !queryKey) return;
    const controller = new AbortController();
    Promise.all(queryKey.split('\n').map(async query => {
      const response = await fetch(`${clientApiUrl}/products/lookup/wishlist?${query}`, {
        cache: 'no-store',
        signal: controller.signal,
      });
      if (!response.ok) throw new Error('Wishlist prices unavailable');
      return await response.json() as LiveProduct[];
    })).then(rows => {
      if (!controller.signal.aborted) setResult({ key: queryKey, attempt, products: rows.flat() });
    }).catch(() => {
      if (!controller.signal.aborted) setResult({ key: queryKey, attempt });
    });
    return () => controller.abort();
  }, [attempt, enabled, isLoading, queryKey]);

  const products = saved.map(({ id, snapshot }) => {
    const live = current?.products?.find(product => product.id === id)
      ?? current?.products?.find(product => product.slug === snapshot?.slug);
    return {
      id,
      title: live?.title ?? snapshot?.title ?? 'محصول ذخیره‌شده',
      slug: live?.slug,
      imageUrl: live?.images?.[0]?.url ?? snapshot?.imageUrl,
      basePrice: live?.basePrice,
    };
  });
  const loading = isLoading || Boolean(enabled && queryKey && !current);
  return {
    products,
    loading,
    loadFailed: Boolean(current && !current.products),
    retry: () => setAttempt(value => value + 1),
  };
}
