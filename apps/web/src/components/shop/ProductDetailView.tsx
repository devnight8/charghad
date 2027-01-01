'use client';

import { fetchLiveProducts, fetchProductContext } from '@/lib/api';
import { Fragment, useState, useEffect, useMemo, useRef } from 'react';
import sanitizeHtml from 'sanitize-html';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { toast } from 'sonner';
import {
  Bell,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Minus,
  Plus,
  Ruler,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  ThumbsDown,
  ThumbsUp,
  Truck,
  X,
} from 'lucide-react';
import { FALLBACK_PRODUCTS, ProductReviewItem, StoreProduct, formatToman } from '@/lib/catalog';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';
import { useSiteConfig } from '@/context/SiteConfigContext';
import { ProductCard } from './ProductCard';
import { ShareProductButton } from './ShareProductButton';
import { ChadorComparisonModal, QuickSizeAssistantModal } from './ChadorComparisonModal';
import { VirtualTryOnModal } from './VirtualTryOnModal';
import { CompleteTheLook } from './CompleteTheLook';

import { clientApiUrl as API_BASE } from '@/lib/client-api-url';

const FEATURE_HIGHLIGHTS = [
  'ضمانت اصالت پارچه',
  'دوخت مزونی دقیق',
  'ارسال سریع سراسری',
  'کنترل کیفیت پیش از ارسال',
  'بسته‌بندی شیک و هدیه',
  'پشتیبانی ۹ الی ۲۲',
];

function extractBaseParsikSku(sku?: string | null): string {
  const s = (sku || '').trim();
  if (!s) return '';
  if (/^\d+$/.test(s)) return s;
  const m = s.match(/^(\d+)[-–—_:/].+$/);
  return m ? m[1] : '';
}

function sumUniqueVariantStock(
  variants: Array<{ sku?: string | null; stock: number }>,
): number {
  const map = new Map<string, number>();
  variants.forEach((v, idx) => {
    const stock = Math.max(0, Number(v.stock) || 0);
    const base = extractBaseParsikSku(v.sku);
    const raw = (v.sku || '').trim();
    const key = base ? `pk:${base}` : raw ? `sku:${raw}` : `idx:${idx}`;
    const prev = map.get(key);
    if (prev === undefined || stock > prev) {
      map.set(key, stock);
    }
  });
  let total = 0;
  for (const val of map.values()) total += val;
  return total;
}

function parseNumberedSizeGroup(label: string): { group: string; size: string } | null {
  const clean = label.replace(/\s+/g, ' ').trim();
  const m = clean.match(/^(سایز\s*[۰-۹٠-٩\d]+)\s*[-–—·]\s*(.+)$/);
  if (!m) return null;
  return { group: m[1].trim(), size: m[2].trim() };
}

function formatGroupStockLabel(stock: number): string {
  if (stock <= 0) return 'ناموجود';
  if (stock <= 5) return `تنها ${stock.toLocaleString('fa-IR')} عدد`;
  return `${stock.toLocaleString('fa-IR')} عدد`;
}

export function ProductDetailView({ product }: { product: StoreProduct }) {
  const { addItem } = useCart();
  const { user, token, isAuthenticated } = useAuth();
  const { ux, productSets, virtualTryOn } = useSiteConfig();
  const [tryOnOpen, setTryOnOpen] = useState(false);
  const [savedAlertKeys, setSavedAlertKeys] = useState<Set<string>>(() => new Set());

  // Select first in-stock variant by default
  const firstAvailable = product.variants.find((v) => v.stock > 0) || product.variants[0];
  const [selectedVariantId, setSelectedVariantId] = useState<string>(firstAvailable?.id || '');

  // Pre-select height when navigated from a product card height pill (e.g. ?ghad=140)
  useEffect(() => {
    if (typeof window === 'undefined' || product.variants.length === 0) return;
    const ghad = new URLSearchParams(window.location.search).get('ghad')?.trim();
    if (!ghad) return;
    const norm = (s: string) =>
      s.replace(/[۰-۹٠-٩]/g, (ch) => {
        const fi = '۰۱۲۳۴۵۶۷۸۹'.indexOf(ch);
        if (fi >= 0) return String(fi);
        const ai = '٠١٢٣٤٥٦٧٨٩'.indexOf(ch);
        return ai >= 0 ? String(ai) : ch;
      }).trim();
    const target = norm(ghad);
    const matches = product.variants.filter((v) =>
      v.attributes.some(
        (a) =>
          (a.attributeSlug.includes('ghad') || a.attributeName.includes('قد')) &&
          norm(a.label) === target,
      ),
    );
    const pick = matches.find((v) => v.stock > 0) || matches[0];
    if (pick) setSelectedVariantId(pick.id);
  }, [product.variants]);
  const [quantity, setQuantity] = useState<number>(1);
  const [activeTab, setActiveTab] = useState<'specs' | 'description' | 'reviews'>('description');
  const [sizeGuideOpen, setSizeGuideOpen] = useState<boolean>(false);
  const [comparisonOpen, setComparisonOpen] = useState<boolean>(false);
  const [sizeAssistantOpen, setSizeAssistantOpen] = useState<boolean>(false);
  const [customRecommendedSize, setCustomRecommendedSize] = useState<string | null>(null);
  const [customHeightCm, setCustomHeightCm] = useState<number | null>(null);
  const [heightReset, setHeightReset] = useState(false);
  const [lensPos, setLensPos] = useState<{ x: number; y: number } | null>(null);
  const [lightboxOpen, setLightboxOpen] = useState<boolean>(false);
  const [reviewModalOpen, setReviewModalOpen] = useState<boolean>(false);
  const [activeThumb, setActiveThumb] = useState<number>(0);
  const thumbRailRef = useRef<HTMLDivElement>(null);

  // Interactive local reviews & helpfulness votes
  const [reviews, setReviews] = useState<ProductReviewItem[]>(product.reviews || []);
  const [votedIds, setVotedIds] = useState<Record<string, 'yes' | 'no'>>({});
  const [reviewAuthor, setReviewAuthor] = useState('');
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewBody, setReviewBody] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewRecommended, setReviewRecommended] = useState(true);
  const relatedSliderRef = useRef<HTMLDivElement>(null);
  const relatedDragRef = useRef({ active: false, startX: 0, scrollLeft: 0 });
  const recentSliderRef = useRef<HTMLDivElement>(null);
  const recentDragRef = useRef({ active: false, startX: 0, scrollLeft: 0 });
  const [showMobileStickyBar, setShowMobileStickyBar] = useState(false);

  useEffect(() => {
    const onScroll = () => setShowMobileStickyBar(window.scrollY > 480);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const baseGalleryImages = product.gallery?.length ? product.gallery : [product.imageUrl];
  const galleryImages =
    product.videoUrl && !baseGalleryImages.includes(product.videoUrl)
      ? [...baseGalleryImages, product.videoUrl]
      : baseGalleryImages;
  const currentImage = galleryImages[activeThumb] || product.imageUrl;

  const selectedVariant =
    product.variants.find((v) => v.id === selectedVariantId) || firstAvailable;

  const activePrice = selectedVariant?.price ?? product.basePrice;
  const activeComparePrice = selectedVariant?.compareAtPrice ?? product.compareAtPrice;
  const activeStock = selectedVariant?.stock ?? product.totalStock;
  const selectedBaseSku = extractBaseParsikSku(selectedVariant?.sku);
  const isAdminOrStaff = user?.role === 'ADMIN' || user?.role === 'STAFF';
  const isMinimalStockMode = ux.variantStockDisplayMode === 'minimal';
  const totalProductUniqueStock = useMemo(
    () => sumUniqueVariantStock(product.variants),
    [product.variants],
  );
  const singleDimHasSharedSkus = useMemo(() => {
    const bases = product.variants.map((v) => extractBaseParsikSku(v.sku)).filter(Boolean);
    return bases.length >= 2 && new Set(bases).size < bases.length;
  }, [product.variants]);
  const sharedSkuCount = useMemo(() => {
    if (!selectedBaseSku) return 0;
    return product.variants.filter((v) => extractBaseParsikSku(v.sku) === selectedBaseSku).length;
  }, [selectedBaseSku, product.variants]);
  const variantLabel = selectedVariant?.attributes
    .map((a) => `${a.attributeName}: ${a.label}`)
    .join(' | ');

  // Build ordered attribute dimensions so multi-attribute products (e.g. قدبندی × سایز لباس)
  // render as clean separate selector rows instead of flat combined chips.
  const attributeDimensions = useMemo(() => {
    const dimMap = new Map<
      string,
      {
        key: string;
        name: string;
        slug: string;
        displayType: 'PILL' | 'COLOR_SWATCH' | 'TEXT';
        values: Array<{ label: string; slug: string; hexColor?: string | null }>;
      }
    >();
    for (const v of product.variants) {
      for (const attr of v.attributes) {
        const key = attr.attributeSlug || attr.attributeName;
        let dim = dimMap.get(key);
        if (!dim) {
          dim = {
            key,
            name: attr.attributeName,
            slug: attr.attributeSlug,
            displayType: attr.displayType,
            values: [],
          };
          dimMap.set(key, dim);
        }
        if (!dim.values.some((val) => val.label === attr.label)) {
          dim.values.push({
            label: attr.label,
            slug: attr.slug,
            hexColor: attr.hexColor,
          });
        }
      }
    }
    const dimRank = (slug: string, name: string) => {
      const s = `${slug} ${name}`;
      if (s.includes('color') || s.includes('رنگ')) return 0;
      if (s.includes('ghad') || s.includes('قد')) return 1;
      if (s.includes('size') || s.includes('سایز') || s.includes('قواره')) return 2;
      return 3;
    };
    return Array.from(dimMap.values())
      .map((dim) => ({
        ...dim,
        values: [...dim.values].sort((a, b) => a.label.localeCompare(b.label, 'fa', { numeric: true })),
      }))
      .sort((a, b) => dimRank(a.slug, a.name) - dimRank(b.slug, b.name));
  }, [product.variants]);
  const isMultiDimVariants = attributeDimensions.length >= 2;

  const pickVariantForAttribute = (dimKey: string, valueLabel: string) => {
    const desired = new Map<string, string>();
    for (const attr of selectedVariant?.attributes ?? []) {
      desired.set(attr.attributeSlug || attr.attributeName, attr.label);
    }
    desired.set(dimKey, valueLabel);

    const exact = product.variants.find((v) =>
      attributeDimensions.every((dim) => {
        const target = desired.get(dim.key);
        if (!target) return true;
        return v.attributes.some(
          (a) => (a.attributeSlug || a.attributeName) === dim.key && a.label === target,
        );
      }),
    );
    if (exact) {
      setSelectedVariantId(exact.id);
      setQuantity(1);
      return;
    }

    const candidates = product.variants.filter((v) =>
      v.attributes.some(
        (a) => (a.attributeSlug || a.attributeName) === dimKey && a.label === valueLabel,
      ),
    );
    const fallback = candidates.find((v) => v.stock > 0) || candidates[0];
    if (fallback) {
      setSelectedVariantId(fallback.id);
      setQuantity(1);
    }
  };
  const currentAlertKey = `${product.id}:${selectedVariant?.id || ''}`;
  const storageKey = `charghad_stock_alerts_${user?.id || 'guest'}`;
  const alertSaved = savedAlertKeys.has(currentAlertKey);

  // Instant restore from localStorage so button never flashes orange on reload
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setSavedAlertKeys((prev) => {
            const next = new Set(prev);
            for (const k of parsed) {
              if (typeof k === 'string' && k) next.add(k);
            }
            return next;
          });
        }
      }
    } catch {
      // Ignore storage errors
    }
  }, [storageKey]);

  // Also sync with backend /account/stock-alerts when authenticated
  useEffect(() => {
    if (!isAuthenticated || !token) return;
    let cancelled = false;
    fetch(`${API_BASE}/account/stock-alerts`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((payload) => {
        if (cancelled || !payload) return;
        const rows = Array.isArray(payload)
          ? payload
          : Array.isArray(payload?.data)
            ? payload.data
            : Array.isArray(payload?.items)
              ? payload.items
              : [];
        if (rows.length === 0) return;
        setSavedAlertKeys((prev) => {
          const next = new Set(prev);
          for (const item of rows) {
            if (item && typeof item === 'object') {
              const pId = String(item.productId ?? item.product_id ?? '');
              const vId = String(item.variantId ?? item.variant_id ?? '');
              if (pId) next.add(`${pId}:${vId}`);
            }
          }
          try {
            window.localStorage.setItem(storageKey, JSON.stringify(Array.from(next)));
          } catch {
            // Ignore storage errors
          }
          return next;
        });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, token, product.id, storageKey]);

  const [relatedProducts,setRelated] = useState<StoreProduct[]>([]);
  const [complementaryProducts, setComplementary] = useState<StoreProduct[]>([]);
  const [recent,setRecent] = useState<StoreProduct[]>([]);
  const [zoom,setZoom] = useState(false);
  const touch = useRef<number | null>(null);
  const swipe = {
    onTouchStart(event: React.TouchEvent) { touch.current = event.touches.length === 1 ? event.touches[0].clientX : null; },
    onTouchEnd(event: React.TouchEvent) {
      if (zoom || touch.current === null) return;
      const distance = event.changedTouches[0].clientX - touch.current;
      if (Math.abs(distance) > 45) setActiveThumb(previous => (previous + Math.sign(distance) + galleryImages.length) % galleryImages.length);
      touch.current = null;
    },
  };
  useEffect(() => {
    let active = true;
    let history: string[] = [];
    try {
      history = JSON.parse(localStorage.getItem('recentProducts') || '[]').filter((slug:string) => slug !== product.slug).slice(0,8);
      localStorage.setItem('recentProducts',JSON.stringify([product.slug,...history]));
    } catch { history = []; }
    fetchProductContext(product.slug).then(async (ctx) => {
      if (!active) return;
      let relatedPool = ctx?.related || [];
      if (relatedPool.length === 0) {
        relatedPool = await fetchLiveProducts({ category: product.categorySlug, limit: 8 }, []);
      }
      if (!active) return;
      if (history.length > 0) {
        fetch(`${API_BASE}/products/lookup/wishlist?slugs=${encodeURIComponent(history.join(','))}`)
          .then((r) => (r.ok ? r.json() : []))
          .then((rows: Array<{ slug?: string }>) => {
            if (!active || !Array.isArray(rows)) return;
            const slugSet = new Set(rows.map((x) => x.slug).filter(Boolean));
            setRecent(
              history
                .map((s) => relatedPool.find((i) => i.slug === s) || itemsFallback(rows, s))
                .filter((x): x is StoreProduct => Boolean(x && slugSet.has(x.slug)))
                .slice(0, 4),
            );
          })
          .catch(() => {});
      }
      setRelated(
        relatedPool
          .filter((item) => item.slug !== product.slug && item.totalStock > 0)
          .slice(0, 4),
      );
      const configuredSetSlugs = productSets[product.slug] || productSets[product.id] || [];
      if (configuredSetSlugs.length > 0) {
        const missingSlugs = configuredSetSlugs.filter((s) => !relatedPool.some((i) => i.slug === s));
        let fullPool = [...relatedPool];
        if (missingSlugs.length > 0) {
          const extra = await fetchLiveProducts({ limit: 30 }, []).catch(() => []);
          fullPool = [...fullPool, ...extra];
        }
        if (!active) return;
        setComplementary(
          configuredSetSlugs
            .map((slug) => fullPool.find((item) => item.slug === slug))
            .filter((item): item is StoreProduct => Boolean(item && item.slug !== product.slug)),
        );
      } else {
        setComplementary([]);
      }
    });
    function itemsFallback(rows: Array<Record<string, unknown>>, slug: string): StoreProduct | undefined {
      const hit = rows.find((r) => r.slug === slug);
      if (!hit) return undefined;
      return {
        ...product,
        id: String(hit.id || slug),
        slug,
        title: String(hit.title || slug),
        basePrice: Number(hit.basePrice) || 0,
        compareAtPrice: hit.compareAtPrice != null ? Number(hit.compareAtPrice) : null,
        discountPercent: hit.discountPercent != null ? Number(hit.discountPercent) : null,
        totalStock: Number(hit.totalStock) || 0,
        imageUrl: Array.isArray(hit.images) && hit.images[0]?.url ? String(hit.images[0].url) : '/images/products/laya-2.webp',
        gallery: [],
        variants: [],
      };
    }
    return () => { active = false; };
  },[product.slug,product.id,product.categorySlug,productSets]);

  const handleAddToCart = () => {
    if (activeStock <= 0) return;
    if (activePrice <= 0) {
      toast.info('قیمت این محصول هنوز نهایی نشده است. لطفاً برای استعلام با پشتیبانی تماس بگیرید.');
      return;
    }
    addItem({
      productId: product.id,
      slug: product.slug,
      title: product.title,
      imageUrl: product.imageUrl,
      variantId: selectedVariant?.id,
      variantLabel,
      unitPrice: activePrice,
      quantity,
      maxStock: activeStock,
    });
  };

  const avgRating =
    reviews.length > 0
      ? Number((reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1))
      : product.ratingAvg;

  const recommendPercent =
    reviews.length > 0
      ? Math.round((reviews.filter((r) => r.isRecommended).length / reviews.length) * 100)
      : 100;

  const handleVote = (reviewId: string, type: 'yes' | 'no') => {
    if (votedIds[reviewId]) {
      toast.info('قبلاً به این دیدگاه رای داده‌اید');
      return;
    }
    setVotedIds((prev) => ({ ...prev, [reviewId]: type }));
    setReviews((prev) =>
      prev.map((r) =>
        r.id === reviewId
          ? {
              ...r,
              helpfulYes: type === 'yes' ? r.helpfulYes + 1 : r.helpfulYes,
              helpfulNo: type === 'no' ? r.helpfulNo + 1 : r.helpfulNo,
            }
          : r,
      ),
    );
    toast.success('رای شما با موفقیت ثبت شد');
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated || !token) {
      toast.info('برای ثبت دیدگاه، ابتدا وارد حساب کاربری خود شوید.');
      return;
    }
    if (!reviewBody.trim()) {
      toast.error('لطفاً متن دیدگاه خود را وارد کنید');
      return;
    }
    if (reviewBody.trim().length < 5) {
      toast.warning('متن دیدگاه باید حداقل ۵ کاراکتر باشد');
      return;
    }
    try {
      const res = await fetch(`${API_BASE}/reviews`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          productId: Number(product.id) || product.id,
          authorName: reviewAuthor.trim() || undefined,
          title: reviewTitle.trim() || null,
          body: reviewBody.trim(),
          rating: reviewRating,
          isRecommended: reviewRecommended,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(typeof data?.message === 'string' ? data.message : `ثبت دیدگاه انجام نشد (${res.status}).`);
        return;
      }
      setReviewAuthor('');
      setReviewTitle('');
      setReviewBody('');
      setReviewRating(5);
      setReviewRecommended(true);
      setReviewModalOpen(false);
      toast.success('دیدگاه شما ثبت شد!', {
        description: 'پس از بررسی و تأیید مدیر در صفحه محصول نمایش داده می‌شود.',
      });
    } catch {
      toast.error('خطا در ارتباط با سرور برای ثبت دیدگاه.');
    }
  };

  return (
    <div className="store-container py-6 pb-32 lg:pb-24">
      {/* Breadcrumb */}
      <nav className="mb-5 flex flex-wrap items-center gap-2 text-xs text-ink-muted">
        <Link href="/" className="hover:text-brand">خانه</Link>
        <span>/</span>
        <Link href={`/${product.categorySlug}`} className="hover:text-brand">
          {product.categoryName}
        </Link>
        <span>/</span>
        <span className="font-semibold text-ink-heading">{product.title}</span>
      </nav>

      {/* Main 2-Column PDP Layout */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-stretch">
        {/* Right Column: Gallery */}
        <div className="lg:col-span-5">
          <div
            {...swipe}
            onMouseMove={(e) => {
              if (!ux.showFabricZoom || /\.(mp4|webm|mov)(\?|$)/i.test(currentImage)) return;
              const rect = e.currentTarget.getBoundingClientRect();
              setLensPos({
                x: ((e.clientX - rect.left) / rect.width) * 100,
                y: ((e.clientY - rect.top) / rect.height) * 100,
              });
            }}
            onMouseLeave={() => setLensPos(null)}
            className="group/gallery relative aspect-[4/5] max-h-[460px] w-full overflow-hidden rounded-2xl border border-line-light bg-white lg:max-h-[500px] xl:max-h-[540px]"
          >
            {product.discountPercent ? (
              <span className="absolute top-4 left-4 z-10 rounded-md bg-brand px-3 py-1 text-xs font-bold text-white shadow">
                {product.discountPercent.toLocaleString('fa-IR')}٪ تخفیف
              </span>
            ) : null}

            {/\.(mp4|webm|mov)(\?|$)/i.test(currentImage) ? (
              <video
                src={currentImage}
                controls
                autoPlay
                muted
                loop
                playsInline
                className="h-full w-full object-cover"
              />
            ) : (
              <img
                src={currentImage}
                alt={product.imageAlts?.[currentImage] || product.title}
                loading="eager"
                fetchPriority="high"
                style={
                  lensPos
                    ? { transformOrigin: `${lensPos.x}% ${lensPos.y}%`, transform: 'scale(1.85)' }
                    : undefined
                }
                className="h-full w-full cursor-zoom-in object-contain object-center transition-transform duration-150 ease-out"
              />
            )}

            <button
              type="button"
              onClick={() => setLightboxOpen(true)}
              title="بزرگنمایی تصویر"
              className="absolute right-4 bottom-4 flex items-center gap-1.5 rounded-pill bg-white/90 px-3 py-1.5 text-xs font-semibold text-ink-heading shadow hover:bg-brand hover:text-white"
            >
              <Maximize2 className="h-3.5 w-3.5" />
              <span>بزرگنمایی تصویر</span>
            </button>
          </div>

          {/* Thumbnails Slider */}
          {galleryImages.length > 1 && (
            <div className="relative mt-3" role="group" aria-label="گالری تصاویر محصول">
              {galleryImages.length > 4 && (
                <button
                  type="button"
                  aria-label="تصاویر قبلی"
                  onClick={() => thumbRailRef.current?.scrollBy({ left: 180, behavior: 'smooth' })}
                  className="hidden sm:flex absolute top-1/2 right-1.5 z-10 h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-stone-200/90 bg-white/95 text-stone-700 shadow-md backdrop-blur-xs transition hover:border-brand hover:text-brand"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              )}
              <div
                ref={thumbRailRef}
                className="flex snap-x snap-mandatory gap-2.5 overflow-x-auto scroll-smooth pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              >
                {galleryImages.map((imgUrl, idx) => {
                  const isVid = /\.(mp4|webm|mov)(\?|$)/i.test(imgUrl) || imgUrl === product.videoUrl;
                  return (
                  <button
                    key={imgUrl + idx}
                    type="button"
                    aria-pressed={activeThumb === idx}
                    onClick={() => setActiveThumb(idx)}
                    className={`relative aspect-square w-[calc(25%-8px)] min-w-[72px] shrink-0 cursor-pointer snap-start overflow-hidden rounded-xl border bg-white transition ${
                      activeThumb === idx
                        ? 'border-2 border-brand shadow-xs'
                        : 'border-line-light hover:border-brand/50'
                    }`}
                  >
                    {isVid ? (
                      <div className="flex h-full w-full flex-col items-center justify-center bg-stone-900 text-white">
                        <span className="text-lg">▶</span>
                        <span className="text-[10px] font-bold">ویدیو</span>
                      </div>
                    ) : (
                      <img
                        src={imgUrl}
                        alt={product.imageAlts?.[imgUrl] || `${product.title} - نمای ${idx + 1}`}
                        className="h-full w-full object-cover object-top"
                      />
                    )}
                  </button>
                  );
                })}
              </div>
              {galleryImages.length > 4 && (
                <button
                  type="button"
                  aria-label="تصاویر بعدی"
                  onClick={() => thumbRailRef.current?.scrollBy({ left: -180, behavior: 'smooth' })}
                  className="hidden sm:flex absolute top-1/2 left-1.5 z-10 h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-stone-200/90 bg-white/95 text-stone-700 shadow-md backdrop-blur-xs transition hover:border-brand hover:text-brand"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
              )}
            </div>
          )}
        </div>

        {/* Left Column: Info, Variants, CTA, Size Guide, Highlights */}
        <div className="flex flex-col space-y-4 sm:space-y-5 lg:col-span-7">
          <div className="border-b border-line-light pb-4">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
              <h1 className="text-xl font-extrabold leading-snug text-ink-heading sm:text-2xl">{product.title}</h1>
              <div className="flex shrink-0 flex-wrap items-baseline gap-2.5 sm:flex-col sm:items-end sm:gap-0.5">
                {activePrice > 0 ? (
                  <>
                    <span className="whitespace-nowrap text-xl font-extrabold text-brand sm:text-2xl">
                      {formatToman(activePrice)} <span className="text-xs font-semibold sm:text-sm">تومان</span>
                    </span>
                    {activeComparePrice && activeComparePrice > activePrice && (
                      <span className="whitespace-nowrap text-xs text-ink-muted line-through sm:text-sm">
                        {formatToman(activeComparePrice)} تومان
                      </span>
                    )}
                  </>
                ) : activeStock > 0 ? (
                  <span className="inline-flex items-center whitespace-nowrap rounded-xl border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-extrabold text-amber-800 sm:text-sm">
                    تماس برای استعلام قیمت
                  </span>
                ) : (
                  <span className="inline-flex items-center whitespace-nowrap rounded-xl border border-stone-200 bg-stone-100 px-3 py-1 text-xs font-extrabold text-stone-500 sm:text-sm">
                    ناموجود
                  </span>
                )}
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-4 text-xs">
              <button
                type="button"
                onClick={() => {
                  setActiveTab('reviews');
                  document.getElementById('product-reviews-anchor')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }}
                className="flex cursor-pointer items-center gap-1 text-star transition hover:opacity-80"
              >
                <Star className="h-4 w-4 fill-current" />
                <span className="font-bold text-ink-heading">{product.ratingAvg.toLocaleString('fa-IR')}</span>
                <span className="text-ink-muted underline-offset-4 hover:underline">
                  ({product.ratingCount.toLocaleString('fa-IR')} دیدگاه)
                </span>
              </button>
              <span className="text-line">|</span>
              <span className="text-ink-muted">
                دسته‌بندی:{' '}
                <Link href={`/${product.categorySlug}`} className="font-semibold text-brand">
                  {product.categoryName}
                </Link>
              </span>
            </div>

            {product.shortDescription && (
              <div
                className="mt-3 text-sm leading-7 text-ink-body [&_li]:mb-1 [&_p]:mb-2 [&_strong]:font-bold [&_strong]:text-ink-heading [&_ul]:list-disc [&_ul]:pr-5 [&_ul]:marker:text-brand"
                dangerouslySetInnerHTML={{
                  __html: sanitizeHtml(product.shortDescription, {
                    allowedTags: ['p', 'br', 'ul', 'ol', 'li', 'strong', 'b', 'em', 'i', 'span'],
                    allowedAttributes: {},
                  }),
                }}
              />
            )}
          </div>

          {/* Share Row (swapped with Price) */}
          <div className="flex items-center justify-start">
            <ShareProductButton title={product.title} slug={product.slug} />
          </div>

          {/* Smart Size Profile Recommendation Banner */}
          {(() => {
            const activeRecSize = heightReset ? customRecommendedSize : (customRecommendedSize || user?.recommendedSize);
            const activeRecHeight = heightReset ? customHeightCm : (customHeightCm || user?.heightCm);
            if (!activeRecSize) return null;
            return (
              <div className="flex flex-col items-start gap-1.5 rounded-xl border border-pink-100 bg-pink-50/70 px-3.5 py-2.5 text-xs sm:flex-row sm:items-center sm:justify-between sm:gap-2 sm:px-4">
                <div className="flex items-start gap-2 font-bold text-ink-heading sm:items-center">
                  <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-brand sm:mt-0" />
                  <span>
                    سایز پیشنهادی بر اساس پروفایل قد شما
                    {activeRecHeight ? ` (${activeRecHeight} سانتی‌متر)` : ''}:{' '}
                    <b className="text-brand">قد {activeRecSize}</b>
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setSizeAssistantOpen(true)}
                  className="cursor-pointer text-[11px] font-bold text-brand underline hover:text-brand-hover"
                >
                  تغییر قد
                </button>
              </div>
            );
          })()}

          {/* Variants Selector (Matches Charghad pills with inline stock & color swatches) */}
          {product.variants.length > 0 && (
            <div className="space-y-3">
              <div className="flex flex-col items-start gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                <span className="whitespace-nowrap text-sm font-bold text-ink-heading">
                  انتخاب گزینه:{' '}
                  <span className="font-semibold text-brand">{variantLabel}</span>
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  {ux.showSizeAssistant && (
                    <button
                      type="button"
                      onClick={() => setSizeAssistantOpen(true)}
                      className="flex cursor-pointer items-center gap-1.5 rounded-md border border-brand/40 bg-pink-50 px-3 py-1.5 text-xs font-bold text-brand transition hover:bg-brand hover:text-white"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>سایزیاب با قد</span>
                    </button>
                  )}
                  {virtualTryOn.enabled &&
                    (virtualTryOn.allowedCategorySlugs.length === 0 ||
                      virtualTryOn.allowedCategorySlugs.includes(product.categorySlug) ||
                      (product.categorySlugs || []).some((s) => virtualTryOn.allowedCategorySlugs.includes(s))) && (
                      <button
                        type="button"
                        onClick={() => setTryOnOpen(true)}
                        className="flex cursor-pointer items-center gap-1.5 rounded-md border border-brand bg-brand px-3 py-1.5 text-xs font-bold text-white shadow-2xs transition hover:bg-brand-hover"
                      >
                        <Sparkles className="h-3.5 w-3.5" />
                        <span>{virtualTryOn.buttonLabel || 'پرو مجازی'}</span>
                      </button>
                    )}
                  {ux.showModelComparison && (
                    <button
                      type="button"
                      onClick={() => setComparisonOpen(true)}
                      className="flex cursor-pointer items-center gap-1.5 rounded-md border border-stone-200 bg-white px-3 py-1.5 text-xs font-bold text-stone-700 transition hover:border-brand hover:text-brand"
                    >
                      <span>مقایسه مدل‌ها</span>
                    </button>
                  )}
                  {product.sizeGuideRows && (
                    <button
                      type="button"
                      onClick={() => setSizeGuideOpen(true)}
                      className="flex cursor-pointer items-center gap-1.5 rounded-md bg-black px-3.5 py-1.5 text-xs font-bold text-white transition hover:bg-brand"
                    >
                      <Ruler className="h-3.5 w-3.5" />
                      <span>جدول سایز</span>
                    </button>
                  )}
                </div>
              </div>

              {isMultiDimVariants ? (
                <div className="space-y-3.5 pt-2.5">
                  {attributeDimensions.map((dim, dimIdx) => {
                    const isLeafDim = dimIdx === attributeDimensions.length - 1;
                    const earlierDims = attributeDimensions.slice(0, dimIdx);
                    const currentDimVal =
                      selectedVariant?.attributes.find(
                        (a) => (a.attributeSlug || a.attributeName) === dim.key,
                      )?.label ?? '';
                    const effectiveRecommended = heightReset
                      ? customRecommendedSize
                      : (customRecommendedSize || user?.recommendedSize);
                    // Scope variants by earlier dimensions (e.g. selected قدبندی) for clean group stock.
                    const leafScopeVariants =
                      isLeafDim && earlierDims.length > 0
                        ? product.variants.filter((v) =>
                            earlierDims.every((ed) => {
                              const picked = selectedVariant?.attributes.find(
                                (a) => (a.attributeSlug || a.attributeName) === ed.key,
                              )?.label;
                              if (!picked) return true;
                              return v.attributes.some(
                                (a) => (a.attributeSlug || a.attributeName) === ed.key && a.label === picked,
                              );
                            }),
                          )
                        : [];
                    const leafBaseSkus = new Set(
                      leafScopeVariants
                        .map((v) => extractBaseParsikSku(v.sku))
                        .filter(Boolean),
                    );
                    const leafSharesSingleBaseSku =
                      isLeafDim &&
                      earlierDims.length > 0 &&
                      leafScopeVariants.length >= 2 &&
                      leafBaseSkus.size === 1;
                    const leafSharedStock = leafSharesSingleBaseSku
                      ? sumUniqueVariantStock(leafScopeVariants)
                      : 0;

                    // Detect numbered size groups (e.g. "سایز ۱ - ۳۸", "سایز ۱ - ۴۰", "سایز ۲ - ۴۴")
                    const parsedRows = isLeafDim
                      ? dim.values.map((val) => ({ val, parsed: parseNumberedSizeGroup(val.label) }))
                      : [];
                    const hasNumberedGroups =
                      isLeafDim &&
                      parsedRows.length >= 2 &&
                      parsedRows.every((row) => row.parsed !== null);

                    const renderAttrPill = (
                      val: { label: string; slug: string; hexColor?: string | null },
                      displayText: string,
                      compact: boolean,
                    ) => {
                      const isSelected = currentDimVal === val.label;
                      const otherSelected = (selectedVariant?.attributes ?? []).filter(
                        (a) => (a.attributeSlug || a.attributeName) !== dim.key,
                      );
                      const exactCombo = product.variants.find(
                        (v) =>
                          v.attributes.some(
                            (a) =>
                              (a.attributeSlug || a.attributeName) === dim.key &&
                              a.label === val.label,
                          ) &&
                          otherSelected.every((other) =>
                            v.attributes.some(
                              (a) =>
                                (a.attributeSlug || a.attributeName) ===
                                  (other.attributeSlug || other.attributeName) &&
                                a.label === other.label,
                            ),
                          ),
                      );
                      const anyWithVal = product.variants.filter((v) =>
                        v.attributes.some(
                          (a) =>
                            (a.attributeSlug || a.attributeName) === dim.key &&
                            a.label === val.label,
                        ),
                      );
                      const scopedGroupVariants =
                        earlierDims.length > 0
                          ? anyWithVal.filter((v) =>
                              earlierDims.every((ed) => {
                                const picked = selectedVariant?.attributes.find(
                                  (a) => (a.attributeSlug || a.attributeName) === ed.key,
                                )?.label;
                                if (!picked) return true;
                                return v.attributes.some(
                                  (a) => (a.attributeSlug || a.attributeName) === ed.key && a.label === picked,
                                );
                              }),
                            )
                          : anyWithVal;
                      const parentGroupPool =
                        scopedGroupVariants.length > 0 ? scopedGroupVariants : anyWithVal;
                      const comboExists = Boolean(exactCombo);
                      const displayStock = isLeafDim
                        ? (exactCombo ? exactCombo.stock : 0)
                        : sumUniqueVariantStock(parentGroupPool);
                      const anyInStock = parentGroupPool.some((v) => v.stock > 0);
                      const outOfStock = isLeafDim
                        ? (comboExists ? displayStock <= 0 : !anyInStock)
                        : displayStock <= 0;
                      const unavailableCombo = isLeafDim && !comboExists && anyWithVal.length > 0;
                      const isRecommended =
                        Boolean(effectiveRecommended) &&
                        val.label.includes(effectiveRecommended!);

                      return (
                        <button
                          key={`${dim.key}-${val.label}`}
                          type="button"
                          onClick={() => pickVariantForAttribute(dim.key, val.label)}
                          title={
                            unavailableCombo
                              ? 'این ترکیب با گزینه فعلی ثبت نشده؛ با کلیک به نزدیک‌ترین ترکیب موجود منتقل می‌شوید'
                              : outOfStock
                                ? 'ناموجود'
                                : undefined
                          }
                          className={`relative flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border text-xs font-bold transition ${
                            compact ? 'min-w-[46px] px-3 py-2' : 'px-3.5 py-2'
                          } ${
                            isSelected
                              ? outOfStock
                                ? 'border-amber-500 bg-amber-50 text-amber-900 shadow-sm'
                                : 'border-black bg-black text-white shadow-sm'
                              : unavailableCombo
                                ? 'border-dashed border-stone-200 bg-stone-50/60 text-stone-400 opacity-70 hover:border-stone-400 hover:opacity-100'
                                : outOfStock
                                  ? 'border-dashed border-stone-300 bg-stone-50 text-stone-400 line-through opacity-80 hover:border-amber-400 hover:opacity-100'
                                  : isRecommended
                                    ? 'border-brand bg-pink-50/50 text-brand ring-1 ring-brand/30'
                                    : 'border-line bg-white text-ink-heading hover:border-brand'
                          }`}
                        >
                          {isRecommended && !outOfStock && !unavailableCombo && (
                            <span className="pointer-events-none absolute -top-2.5 right-1/2 translate-x-1/2 whitespace-nowrap rounded-full bg-brand px-2 py-0.5 text-[9px] font-extrabold text-white shadow-sm">
                              پیشنهاد برای شما
                            </span>
                          )}
                          {dim.displayType === 'COLOR_SWATCH' && val.hexColor && (
                            <span
                              className="h-4 w-4 rounded-full border border-white shadow-sm ring-1 ring-black/20"
                              style={{ backgroundColor: val.hexColor }}
                            />
                          )}
                          <span>{displayText}</span>
                        </button>
                      );
                    };

                    if (hasNumberedGroups) {
                      const groupedMap = new Map<
                        string,
                        Array<{
                          val: { label: string; slug: string; hexColor?: string | null };
                          size: string;
                        }>
                      >();
                      for (const row of parsedRows) {
                        if (!row.parsed) continue;
                        const list = groupedMap.get(row.parsed.group) ?? [];
                        list.push({ val: row.val, size: row.parsed.size });
                        groupedMap.set(row.parsed.group, list);
                      }
                      const groupedEntries = Array.from(groupedMap.entries());

                      return (
                        <div key={dim.key} className="space-y-2.5">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                            <span className="font-bold text-ink-heading">
                              {dim.name}:{' '}
                              <span className="font-semibold text-brand">{currentDimVal || '—'}</span>
                            </span>
                          </div>
                          <div className="space-y-2">
                            {groupedEntries.map(([groupName, entries]) => {
                              const groupLabels = new Set(entries.map((e) => e.val.label));
                              const groupVariants = product.variants.filter(
                                (v) =>
                                  v.attributes.some(
                                    (a) =>
                                      (a.attributeSlug || a.attributeName) === dim.key &&
                                      groupLabels.has(a.label),
                                  ) &&
                                  earlierDims.every((ed) => {
                                    const picked = selectedVariant?.attributes.find(
                                      (a) => (a.attributeSlug || a.attributeName) === ed.key,
                                    )?.label;
                                    if (!picked) return true;
                                    return v.attributes.some(
                                      (a) => (a.attributeSlug || a.attributeName) === ed.key && a.label === picked,
                                    );
                                  }),
                              );
                              const groupStock = sumUniqueVariantStock(groupVariants);
                              return (
                                <div
                                  key={`${dim.key}-${groupName}`}
                                  className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-stone-100 bg-stone-50/50 px-3 py-2"
                                >
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="min-w-[46px] text-[11px] font-black text-stone-700">
                                      {groupName}:
                                    </span>
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      {entries.map(({ val, size }) => renderAttrPill(val, size, true))}
                                    </div>
                                  </div>
                                  {!isMinimalStockMode && groupVariants.length > 0 && (
                                    <span
                                      className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                                        groupStock <= 0
                                          ? 'bg-stone-200 text-stone-500'
                                          : groupStock <= 5
                                            ? 'bg-amber-50 text-amber-800 ring-1 ring-amber-200'
                                            : 'bg-emerald-50 text-emerald-700'
                                      }`}
                                    >
                                      {formatGroupStockLabel(groupStock)}
                                    </span>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    }

                    return (
                      <div key={dim.key} className="space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span className="font-bold text-ink-heading">
                            {dim.name}:{' '}
                            <span className="font-semibold text-brand">{currentDimVal || '—'}</span>
                          </span>
                          {!isMinimalStockMode && leafSharesSingleBaseSku && (
                            <span
                              className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                                leafSharedStock <= 0
                                  ? 'bg-stone-200 text-stone-500'
                                  : leafSharedStock <= 5
                                    ? 'bg-amber-50 text-amber-800 ring-1 ring-amber-200'
                                    : 'bg-emerald-50 text-emerald-700'
                              }`}
                            >
                              {formatGroupStockLabel(leafSharedStock)}
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {dim.values.map((val) => renderAttrPill(val, val.label, false))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <>
                  {!isMinimalStockMode && singleDimHasSharedSkus && (
                    <div className="flex justify-end pt-2">
                      <span
                        className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                          totalProductUniqueStock <= 0
                            ? 'bg-stone-200 text-stone-500'
                            : totalProductUniqueStock <= 5
                              ? 'bg-amber-50 text-amber-800 ring-1 ring-amber-200'
                              : 'bg-emerald-50 text-emerald-700'
                        }`}
                      >
                        {formatGroupStockLabel(totalProductUniqueStock)}
                      </span>
                    </div>
                  )}
                  <div className="grid grid-cols-3 gap-2 pt-2.5 sm:flex sm:flex-wrap sm:gap-2.5">
                    {[...product.variants]
                      .sort((a, b) => {
                        const labelA = a.attributes.map((x) => x.label).join(' ');
                        const labelB = b.attributes.map((x) => x.label).join(' ');
                        return labelA.localeCompare(labelB, 'fa', { numeric: true });
                      })
                      .map((variant) => {
                        const isSelected = variant.id === selectedVariant?.id;
                        const outOfStock = variant.stock <= 0;
                        const colorAttr = variant.attributes.find((a) => a.displayType === 'COLOR_SWATCH');
                        const labelText = variant.attributes.map((a) => a.label).join(' / ');
                        const effectiveRecommended = heightReset
                          ? customRecommendedSize
                          : (customRecommendedSize || user?.recommendedSize);
                        const isRecommended =
                          Boolean(effectiveRecommended) && labelText.includes(effectiveRecommended!);
                        const showSinglePillBadge =
                          !isMinimalStockMode && !singleDimHasSharedSkus;

                        return (
                          <button
                            key={variant.id}
                            type="button"
                            onClick={() => {
                              setSelectedVariantId(variant.id);
                              setQuantity(1);
                            }}
                            className={`relative flex flex-col items-center justify-center gap-1 rounded-lg border px-2 py-2 text-xs font-bold transition sm:flex-row sm:gap-2 sm:px-3.5 ${
                              isSelected
                                ? outOfStock
                                  ? 'border-amber-500 bg-amber-50 text-amber-900 shadow-sm'
                                  : 'border-black bg-black text-white shadow-sm'
                                : outOfStock
                                  ? 'border-dashed border-stone-300 bg-stone-50 text-stone-400 line-through opacity-80 hover:border-amber-400 hover:opacity-100'
                                  : isRecommended
                                    ? 'border-brand bg-pink-50/50 text-brand ring-1 ring-brand/30'
                                    : 'border-line bg-white text-ink-heading hover:border-brand'
                            }`}
                          >
                            {isRecommended && !outOfStock && (
                              <span className="pointer-events-none absolute -top-2.5 right-1/2 translate-x-1/2 whitespace-nowrap rounded-full bg-brand px-2 py-0.5 text-[9px] font-extrabold text-white shadow-sm">
                                پیشنهاد برای شما
                              </span>
                            )}
                            {colorAttr?.hexColor && (
                              <span
                                className="h-4 w-4 rounded-full border border-white shadow-sm ring-1 ring-black/20"
                                style={{ backgroundColor: colorAttr.hexColor }}
                              />
                            )}
                            <span>{labelText}</span>
                            {showSinglePillBadge && (
                              <span
                                className={`rounded px-1.5 py-0.5 text-[10px] ${
                                  outOfStock
                                    ? 'bg-gray-200 text-ink-muted'
                                    : isSelected
                                      ? 'bg-white/20 text-white'
                                      : 'bg-surface text-ink-muted'
                                }`}
                              >
                                {outOfStock
                                  ? 'ناموجود'
                                  : `${variant.stock.toLocaleString('fa-IR')} عدد`}
                              </span>
                            )}
                          </button>
                        );
                      })}
                  </div>
                </>
              )}

              {/* Unified Single Status Bar (replaces duplicate stock/urgency messages) */}
              {selectedVariant && (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-stone-200/80 bg-stone-50/70 px-3 py-2 text-[11px] text-stone-600">
                  <span className="truncate">
                    انتخاب فعلی: <b className="text-ink-heading">{variantLabel}</b>
                  </span>
                  {activeStock <= 0 ? (
                    <span className="inline-flex shrink-0 items-center gap-1.5 font-bold text-amber-700">
                      <span className="inline-block h-2 w-2 rounded-full bg-amber-500" aria-hidden="true" />
                      ناموجود
                    </span>
                  ) : activeStock <= 5 && activePrice > 0 ? (
                    <span className="inline-flex shrink-0 items-center gap-1.5 font-bold text-amber-700">
                      <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-amber-500" aria-hidden="true" />
                      تنها {activeStock.toLocaleString('fa-IR')} عدد باقی‌مانده
                    </span>
                  ) : (
                    <span className="inline-flex shrink-0 items-center gap-1.5 font-bold text-emerald-700">
                      <span className="inline-block h-2 w-2 rounded-full bg-emerald-500" aria-hidden="true" />
                      موجود در انبار
                    </span>
                  )}
                </div>
              )}

              {/* Admin-Only Diagnostics Strip (hidden from shoppers & Google) */}
              {isAdminOrStaff && selectedVariant && (
                <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-sky-200 bg-sky-50/70 px-3 py-1.5 text-[10px] font-bold text-sky-900">
                  <span className="rounded bg-sky-600 px-1.5 py-0.5 text-[9px] font-extrabold text-white">
                    ادمین
                  </span>
                  <span>
                    کد پارسیک:{' '}
                    <code dir="ltr" className="font-mono font-black">
                      {selectedBaseSku || selectedVariant.sku || '—'}
                    </code>
                    {selectedBaseSku && selectedVariant.sku && selectedVariant.sku !== selectedBaseSku && (
                      <code dir="ltr" className="mr-1 font-mono text-[9px] text-sky-700">
                        ({selectedVariant.sku})
                      </code>
                    )}
                  </span>
                  <span>
                    موجودی این کد: <b className="tabular-nums">{activeStock.toLocaleString('fa-IR')} عدد</b>
                  </span>
                  <span>
                    موجودی کل محصول: <b className="tabular-nums">{totalProductUniqueStock.toLocaleString('fa-IR')} عدد</b>
                  </span>
                  {sharedSkuCount > 1 && (
                    <span className="text-sky-700">
                      (مشترک بین {sharedSkuCount.toLocaleString('fa-IR')} سایز)
                    </span>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Quantity Stepper + Add to Cart CTA */}
          <div className="flex items-center gap-2.5 pt-2 sm:gap-3">
            {activeStock > 0 && activePrice > 0 && (
              <div className="flex h-12 shrink-0 items-center rounded-lg border border-line bg-white">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="flex h-full w-9 items-center justify-center text-ink-heading hover:text-brand sm:w-10"
                  aria-label="کاهش تعداد"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="w-8 text-center text-sm font-bold text-ink-heading sm:w-10">
                  {quantity.toLocaleString('fa-IR')}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(activeStock || 1, q + 1))}
                  className="flex h-full w-9 items-center justify-center text-ink-heading hover:text-brand sm:w-10"
                  aria-label="افزایش تعداد"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            )}

            {activeStock > 0 && activePrice > 0 ? (
              <button
                type="button"
                onClick={handleAddToCart}
                className="flex h-12 flex-1 items-center justify-center gap-2 rounded-lg bg-brand px-8 text-sm font-bold text-white shadow-sm transition hover:bg-brand-hover"
              >
                <ShoppingBag className="h-5 w-5" />
                <span>افزودن به سبد خرید</span>
              </button>
            ) : activeStock > 0 && activePrice <= 0 ? (
              <Link
                href="/contact-us"
                className="flex h-12 flex-1 items-center justify-center gap-2 rounded-lg border border-amber-300 bg-amber-50 px-8 text-sm font-bold text-amber-800 shadow-sm transition hover:bg-amber-100"
              >
                <span>استعلام قیمت / تماس با پشتیبانی</span>
              </Link>
            ) : (
              <button
                type="button"
                disabled={alertSaved}
                onClick={async () => {
                  if (!isAuthenticated || !token) {
                    toast.info('برای ثبت خبرم‌کن موجودی، ابتدا وارد حساب کاربری شوید.');
                    return;
                  }
                  try {
                    const res = await fetch(`${API_BASE}/account/stock-alerts`, {
                      method: 'POST',
                      headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${token}`,
                      },
                      body: JSON.stringify({
                        productId: product.id,
                        variantId: selectedVariant?.id,
                        variantLabel: variantLabel || 'همه سایزها',
                      }),
                    });
                    if (res.ok) {
                      setSavedAlertKeys((prev) => {
                        const next = new Set(prev);
                        next.add(currentAlertKey);
                        try {
                          window.localStorage.setItem(storageKey, JSON.stringify(Array.from(next)));
                        } catch {
                          // Ignore storage errors
                        }
                        return next;
                      });
                      toast.success('ثبت شد! به محض موجود شدن این سایز به شما اطلاع می‌دهیم.');
                    } else {
                      toast.error('خطا در ثبت اطلاع‌رسانی.');
                    }
                  } catch {
                    toast.error('ارتباط با سرور برقرار نشد.');
                  }
                }}
                className="flex h-12 w-full flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-amber-600 px-4 text-xs font-bold text-white shadow-sm transition hover:bg-amber-700 disabled:bg-emerald-600 sm:px-8 sm:text-sm"
              >
                <Bell className="h-4 w-4 shrink-0 sm:h-5 sm:w-5" />
                <span>
                  {alertSaved
                    ? 'درخواست اطلاع‌رسانی موجودی ثبت شد ✓'
                    : 'ناموجود — موجود شد خبرم کن'}
                </span>
              </button>
            )}
          </div>

          {/* Delivery Estimate & Order Tracking Bar */}
          {(ux.showDeliveryEstimate || ux.showOrderTrackingLink) && (
            <div className="flex flex-col items-stretch gap-2.5 rounded-xl border border-emerald-200/80 bg-emerald-50/60 px-3.5 py-3 text-xs sm:flex-row sm:items-center sm:justify-between sm:gap-2 sm:px-4 sm:py-2.5">
              {ux.showDeliveryEstimate ? (
                <div className="flex items-start gap-2 font-bold leading-5 text-emerald-900 sm:items-center">
                  <Truck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 sm:mt-0" />
                  <span>{ux.deliveryEstimateText}</span>
                </div>
              ) : <span />}
              {ux.showOrderTrackingLink && (
                <Link
                  href="/track-order"
                  className="inline-flex w-full shrink-0 items-center justify-center whitespace-nowrap rounded-lg bg-white/90 px-3 py-2 text-[11px] font-bold text-emerald-800 ring-1 ring-emerald-200/80 transition hover:bg-white hover:text-emerald-900 sm:w-auto sm:px-2.5 sm:py-1"
                >
                  پیگیری سفارش ←
                </Link>
              )}
            </div>
          )}

          {/* 2x3 Feature Highlights Grid (Matches Charghad PDP) */}
          <div className="mt-auto grid grid-cols-2 gap-2.5 pt-2 sm:grid-cols-3">
            {FEATURE_HIGHLIGHTS.map((feat) => (
              <div
                key={feat}
                className="flex items-center gap-2 rounded-lg bg-surface px-3 py-2.5 text-xs font-semibold text-ink-title"
              >
                <ShieldCheck className="h-4 w-4 shrink-0 text-brand" />
                <span>{feat}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 3 Tabs: توضیحات محصول | مشخصات محصول | نظرات کاربران */}
      {(() => {
        const validSpecs = (product.specs || []).filter(
          (spec) => spec && spec.label?.trim() && spec.value?.trim() && spec.label.trim() !== 'نام محصول',
        );
        const tabs = [
          { id: 'description', label: 'توضیحات محصول' },
          ...(validSpecs.length > 0 ? [{ id: 'specs', label: `مشخصات محصول (${validSpecs.length.toLocaleString('fa-IR')})` }] : []),
          { id: 'reviews', label: `نظرات کاربران (${reviews.length.toLocaleString('fa-IR')})` },
        ];
        const specsCard = validSpecs.length > 0 ? (
          <div className="overflow-hidden rounded-2xl border border-line-light bg-white">
            <div className="flex items-center gap-2.5 border-b border-line-light bg-stone-50/90 px-4 py-3 sm:px-5">
              <span className="h-4 w-1 rounded-full bg-brand" />
              <h3 className="text-sm font-extrabold text-ink-heading sm:text-base">
                مشخصات و ویژگی‌های محصول
              </h3>
            </div>
            <dl className="divide-y divide-line-light/80">
              {validSpecs.map((spec, idx) => (
                <div
                  key={`${spec.label}-${idx}`}
                  className={`grid grid-cols-1 gap-1 px-4 py-3 text-sm sm:grid-cols-[minmax(160px,220px)_1fr] sm:items-center sm:gap-6 sm:px-5 ${
                    idx % 2 === 1 ? 'bg-stone-50/60' : 'bg-white'
                  }`}
                >
                  <dt className="font-bold text-ink-muted">{spec.label}</dt>
                  <dd className="leading-7 font-semibold text-ink-heading">{spec.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        ) : null;

        return (
          <section className="mt-12 rounded-2xl border border-line-light bg-white p-4 sm:p-6">
            <div className="mb-6 grid grid-cols-3 gap-1.5 border-b border-line-light pb-3 sm:flex sm:flex-wrap sm:gap-2">
              {tabs.map((tab) => {
                const shortLabel = tab.label.replace(' محصول', '').replace(' کاربران', '');
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id as typeof activeTab)}
                    className={`cursor-pointer whitespace-nowrap rounded-pill px-2 py-2 text-center text-xs font-bold transition sm:px-5 sm:text-sm ${
                      activeTab === tab.id
                        ? 'bg-brand text-white'
                        : 'bg-surface text-ink-title hover:bg-surface-hover'
                    }`}
                  >
                    <span className="sm:hidden">{shortLabel}</span>
                    <span className="hidden sm:inline">{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {activeTab === 'specs' && specsCard}

            {activeTab === 'description' && (() => {
              const rawDescription = product.description || '';
              const shortcodeRegex = /(?:<p[^>]*>\s*)?\[(?:جدول-مشخصات|specs)\](?:\s*<\/p>)?/i;
              const hasShortcode = shortcodeRegex.test(rawDescription);

              if (rawDescription && hasShortcode) {
                const parts = rawDescription.split(shortcodeRegex);
                return (
                  <div className="max-w-4xl space-y-6">
                    {parts.map((chunk, idx) => (
                      <Fragment key={idx}>
                        {chunk.trim() ? (
                          <article
                            className="product-seo-content max-w-4xl"
                            dangerouslySetInnerHTML={{
                              __html: sanitizeHtml(chunk),
                            }}
                          />
                        ) : null}
                        {idx < parts.length - 1 && specsCard ? specsCard : null}
                      </Fragment>
                    ))}
                  </div>
                );
              }

              return (
                <div className="space-y-8">
                  {product.description ? (
                    <article
                      className="product-seo-content max-w-4xl"
                      dangerouslySetInnerHTML={{
                        __html: sanitizeHtml(product.description),
                      }}
                    />
                  ) : product.shortDescription ? (
                    <div
                      className="product-seo-content max-w-4xl [&_li]:mb-1.5 [&_ul]:list-disc [&_ul]:pr-5 [&_ul]:marker:text-brand"
                      dangerouslySetInnerHTML={{
                        __html: sanitizeHtml(product.shortDescription, {
                          allowedTags: ['p', 'br', 'ul', 'ol', 'li', 'strong', 'b', 'em', 'i', 'span'],
                          allowedAttributes: {},
                        }),
                      }}
                    />
                  ) : null}
                  {specsCard && <div className="max-w-4xl">{specsCard}</div>}
                  {Array.isArray(product.tags) && product.tags.length > 0 && (
                    <div className="flex max-w-4xl flex-wrap items-center gap-2 border-t border-stone-100 pt-5">
                      <span className="text-xs font-extrabold text-stone-600">برچسب‌ها:</span>
                      {product.tags.map((tag) => (
                        <Link
                          key={tag.id}
                          href={`/tag/${encodeURIComponent(tag.slug)}`}
                          className="rounded-full border border-stone-200 bg-stone-50 px-3 py-1 text-xs font-bold text-stone-700 transition hover:border-brand hover:bg-pink-50 hover:text-brand"
                        >
                          # {tag.name}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              );
            })()}

        {activeTab === 'reviews' && (
          <div id="product-reviews-anchor" className="grid scroll-mt-28 grid-cols-1 gap-8 lg:grid-cols-12">
            {/* Digikala-style Summary Card */}
            <div className="rounded-xl bg-surface p-5 lg:col-span-4">
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-extrabold text-ink-heading">
                  {avgRating.toLocaleString('fa-IR')}
                </span>
                <span className="text-sm text-ink-muted">از ۵</span>
              </div>
              <div className="mt-2 flex items-center gap-1 text-star">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star
                    key={i}
                    className={`h-4 w-4 ${i < Math.round(avgRating) ? 'fill-current' : 'text-gray-300'}`}
                  />
                ))}
              </div>
              {reviews.length > 0 ? (
                <p className="mt-3 flex items-center gap-1.5 text-xs font-bold text-green-700">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>{recommendPercent.toLocaleString('fa-IR')}٪ از خریداران این محصول را پیشنهاد کرده‌اند</span>
                </p>
              ) : (
                <p className="mt-3 text-xs text-stone-500">
                  هنوز دیدگاهی برای این محصول ثبت نشده است. اولین نفر باشید!
                </p>
              )}
              <button
                type="button"
                onClick={() => setReviewModalOpen(true)}
                className="mt-5 w-full cursor-pointer rounded-lg border border-brand py-2.5 text-xs font-bold text-brand transition hover:bg-brand hover:text-white"
              >
                ثبت دیدگاه جدید
              </button>
            </div>

            {/* Review Cards */}
            <div className="space-y-4 lg:col-span-8">
              {reviews.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-stone-200 bg-stone-50/50 p-10 text-center">
                  <Star className="mx-auto h-7 w-7 text-stone-300" />
                  <p className="mt-2 text-sm font-bold text-stone-600">هنوز دیدگاهی ثبت نشده است</p>
                  <p className="mt-1 text-xs text-stone-400">اولین نفری باشید که تجربه خرید خود را با دیگران به اشتراک می‌گذارد.</p>
                </div>
              ) : (
                reviews.map((rev) => {
                  const formattedDate = (() => {
                    if (!rev.createdAt) return '';
                    const d = new Date(rev.createdAt);
                    if (Number.isNaN(d.getTime())) return rev.createdAt;
                    return new Intl.DateTimeFormat('fa-IR', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                    }).format(d);
                  })();
                  const initials = (rev.authorName || 'ک').trim().charAt(0);
                  return (
                    <article
                      key={rev.id}
                      className="rounded-2xl border border-stone-200/90 bg-white p-5 shadow-2xs transition hover:border-stone-300"
                    >
                      {/* Header: Avatar + Author + Badges + Date */}
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-pink-50 text-sm font-black text-brand ring-1 ring-pink-100">
                            {initials}
                          </div>
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-sm font-extrabold text-stone-900">{rev.authorName}</span>
                              {rev.isVerifiedBuyer && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 ring-1 ring-emerald-200/70">
                                  <CheckCircle2 className="h-3 w-3" />
                                  خریدار واقعی
                                </span>
                              )}
                              <span
                                className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                  rev.isRecommended
                                    ? 'bg-emerald-50/70 text-emerald-700'
                                    : 'bg-rose-50/70 text-rose-700'
                                }`}
                              >
                                {rev.isRecommended ? 'پیشنهاد می‌کنم' : 'پیشنهاد نمی‌کنم'}
                              </span>
                            </div>
                            {/* Per-review Star Rating */}
                            <div className="mt-1 flex items-center gap-0.5 text-amber-400" aria-label={`امتیاز ${rev.rating} از ۵`}>
                              {[1, 2, 3, 4, 5].map((n) => (
                                <Star
                                  key={n}
                                  className={`h-3.5 w-3.5 ${n <= rev.rating ? 'fill-current' : 'text-stone-200'}`}
                                />
                              ))}
                              <span className="mr-1.5 text-[11px] font-bold text-stone-500">
                                {rev.rating.toLocaleString('fa-IR')} از ۵
                              </span>
                            </div>
                          </div>
                        </div>

                        {formattedDate && (
                          <time className="text-[11px] font-medium text-stone-400">{formattedDate}</time>
                        )}
                      </div>

                      {/* Review Content */}
                      <div className="mt-4">
                        {rev.title && (
                          <h4 className="text-sm font-extrabold text-stone-900">{rev.title}</h4>
                        )}
                        <p className="mt-1.5 text-sm leading-7 text-stone-600">{rev.body}</p>
                      </div>

                      {/* Official Store Reply */}
                      {rev.storeReply && (
                        <div className="mt-4 rounded-2xl border border-pink-100 bg-pink-50/40 p-3.5">
                          <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-brand">
                            <Sparkles className="h-3.5 w-3.5" />
                            <span>پاسخ رسمی حجاب‌سرای چارقد</span>
                          </div>
                          <p className="mt-1.5 text-xs leading-6 text-stone-700">{rev.storeReply}</p>
                        </div>
                      )}
                    </article>
                  );
                })
              )}
            </div>
          </div>
        )}
          </section>
        );
      })()}

      {recent.length > 0 && (
        <section className="mt-10 rounded-3xl bg-gray-100 p-4 sm:p-5">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="text-base font-extrabold text-ink-heading sm:text-lg">اخیراً دیده‌اید</h2>
            {recent.length > 2 && (
              <div className="flex items-center gap-1.5 lg:hidden">
                <button
                  type="button"
                  aria-label="محصول قبلی"
                  onClick={() => {
                    const el = recentSliderRef.current;
                    if (!el) return;
                    el.scrollBy({ left: el.clientWidth * 0.9, behavior: 'smooth' });
                  }}
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-stone-200 bg-white text-stone-700 shadow-2xs transition active:scale-95 hover:border-brand/40 hover:text-brand"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  aria-label="محصول بعدی"
                  onClick={() => {
                    const el = recentSliderRef.current;
                    if (!el) return;
                    el.scrollBy({ left: -el.clientWidth * 0.9, behavior: 'smooth' });
                  }}
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-stone-200 bg-white text-stone-700 shadow-2xs transition active:scale-95 hover:border-brand/40 hover:text-brand"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
          <div
            ref={recentSliderRef}
            onPointerDown={(e) => {
              const el = recentSliderRef.current;
              if (!el || e.pointerType === 'touch') return;
              recentDragRef.current = { active: true, startX: e.clientX, scrollLeft: el.scrollLeft };
            }}
            onPointerMove={(e) => {
              const el = recentSliderRef.current;
              if (!el || !recentDragRef.current.active) return;
              el.scrollLeft = recentDragRef.current.scrollLeft - (e.clientX - recentDragRef.current.startX);
            }}
            onPointerUp={() => { recentDragRef.current.active = false; }}
            onPointerLeave={() => { recentDragRef.current.active = false; }}
            className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-1 select-none [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:grid lg:grid-cols-5 lg:gap-3.5 lg:overflow-visible lg:pb-0"
          >
            {recent.map((item) => (
              <div key={item.id} className="w-[calc(50%-6px)] shrink-0 snap-start sm:w-[calc(33.333%-8px)] lg:w-auto lg:shrink">
                <ProductCard product={item} />
              </div>
            ))}
          </div>
        </section>
      )}
      {relatedProducts.length > 0 && (
        <section className="mt-8 rounded-3xl bg-gray-100 p-4 sm:p-5">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="text-base font-extrabold text-ink-heading sm:text-lg">محصولات مرتبط</h2>
            {relatedProducts.length > 2 && (
              <div className="flex items-center gap-1.5 lg:hidden">
                <button
                  type="button"
                  aria-label="محصول قبلی"
                  onClick={() => {
                    const el = relatedSliderRef.current;
                    if (!el) return;
                    el.scrollBy({ left: el.clientWidth * 0.9, behavior: 'smooth' });
                  }}
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-stone-200 bg-white text-stone-700 shadow-2xs transition active:scale-95 hover:border-brand/40 hover:text-brand"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  aria-label="محصول بعدی"
                  onClick={() => {
                    const el = relatedSliderRef.current;
                    if (!el) return;
                    el.scrollBy({ left: -el.clientWidth * 0.9, behavior: 'smooth' });
                  }}
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-stone-200 bg-white text-stone-700 shadow-2xs transition active:scale-95 hover:border-brand/40 hover:text-brand"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
          <div
            ref={relatedSliderRef}
            onPointerDown={(e) => {
              const el = relatedSliderRef.current;
              if (!el || e.pointerType === 'touch') return;
              relatedDragRef.current = { active: true, startX: e.clientX, scrollLeft: el.scrollLeft };
            }}
            onPointerMove={(e) => {
              const el = relatedSliderRef.current;
              if (!el || !relatedDragRef.current.active) return;
              el.scrollLeft = relatedDragRef.current.scrollLeft - (e.clientX - relatedDragRef.current.startX);
            }}
            onPointerUp={() => { relatedDragRef.current.active = false; }}
            onPointerLeave={() => { relatedDragRef.current.active = false; }}
            className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-1 select-none [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:grid lg:grid-cols-5 lg:gap-3.5 lg:overflow-visible lg:pb-0"
          >
            {relatedProducts.map((item) => (
              <div key={item.id} className="w-[calc(50%-6px)] shrink-0 snap-start sm:w-[calc(33.333%-8px)] lg:w-auto lg:shrink">
                <ProductCard product={item} />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Sticky Bottom Add-to-Cart Bar (Desktop) */}
      <div className="fixed right-0 bottom-0 left-0 z-30 hidden border-t border-line-light bg-white/95 py-3 shadow-lg backdrop-blur lg:block">
        <div className="store-container flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <img
              src={product.imageUrl}
              alt={product.imageAlts?.[product.imageUrl] || product.title}
              className="h-10 w-10 rounded-lg object-cover object-top"
            />
            <div>
              <p className="text-sm font-bold text-ink-heading">{product.title}</p>
              <p className="text-xs text-ink-muted">{variantLabel || product.categoryName}</p>
            </div>
          </div>

          <div className="flex items-center gap-5">
            <div className={`flex items-center gap-1.5 text-xs ${activeStock > 0 && activePrice > 0 ? 'text-green-700' : 'text-stone-500'}`}>
              <Truck className="h-4 w-4" />
              <span>{activeStock > 0 && activePrice > 0 ? 'آماده ارسال' : activeStock > 0 ? 'استعلام قیمت' : 'ناموجود'}</span>
            </div>
            <span className={`text-base font-extrabold ${activePrice > 0 ? 'text-brand' : 'text-stone-500'}`}>
              {activePrice > 0 ? `${formatToman(activePrice)} تومان` : activeStock > 0 ? 'تماس بگیرید' : 'ناموجود'}
            </span>
            <button
              type="button"
              disabled={activeStock <= 0 || activePrice <= 0}
              onClick={handleAddToCart}
              className="rounded-lg bg-brand px-6 py-2.5 text-xs font-bold text-white transition hover:bg-brand-hover disabled:bg-gray-300"
            >
              افزودن به سبد خرید
            </button>
          </div>
        </div>
      </div>

      {/* Size Guide Modal */}
      {sizeGuideOpen && product.sizeGuideRows && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between border-b border-line-light pb-3">
              <h3 className="text-base font-extrabold text-ink-heading">
                {product.sizeGuideTitle || 'راهنمای انتخاب سایز'}
              </h3>
              <button
                type="button"
                aria-label="بستن راهنمای سایز"
                onClick={() => setSizeGuideOpen(false)}
                className="rounded-full p-1 text-ink-muted hover:bg-surface hover:text-ink-heading"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <table className="w-full overflow-hidden rounded-lg border border-line-light text-right text-sm">
              <thead className="bg-surface text-xs font-bold text-ink-heading">
                <tr>
                  <th className="px-4 py-2.5">قد شما</th>
                  <th className="px-4 py-2.5">سایز پیشنهادی</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line-light">
                {product.sizeGuideRows.map((row) => (
                  <tr key={row.size}>
                    <td className="px-4 py-2.5 text-ink-body">{row.height}</td>
                    <td className="px-4 py-2.5 font-bold text-brand">{row.size}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Lightbox Zoom Modal */}
      {lightboxOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setLightboxOpen(false)}
        >
          <button
            type="button"
            aria-label="بستن بزرگنمایی"
            onClick={() => setLightboxOpen(false)}
            className="absolute top-5 left-5 z-10 rounded-full bg-white/15 p-2 text-white hover:bg-brand"
          >
            <X className="h-6 w-6" />
          </button>
          <img
            src={currentImage}
            alt={product.imageAlts?.[currentImage] || product.title}
            {...swipe}
            className="max-h-[88vh] max-w-[90vw] cursor-zoom-in rounded-xl bg-white object-contain shadow-2xl transition-transform"
            style={{transform:zoom?'scale(2)':'none'}}
            onClick={event => {event.stopPropagation();setZoom(!zoom);}}
          />
        </div>
      )}

      {/* Submit Review Modal */}
      <AnimatePresence>
        {reviewModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
            onClick={() => setReviewModalOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94 }}
              transition={{ duration: 0.22 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl"
            >
              <div className="mb-4 flex items-center justify-between border-b border-line-light pb-3">
                <div>
                  <h3 className="text-base font-extrabold text-ink-heading">ثبت دیدگاه جدید</h3>
                  <p className="text-xs text-ink-muted">{product.title}</p>
                </div>
                <button
                  type="button"
                  aria-label="بستن فرم دیدگاه"
                  onClick={() => setReviewModalOpen(false)}
                  className="cursor-pointer rounded-full p-1 text-ink-muted hover:bg-surface hover:text-ink-heading"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form noValidate onSubmit={handleSubmitReview} className="space-y-4">
                {/* Star Rating */}
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-ink-heading">
                    امتیاز شما به این محصول:
                  </label>
                  <div className="flex items-center gap-1.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setReviewRating(star)}
                        className="cursor-pointer p-0.5 transition hover:scale-110"
                        aria-label={`امتیاز ${star} از ۵`}
                      >
                        <Star
                          className={`h-6 w-6 ${
                            star <= reviewRating ? 'fill-star text-star' : 'text-gray-300'
                          }`}
                        />
                      </button>
                    ))}
                    <span className="mr-2 text-xs font-bold text-ink-heading">
                      {reviewRating.toLocaleString('fa-IR')} از ۵
                    </span>
                  </div>
                </div>

                {/* Recommend Toggle */}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setReviewRecommended(true)}
                    className={`cursor-pointer rounded-lg border py-2 text-xs font-bold transition ${
                      reviewRecommended
                        ? 'border-green-600 bg-green-50 text-green-700'
                        : 'border-line bg-surface text-ink-muted'
                    }`}
                  >
                    خریدش را پیشنهاد می‌کنم
                  </button>
                  <button
                    type="button"
                    onClick={() => setReviewRecommended(false)}
                    className={`cursor-pointer rounded-lg border py-2 text-xs font-bold transition ${
                      !reviewRecommended
                        ? 'border-red-500 bg-red-50 text-red-600'
                        : 'border-line bg-surface text-ink-muted'
                    }`}
                  >
                    پیشنهاد نمی‌کنم
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-bold text-ink-heading">نام شما</label>
                    <input
                      type="text"
                      value={reviewAuthor}
                      onChange={(e) => setReviewAuthor(e.target.value)}
                      placeholder="مثلاً زهرا محمدی"
                      className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-xs text-ink-heading focus:border-brand focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-ink-heading">عنوان دیدگاه</label>
                    <input
                      type="text"
                      value={reviewTitle}
                      onChange={(e) => setReviewTitle(e.target.value)}
                      placeholder="مثلاً کیفیت عالی و دوخت تمیز"
                      className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-xs text-ink-heading focus:border-brand focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-ink-heading">
                    متن دیدگاه <span className="text-brand">*</span>
                  </label>
                  <textarea
                    rows={4}
                    value={reviewBody}
                    onChange={(e) => setReviewBody(e.target.value)}
                    placeholder="تجربه خود را درباره کیفیت پارچه، قدبندی و دوخت این محصول بنویسید..."
                    className="w-full rounded-lg border border-line bg-surface p-3 text-xs leading-6 text-ink-heading focus:border-brand focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full cursor-pointer rounded-lg bg-brand py-3 text-xs font-bold text-white shadow-sm transition hover:bg-brand-hover"
                >
                  ثبت دیدگاه
                </button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Complete the Look (Bundle Set) */}
      {ux.showCompleteTheLook && complementaryProducts.length > 0 && (
        <CompleteTheLook
          mainProduct={product}
          complementary={complementaryProducts}
          title={
            !ux.completeTheLookTitle || ux.completeTheLookTitle === 'ست پیشنهادی با این محصول'
              ? 'محصولاتی که توی این ست استفاده شدن'
              : ux.completeTheLookTitle
          }
        />
      )}

      {/* Chador Model Comparison & Contextual Size Assistant Modals */}
      <ChadorComparisonModal open={comparisonOpen} onClose={() => setComparisonOpen(false)} />
      <VirtualTryOnModal
        open={tryOnOpen}
        onClose={() => setTryOnOpen(false)}
        config={virtualTryOn}
        productTitle={product.title}
        galleryImages={galleryImages}
        initialGarmentImage={currentImage}
        apiBase={API_BASE}
        token={token}
        onAddToCart={handleAddToCart}
      />
      <QuickSizeAssistantModal
        open={sizeAssistantOpen}
        onClose={() => setSizeAssistantOpen(false)}
        initialHeight={customHeightCm || user?.heightCm || 162}
        token={token}
        apiBase={API_BASE}
        onSelectSize={(size, newHeight) => {
          setHeightReset(false);
          setCustomHeightCm(newHeight);
          setCustomRecommendedSize(size);
          const match = product.variants.find(
            (v) => v.stock > 0 && v.attributes.some((a) => a.label.includes(size) || a.slug === size),
          );
          if (match) {
            setSelectedVariantId(match.id);
            setQuantity(1);
          }
        }}
        onResetSize={() => {
          setHeightReset(true);
          setCustomHeightCm(null);
          setCustomRecommendedSize(null);
        }}
      />

      {/* Sticky Mobile Buy Bar (appears above bottom nav only after scrolling past hero) */}
      {ux.showStickyBuyBar && (
        <div
          className={`fixed inset-x-0 bottom-[60px] z-30 border-t border-stone-200 bg-white/95 px-4 py-2.5 shadow-[0_-8px_24px_rgba(0,0,0,0.08)] backdrop-blur-md transition-all duration-300 lg:hidden ${
            showMobileStickyBar ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-full opacity-0'
          }`}
        >
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="truncate text-[11px] text-stone-500">{variantLabel || product.title}</div>
              <div className="text-sm font-black text-[#1C1917]">
                {activeStock > 0
                  ? activePrice > 0
                    ? `${formatToman(activePrice)} تومان`
                    : 'استعلام قیمت'
                  : 'ناموجود'}
              </div>
            </div>
            {activeStock > 0 && activePrice > 0 ? (
              <button
                type="button"
                onClick={handleAddToCart}
                className="flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl bg-brand px-5 py-2.5 text-xs font-bold text-white shadow-sm active:scale-95"
              >
                <ShoppingBag className="h-4 w-4" />
                <span>افزودن به سبد</span>
              </button>
            ) : activeStock > 0 && activePrice <= 0 ? (
              <Link
                href="/contact-us"
                className="shrink-0 rounded-xl bg-amber-500 px-4 py-2.5 text-xs font-bold text-white"
              >
                استعلام قیمت
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => window.scrollTo({ top: 300, behavior: 'smooth' })}
                className={`shrink-0 rounded-xl px-4 py-2.5 text-xs font-bold text-white ${
                  alertSaved ? 'bg-emerald-600' : 'bg-amber-600'
                }`}
              >
                {alertSaved ? 'خبرم‌کن ثبت شد ✓' : 'موجود شد خبرم کن'}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
