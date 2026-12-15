'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { ChadorComparisonModal } from './ChadorComparisonModal';
import { useSiteConfig } from '@/context/SiteConfigContext';
import {
  FALLBACK_CATEGORIES,
  StoreCategory,
  StoreProduct,
  formatToman,
} from '@/lib/catalog';
import { ProductCard } from './ProductCard';
import { fetchLiveProducts } from '@/lib/api';

const LENGTH_OPTIONS = ['150', '155', '160', '165', '170', '175'];
const DIMENSION_OPTIONS = [
  { slug: '120', label: '۱۲۰' },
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
  const [catalogProducts, setCatalogProducts] = useState<StoreProduct[]>(initialProducts);
  const [selectedLength, setSelectedLength] = useState<string>(initialLength);
  const [selectedDimension, setSelectedDimension] = useState<string>('');
  const [maxPrice, setMaxPrice] = useState<number>(20000000);
  const [sort, setSort] = useState<string>('newest');
  const [onlySpecial, setOnlySpecial] = useState<boolean>(initialSpecialOffer);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [comparisonOpen, setComparisonOpen] = useState(false);
  const { ux } = useSiteConfig();
  const [productsPerPage, setProductsPerPage] = useState(9);
  const [currentPage, setCurrentPage] = useState(1);

  const [color,setColor] = useState('');
  const [fabric,setFabric] = useState('');
  const [available,setAvailable] = useState(false);
  const colors = (product: StoreProduct) => product.variants.flatMap(variant => variant.attributes
    .filter(attr => attr.displayType === 'COLOR_SWATCH' || /color|رنگ/i.test(attr.attributeName + attr.attributeSlug)).map(attr => attr.label));
  const fabrics = (product: StoreProduct) => [
    ...(product.specs || []).filter(spec => /جنس|پارچه/.test(spec.label)).map(spec => spec.value),
    ...product.variants.flatMap(variant => variant.attributes.filter(attr => /جنس|پارچه|fabric|material/i.test(attr.attributeName + attr.attributeSlug)).map(attr => attr.label)),
  ];
  const activeFilterCount = Number(!!color) + Number(!!fabric) + Number(available) +
    Number(Boolean(selectedLength)) +
    Number(Boolean(selectedDimension)) +
    Number(Boolean(onlySpecial)) +
    Number(maxPrice < 20000000);

  useEffect(() => {
    const updateProductsPerPage = () => {
      const columns = window.innerWidth >= 1280 ? 3 : window.innerWidth >= 640 ? 2 : 1;
      setProductsPerPage(columns * 3);
    };

    updateProductsPerPage();
    window.addEventListener('resize', updateProductsPerPage);
    return () => window.removeEventListener('resize', updateProductsPerPage);
  }, []);

  useEffect(() => {
    setCurrentPage(1);
  }, [category?.slug, initialSearch, selectedLength, selectedDimension, maxPrice, onlySpecial, sort]);

  useEffect(() => {
    setCurrentPage(1);
  }, [productsPerPage]);

  useEffect(() => {
    let cancelled = false;
    const timeout = window.setTimeout(async () => {
      const filtered = await fetchLiveProducts({
        category: category?.slug,
        search: initialSearch,
        specialOffer: onlySpecial,
        length: selectedLength,
        dimension: selectedDimension,
        maxPrice,
        sort,
        limit: 48,
      });
      if (!cancelled) setCatalogProducts(filtered);
    }, 120);

    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
    };
  }, [category?.slug, initialSearch, selectedLength, selectedDimension, maxPrice, onlySpecial, sort]);

  const products = useMemo(() => {
    let list = [...catalogProducts];
    if (category?.slug) {
      list = list.filter((p) => (p.categorySlugs ?? [p.categorySlug]).includes(category.slug));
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
    if (sort === 'popular') list.sort((a, b) => b.ratingCount - a.ratingCount);
    if (sort === 'rating') list.sort((a, b) => b.ratingAvg - a.ratingAvg);

    return list.filter(product => (!available || product.totalStock > 0)
      && (!color || colors(product).includes(color))
      && (!fabric || fabrics(product).includes(fabric)));
  }, [available, color, fabric, catalogProducts, category?.slug, initialSearch, selectedLength, selectedDimension, maxPrice, onlySpecial, sort]);
  const totalPages = Math.ceil(products.length / productsPerPage);
  const visibleProducts = products.slice(
    (currentPage - 1) * productsPerPage,
    currentPage * productsPerPage,
  );

  const resetFilters = () => {
    setColor('');
    setFabric('');
    setAvailable(false);
    setCurrentPage(1);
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
          {category ? (category.seoH1?.trim() || category.name) : initialSearch ? `نتایج جستجو برای «${initialSearch}»` : 'فروشگاه حجاب‌سرای چارقد'}
        </h1>
        {category?.badgeText && (
          <p className="mt-1 text-xs font-medium text-brand">{category.badgeText}</p>
        )}

        <div className="mt-4 flex flex-wrap items-center gap-2">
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
          {ux.showModelComparison && (
            <button
              type="button"
              onClick={() => setComparisonOpen(true)}
              className="cursor-pointer rounded-pill border border-brand/30 bg-pink-50 px-4 py-1.5 text-xs font-bold text-brand transition hover:bg-brand hover:text-white"
            >
              مقایسه مدل‌های چادر و عبا
            </button>
          )}
        </div>
      </div>

      <ChadorComparisonModal open={comparisonOpen} onClose={() => setComparisonOpen(false)} />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Product filters (Desktop Sidebar + Mobile Bottom Sheet) */}
        {filtersOpen && (
          <div
            className="fixed inset-0 z-40 bg-black/50 backdrop-blur-xs lg:hidden"
            onClick={() => setFiltersOpen(false)}
          />
        )}
        <aside
          className={`${
            filtersOpen
              ? 'fixed inset-x-0 bottom-0 z-50 max-h-[85vh] overflow-y-auto rounded-t-3xl bg-white p-4 shadow-2xl lg:static lg:z-auto lg:max-h-none lg:overflow-visible lg:rounded-none lg:bg-transparent lg:p-0 lg:shadow-none'
              : 'hidden'
          } space-y-5 lg:block lg:col-span-3`}
        >
          <div className="mb-2 flex items-center justify-between lg:hidden">
            <span className="text-sm font-black text-ink-heading">فیلتر محصولات</span>
            <button
              type="button"
              onClick={() => setFiltersOpen(false)}
              aria-label="بستن فیلترها"
              className="rounded-full p-1.5 text-stone-500 hover:bg-stone-100"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="rounded-2xl border border-line-light bg-white p-4 shadow-[0_8px_28px_rgba(30,24,24,0.035)] sm:p-5">
            <div className="mb-5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand/8 text-brand">
                  <SlidersHorizontal className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="text-sm font-extrabold text-ink-heading">فیلتر محصولات</h2>
                  <p className="mt-0.5 text-[10px] text-ink-muted">نتیجه دلخواهت را پیدا کن</p>
                </div>
              </div>
              <button
                type="button"
                onClick={resetFilters}
                disabled={activeFilterCount === 0}
                className="flex shrink-0 items-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-medium text-ink-muted transition hover:bg-surface hover:text-brand disabled:cursor-default disabled:opacity-40"
              >
                <RotateCcw className="h-3 w-3" />
                <span>پاک‌کردن</span>
              </button>
            </div>

            <div className="space-y-3 text-sm">
              <label className="flex items-center gap-2"><input className="accent-brand" type="checkbox" checked={available} onChange={event=>{setAvailable(event.target.checked);setCurrentPage(1);}}/>فقط کالاهای موجود</label>
              {([['رنگ',color,setColor,colors],['جنس',fabric,setFabric,fabrics]] as const).map(([label,value,change,values]) =>
                <label key={label} className="block">{label}
                  <select className="mt-1 w-full rounded-xl border border-line-light bg-white p-2" value={value} onChange={event=>{change(event.target.value);setCurrentPage(1);}}>
                    <option value="">همه</option>
                    {[...new Set(catalogProducts.flatMap(values))].map(option=><option key={option}>{option}</option>)}
                  </select>
                </label>)}
            </div>
            <section className="border-t border-line-light pt-4">
              <div className="mb-2 flex items-center justify-between">
                <h3 className="text-xs font-bold text-ink-heading">بازه قیمت</h3>
                <span className="text-[10px] text-ink-muted">تومان</span>
              </div>
              <input
                type="range"
                min={1000000}
                max={20000000}
                step={500000}
                value={maxPrice}
                onChange={(e) => setMaxPrice(Number(e.target.value))}
                aria-label="حداکثر قیمت محصولات"
                className="h-1.5 w-full cursor-pointer accent-brand"
              />
              <div className="mt-2 flex items-center justify-between text-[11px]">
                <span className="text-ink-muted">تا سقف</span>
                <span className="font-extrabold tabular-nums text-brand">{formatToman(maxPrice)}</span>
              </div>
            </section>

            <section className="mt-5 border-t border-line-light pt-4">
              <div className="mb-2.5 flex items-center justify-between">
                <h3 className="text-xs font-bold text-ink-heading">قد چادر</h3>
                <span className="text-[10px] text-ink-muted">سانتی‌متر</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {LENGTH_OPTIONS.map((len) => {
                  const active = selectedLength === len;
                  return (
                    <button
                      key={len}
                      type="button"
                      onClick={() => setSelectedLength(active ? '' : len)}
                      aria-pressed={active}
                      className={`flex h-10 items-center justify-center rounded-xl border text-xs font-bold tabular-nums transition ${
                        active
                          ? 'border-brand bg-brand text-white shadow-sm shadow-brand/20'
                          : 'border-line-light bg-white text-ink-title hover:border-brand/40 hover:bg-brand/5'
                      }`}
                    >
                      {Number(len).toLocaleString('fa-IR')}
                    </button>
                  );
                })}
              </div>
            </section>

            <section className="mt-5 border-t border-line-light pt-4">
              <div className="mb-2.5 flex items-center justify-between">
                <h3 className="text-xs font-bold text-ink-heading">قواره</h3>
                <span className="text-[10px] text-ink-muted">سانتی‌متر</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {DIMENSION_OPTIONS.map((dim) => {
                  const active = selectedDimension === dim.slug;
                  return (
                    <button
                      key={dim.slug}
                      type="button"
                      onClick={() => setSelectedDimension(active ? '' : dim.slug)}
                      aria-pressed={active}
                      className={`flex h-10 items-center justify-center rounded-xl border text-xs font-bold transition ${
                        active
                          ? 'border-brand bg-brand text-white shadow-sm shadow-brand/20'
                          : 'border-line-light bg-white text-ink-title hover:border-brand/40 hover:bg-brand/5'
                      }`}
                    >
                      {dim.label}
                    </button>
                  );
                })}
              </div>
            </section>

            <label className="mt-5 flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-line-light bg-surface/70 p-3 text-xs font-semibold text-ink-heading transition hover:border-brand/25">
              <span>فقط پیشنهادهای ویژه</span>
              <input
                type="checkbox"
                checked={onlySpecial}
                onChange={(e) => setOnlySpecial(e.target.checked)}
                className="h-4 w-4 shrink-0 cursor-pointer rounded accent-brand"
              />
            </label>

            {/* Mobile Bottom Sheet Apply CTA */}
            <div className="sticky bottom-0 mt-5 border-t border-line-light bg-white pt-3 lg:hidden">
              <button
                type="button"
                onClick={() => setFiltersOpen(false)}
                className="w-full cursor-pointer rounded-xl bg-brand py-3 text-xs font-bold text-white shadow-sm"
              >
                نمایش {products.length.toLocaleString('fa-IR')} محصول
              </button>
            </div>
          </div>
        </aside>

        {/* Main Products Grid */}
        <div className="lg:col-span-9">
          {/* Toolbar: Count + Sort */}
          <div className="mb-5 overflow-hidden rounded-2xl border border-line-light bg-white shadow-[0_6px_24px_rgba(30,24,24,0.04)]">
            <div dir="rtl" className="flex min-h-14 flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-2.5">
              <div className="flex min-w-0 items-center gap-3">
                <span className="text-xs font-semibold text-ink-muted">مرتب‌سازی:</span>
                <div
                  className="flex max-w-full items-center gap-1 overflow-x-auto"
                  role="group"
                  aria-label="مرتب‌سازی محصولات"
                >
                  {[
                    { value: 'newest', label: 'جدیدترین' },
                    { value: 'popular', label: 'محبوبیت' },
                    { value: 'rating', label: 'بیشترین امتیاز' },
                    { value: 'price_asc', label: 'ارزان‌ترین' },
                    { value: 'price_desc', label: 'گران‌ترین' },
                  ].map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => setSort(option.value)}
                      aria-pressed={sort === option.value}
                      className={`whitespace-nowrap rounded-lg px-2.5 py-2 text-xs font-bold transition ${
                        sort === option.value
                          ? 'bg-brand/10 text-brand'
                          : 'text-ink-muted hover:bg-surface hover:text-ink-heading'
                      }`}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setFiltersOpen((open) => !open)}
                  className="relative flex h-9 items-center gap-2 rounded-lg border border-line-light bg-surface px-3 text-xs font-bold text-ink-heading transition hover:border-brand/40 lg:hidden"
                >
                  <SlidersHorizontal className="h-4 w-4 text-brand" />
                  فیلترها
                  {activeFilterCount > 0 && (
                    <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-brand px-1 text-[10px] text-white">
                      {activeFilterCount.toLocaleString('fa-IR')}
                    </span>
                  )}
                </button>
                <span className="whitespace-nowrap text-xs text-ink-muted">
                  <strong className="text-sm font-black text-ink-heading">
                    {products.length.toLocaleString('fa-IR')}
                  </strong>{' '}
                  محصول
                </span>
              </div>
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
              {visibleProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}

          {totalPages > 1 && (
            <nav
              aria-label="صفحه‌بندی محصولات"
              dir="rtl"
              className="mt-7 flex flex-wrap items-center justify-center gap-2"
            >
              <button
                type="button"
                onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
                disabled={currentPage === 1}
                className="inline-flex h-10 items-center gap-1 rounded-xl border border-line-light bg-white px-3 text-xs font-bold text-ink-heading transition hover:border-brand/40 hover:text-brand disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronRight className="h-4 w-4" />
                قبلی
              </button>
              {Array.from({ length: totalPages }, (_, index) => index + 1).map((page) => (
                <button
                  key={page}
                  type="button"
                  onClick={() => setCurrentPage(page)}
                  aria-label={`صفحه ${page.toLocaleString('fa-IR')}`}
                  aria-current={currentPage === page ? 'page' : undefined}
                  className={`h-10 min-w-10 rounded-xl border px-3 text-xs font-bold transition ${
                    currentPage === page
                      ? 'border-brand bg-brand text-white'
                      : 'border-line-light bg-white text-ink-heading hover:border-brand/40 hover:text-brand'
                  }`}
                >
                  {page.toLocaleString('fa-IR')}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setCurrentPage((page) => Math.min(totalPages, page + 1))}
                disabled={currentPage === totalPages}
                className="inline-flex h-10 items-center gap-1 rounded-xl border border-line-light bg-white px-3 text-xs font-bold text-ink-heading transition hover:border-brand/40 hover:text-brand disabled:cursor-not-allowed disabled:opacity-40"
              >
                بعدی
                <ChevronLeft className="h-4 w-4" />
              </button>
            </nav>
          )}
        </div>
      </div>
    </div>
  );
}
