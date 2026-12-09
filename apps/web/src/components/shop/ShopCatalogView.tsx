'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { SlidersHorizontal, RotateCcw } from 'lucide-react';
import {
  FALLBACK_CATEGORIES,
  StoreCategory,
  StoreProduct,
  formatToman,
} from '@/lib/catalog';
import { ProductCard } from './ProductCard';

const LENGTH_OPTIONS = ['150', '155', '160', '165', '170', '175'];
const DIMENSION_OPTIONS = [
  { slug: '75', label: '۷۵' },
  { slug: '85', label: '۸۵' },
  { slug: '95', label: '۹۵' },
  { slug: '100', label: '۱۰۰' },
  { slug: '110', label: '۱۱۰' },
  { slug: '120', label: '۱۲۰' },
  { slug: '130', label: '۱۳۰' },
  { slug: '140', label: '۱۴۰' },
];

export function ShopCatalogView({
  category,
  initialProducts,
  initialSearch = '',
  initialSpecialOffer = false,
  initialLength = '',
}: {
  category?: StoreCategory;
  initialProducts: StoreProduct[];
  initialSearch?: string;
  initialSpecialOffer?: boolean;
  initialLength?: string;
}) {
  const [selectedLength, setSelectedLength] = useState<string>(initialLength);
  const [selectedDimension, setSelectedDimension] = useState<string>('');
  const [maxPrice, setMaxPrice] = useState<number>(20000000);
  const [sort, setSort] = useState<string>('newest');
  const [onlySpecial, setOnlySpecial] = useState<boolean>(initialSpecialOffer);

  const products = useMemo(() => {
    let list = [...initialProducts];
    if (category?.slug) {
      list = list.filter((p) => p.categorySlug === category.slug);
    }
    if (onlySpecial) {
      list = list.filter((p) => p.isSpecialOffer);
    }
    if (initialSearch) {
      const q = initialSearch.trim().toLowerCase();
      list = list.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.categoryName.toLowerCase().includes(q) ||
          (p.shortDescription?.toLowerCase().includes(q) ?? false),
      );
    }
    if (selectedLength) {
      list = list.filter((p) =>
        p.variants.some((v) =>
          v.attributes.some((a) => a.attributeSlug === 'length-type' && a.slug === selectedLength),
        ),
      );
    }
    if (selectedDimension) {
      list = list.filter((p) =>
        p.variants.some((v) =>
          v.attributes.some((a) => a.attributeSlug === 'dimension' && a.slug === selectedDimension),
        ),
      );
    }
    list = list.filter((p) => p.basePrice <= maxPrice);

    if (sort === 'price_asc') list.sort((a, b) => a.basePrice - b.basePrice);
    if (sort === 'price_desc') list.sort((a, b) => b.basePrice - a.basePrice);
    if (sort === 'rating') list.sort((a, b) => b.ratingAvg - a.ratingAvg);

    return list;
  }, [initialProducts, category?.slug, initialSearch, selectedLength, selectedDimension, maxPrice, onlySpecial, sort]);

  const resetFilters = () => {
    setSelectedLength('');
    setSelectedDimension('');
    setMaxPrice(20000000);
    setOnlySpecial(false);
    setSort('newest');
  };

  return (
    <div className="store-container py-6">
      {/* Breadcrumb */}
      <nav className="mb-4 flex items-center gap-2 text-xs text-ink-muted">
        <Link href="/" className="hover:text-brand">خانه</Link>
        <span>/</span>
        <Link href="/shop" className="hover:text-brand">فروشگاه</Link>
        {category && (
          <>
            <span>/</span>
            <span className="font-semibold text-ink-heading">{category.name}</span>
          </>
        )}
      </nav>

      {/* Page Header & Subcategories Strip */}
      <div className="mb-6 rounded-2xl bg-surface p-6">
        <h1 className="text-2xl font-extrabold text-ink-heading">
          {category ? category.name : initialSearch ? `نتایج جستجو برای «${initialSearch}»` : 'فروشگاه حجاب‌سرای چارقد'}
        </h1>
        {category?.badgeText && (
          <p className="mt-1 text-xs font-medium text-brand">{category.badgeText}</p>
        )}

        <div className="mt-4 flex flex-wrap gap-2">
          {(category?.children?.length ? category.children : FALLBACK_CATEGORIES.slice(0, 7)).map(
            (sub) => (
              <Link
                key={sub.slug}
                href={`/${sub.slug}`}
                className="rounded-pill border border-line bg-white px-4 py-1.5 text-xs font-semibold text-ink-title transition hover:border-brand hover:bg-brand hover:text-white"
              >
                {sub.name}
              </Link>
            ),
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Right Sidebar Filters (Matching charghadhejab.com) */}
        <aside className="space-y-5 lg:col-span-3">
          <div className="rounded-xl border border-line-light bg-white p-4">
            <div className="mb-4 flex items-center justify-between border-b border-line-light pb-3">
              <div className="flex items-center gap-2 text-sm font-bold text-ink-heading">
                <SlidersHorizontal className="h-4 w-4 text-brand" />
                <span>فیلتر محصولات</span>
              </div>
              <button
                type="button"
                onClick={resetFilters}
                className="flex items-center gap-1 text-xs text-ink-muted hover:text-brand"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>حذف فیلترها</span>
              </button>
            </div>

            {/* Price Range Filter */}
            <div className="mb-6">
              <h3 className="mb-2 text-sm font-bold text-ink-heading">فیلتر قیمت</h3>
              <input
                type="range"
                min={1000000}
                max={20000000}
                step={500000}
                value={maxPrice}
                onChange={(e) => setMaxPrice(Number(e.target.value))}
                className="w-full accent-brand"
              />
              <div className="mt-1.5 flex items-center justify-between text-xs text-ink-body">
                <span>تا سقف:</span>
                <span className="font-bold text-brand">{formatToman(maxPrice)} تومان</span>
              </div>
            </div>

            {/* Length Filter (قدبندی) */}
            <div className="mb-6">
              <h3 className="mb-2.5 text-sm font-bold text-ink-heading">فیلتر بر اساس قد</h3>
              <div className="flex flex-wrap gap-2">
                {LENGTH_OPTIONS.map((len) => {
                  const active = selectedLength === len;
                  return (
                    <button
                      key={len}
                      type="button"
                      onClick={() => setSelectedLength(active ? '' : len)}
                      className={`rounded-md border px-3 py-1.5 text-xs font-semibold transition ${
                        active
                          ? 'border-black bg-black text-white'
                          : 'border-line bg-surface text-ink-title hover:border-brand'
                      }`}
                    >
                      {len}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Dimension Filter (قواره) */}
            <div className="mb-6">
              <h3 className="mb-2.5 text-sm font-bold text-ink-heading">فیلتر بر اساس قواره</h3>
              <div className="flex flex-wrap gap-2">
                {DIMENSION_OPTIONS.map((dim) => {
                  const active = selectedDimension === dim.slug;
                  return (
                    <button
                      key={dim.slug}
                      type="button"
                      onClick={() => setSelectedDimension(active ? '' : dim.slug)}
                      className={`rounded-md border px-3 py-1.5 text-xs font-semibold transition ${
                        active
                          ? 'border-black bg-black text-white'
                          : 'border-line bg-surface text-ink-title hover:border-brand'
                      }`}
                    >
                      {dim.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Special Offer Toggle */}
            <label className="flex cursor-pointer items-center justify-between rounded-lg bg-surface p-3 text-xs font-semibold text-ink-heading">
              <span>فقط محصولات پرتخفیف ویژه</span>
              <input
                type="checkbox"
                checked={onlySpecial}
                onChange={(e) => setOnlySpecial(e.target.checked)}
                className="h-4 w-4 accent-brand"
              />
            </label>
          </div>
        </aside>

        {/* Main Products Grid */}
        <div className="lg:col-span-9">
          {/* Toolbar: Count + Sort */}
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line-light bg-white px-4 py-3">
            <span className="text-xs font-medium text-ink-body">
              نمایش <strong className="text-ink-heading">{products.length.toLocaleString('fa-IR')}</strong> محصول
            </span>

            <div className="flex items-center gap-2 text-xs">
              <span className="text-ink-muted">مرتب‌سازی:</span>
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                className="rounded-md border border-line bg-surface px-3 py-1.5 font-semibold text-ink-heading focus:border-brand focus:outline-none"
              >
                <option value="newest">جدیدترین</option>
                <option value="popular">محبوبیت</option>
                <option value="rating">بیشترین امتیاز</option>
                <option value="price_asc">ارزان‌ترین</option>
                <option value="price_desc">گران‌ترین</option>
              </select>
            </div>
          </div>

          {products.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-line bg-surface p-12 text-center">
              <p className="text-sm font-bold text-ink-heading">محصولی با این فیلترها یافت نشد.</p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-4 rounded-pill bg-brand px-5 py-2 text-xs font-bold text-white hover:bg-brand-hover"
              >
                مشاهده همه محصولات
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
