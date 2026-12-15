'use client';

import { ArrowLeft, Heart, Sparkles } from 'lucide-react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { formatToman } from '@/lib/catalog';
import { useWishlistProducts } from '@/components/shop/useWishlistProducts';

export default function WishlistPage() {
  const { toggleWishlist } = useAuth();
  const { products, loading: isLoading, loadFailed, retry } = useWishlistProducts();

  return (
    <section className="store-container py-7 sm:py-10" aria-busy={isLoading}>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="flex items-center gap-3 text-lg font-black text-ink-heading sm:text-xl">
          علاقه‌مندی‌های من
          {!isLoading && products.length > 0 && (
            <span className="rounded-full bg-brand/5 px-3 py-1 text-xs font-bold text-brand" aria-live="polite">
              {products.length.toLocaleString('fa-IR')} محصول
            </span>
          )}
        </h1>
        {!isLoading && products.length > 0 && (
          <Link href="/shop" className="inline-flex items-center gap-2 py-2 text-sm font-bold text-brand hover:underline">
            ادامه خرید <ArrowLeft size={17} aria-hidden="true" />
          </Link>
        )}
      </div>

      {isLoading ? (
        <div role="status" className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
          <span className="sr-only">در حال دریافت علاقه‌مندی‌ها</span>
          {[1, 2, 3, 4].map(index => (
            <div key={index} className="aspect-[3/4] rounded-3xl bg-stone-100 motion-safe:animate-pulse" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="flex flex-col items-center rounded-3xl border border-stone-200 bg-gradient-to-b from-pink-50/60 to-white px-5 py-12 text-center sm:py-16">
          <div aria-hidden="true" className="relative mb-6 grid h-24 w-32 place-items-center">
            <div className="absolute h-20 w-16 -translate-x-3 -rotate-12 rounded-2xl border border-pink-200 bg-pink-100" />
            <div className="relative grid h-20 w-16 translate-x-2 rotate-12 place-items-center rounded-2xl border border-pink-100 bg-white shadow-lg shadow-pink-900/10">
              <Heart size={32} className="fill-brand text-brand" />
            </div>
            <Sparkles size={20} className="absolute left-0 top-0 text-brand" />
          </div>
          <h2 className="text-lg font-black text-ink-heading">هنوز محصولی ذخیره نکرده‌اید</h2>
          <p className="mt-2 max-w-sm text-sm leading-7 text-stone-600">
            برای ذخیرهٔ محصول دلخواهتان، روی قلب کنار عکس آن بزنید.
          </p>
          <Link href="/shop" className="mt-6 inline-flex min-h-12 items-center gap-3 rounded-2xl bg-brand px-6 text-sm font-bold text-white shadow-md shadow-pink-900/10 transition-colors hover:bg-pink-800 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand">
            مشاهده فروشگاه <ArrowLeft size={18} aria-hidden="true" />
          </Link>
        </div>
      ) : (
        <>
        {loadFailed && <p className="mb-4 text-sm" role="alert">دریافت قیمت‌ها انجام نشد. <button className="font-bold text-brand" onClick={retry}>تلاش دوباره</button></p>}
        <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
          {products.map(product => (
            <article key={product.id} className="relative overflow-hidden rounded-2xl border border-stone-200 bg-white transition-shadow hover:shadow-md sm:rounded-3xl">
              <button type="button" aria-label={`حذف ${product.title} از علاقه‌مندی‌ها`}
                onClick={() => toggleWishlist(product.id)}
                className="absolute left-3 top-3 z-10 grid size-10 place-items-center rounded-full bg-white text-brand shadow-sm">
                <Heart size={19} fill="currentColor" aria-hidden="true" />
              </button>
              {product.imageUrl ? <img src={product.imageUrl} alt="" className="aspect-[3/4] w-full bg-stone-50 object-cover" />
                : <div className="aspect-[3/4] bg-stone-50" />}
              <h2 className="px-3 pt-3 text-sm font-bold leading-6 text-ink-heading sm:px-5 sm:pt-4 sm:text-base">
                {product.slug ? <Link className="hover:text-brand after:absolute after:inset-0" href={'/product/' + product.slug}>{product.title}</Link> : product.title}
              </h2>
              <p className="px-3 pb-4 pt-2 text-sm font-bold sm:px-5 sm:pb-5">
                {product.basePrice === undefined ? (loadFailed ? 'قیمت در دسترس نیست' : 'محصول در دسترس نیست') : `${formatToman(product.basePrice)} تومان`}
              </p>
            </article>
          ))}
        </div>
        </>
      )}
    </section>
  );
}
