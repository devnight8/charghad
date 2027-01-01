'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Eye, Pencil } from 'lucide-react';
import { fetchLiveProductResult, mapApiProduct, type ApiProductRaw } from '@/lib/api';
import { clientApiUrl } from '@/lib/client-api-url';
import { useAuth } from '@/context/AuthContext';
import { type StoreProduct } from '@/lib/catalog';
import { ProductDetailView } from './ProductDetailView';
import { PageLoader } from '@/components/layout/PageLoader';

type AdminPreviewRaw = ApiProductRaw & { status?: string | null };

/**
 * Fallback client loader used when SSR cannot reach the API or when a product
 * is not PUBLISHED yet. Authenticated ADMIN/STAFF users can securely preview
 * DRAFT / ARCHIVED products via /admin/products while guests still see 404.
 */
export function ProductDetailLoader({ slug, ssrUnavailable = false }: { slug: string; ssrUnavailable?: boolean }) {
  const { user, token, isAuthenticated, isLoading: authLoading } = useAuth();
  const [product, setProduct] = useState<StoreProduct | null>(null);
  const [previewStatus, setPreviewStatus] = useState<string | null>(null);
  const [missing, setMissing] = useState(false);
  const [confirmedMissing, setConfirmedMissing] = useState(false);
  const [attempt, setAttempt] = useState(0);

  const isStaffUser = Boolean(
    isAuthenticated && token && (user?.role === 'ADMIN' || user?.role === 'STAFF'),
  );

  useEffect(() => {
    let active = true;
    setMissing(false);
    setConfirmedMissing(false);
    setPreviewStatus(null);

    const load = async () => {
      const liveResult = await fetchLiveProductResult(slug);
      if (!active) return;
      if (liveResult.status === 'found') {
        setProduct(liveResult.product);
        return;
      }

      // Wait until auth hydrates from storage before concluding a draft is missing
      if (authLoading) return;

      if (isStaffUser && token) {
        try {
          const needle = slug.trim();
          const res = await fetch(`${clientApiUrl}/admin/products?search=${encodeURIComponent(needle)}&limit=50`, {
            headers: {
              Authorization: `Bearer ${token}`,
              Accept: 'application/json',
            },
            cache: 'no-store',
          });
          if (res.ok) {
            const payload = (await res.json()) as AdminPreviewRaw[] | { items?: AdminPreviewRaw[] };
            const list = Array.isArray(payload) ? payload : Array.isArray(payload?.items) ? payload.items : [];
            const found = list.find((item) => item.slug === needle || String(item.id) === needle);
            if (!active) return;
            if (found) {
              setProduct(mapApiProduct(found));
              setPreviewStatus(String(found.status || 'DRAFT').toUpperCase());
              return;
            }
          }
        } catch {
          // Fall through to missing/unavailable state
        }
      }

      if (active) {
        setConfirmedMissing(liveResult.status === 'missing' && !ssrUnavailable);
        setMissing(true);
      }
    };

    void load();
    return () => {
      active = false;
    };
  }, [slug, attempt, authLoading, isStaffUser, token, ssrUnavailable]);

  if (missing) {
    if (confirmedMissing) {
      return (
        <div className="store-container py-20 text-center text-sm" dir="rtl" role="status">
          <p className="font-bold text-ink-heading">این محصول یافت نشد یا از فروشگاه حذف شده است.</p>
          <Link
            href="/shop"
            className="mt-4 inline-flex rounded-full bg-brand px-6 py-2 text-xs font-bold text-white"
          >
            مشاهده همه محصولات
          </Link>
        </div>
      );
    }
    return (
      <div className="store-container py-20 text-center text-sm" dir="rtl" role="status">
        <p className="font-bold text-ink-heading">دریافت اطلاعات محصول موقتاً با مشکل مواجه شد.</p>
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

  if (previewStatus && previewStatus !== 'PUBLISHED') {
    const statusLabel = previewStatus === 'ARCHIVED' ? 'بایگانی‌شده' : 'پیش‌نویس';
    return (
      <>
        <div className="border-b border-amber-300 bg-amber-50/95 text-amber-950" dir="rtl">
          <div className="store-container flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs">
            <div className="flex items-center gap-2 font-bold">
              <Eye className="h-4 w-4 shrink-0 text-amber-700" />
              <span>
                حالت پیش‌نمایش ({statusLabel}) — فقط برای مدیران قابل مشاهده است و هنوز در فروشگاه منتشر نشده است.
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Link
                href={`/admin?tab=products&editProduct=${encodeURIComponent(product.slug)}`}
                className="inline-flex h-8 items-center gap-1 rounded-lg bg-amber-600 px-3 text-[11px] font-bold text-white transition hover:bg-amber-700"
              >
                <Pencil className="h-3.5 w-3.5" />
                ویرایش و انتشار
              </Link>
              <Link
                href="/admin?tab=products"
                className="inline-flex h-8 items-center rounded-lg border border-amber-300 bg-white px-3 text-[11px] font-bold text-amber-900 transition hover:bg-amber-100"
              >
                بازگشت به محصولات
              </Link>
            </div>
          </div>
        </div>
        <ProductDetailView product={product} />
      </>
    );
  }

  return <ProductDetailView product={product} />;
}
