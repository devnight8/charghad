'use client';

import { useEffect, useState } from 'react';
import { notFound } from 'next/navigation';
import { fetchLiveProductBySlug } from '@/lib/api';
import { type StoreProduct } from '@/lib/catalog';
import { ProductDetailView } from './ProductDetailView';

/**
 * Fallback client loader used when SSR (Vercel US region) cannot reach the
 * Iran-hosted API directly due to firewall/geo-timeout.
 */
export function ProductDetailLoader({ slug }: { slug: string }) {
  const [product, setProduct] = useState<StoreProduct | null>(null);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    let active = true;
    fetchLiveProductBySlug(slug).then((data) => {
      if (!active) return;
      if (data) {
        setProduct(data);
      } else {
        setMissing(true);
      }
    });
    return () => {
      active = false;
    };
  }, [slug]);

  if (missing) {
    notFound();
  }

  if (!product) {
    return (
      <div className="store-container py-16">
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="h-[460px] animate-pulse rounded-3xl bg-stone-100 lg:col-span-6" />
          <div className="space-y-4 lg:col-span-6">
            <div className="h-6 w-32 animate-pulse rounded-xl bg-stone-100" />
            <div className="h-10 w-3/4 animate-pulse rounded-xl bg-stone-100" />
            <div className="h-24 w-full animate-pulse rounded-2xl bg-stone-100" />
            <div className="h-12 w-48 animate-pulse rounded-xl bg-stone-100" />
          </div>
        </div>
      </div>
    );
  }

  return <ProductDetailView product={product} />;
}
