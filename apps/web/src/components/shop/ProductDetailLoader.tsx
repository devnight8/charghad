'use client';

import { useEffect, useState } from 'react';
import { fetchLiveProductBySlug } from '@/lib/api';
import { type StoreProduct } from '@/lib/catalog';
import { ProductDetailView } from './ProductDetailView';
import { PageLoader } from '@/components/layout/PageLoader';

/**
 * Fallback client loader used when SSR (Vercel US region) cannot reach the
 * Iran-hosted API directly due to firewall/geo-timeout.
 */
export function ProductDetailLoader({ slug }: { slug: string }) {
  const [product, setProduct] = useState<StoreProduct | null>(null);
  const [missing, setMissing] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    setMissing(false);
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
  }, [slug, attempt]);

  if (missing) {
    return (
      <div className="store-container py-20 text-center text-sm" dir="rtl" role="status">
        <p className="font-bold text-ink-heading">ارتباط با اطلاعات محصول برقرار نشد یا محصول یافت نشد.</p>
        <button
          type="button"
          className="mt-4 rounded-full border border-line px-6 py-2 text-xs font-bold hover:border-brand hover:text-brand"
          onClick={() => setAttempt((value) => value + 1)}
        >
          تلاش دوباره
        </button>
      </div>
    );
  }

  if (!product) {
    return <PageLoader variant="product" />;
  }

  return <ProductDetailView product={product} />;
}
