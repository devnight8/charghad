'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Tag as TagIcon,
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
import { fetchCatalogProductsPage } from '@/lib/api';
import {
  SERVER_CATALOG_CHUNK_LIMIT,
  computeServerCatalogPage,
  sliceCatalogVisibleItems,
  type ServerCatalogMeta,
} from '@/lib/catalog-pagination';
import { effectiveProductPrice } from '@/lib/product-pricing';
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

export interface ShopTagHeader {
  name: string;
  slug: string;
  imageUrl?: string | null;
  seoH1?: string | null;
  seoDescription?: string | null;
}

export interface ShopRelatedTag {
  name: string;
  slug: string;
  productCount?: number;
}

export function ShopCatalogView({
  category,
  tag,
  relatedTags = [],
  initialProducts,
  initialSearch = '',
  initialSpecialOffer = false,
  initialLength = '',
}: {
  category?: StoreCategory;
  tag?: ShopTagHeader;
  relatedTags?: ShopRelatedTag[];
  initialProducts: StoreProduct[] | null;
  initialSearch?: string;
  initialSpecialOffer?: boolean;
  initialLength?: string;
}) {
  const [catalogProducts, setCatalogProducts] = useState<StoreProduct[]>(initialProducts ?? []);
  const [serverMeta, setServerMeta] = useState<ServerCatalogMeta | null>(null);
  const [productStatus, setProductStatus] = useState<'loading' | 'error' | 'ready'>(initialProducts === null ? 'loading' : 'ready');
  const [retry, setRetry] = useState(0);
  const [selectedLength, setSelectedLength] = useState<string>(initialLength);
  const [selectedDimension, setSelectedDimension] = useState<string>('');
  const [priceMin, setPriceMin] = useState<number | null>(null);
  const [priceMax, setPriceMax] = useState<number | null>(null);
  const [sort, setSort] = useState<string>('newest');
  const [onlySpecial, setOnlySpecial] = useState<boolean>(initialSpecialOffer);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [comparisonOpen, setComparisonOpen] = useState(false);
  const { ux } = useSiteConfig();
  const [productsPerPage, setProductsPerPage] = useState(12);
  const [currentPage, setCurrentPage] = useState(1);

  const [selectedAttrs, setSelectedAttrs] = useState<Record<string, string>>(() => {
    const init: Record<string, string> = {};
    if (initialLength) init['length-type'] = initialLength;
    return init;
  });
  const [available, setAvailable] = useState(false);
  const [collapsedAttrGroups, setCollapsedAttrGroups] = useState<Record<string, boolean>>({});
  const [expandedAttrGroups, setExpandedAttrGroups] = useState<Record<string, boolean>>({});
  const [attrSearches, setAttrSearches] = useState<Record<string, string>>({});
  const urlHydratedRef = useRef(false);
  const skipNextFilterResetRef = useRef(false);
  const prevFilterKeyRef = useRef<string | null>(null);

  // Hydrate catalog filters, sort, and page from URL query string so back-navigation restores exact view.
  useEffect(() => {
    if (typeof window === 'undefined' || urlHydratedRef.current) return;
    urlHydratedRef.current = true;
    const sp = new URLSearchParams(window.location.search);
    const qSort = sp.get('sort');
    let hydratedFilterChanged = false;
    if (qSort && ['newest', 'price_asc', 'price_desc', 'popular', 'rating'].includes(qSort)) {
      setSort(qSort);
      if (qSort !== 'newest') hydratedFilterChanged = true;
    }
    if (sp.get('available') === '1' || sp.get('available') === 'true') {
      setAvailable(true);
      hydratedFilterChanged = true;
    }
    if (sp.get('special') === '1' || sp.get('specialOffer') === 'true') {
      setOnlySpecial(true);
      hydratedFilterChanged = true;
    }
    const qMin = Number(sp.get('minPrice'));
    if (sp.has('minPrice') && Number.isFinite(qMin) && qMin > 0) {
      setPriceMin(qMin);
      hydratedFilterChanged = true;
    }
    const qMax = Number(sp.get('maxPrice'));
    if (sp.has('maxPrice') && Number.isFinite(qMax) && qMax > 0) {
      setPriceMax(qMax);
      hydratedFilterChanged = true;
    }
    const qDim = sp.get('dimension');
    if (qDim) {
      setSelectedDimension(qDim);
      hydratedFilterChanged = true;
    }
    const attrs: Record<string, string> = {};
    if (initialLength) attrs['length-type'] = initialLength;
    sp.forEach((value, key) => {
      if (key.startsWith('attr_') && value) {
        const slug = key.slice(5);
        attrs[slug] = value;
        if (slug === 'length-type') setSelectedLength(value);
        hydratedFilterChanged = true;
      }
    });
    if (Object.keys(attrs).length > 0) setSelectedAttrs(attrs);
    const qPage = Number(sp.get('page'));
    if (sp.has('page') && Number.isFinite(qPage) && qPage >= 1) {
      setCurrentPage(Math.floor(qPage));
    }
    if (hydratedFilterChanged) {
      skipNextFilterResetRef.current = true;
    }
  }, [initialLength]);

  // Scoped products for computing available filters on the current page (/shop or /[category])
  const scopedProducts = useMemo(() => {
    let list = catalogProducts;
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
  }, [catalogProducts, initialSearch]);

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
        const lbl = (spec.label || '').trim();
        const val = (spec.value || '').trim();
        if (!lbl || !val) continue;
        if (/کشور|مبدأ|مبدا/.test(lbl)) {
          addValue('fabric-origin', 'کشور مبدأ پارچه', 'TEXT', val, val, p.id);
        } else if (/جنس/.test(lbl) || (/پارچه/.test(lbl) && !/کشور|مبدأ|مبدا|ویژگی|شستشو|ایستایی|چروک/.test(lbl))) {
          addValue('material', 'جنس / پارچه', 'TEXT', val, val, p.id);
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
        if (attrSlug === 'length-type') setSelectedLength('');
      } else {
        next[attrSlug] = valueSlug;
        if (attrSlug === 'length-type') setSelectedLength(valueSlug);
      }
      return next;
    });
    setCurrentPage(1);
  };

  // Dynamic price bounds computed from the effective purchasable price of baseline products (T22)
  const priceBounds = useMemo(() => {
    const positivePrices = scopedProducts
      .map((p) => effectiveProductPrice(p))
      .filter((price) => Number.isFinite(price) && price > 0);
    if (positivePrices.length === 0) {
      return {
        min: 0,
        max: 0,
        step: 500_000,
        hasRange: false,
        zeroPriceCount: scopedProducts.length,
      };
    }
    const rawMin = Math.min(...positivePrices);
    const rawMax = Math.max(...positivePrices);
    const span = rawMax - rawMin;
    let step = 500_000;
    if (span <= 2_000_000) step = 100_000;
    else if (span <= 6_000_000) step = 250_000;
    else if (span <= 25_000_000) step = 500_000;
    else step = 1_000_000;

    const min = Math.floor(rawMin / step) * step;
    const max = Math.ceil(rawMax / step) * step;
    const zeroPriceCount = scopedProducts.length - positivePrices.length;

    return {
      min,
      max,
      step,
      hasRange: positivePrices.length >= 2 && max > min,
      zeroPriceCount,
    };
  }, [scopedProducts]);

  const effectiveMinPrice = priceBounds.hasRange
    ? priceMin !== null
      ? Math.max(priceBounds.min, Math.min(priceMin, priceBounds.max))
      : priceBounds.min
    : 0;
  const effectiveMaxPrice = priceBounds.hasRange
    ? priceMax !== null
      ? Math.min(priceBounds.max, Math.max(priceMax, priceBounds.min))
      : priceBounds.max
    : 0;

  const hasPriceFilter = priceMin !== null || priceMax !== null;

  const pricePresets = useMemo(() => {
    if (!priceBounds.hasRange) return [];
    const span = priceBounds.max - priceBounds.min;
    if (span < 1_500_000) return [];
    const roundUnit = span >= 4_000_000 ? 1_000_000 : priceBounds.step;
    const t1 = Math.round((priceBounds.min + span / 3) / roundUnit) * roundUnit;
    const t2 = Math.round((priceBounds.min + (span * 2) / 3) / roundUnit) * roundUnit;
    if (t1 <= priceBounds.min || t2 >= priceBounds.max || t1 >= t2) return [];

    const fmtVal = (val: number) => {
      const m = val / 1_000_000;
      if (m >= 1) {
        return m.toLocaleString('fa-IR', { maximumFractionDigits: Number.isInteger(m) ? 0 : 1 });
      }
      return `${Math.round(val / 1000).toLocaleString('fa-IR')} هزار`;
    };
    const unitFor = (val: number) => (val >= 1_000_000 ? ' میلیون' : '');

    return [
      { id: 'low', label: `تا ${fmtVal(t1)}${unitFor(t1)}`, min: null as number | null, max: t1 as number | null },
      {
        id: 'mid',
        label:
          unitFor(t1) === unitFor(t2)
            ? `${fmtVal(t1)} تا ${fmtVal(t2)}${unitFor(t2)}`
            : `${fmtVal(t1)}${unitFor(t1)} تا ${fmtVal(t2)}${unitFor(t2)}`,
        min: t1 as number | null,
        max: t2 as number | null,
      },
      { id: 'high', label: `بالای ${fmtVal(t2)}${unitFor(t2)}`, min: t2 as number | null, max: null as number | null },
    ];
  }, [priceBounds]);

  const activePriceLabel = !hasPriceFilter
    ? null
    : priceMin !== null && priceMax !== null
      ? `${formatToman(priceMin)} تا ${formatToman(priceMax)} تومان`
      : priceMax !== null
        ? `تا ${formatToman(priceMax)} تومان`
        : `از ${formatToman(priceMin as number)} تومان`;

  const handleMinPriceChange = (raw: number) => {
    if (!priceBounds.hasRange) return;
    const clamped = Math.max(priceBounds.min, Math.min(raw, effectiveMaxPrice - priceBounds.step));
    setPriceMin(clamped <= priceBounds.min ? null : clamped);
  };

  const handleMaxPriceChange = (raw: number) => {
    if (!priceBounds.hasRange) return;
    const clamped = Math.min(priceBounds.max, Math.max(raw, effectiveMinPrice + priceBounds.step));
    setPriceMax(clamped >= priceBounds.max ? null : clamped);
  };

  const priceSpan = Math.max(1, priceBounds.max - priceBounds.min);
  const minThumbPercent = priceBounds.hasRange
    ? Math.max(0, Math.min(100, ((effectiveMinPrice - priceBounds.min) / priceSpan) * 100))
    : 0;
  const maxThumbPercent = priceBounds.hasRange
    ? Math.max(0, Math.min(100, ((effectiveMaxPrice - priceBounds.min) / priceSpan) * 100))
    : 100;

  const activeFilterCount =
    Object.keys(selectedAttrs).length +
    Number(available) +
    Number(Boolean(onlySpecial)) +
    Number(hasPriceFilter);

  useEffect(() => {
    // 12 divides evenly by both 2 columns (mobile/tablet) and 3 columns (desktop) — zero orphan cards.
    const updateProductsPerPage = () => {
      setProductsPerPage(12);
    };

    updateProductsPerPage();
    window.addEventListener('resize', updateProductsPerPage);
    return () => window.removeEventListener('resize', updateProductsPerPage);
  }, []);

  const filterResetKey = useMemo(
    () =>
      JSON.stringify([
        category?.slug ?? '',
        tag?.slug ?? '',
        initialSearch,
        selectedLength,
        selectedDimension,
        priceMin,
        priceMax,
        onlySpecial,
        available,
        sort,
        Object.entries(selectedAttrs).sort(([a], [b]) => a.localeCompare(b)),
      ]),
    [category?.slug, tag?.slug, initialSearch, selectedLength, selectedDimension, priceMin, priceMax, onlySpecial, available, sort, selectedAttrs],
  );

  useEffect(() => {
    if (!urlHydratedRef.current) return;
    if (prevFilterKeyRef.current === null) {
      prevFilterKeyRef.current = filterResetKey;
      return;
    }
    if (prevFilterKeyRef.current !== filterResetKey) {
      prevFilterKeyRef.current = filterResetKey;
      if (skipNextFilterResetRef.current) {
        skipNextFilterResetRef.current = false;
        return;
      }
      setCurrentPage(1);
    }
  }, [filterResetKey]);

  // Keep URL query parameters synchronized with active filters, sort, and pagination without adding history noise.
  useEffect(() => {
    if (typeof window === 'undefined' || !urlHydratedRef.current) return;
    const sp = new URLSearchParams(window.location.search);
    const managedKeys = ['sort', 'page', 'available', 'special', 'minPrice', 'maxPrice', 'dimension'];
    managedKeys.forEach((k) => sp.delete(k));
    Array.from(sp.keys()).forEach((k) => {
      if (k.startsWith('attr_')) sp.delete(k);
    });
    if (sort && sort !== 'newest') sp.set('sort', sort);
    if (currentPage > 1) sp.set('page', String(currentPage));
    if (available) sp.set('available', '1');
    if (onlySpecial && !initialSpecialOffer) sp.set('special', '1');
    if (priceMin !== null && priceMin > 0) sp.set('minPrice', String(priceMin));
    if (priceMax !== null && priceMax > 0) sp.set('maxPrice', String(priceMax));
    if (selectedDimension) sp.set('dimension', selectedDimension);
    Object.entries(selectedAttrs).forEach(([slug, val]) => {
      if (val && !(slug === 'length-type' && val === initialLength)) {
        sp.set(`attr_${slug}`, val);
      }
    });
    const nextSearch = sp.toString();
    const nextUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}${window.location.hash}`;
    const currUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    if (nextUrl !== currUrl) {
      window.history.replaceState(null, '', nextUrl);
    }
  }, [sort, currentPage, available, onlySpecial, initialSpecialOffer, priceMin, priceMax, selectedDimension, selectedAttrs, initialLength]);

  const requestedServerPage = useMemo(
    () => computeServerCatalogPage(currentPage, productsPerPage, SERVER_CATALOG_CHUNK_LIMIT).serverPage,
    [currentPage, productsPerPage],
  );

  useEffect(() => {
    let cancelled = false;
    const timeout = window.setTimeout(async () => {
      const query = {
        category: category?.slug,
        includeDescendants: Boolean(category?.slug),
        tag: tag?.slug,
        search: initialSearch,
        specialOffer: onlySpecial,
        available: available || undefined,
        length: selectedLength,
        dimension: selectedDimension,
        minPrice: priceMin !== null ? priceMin : undefined,
        maxPrice: priceMax !== null ? priceMax : undefined,
        attrs: Object.keys(selectedAttrs).length > 0 ? selectedAttrs : undefined,
        sort,
        page: requestedServerPage,
        limit: SERVER_CATALOG_CHUNK_LIMIT,
      };
      const pageRes = await fetchCatalogProductsPage(query, AbortSignal.timeout?.(12000));
      if (cancelled) return;
      if (pageRes === null) {
        setProductStatus('error');
        return;
      }
      setProductStatus('ready');
      setCatalogProducts(pageRes.items);
      setServerMeta(pageRes.meta);
    }, 120);

    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
    };
  }, [category?.slug, tag?.slug, initialSearch, selectedLength, selectedDimension, onlySpecial, available, priceMin, priceMax, selectedAttrs, sort, requestedServerPage, retry]);

  const isServerChunkPaged = Boolean(
    serverMeta && serverMeta.total > catalogProducts.length && serverMeta.limit >= productsPerPage,
  );

  const products = useMemo(() => {
    // When catalog exceeds 1 server chunk (>96 matching items), preserve server-side sort & filter order.
    if (isServerChunkPaged) {
      return catalogProducts;
    }
    let list = [...catalogProducts];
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
          if (attrSlug === 'fabric-origin') {
            return (p.specs || []).some(
              (s) => /کشور|مبدأ|مبدا/.test(s.label || '') && (s.value || '').trim() === valSlug,
            );
          }
          if (attrSlug === 'material') {
            return (p.specs || []).some((s) => {
              const lbl = (s.label || '').trim();
              const isMat =
                /جنس/.test(lbl) ||
                (/پارچه/.test(lbl) && !/کشور|مبدأ|مبدا|ویژگی|شستشو|ایستایی|چروک/.test(lbl));
              return isMat && (s.value || '').trim() === valSlug;
            });
          }
          return false;
        }),
      );
    }
    if (hasPriceFilter) {
      list = list.filter((p) => {
        const price = effectiveProductPrice(p);
        if (price <= 0) return false;
        if (priceMin !== null && price < priceMin) return false;
        if (priceMax !== null && price > priceMax) return false;
        return true;
      });
    }

    if (sort === 'price_asc') {
      list.sort((a, b) => {
        const pa = effectiveProductPrice(a);
        const pb = effectiveProductPrice(b);
        return (pa > 0 ? pa : Number.POSITIVE_INFINITY) - (pb > 0 ? pb : Number.POSITIVE_INFINITY);
      });
    }
    if (sort === 'price_desc') list.sort((a, b) => effectiveProductPrice(b) - effectiveProductPrice(a));
    if (sort === 'popular') {
      list.sort(
        (a, b) =>
          (b.soldCount ?? 0) - (a.soldCount ?? 0) ||
          b.ratingCount - a.ratingCount,
      );
    }
    if (sort === 'rating') list.sort((a, b) => b.ratingAvg - a.ratingAvg);

    return list.filter((product) => !available || product.totalStock > 0);
  }, [isServerChunkPaged, available, selectedAttrs, catalogProducts, initialSearch, hasPriceFilter, priceMin, priceMax, onlySpecial, sort]);
  const emptyCategory = (category || tag) && catalogProducts.length === 0 && (!serverMeta || serverMeta.total === 0) && !initialSearch && !onlySpecial
    && !selectedLength && !selectedDimension && !hasPriceFilter;
  const {
    totalItems: totalCatalogCount,
    totalPages,
    safeCurrentPage,
    visibleItems: visibleProducts,
  } = sliceCatalogVisibleItems(products, currentPage, productsPerPage, isServerChunkPaged ? serverMeta : null, SERVER_CATALOG_CHUNK_LIMIT);
  const paginationTokens = useMemo<Array<number | 'ellipsis'>>(() => {
    if (totalPages <= 9) {
      return Array.from({ length: totalPages }, (_, index) => index + 1);
    }
    const pages = new Set<number>([1, totalPages]);
    for (let p = safeCurrentPage - 2; p <= safeCurrentPage + 2; p++) {
      if (p >= 1 && p <= totalPages) pages.add(p);
    }
    const sorted = Array.from(pages).sort((a, b) => a - b);
    const out: Array<number | 'ellipsis'> = [];
    sorted.forEach((p, idx) => {
      if (idx > 0 && p - sorted[idx - 1] > 1) out.push('ellipsis');
      out.push(p);
    });
    return out;
  }, [totalPages, safeCurrentPage]);

  const resetFilters = () => {
    setSelectedAttrs({});
    setAvailable(false);
    setCurrentPage(1);
    setSelectedLength('');
    setSelectedDimension('');
    setPriceMin(null);
    setPriceMax(null);
    setOnlySpecial(false);
    setSort('newest');
    setAttrSearches({});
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
        {!category && tag && (
          <>
            <span>/</span>
            <span className="font-semibold text-ink-heading">{tag.name}</span>
          </>
        )}
      </nav>

      {/* Page Header & Subcategories / Related Tags Strip */}
      <div className="mb-5 rounded-2xl bg-surface p-4 sm:mb-6 sm:p-6">
        <div className="flex items-center justify-between gap-2.5">
          <div className="flex min-w-0 items-center gap-3">
            {tag && (
              tag.imageUrl ? (
                <img
                  src={tag.imageUrl}
                  alt={tag.name}
                  className="h-12 w-12 shrink-0 rounded-2xl object-cover ring-1 ring-stone-200"
                />
              ) : (
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-pink-50 text-brand ring-1 ring-pink-100">
                  <TagIcon className="h-5 w-5" />
                </span>
              )
            )}
            <div className="min-w-0">
              <h1 className="truncate text-lg font-extrabold text-ink-heading sm:text-2xl">
                {category
                  ? (category.seoH1?.trim() || category.name)
                  : tag
                    ? (tag.seoH1?.trim() || tag.name)
                    : initialSearch
                      ? `نتایج جستجو برای «${initialSearch}»`
                      : 'فروشگاه حجاب‌سرای چارقد'}
              </h1>
              {category?.badgeText && (
                <p className="mt-0.5 text-xs font-medium text-brand">{category.badgeText}</p>
              )}
              {!category && tag?.seoDescription && (
                <p className="mt-1 line-clamp-2 max-w-2xl text-xs leading-5 text-stone-600">{tag.seoDescription}</p>
              )}
            </div>
          </div>
          {ux.showModelComparison && (
            <button
              type="button"
              onClick={() => setComparisonOpen(true)}
              className="shrink-0 cursor-pointer whitespace-nowrap rounded-pill border border-brand/30 bg-pink-50 px-3 py-1.5 text-[11px] font-bold text-brand transition hover:bg-brand hover:text-white sm:px-4 sm:text-xs"
            >
              <span className="sm:hidden">مقایسه مدل‌ها</span>
              <span className="hidden sm:inline">مقایسه مدل‌های چادر و عبا</span>
            </button>
          )}
        </div>

        {!tag && (category ? (category.children ?? []).length > 0 : true) && (
          <div className="mt-3 flex flex-nowrap items-center gap-2 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mt-4 sm:flex-wrap sm:overflow-visible sm:pb-0">
            {(category ? category.children ?? [] : FALLBACK_CATEGORIES.slice(0, 7)).map(
              (sub) => (
                <Link
                  key={sub.slug}
                  href={`/${sub.slug}`}
                  className="shrink-0 whitespace-nowrap rounded-pill border border-line bg-white px-3.5 py-1.5 text-xs font-semibold text-ink-title transition hover:border-brand hover:bg-brand hover:text-white sm:px-4"
                >
                  {sub.name}
                </Link>
              ),
            )}
          </div>
        )}

        {tag && relatedTags.length > 0 && (
          <div className="mt-3 flex flex-nowrap items-center gap-2 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mt-4 sm:flex-wrap sm:overflow-visible sm:pb-0">
            <span className="shrink-0 text-[11px] font-bold text-stone-500">برچسب‌های مرتبط:</span>
            {relatedTags.map((rt) => (
              <Link
                key={rt.slug}
                href={`/tag/${encodeURIComponent(rt.slug)}`}
                className="shrink-0 whitespace-nowrap rounded-pill border border-line bg-white px-3 py-1 text-xs font-semibold text-ink-title transition hover:border-brand hover:bg-brand hover:text-white"
              >
                {rt.name}
              </Link>
            ))}
          </div>
        )}
      </div>

      <ChadorComparisonModal open={comparisonOpen} onClose={() => setComparisonOpen(false)} />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Product filters (Desktop Sidebar + Animated Mobile Bottom Sheet) */}
        <div
          aria-hidden={!filtersOpen}
          className={`fixed inset-0 z-40 bg-black/45 backdrop-blur-xs transition-opacity duration-300 lg:hidden ${
            filtersOpen ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
          }`}
          onClick={() => setFiltersOpen(false)}
        />
        <aside
          className={`fixed inset-x-0 bottom-0 z-50 max-h-[70dvh] overflow-y-auto overscroll-contain rounded-t-3xl bg-white p-4 shadow-2xl transition-transform duration-300 ease-out [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:static lg:z-auto lg:block lg:col-span-3 lg:max-h-none lg:translate-y-0 lg:overflow-visible lg:rounded-none lg:bg-transparent lg:p-0 lg:shadow-none lg:transition-none space-y-4 ${
            filtersOpen ? 'translate-y-0' : 'pointer-events-none translate-y-full lg:pointer-events-auto'
          }`}
        >
          <div className="mx-auto mb-1 h-1 w-10 rounded-full bg-stone-200 lg:hidden" />
          <div className="mb-1 flex items-center justify-between border-b border-line-light pb-3 lg:hidden">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="h-4 w-4 text-brand" />
              <span className="text-sm font-black text-ink-heading">فیلتر محصولات</span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={resetFilters}
                disabled={activeFilterCount === 0}
                className="flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-ink-muted transition hover:text-brand disabled:opacity-40"
              >
                <RotateCcw className="h-3 w-3" />
                <span>پاک‌کردن</span>
              </button>
              <button
                type="button"
                onClick={() => setFiltersOpen(false)}
                aria-label="بستن فیلترها"
                className="rounded-full p-1.5 text-stone-500 hover:bg-stone-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>
          <div className="lg:rounded-2xl lg:border lg:border-line-light lg:bg-white lg:p-5 lg:shadow-[0_8px_28px_rgba(30,24,24,0.035)]">
            <div className="mb-5 hidden items-center justify-between gap-3 lg:flex">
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

            {priceBounds.hasRange && (
              <section className="border-t border-line-light pt-4">
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-xs font-bold text-ink-heading">بازه قیمت</h3>
                  <div className="flex items-center gap-2">
                    {hasPriceFilter && (
                      <button
                        type="button"
                        onClick={() => {
                          setPriceMin(null);
                          setPriceMax(null);
                        }}
                        className="cursor-pointer text-[10px] font-bold text-brand hover:underline"
                      >
                        بازنشانی
                      </button>
                    )}
                    <span className="text-[10px] text-ink-muted">تومان</span>
                  </div>
                </div>

                {/* Selected From / To summary boxes */}
                <div className="mb-3 grid grid-cols-2 gap-2">
                  <div className="rounded-lg border border-line-light bg-surface/60 px-2.5 py-1.5">
                    <span className="block text-[9px] text-ink-muted">از</span>
                    <span className="block text-[11px] font-extrabold tabular-nums text-ink-heading">
                      {formatToman(effectiveMinPrice)}
                    </span>
                  </div>
                  <div className="rounded-lg border border-line-light bg-surface/60 px-2.5 py-1.5">
                    <span className="block text-[9px] text-ink-muted">تا</span>
                    <span className="block text-[11px] font-extrabold tabular-nums text-brand">
                      {formatToman(effectiveMaxPrice)}
                    </span>
                  </div>
                </div>

                {/* Dual-thumb RTL range slider */}
                <div dir="rtl" className="relative h-6 w-full select-none">
                  <div className="absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-stone-200" />
                  <div
                    className="absolute top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-brand transition-[left,right] duration-75"
                    style={{
                      right: `${minThumbPercent}%`,
                      left: `${100 - maxThumbPercent}%`,
                    }}
                  />
                  <input
                    type="range"
                    min={priceBounds.min}
                    max={priceBounds.max}
                    step={priceBounds.step}
                    value={effectiveMinPrice}
                    onChange={(e) => handleMinPriceChange(Number(e.target.value))}
                    aria-label="حداقل قیمت محصولات"
                    aria-valuetext={`${formatToman(effectiveMinPrice)} تومان`}
                    className={`pointer-events-none absolute inset-0 h-full w-full appearance-none bg-transparent focus:outline-none [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:h-4 [&::-moz-range-thumb]:w-4 [&::-moz-range-thumb]:cursor-pointer [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-brand [&::-moz-range-thumb]:bg-white [&::-moz-range-thumb]:shadow-sm [&::-moz-range-track]:bg-transparent [&::-webkit-slider-runnable-track]:bg-transparent [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-brand [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:shadow-sm [&::-webkit-slider-thumb]:transition-transform [&::-webkit-slider-thumb]:hover:scale-110 [&:focus-visible::-webkit-slider-thumb]:ring-2 [&:focus-visible::-webkit-slider-thumb]:ring-brand/40 ${
                      minThumbPercent > 85 ? 'z-30' : 'z-20'
                    }`}
                  />
                  <input
                    type="range"
                    min={priceBounds.min}
                    max={priceBounds.max}
                    step={priceBounds.step}
                    value={effectiveMaxPrice}
                    onChange={(e) => handleMaxPriceChange(Number(e.target.value))}
                    aria-label="حداکثر قیمت محصولات"
                    aria-valuetext={`${formatToman(effectiveMaxPrice)} تومان`}
                    className={`pointer-events-none absolute inset-0 h-full w-full appearance-none bg-transparent focus:outline-none [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:h-4 [&::-moz-range-thumb]:w-4 [&::-moz-range-thumb]:cursor-pointer [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-brand [&::-moz-range-thumb]:bg-white [&::-moz-range-thumb]:shadow-sm [&::-moz-range-track]:bg-transparent [&::-webkit-slider-runnable-track]:bg-transparent [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-brand [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:shadow-sm [&::-webkit-slider-thumb]:transition-transform [&::-webkit-slider-thumb]:hover:scale-110 [&:focus-visible::-webkit-slider-thumb]:ring-2 [&:focus-visible::-webkit-slider-thumb]:ring-brand/40 ${
                      minThumbPercent > 85 ? 'z-20' : 'z-30'
                    }`}
                  />
                </div>

                {/* Bounds scale labels */}
                <div className="mt-1 flex items-center justify-between text-[10px] tabular-nums text-ink-muted">
                  <span>{formatToman(priceBounds.min)}</span>
                  <span>{formatToman(priceBounds.max)}</span>
                </div>

                {/* Quick dynamic preset chips */}
                {pricePresets.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {pricePresets.map((preset) => {
                      const isActive = priceMin === preset.min && priceMax === preset.max;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => {
                            if (isActive) {
                              setPriceMin(null);
                              setPriceMax(null);
                            } else {
                              setPriceMin(preset.min);
                              setPriceMax(preset.max);
                            }
                          }}
                          className={`cursor-pointer rounded-full px-2.5 py-1 text-[10px] font-bold transition ${
                            isActive
                              ? 'bg-brand text-white shadow-xs'
                              : 'border border-line-light bg-surface/70 text-ink-body hover:border-brand/40 hover:text-brand'
                          }`}
                        >
                          {preset.label}
                        </button>
                      );
                    })}
                  </div>
                )}

                {hasPriceFilter && priceBounds.zeroPriceCount > 0 && (
                  <p className="mt-2.5 rounded-lg bg-amber-50 px-2.5 py-1.5 text-[10px] leading-relaxed text-amber-800">
                    {priceBounds.zeroPriceCount.toLocaleString('fa-IR')} محصول بدون قیمت ثبت‌شده در این فیلتر نمایش داده نمی‌شود.
                  </p>
                )}
              </section>
            )}

            {/* Dynamic Active Attribute Filters (scoped to current /shop or /[category] products) */}
            {dynamicFilters.map((group) => {
              const activeValue = selectedAttrs[group.slug] ?? '';
              const isColor =
                group.displayType === 'COLOR_SWATCH' || /color|رنگ/i.test(group.name + group.slug);
              const isCollapsed = !!collapsedAttrGroups[group.slug];
              const isExpanded = !!expandedAttrGroups[group.slug];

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
              if (primaryOptions.length === 0) return null;
              const useChecklist = !isColor && !allNumeric;
              const groupQuery = (attrSearches[group.slug] || '').trim().toLowerCase();
              const searchedOptions =
                useChecklist && groupQuery
                  ? primaryOptions.filter((opt) => opt.label.toLowerCase().includes(groupQuery))
                  : primaryOptions;
              const visibleOptions =
                isExpanded || searchedOptions.length <= 7 || Boolean(groupQuery)
                  ? searchedOptions
                  : searchedOptions.slice(0, 6);
              const hiddenCount = Math.max(0, searchedOptions.length - visibleOptions.length);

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
                        {useChecklist ? (
                          <>
                            {primaryOptions.length > 6 && (
                              <div className="relative">
                                <Search className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2 text-stone-400" />
                                <input
                                  type="search"
                                  value={attrSearches[group.slug] || ''}
                                  onChange={(e) =>
                                    setAttrSearches((prev) => ({ ...prev, [group.slug]: e.target.value }))
                                  }
                                  placeholder={`جستجو در ${group.name}…`}
                                  className="h-8 w-full rounded-lg border border-line-light bg-surface/60 pr-8 pl-2.5 text-[11px] outline-none focus:border-brand/50 focus:bg-white"
                                />
                              </div>
                            )}
                            <div className="max-h-56 space-y-1 overflow-y-auto pl-0.5">
                              {visibleOptions.length === 0 ? (
                                <p className="py-2 text-center text-[11px] text-ink-muted">موردی یافت نشد.</p>
                              ) : (
                                visibleOptions.map((opt) => {
                                  const active = activeValue === opt.slug;
                                  return (
                                    <button
                                      key={opt.slug}
                                      type="button"
                                      onClick={() => setAttrFilter(group.slug, opt.slug)}
                                      aria-pressed={active}
                                      className={`flex w-full cursor-pointer items-center justify-between gap-2.5 rounded-xl px-2.5 py-2 text-right text-xs transition ${
                                        active
                                          ? 'bg-pink-50/80 font-bold text-brand ring-1 ring-brand/25'
                                          : 'font-medium text-ink-title hover:bg-surface'
                                      }`}
                                    >
                                      <span className="flex min-w-0 items-center gap-2">
                                        <span
                                          className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-md border transition ${
                                            active
                                              ? 'border-brand bg-brand text-white'
                                              : 'border-stone-300 bg-white text-transparent'
                                          }`}
                                          aria-hidden="true"
                                        >
                                          <Check className="h-3 w-3 stroke-[3]" />
                                        </span>
                                        <span className="truncate leading-5">{opt.label}</span>
                                      </span>
                                      <span
                                        className={`shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                                          active ? 'bg-brand/10 text-brand' : 'bg-stone-100 text-stone-500'
                                        }`}
                                      >
                                        {opt.count.toLocaleString('fa-IR')}
                                      </span>
                                    </button>
                                  );
                                })
                              )}
                            </div>
                          </>
                        ) : (
                          <div className={allNumeric ? 'grid grid-cols-3 gap-1.5' : 'flex flex-wrap gap-1.5'}>
                            {visibleOptions.map((opt) => {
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

                        {!groupQuery && searchedOptions.length > 7 && (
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
                  className="flex max-w-full items-center gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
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
                    {totalCatalogCount.toLocaleString('fa-IR')}
                  </strong>{' '}
                  محصول
                </span>
              </div>
            </div>
          </div>

          {/* Active Filters Chips */}
          {activeFilterCount > 0 && (
            <div className="mb-4 flex flex-wrap items-center gap-2 rounded-xl border border-pink-100 bg-pink-50/40 px-3 py-2 text-[11px]">
              <span className="font-bold text-stone-500">فیلترهای فعال:</span>
              {available && (
                <button
                  type="button"
                  onClick={() => { setAvailable(false); setCurrentPage(1); }}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-white px-2.5 py-1 font-bold text-ink-heading ring-1 ring-line-light hover:text-brand"
                >
                  <span>فقط موجودها</span>
                  <X className="h-3 w-3" />
                </button>
              )}
              {onlySpecial && (
                <button
                  type="button"
                  onClick={() => setOnlySpecial(false)}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-white px-2.5 py-1 font-bold text-ink-heading ring-1 ring-line-light hover:text-brand"
                >
                  <span>پیشنهادهای ویژه</span>
                  <X className="h-3 w-3" />
                </button>
              )}
              {activePriceLabel && (
                <button
                  type="button"
                  onClick={() => {
                    setPriceMin(null);
                    setPriceMax(null);
                  }}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-white px-2.5 py-1 font-bold text-ink-heading ring-1 ring-line-light hover:text-brand"
                >
                  <span>{activePriceLabel}</span>
                  <X className="h-3 w-3" />
                </button>
              )}
              {Object.entries(selectedAttrs).map(([attrSlug, valSlug]) => {
                const grp = dynamicFilters.find((g) => g.slug === attrSlug);
                const opt = grp?.options.find((o) => o.slug === valSlug);
                return (
                  <button
                    key={`${attrSlug}-${valSlug}`}
                    type="button"
                    onClick={() => setAttrFilter(attrSlug, '')}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-white px-2.5 py-1 font-bold text-brand ring-1 ring-brand/25 hover:bg-brand hover:text-white"
                  >
                    <span>{grp ? `${grp.name}: ` : ''}{opt?.label || valSlug}</span>
                    <X className="h-3 w-3" />
                  </button>
                );
              })}
              <button
                type="button"
                onClick={resetFilters}
                className="mr-auto cursor-pointer font-bold text-stone-500 hover:text-brand"
              >
                پاک‌کردن همه
              </button>
            </div>
          )}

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
            <div
              className={`grid gap-3 sm:grid-cols-2 sm:gap-5 xl:grid-cols-3 ${
                ux.mobileCardColumns === 1 ? 'grid-cols-1' : 'grid-cols-2'
              }`}
            >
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
                disabled={safeCurrentPage === 1}
                className="inline-flex h-10 items-center gap-1 rounded-xl border border-line-light bg-white px-3 text-xs font-bold text-ink-heading transition hover:border-brand/40 hover:text-brand disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronRight className="h-4 w-4" />
                قبلی
              </button>
              {paginationTokens.map((tok, idx) =>
                tok === 'ellipsis' ? (
                  <span key={`e-${idx}`} className="px-1 text-xs font-bold text-ink-muted">
                    …
                  </span>
                ) : (
                  <button
                    key={tok}
                    type="button"
                    onClick={() => setCurrentPage(tok)}
                    aria-label={`صفحه ${tok.toLocaleString('fa-IR')}`}
                    aria-current={safeCurrentPage === tok ? 'page' : undefined}
                    className={`h-10 min-w-10 rounded-xl border px-3 text-xs font-bold transition ${
                      safeCurrentPage === tok
                        ? 'border-brand bg-brand text-white'
                        : 'border-line-light bg-white text-ink-heading hover:border-brand/40 hover:text-brand'
                    }`}
                  >
                    {tok.toLocaleString('fa-IR')}
                  </button>
                ),
              )}
              <button
                type="button"
                onClick={() => setCurrentPage((page) => Math.min(totalPages, page + 1))}
                disabled={safeCurrentPage === totalPages}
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
