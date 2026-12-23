'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ChevronDown,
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
import { fetchCatalogProducts, fetchLiveProducts } from '@/lib/api';
import { CustomSelect } from '@/components/admin/CustomSelect';

interface DynamicFilterOption {
  slug: string;
  label: string;
  hexColor?: string | null;
  count: number;
}

interface DynamicFilterGroup {
  slug: string;
  name: string;
  displayType: string;
  options: DynamicFilterOption[];
}

export function ShopCatalogView({
  category,
  initialProducts,
  initialSearch = '',
  initialSpecialOffer = false,
  initialLength = '',
}: {
  category?: StoreCategory;
  initialProducts: StoreProduct[] | null;
  initialSearch?: string;
  initialSpecialOffer?: boolean;
  initialLength?: string;
}) {
  const [catalogProducts, setCatalogProducts] = useState<StoreProduct[]>(initialProducts ?? []);
  const [productStatus, setProductStatus] = useState<'loading' | 'error' | 'ready'>(initialProducts === null ? 'loading' : 'ready');
  const [retry, setRetry] = useState(0);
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

  const [selectedAttrs, setSelectedAttrs] = useState<Record<string, string>>(() => {
    const init: Record<string, string> = {};
    if (initialLength) init['length-type'] = initialLength;
    return init;
  });
  const [available, setAvailable] = useState(false);
  const [collapsedAttrGroups, setCollapsedAttrGroups] = useState<Record<string, boolean>>({});
  const [expandedAttrGroups, setExpandedAttrGroups] = useState<Record<string, boolean>>({});
  const [showLongAttrGroups, setShowLongAttrGroups] = useState<Record<string, boolean>>({});

  // Scoped products for computing available filters on the current page (/shop or /[category])
  const scopedProducts = useMemo(() => {
    let list = catalogProducts;
    if (category?.slug) {
      list = list.filter((p) => (p.categorySlugs ?? [p.categorySlug]).includes(category.slug));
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
    return list;
  }, [catalogProducts, category?.slug, initialSearch]);

  // Build dynamic filter groups strictly from attributes/specs that have >= 1 product in scope
  const dynamicFilters = useMemo<DynamicFilterGroup[]>(() => {
    const map = new Map<
      string,
      {
        name: string;
        displayType: string;
        values: Map<string, { label: string; hexColor?: string | null; productIds: Set<string> }>;
      }
    >();

    const addValue = (
      attrSlug: string,
      attrName: string,
      displayType: string,
      valSlug: string,
      valLabel: string,
      productId: string,
      hexColor?: string | null,
    ) => {
      if (!attrSlug || !valSlug || !valLabel) return;
      let group = map.get(attrSlug);
      if (!group) {
        group = { name: attrName, displayType, values: new Map() };
        map.set(attrSlug, group);
      }
      let val = group.values.get(valSlug);
      if (!val) {
        val = { label: valLabel, hexColor: hexColor ?? null, productIds: new Set() };
        group.values.set(valSlug, val);
      }
      val.productIds.add(productId);
    };

    for (const p of scopedProducts) {
      for (const v of p.variants) {
        for (const a of v.attributes) {
          addValue(
            a.attributeSlug,
            a.attributeName,
            a.displayType,
            a.slug,
            a.label,
            p.id,
            a.hexColor,
          );
        }
      }
      for (const spec of p.specs || []) {
        if (spec.label && spec.value && /جنس|پارچه/.test(spec.label)) {
          addValue('material', 'جنس / پارچه', 'TEXT', spec.value.trim(), spec.value.trim(), p.id);
        }
      }
    }

    return [...map.entries()]
      .map(([slug, group]) => ({
        slug,
        name: group.name,
        displayType: group.displayType,
        options: [...group.values.entries()]
          .map(([valSlug, info]) => ({
            slug: valSlug,
            label: info.label,
            hexColor: info.hexColor,
            count: info.productIds.size,
          }))
          .filter((opt) => opt.count > 0)
          .sort((a, b) => a.label.localeCompare(b.label, 'fa', { numeric: true })),
      }))
      .filter((g) => g.options.length > 0);
  }, [scopedProducts]);

  const setAttrFilter = (attrSlug: string, valueSlug: string) => {
    setSelectedAttrs((prev) => {
      const next = { ...prev };
      if (!valueSlug || next[attrSlug] === valueSlug) {
        delete next[attrSlug];
      } else {
        next[attrSlug] = valueSlug;
      }
      return next;
    });
    setCurrentPage(1);
  };

  const activeFilterCount =
    Object.keys(selectedAttrs).length +
    Number(available) +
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
      const query = {
        category: category?.slug,
        search: initialSearch,
        specialOffer: onlySpecial,
        length: selectedLength,
        dimension: selectedDimension,
        maxPrice,
        sort,
        limit: 48,
      };
      const filtered = category
        ? await fetchCatalogProducts(query, AbortSignal.timeout?.(12000))
        : await fetchLiveProducts(query);
      if (cancelled) return;
      if (filtered === null) {
        setProductStatus('error');
        return;
      }
      setProductStatus('ready');
      setCatalogProducts(filtered);
    }, 120);

    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
    };
  }, [category?.slug, initialSearch, selectedLength, selectedDimension, maxPrice, onlySpecial, sort, retry]);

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
    const activeEntries = Object.entries(selectedAttrs).filter(([, v]) => Boolean(v));
    if (activeEntries.length > 0) {
      list = list.filter((p) =>
        activeEntries.every(([attrSlug, valSlug]) => {
          const inVariants = p.variants.some((v) =>
            v.attributes.some((a) => a.attributeSlug === attrSlug && a.slug === valSlug),
          );
          if (inVariants) return true;
          if (attrSlug === 'material') {
            return (p.specs || []).some(
              (s) => /جنس|پارچه/.test(s.label) && s.value.trim() === valSlug,
            );
          }
          return false;
        }),
      );
    }
    list = list.filter((p) => p.basePrice <= maxPrice);

    if (sort === 'price_asc') list.sort((a, b) => a.basePrice - b.basePrice);
    if (sort === 'price_desc') list.sort((a, b) => b.basePrice - a.basePrice);
    if (sort === 'popular') list.sort((a, b) => b.ratingCount - a.ratingCount);
    if (sort === 'rating') list.sort((a, b) => b.ratingAvg - a.ratingAvg);

    return list.filter((product) => !available || product.totalStock > 0);
  }, [available, selectedAttrs, catalogProducts, category?.slug, initialSearch, maxPrice, onlySpecial, sort]);
  const emptyCategory = category && catalogProducts.length === 0 && !initialSearch && !onlySpecial
    && !selectedLength && !selectedDimension && maxPrice === 20000000;
  const totalPages = Math.ceil(products.length / productsPerPage);
  const visibleProducts = products.slice(
    (currentPage - 1) * productsPerPage,
    currentPage * productsPerPage,
  );

  const resetFilters = () => {
    setSelectedAttrs({});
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
          {(category ? category.children ?? [] : FALLBACK_CATEGORIES.slice(0, 7)).map(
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

            <div className="mb-4 space-y-3 text-sm">
              <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-line-light bg-surface/70 p-3 text-xs font-semibold text-ink-heading transition hover:border-brand/25">
                <span>فقط کالاهای موجود</span>
                <input
                  className="h-4 w-4 shrink-0 cursor-pointer accent-brand"
                  type="checkbox"
                  checked={available}
                  onChange={(event) => {
                    setAvailable(event.target.checked);
                    setCurrentPage(1);
                  }}
                />
              </label>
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

            {/* Dynamic Active Attribute Filters (scoped to current /shop or /[category] products) */}
            {dynamicFilters.map((group) => {
              const activeValue = selectedAttrs[group.slug] ?? '';
              const isColor =
                group.displayType === 'COLOR_SWATCH' || /color|رنگ/i.test(group.name + group.slug);
              const isCollapsed = !!collapsedAttrGroups[group.slug];
              const isExpanded = !!expandedAttrGroups[group.slug];
              const showLong = !!showLongAttrGroups[group.slug];

              const toAsciiNum = (s: string) =>
                Number(
                  s
                    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 1776))
                    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 1632))
                    .replace(/[^\d.]/g, ''),
                );
              const allNumeric =
                group.options.length > 1 &&
                group.options.every((opt) => /\d/.test(opt.label) && !Number.isNaN(toAsciiNum(opt.label)) && opt.label.trim().length <= 10);
              const sortedOptions = [...group.options].sort((a, b) =>
                allNumeric ? toAsciiNum(a.label) - toAsciiNum(b.label) : b.count - a.count,
              );
              const primaryOptions = sortedOptions.filter(
                (opt) => isColor || opt.label.trim().length <= 42 || opt.slug === activeValue,
              );
              const descriptiveOptions = sortedOptions.filter(
                (opt) => !isColor && opt.label.trim().length > 42 && opt.slug !== activeValue,
              );
              const visibleOptions =
                isExpanded || primaryOptions.length <= 7 ? primaryOptions : primaryOptions.slice(0, 6);
              const hiddenCount = Math.max(0, primaryOptions.length - visibleOptions.length);

              const shortChipOptions = visibleOptions.filter(
                (opt) => isColor || opt.label.trim().length <= 22,
              );
              const longRowOptions = visibleOptions.filter(
                (opt) => !isColor && opt.label.trim().length > 22,
              );

              return (
                <section key={group.slug} className="mt-4 border-t border-line-light pt-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setCollapsedAttrGroups((prev) => ({
                          ...prev,
                          [group.slug]: !prev[group.slug],
                        }))
                      }
                      aria-expanded={!isCollapsed}
                      className="flex flex-1 cursor-pointer items-center justify-between py-0.5 text-right text-xs font-bold text-ink-heading transition hover:text-brand"
                    >
                      <span className="flex items-center gap-1.5">
                        <span>{group.name}</span>
                        {activeValue && (
                          <span className="h-1.5 w-1.5 rounded-full bg-brand" aria-hidden="true" />
                        )}
                      </span>
                      <ChevronDown
                        className={`h-3.5 w-3.5 shrink-0 text-stone-400 transition-transform duration-200 ${
                          isCollapsed ? 'rotate-90' : ''
                        }`}
                      />
                    </button>
                    {activeValue && (
                      <button
                        type="button"
                        onClick={() => setAttrFilter(group.slug, '')}
                        className="shrink-0 cursor-pointer text-[10px] font-bold text-brand hover:underline"
                      >
                        حذف
                      </button>
                    )}
                  </div>

                  <div
                    className={`grid transition-all duration-300 ease-out ${
                      isCollapsed ? 'grid-rows-[0fr] opacity-0' : 'grid-rows-[1fr] opacity-100'
                    }`}
                  >
                    <div className="overflow-hidden">
                      <div className="mt-2.5 space-y-2 pb-0.5">
                        {shortChipOptions.length > 0 && (
                          <div className={allNumeric ? 'grid grid-cols-3 gap-1.5' : 'flex flex-wrap gap-1.5'}>
                            {shortChipOptions.map((opt) => {
                              const active = activeValue === opt.slug;
                              return (
                                <button
                                  key={opt.slug}
                                  type="button"
                                  onClick={() => setAttrFilter(group.slug, opt.slug)}
                                  aria-pressed={active}
                                  className={`cursor-pointer items-center rounded-xl border px-2.5 py-1.5 text-[11px] font-bold transition ${
                                    allNumeric ? 'flex w-full justify-between gap-1' : 'inline-flex gap-1.5'
                                  } ${
                                    active
                                      ? 'border-brand bg-brand text-white shadow-xs shadow-brand/20'
                                      : 'border-line-light bg-white text-ink-title hover:border-brand/40 hover:bg-brand/5'
                                  }`}
                                >
                                  <span className="inline-flex items-center gap-1.5">
                                    {isColor && opt.hexColor && (
                                      <span
                                        className="h-3 w-3 shrink-0 rounded-full border border-black/15"
                                        style={{ backgroundColor: opt.hexColor }}
                                      />
                                    )}
                                    <span>{opt.label}</span>
                                  </span>
                                  <span
                                    className={`rounded-md px-1.5 py-0.5 text-[10px] tabular-nums ${
                                      active ? 'bg-white/20 text-white' : 'bg-stone-100 text-stone-500'
                                    }`}
                                  >
                                    {opt.count.toLocaleString('fa-IR')}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        )}

                        {longRowOptions.length > 0 && (
                          <div className="space-y-1">
                            {longRowOptions.map((opt) => {
                              const active = activeValue === opt.slug;
                              return (
                                <button
                                  key={opt.slug}
                                  type="button"
                                  onClick={() => setAttrFilter(group.slug, opt.slug)}
                                  aria-pressed={active}
                                  title={opt.label}
                                  className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl border px-2.5 py-2 text-right text-[11px] leading-5 font-semibold transition ${
                                    active
                                      ? 'border-brand bg-brand text-white shadow-xs shadow-brand/20'
                                      : 'border-line-light bg-white text-ink-title hover:border-brand/40 hover:bg-brand/5'
                                  }`}
                                >
                                  <span className="line-clamp-2 flex-1">{opt.label}</span>
                                  <span
                                    className={`shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                                      active ? 'bg-white/20 text-white' : 'bg-stone-100 text-stone-500'
                                    }`}
                                  >
                                    {opt.count.toLocaleString('fa-IR')}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        )}

                        {primaryOptions.length > 7 && (
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedAttrGroups((prev) => ({
                                ...prev,
                                [group.slug]: !prev[group.slug],
                              }))
                            }
                            className="cursor-pointer text-[11px] font-bold text-brand hover:underline"
                          >
                            {isExpanded
                              ? 'نمایش کمتر'
                              : `نمایش همه (${hiddenCount.toLocaleString('fa-IR')} مورد دیگر)`}
                          </button>
                        )}

                        {descriptiveOptions.length > 0 && (
                          <div className="pt-1">
                            <button
                              type="button"
                              onClick={() =>
                                setShowLongAttrGroups((prev) => ({
                                  ...prev,
                                  [group.slug]: !prev[group.slug],
                                }))
                              }
                              className="cursor-pointer text-[10px] font-semibold text-stone-400 transition hover:text-stone-600"
                            >
                              {showLong
                                ? 'مخفی کردن توضیحات طولانی'
                                : `موارد بیشتر (${descriptiveOptions.length.toLocaleString('fa-IR')})`}
                            </button>
                            <div
                              className={`grid transition-all duration-300 ease-out ${
                                showLong ? 'mt-1.5 grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                              }`}
                            >
                              <div className="overflow-hidden">
                                <div className="space-y-1 pb-0.5">
                                  {descriptiveOptions.map((opt) => {
                                    const active = activeValue === opt.slug;
                                    return (
                                      <button
                                        key={opt.slug}
                                        type="button"
                                        onClick={() => setAttrFilter(group.slug, opt.slug)}
                                        aria-pressed={active}
                                        title={opt.label}
                                        className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl border px-2.5 py-2 text-right text-[11px] leading-5 font-medium transition ${
                                          active
                                            ? 'border-brand bg-brand text-white'
                                            : 'border-stone-200/80 bg-stone-50/70 text-stone-600 hover:border-brand/40 hover:bg-brand/5'
                                        }`}
                                      >
                                        <span className="line-clamp-2 flex-1">{opt.label}</span>
                                        <span
                                          className={`shrink-0 rounded-md px-1.5 py-0.5 text-[10px] tabular-nums ${
                                            active ? 'bg-white/20 text-white' : 'bg-white text-stone-500'
                                          }`}
                                        >
                                          {opt.count.toLocaleString('fa-IR')}
                                        </span>
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </section>
              );
            })}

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

          {products.length === 0 && productStatus !== 'ready' ? (
            <div role="status" className="rounded-2xl bg-surface p-10 text-center text-sm">
              {productStatus === 'loading' ? 'در حال دریافت محصولات…' : (
                <>
                  <p>دریافت محصولات انجام نشد.</p>
                  <button type="button" className="mt-4 rounded-full border border-line px-5 py-2 font-bold"
                    onClick={() => { setProductStatus('loading'); setRetry((value) => value + 1); }}>
                    تلاش دوباره
                  </button>
                </>
              )}
            </div>
          ) : emptyCategory ? (
            <div className="rounded-2xl border border-line bg-surface p-10 text-center text-sm">
              <p>در حال حاضر محصولی در این دسته برای نمایش وجود ندارد.</p>
              <Link href="/shop" className="mt-4 inline-block font-bold text-brand">مشاهده همه محصولات فروشگاه</Link>
            </div>
          ) : products.length === 0 ? (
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
