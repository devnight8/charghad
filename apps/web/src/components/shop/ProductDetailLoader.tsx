'use client';

import { useEffect, useState } from 'react';
import { notFound } from 'next/navigation';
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
    return <PageLoader variant="product" />;
  }

  return <ProductDetailView product={product} />;
}
