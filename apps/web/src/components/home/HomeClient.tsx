'use client';

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  Layers,
  Play,
  ShoppingCart,
  Sparkles,
  Star,
  Truck,
  X,
} from 'lucide-react';
import {
  SITE_ASSETS,
  formatToman,
} from '@/lib/catalog';
import type { StoreProduct } from '@/lib/catalog';
import { fetchLiveProducts } from '@/lib/api';
import { optimizedMediaUrl } from '@/lib/media-settings';
import { ProductCard } from '@/components/shop/ProductCard';
import { SmartSizeFinder } from '@/components/v2/SmartSizeFinder';
import { VideoTestimonialsSection } from '@/components/shared/VideoTestimonialsSection';
import { EmblaHeroSlider } from '@/components/shared/EmblaHeroSlider';
import { useSiteConfig } from '@/context/SiteConfigContext';
import { useAuth } from '@/context/AuthContext';
import type { MagazineArticle } from '@/data/magazine';
import type { PageContent } from '@/lib/page-content';
import type { HomeCatalog } from '@/lib/home-catalog';
import type { HomeSectionId } from '@/lib/home-builder';
import {
  LUXURY_EASE,
  Reveal,
} from '@/components/motion/MotionPrimitives';

const VALUE_PROPS = [
  { title: 'qualityTitle', text: 'qualityText', icon: Sparkles },
  { title: 'shoppingTitle', text: 'shoppingText', icon: ShoppingCart },
  { title: 'varietyTitle', text: 'varietyText', icon: Layers },
  { title: 'shippingTitle', text: 'shippingText', icon: Truck },
] as const;

const V1_HERO_SLIDES = [
  {
    id: 1,
    badge: 'کالکشن پاییز و زمستان ۱۴۰۵',
    title: 'حجاب‌سرای چارقد',
    highlight: 'زیبایی و وقار در یک انتخاب خاص',
    subtitle: 'بیش از ۱۰۰۰ مدل چادر، عبا، شال و روسری با دوخت مزونی و تضمین اصالت پارچه.',
    ctaText: 'مشاهده کالکشن جدید',
    ctaHref: '/shop',
    secondaryText: 'کالکشن چادر',
    secondaryHref: '/chador',
    imageUrl: '/images/wp-migrated/03-4.webp',
    chipTitle: 'تضمین اصالت پارچه',
    chipSub: 'کرپ الیزه، کن‌کن ژاپنی و ابریشم',
  },
  {
    id: 2,
    badge: 'پرفروش‌ترین‌های چادر مشکی',
    title: 'چادرهای مجلسی و روزمره',
    highlight: 'مشکی پرکلاغی با ریزش بی‌نقص',
    subtitle: 'قدبندی دقیق از ۱۵۰ تا ۱۷۵ سانتی‌متر به همراه ضمانت اصالت پارچه و دوخت مزونی.',
    ctaText: 'خرید چادر مشکی',
    ctaHref: '/chador',
    secondaryText: 'راهنمای قدبندی',
    secondaryHref: '/shop',
    imageUrl: '/images/categories/chador-1.webp',
    chipTitle: 'قدبندی دقیق ۱۵۰ تا ۱۷۵',
    chipSub: 'دوخت اختصاصی مزون چارقد',
  },
  {
    id: 3,
    badge: 'جدیدترین عباهای مزونی',
    title: 'مانتو و عباهای جده',
    highlight: 'طراحی آزاد، سبک و چهارفصل',
    subtitle: 'مدل‌های شیک و پرطرفدار لعیا، رز بارانی و احلام با خرجکار ظریف دست‌دوز.',
    ctaText: 'مشاهده عبا و مانتو',
    ctaHref: '/abaya-manteau',
    secondaryText: 'عبا جده مدل لعیا',
    secondaryHref: '/product/aba-jeddah-laya-georgette',
    imageUrl: '/images/categories/abaya-manteau-1.webp',
    chipTitle: 'ارسال سریع سراسری',
    chipSub: 'رایگان برای سفارش بالای ۲ میلیون',
  },
];

export function HomeClient({ articles, content, catalog }: { articles: MagazineArticle[]; content: PageContent<'home'>; catalog: HomeCatalog }) {
  const { banners, ux, homeCategories, media } = useSiteConfig();
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN' || user?.role === 'STAFF';
  const productTabs = ux.homeProductTabs.filter((tab) => tab.enabled);
  const [newTab, setNewTab] = useState('all');
  const [offerTab, setOfferTab] = useState<'special' | 'healthy99'>('special');
  const [healthy99Products, setHealthy99Products] = useState<StoreProduct[]>([]);
  const [loadingHealthy99, setLoadingHealthy99] = useState(false);
  const offersSliderRef = useRef<HTMLDivElement>(null);
  const offersDragRef = useRef({ active: false, startX: 0, scrollLeft: 0 });
  const [activeOfferSlide, setActiveOfferSlide] = useState(0);
  const newSliderRef = useRef<HTMLDivElement>(null);
  const newDragRef = useRef({ active: false, startX: 0, scrollLeft: 0, moved: false });
  const [isDraggingNew, setIsDraggingNew] = useState(false);
  const [newCanPrev, setNewCanPrev] = useState(false);
  const [newCanNext, setNewCanNext] = useState(false);
  const [newPageCount, setNewPageCount] = useState(1);
  const [newActivePage, setNewActivePage] = useState(0);
  const [tabProducts, setTabProducts] = useState<Record<string, StoreProduct[]>>(() => ({
    all: catalog.latest.all,
    chador: catalog.latest.chador,
    manto: catalog.latest.manto,
    scarf: catalog.latest.scarf,
  }));
  const [secondsLeft, setSecondsLeft] = useState(6 * 3600 + 24 * 60 + 59);

  const hb = ux.homeBuilder;
  const txt = (key: keyof typeof hb.texts, fallback: string) =>
    hb.texts[key]?.trim() || fallback;
  const spacingClass =
    hb.sectionSpacing === 'compact'
      ? 'space-y-8 py-4'
      : hb.sectionSpacing === 'relaxed'
        ? 'space-y-20 py-8'
        : 'space-y-14 py-6';
  const getTitleStyle = (secId: HomeSectionId, extra?: CSSProperties): CSSProperties | undefined => {
    const st = hb.styles[secId];
    const color = st?.titleColor || hb.globalTitleColor || undefined;
    const fontSize = st?.titleSizePx ?? hb.globalTitleSizePx ?? undefined;
    const merged: CSSProperties = {
      ...(color ? { color } : {}),
      ...(fontSize ? { fontSize: `${fontSize}px` } : {}),
      ...(extra || {}),
    };
    return Object.keys(merged).length > 0 ? merged : undefined;
  };
  const getTextStyle = (secId: HomeSectionId, extra?: CSSProperties): CSSProperties | undefined => {
    const st = hb.styles[secId];
    const color = st?.textColor || hb.globalTextColor || undefined;
    const fontSize = st?.subtitleSizePx ?? undefined;
    const merged: CSSProperties = {
      ...(color ? { color } : {}),
      ...(fontSize ? { fontSize: `${fontSize}px` } : {}),
      ...(extra || {}),
    };
    return Object.keys(merged).length > 0 ? merged : undefined;
  };
  const getSectionBoxStyle = (secId: HomeSectionId): CSSProperties | undefined => {
    const st = hb.styles[secId];
    if (!st?.bgColor) return undefined;
    if (st.bgColorEnd) {
      return { background: `linear-gradient(135deg, ${st.bgColor}, ${st.bgColorEnd})` };
    }
    return { backgroundColor: st.bgColor };
  };

  useEffect(() => {
    const computeInitialSeconds = () => {
      if (!hb.offersTimerEnabled) return 0;
      if (hb.offersTimerMode === 'fixed' && hb.offersTimerEndAt) {
        const target = Date.parse(hb.offersTimerEndAt);
        if (Number.isFinite(target)) {
          return Math.max(0, Math.floor((target - Date.now()) / 1000));
        }
      }
      return Math.max(1, hb.offersTimerRollingHours || 6) * 3600;
    };
    setSecondsLeft(computeInitialSeconds());
    if (!hb.offersTimerEnabled) return;
    const countdown = setInterval(() => {
      if (hb.offersTimerMode === 'fixed' && hb.offersTimerEndAt) {
        const target = Date.parse(hb.offersTimerEndAt);
        if (Number.isFinite(target)) {
          setSecondsLeft(Math.max(0, Math.floor((target - Date.now()) / 1000)));
          return;
        }
      }
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : Math.max(1, hb.offersTimerRollingHours || 6) * 3600));
    }, 1000);
    return () => clearInterval(countdown);
  }, [hb.offersTimerEnabled, hb.offersTimerMode, hb.offersTimerEndAt, hb.offersTimerRollingHours]);

  useEffect(() => {
    if (!hb.showHealthy99Tab && offerTab === 'healthy99') {
      setOfferTab('special');
    }
  }, [hb.showHealthy99Tab, offerTab]);

  useEffect(() => {
    if (!productTabs.some((tab) => tab.id === newTab)) {
      setNewTab(productTabs[0]?.id || 'all');
    }
  }, [newTab, productTabs]);

  useEffect(() => {
    const tab = productTabs.find((item) => item.id === newTab);
    if (!tab || Object.prototype.hasOwnProperty.call(tabProducts, tab.id)) return;
    let active = true;
    fetchLiveProducts(
      tab.categorySlug
        ? { category: tab.categorySlug, includeDescendants: true, sort: 'newest', limit: 8 }
        : { sort: 'newest', limit: 8 },
      [],
    ).then((products) => {
      if (active) setTabProducts((current) => ({ ...current, [tab.id]: products }));
    });
    return () => {
      active = false;
    };
  }, [newTab, productTabs, tabProducts]);

  useEffect(() => {
    let active = true;
    setLoadingHealthy99(true);
    fetchLiveProducts(
      { category: 'healthy-99', includeDescendants: true, sort: 'newest', limit: 12 },
      [],
    )
      .then((products) => {
        if (active) setHealthy99Products(products);
      })
      .finally(() => {
        if (active) setLoadingHealthy99(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const hours = String(Math.floor(secondsLeft / 3600)).padStart(2, '0');
  const minutes = String(Math.floor((secondsLeft % 3600) / 60)).padStart(2, '0');
  const seconds = String(secondsLeft % 60).padStart(2, '0');

  const activeProductTab = productTabs.find((tab) => tab.id === newTab) || productTabs[0];
  const newProducts = (tabProducts[newTab] || []).slice(0, hb.productsLimit);

  const getNewSliderStep = (el: HTMLDivElement) => {
    const gap = parseFloat(getComputedStyle(el).columnGap || getComputedStyle(el).gap || '20') || 20;
    return el.clientWidth + gap;
  };

  const updateNewSliderMetrics = () => {
    const el = newSliderRef.current;
    if (!el) {
      setNewCanPrev(false);
      setNewCanNext(false);
      setNewPageCount(1);
      setNewActivePage(0);
      return;
    }
    const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
    const absScroll = Math.abs(el.scrollLeft);
    const step = Math.max(1, getNewSliderStep(el));
    const pages = maxScroll > 6 ? Math.max(2, Math.round(maxScroll / step) + 1) : 1;
    setNewCanPrev(absScroll > 6);
    setNewCanNext(absScroll < maxScroll - 6);
    setNewPageCount(pages);
    setNewActivePage(Math.min(pages - 1, Math.round(absScroll / step)));
  };

  useEffect(() => {
    const el = newSliderRef.current;
    if (el) el.scrollTo({ left: 0, behavior: 'auto' });
    const raf = requestAnimationFrame(updateNewSliderMetrics);
    const onResize = () => updateNewSliderMetrics();
    window.addEventListener('resize', onResize);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
    };
  }, [newTab, newProducts.length]);

  useEffect(() => {
    if (!isDraggingNew) return;
    const onMove = (e: PointerEvent) => {
      const el = newSliderRef.current;
      if (!el || !newDragRef.current.active) return;
      const dx = e.clientX - newDragRef.current.startX;
      if (Math.abs(dx) > 6) newDragRef.current.moved = true;
      el.scrollLeft = newDragRef.current.scrollLeft - dx;
    };
    const onUp = () => {
      newDragRef.current.active = false;
      setIsDraggingNew(false);
      // Keep moved flag for this tick so click capture blocks accidental navigation
      window.setTimeout(() => {
        newDragRef.current.moved = false;
      }, 0);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, [isDraggingNew]);

  const scrollNewByPage = (direction: 'prev' | 'next') => {
    const el = newSliderRef.current;
    if (!el) return;
    const step = getNewSliderStep(el);
    const delta = direction === 'prev' ? step : -step;
    el.scrollBy({ left: delta, behavior: 'smooth' });
  };

  const specialProducts = offerTab === 'special' ? catalog.offers : healthy99Products;
  const switchOfferTab = (next: 'special' | 'healthy99') => {
    setOfferTab(next);
    setActiveOfferSlide(0);
    if (offersSliderRef.current) {
      offersSliderRef.current.scrollTo({ left: 0, behavior: 'smooth' });
    }
  };
  const promoRow1 = banners.some((banner) => banner.placement === 'PROMO_2COL')
    ? banners
        .filter((banner) => banner.placement === 'PROMO_2COL')
        .map((banner) => ({
          id: banner.id,
          title: banner.title || 'کالکشن چارقد',
          subtitle: banner.subtitle || '',
          href: banner.ctaUrl || '/shop',
          imageUrl: banner.imageUrl,
          mobileImageUrl: banner.mobileImageUrl,
          ctaText: banner.ctaText || 'مشاهده کالکشن',
        }))
    : SITE_ASSETS.promoRow1.map((banner, index) => ({
        ...banner,
        id: `default-promo-2col-${index}`,
        mobileImageUrl: null,
        ctaText: 'مشاهده کالکشن',
      }));
  const promoRow2 = banners.some((banner) => banner.placement === 'PROMO_3COL')
    ? banners
        .filter((banner) => banner.placement === 'PROMO_3COL')
        .map((banner) => ({
          id: banner.id,
          title: banner.title || 'کالکشن چارقد',
          href: banner.ctaUrl || '/shop',
          imageUrl: banner.imageUrl,
          mobileImageUrl: banner.mobileImageUrl,
        }))
    : SITE_ASSETS.promoRow2.map((banner, index) => ({
        ...banner,
        id: `default-promo-3col-${index}`,
        mobileImageUrl: null,
      }));

  const sectionMap: Record<HomeSectionId, () => ReactNode> = {
    hero: () => <EmblaHeroSlider />,
    valueProps: () => (
      <section className="store-container">
        <div className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-4">
          {VALUE_PROPS.map((item) => {
            const Icon = item.icon;
            const vpStyle = hb.styles.valueProps;
            return (
              <div
                key={item.title}
                style={vpStyle?.bgColor ? { backgroundColor: vpStyle.bgColor } : undefined}
                className="flex flex-col items-center gap-2 rounded-xl bg-surface p-3 text-center transition hover:bg-surface-hover sm:flex-row sm:items-center sm:gap-3.5 sm:p-4 sm:text-right"
              >
                <div
                  style={vpStyle?.accentColor ? { color: vpStyle.accentColor } : undefined}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-brand shadow-sm sm:h-11 sm:w-11"
                >
                  <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
                </div>
                <div className="min-w-0">
                  <h2
                    style={getTitleStyle('valueProps')}
                    className="text-xs font-bold leading-5 text-ink-heading sm:text-sm"
                  >
                    {txt(item.title, content[item.title])}
                  </h2>
                  <p
                    style={getTextStyle('valueProps')}
                    className="mt-0.5 text-[11px] font-semibold leading-4 text-[var(--brand-primary-hover)] sm:mt-0 sm:text-xs"
                  >
                    {txt(item.text, content[item.text])}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    ),
    categories: () => {
        const customActive = homeCategories.items.filter((it) => it.isActive);
        const cards = customActive.length > 0
          ? customActive.map((it) => ({
              key: it.id,
              href: it.href || '/shop',
              title: it.title,
              subtitle: it.subtitle,
              imageUrl: it.imageUrl,
            }))
          : catalog.categories.map((cat) => ({
              key: cat.slug,
              href: `/${cat.slug}`,
              title: cat.name,
              subtitle: cat.badgeText || '',
              imageUrl: cat.imageUrl || '',
            }));
        const colClass =
          homeCategories.columns === 2
            ? 'sm:grid-cols-2 lg:grid-cols-2'
            : homeCategories.columns === 3
              ? 'sm:grid-cols-2 lg:grid-cols-3'
              : homeCategories.columns === 5
                ? 'sm:grid-cols-3 lg:grid-cols-5'
                : homeCategories.columns === 6
                  ? 'sm:grid-cols-3 lg:grid-cols-6'
                  : 'sm:grid-cols-2 lg:grid-cols-4';
        const isScrollMobile = homeCategories.mobileLayout === 'scroll';
        const aspectClass =
          homeCategories.aspectRatio === '1/1'
            ? 'aspect-square'
            : homeCategories.aspectRatio === '16/10'
              ? 'aspect-[16/10]'
              : homeCategories.aspectRatio === '4/5'
                ? 'aspect-[4/5]'
                : homeCategories.aspectRatio === 'custom'
                  ? ''
                  : 'aspect-[4/3]';
        const mediaBoxStyle =
          homeCategories.aspectRatio === 'custom'
            ? { height: `${homeCategories.customHeight}px`, backgroundColor: homeCategories.cardBgColor }
            : { backgroundColor: homeCategories.cardBgColor };
        const imgFitClass =
          homeCategories.imageFit === 'contain'
            ? 'h-full w-full object-contain object-center p-1.5 transition duration-500 group-hover:scale-105'
            : 'h-full w-full object-cover object-center transition duration-700 group-hover:scale-105';
        const isLabelBelow = homeCategories.labelPosition !== 'overlay';
        const secLabel = customActive.length > 0 ? homeCategories.label : content.categoriesLabel;
        const secTitle = customActive.length > 0 ? homeCategories.title : content.categoriesTitle;
        const secLinkText = customActive.length > 0 ? homeCategories.linkText : content.categoriesLink;
        const secLinkHref = customActive.length > 0 ? homeCategories.linkHref : '/shop';

        return (
          <section className="store-container space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <span className="text-xs font-bold text-[#A16207]" style={homeCategories.labelFontSize ? { fontSize: `${homeCategories.labelFontSize}px` } : undefined}>{secLabel}</span>
                <h2
                  className="mt-1 text-2xl font-black text-ink-heading"
                  style={getTitleStyle('categories', homeCategories.titleFontSize ? { fontSize: `${homeCategories.titleFontSize}px` } : undefined)}
                >
                  {secTitle}
                </h2>
              </div>
              <Link
                href={secLinkHref || '/shop'}
                className="flex items-center gap-1 text-xs font-bold text-ink-heading transition hover:text-brand"
              >
                <span>{secLinkText}</span>
                <ChevronLeft className="h-4 w-4" />
              </Link>
            </div>

            <div
              className={
                isScrollMobile
                  ? `flex gap-3 overflow-x-auto pb-2 sm:grid sm:gap-4 sm:overflow-visible sm:pb-0 ${colClass}`
                  : `grid grid-cols-2 gap-3 sm:gap-4 ${colClass}`
              }
            >
              {cards.map((card) => (
                <div
                  key={card.key}
                  className={isScrollMobile ? 'w-[44%] shrink-0 sm:w-auto sm:shrink' : ''}
                >
                  {isLabelBelow ? (
                    <Link
                      href={card.href}
                      className="group block overflow-hidden rounded-2xl border border-stone-200/80 bg-white shadow-2xs transition hover:border-brand/40 hover:shadow-md"
                    >
                      <div
                        className={`relative w-full overflow-hidden ${aspectClass}`}
                        style={mediaBoxStyle}
                      >
                        {card.imageUrl && (
                          <img
                            src={optimizedMediaUrl(card.imageUrl, media.cardThumbWidth, media.enabled)}
                            alt={`مدل‌های ${card.title}`}
                            width={300}
                            height={300}
                            className={imgFitClass}
                            loading="lazy"
                            decoding="async"
                          />
                        )}
                      </div>
                      <div className="flex items-center justify-between gap-2 border-t border-stone-100 px-3 py-2.5">
                        <div className="min-w-0">
                          <h3 className="truncate text-xs font-black text-ink-heading sm:text-sm" style={homeCategories.cardTitleFontSize ? { fontSize: `${homeCategories.cardTitleFontSize}px` } : undefined}>
                            {card.title}
                          </h3>
                          {card.subtitle && (
                            <p className="mt-0.5 truncate text-[10px] text-ink-muted" style={homeCategories.cardSubtitleFontSize ? { fontSize: `${homeCategories.cardSubtitleFontSize}px` } : undefined}>{card.subtitle}</p>
                          )}
                        </div>
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-stone-100 text-stone-600 transition group-hover:bg-brand group-hover:text-white">
                          <ChevronLeft className="h-3.5 w-3.5" />
                        </span>
                      </div>
                    </Link>
                  ) : (
                    <Link
                      href={card.href}
                      className={`group relative block w-full overflow-hidden rounded-3xl shadow-sm ${aspectClass}`}
                      style={mediaBoxStyle}
                    >
                      {card.imageUrl && (
                        <img
                          src={optimizedMediaUrl(card.imageUrl, media.cardThumbWidth, media.enabled)}
                          alt={`مدل‌های ${card.title}`}
                          width={300}
                          height={300}
                          className={imgFitClass}
                          loading="lazy"
                          decoding="async"
                        />
                      )}
                      <div className="absolute inset-x-2.5 bottom-2.5 flex items-center justify-between rounded-2xl bg-black/55 px-3.5 py-2.5 text-white backdrop-blur-md transition group-hover:bg-[#1C1917]/90">
                        <div className="min-w-0">
                          <h3 className="truncate text-sm font-black" style={homeCategories.cardTitleFontSize ? { fontSize: `${homeCategories.cardTitleFontSize}px` } : undefined}>{card.title}</h3>
                          {card.subtitle && (
                            <p className="mt-0.5 truncate text-[10px] text-stone-200" style={homeCategories.cardSubtitleFontSize ? { fontSize: `${homeCategories.cardSubtitleFontSize}px` } : undefined}>{card.subtitle}</p>
                          )}
                        </div>
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/20 backdrop-blur-md transition group-hover:bg-brand">
                          <ChevronLeft className="h-4 w-4" />
                        </span>
                      </div>
                    </Link>
                  )}
                </div>
              ))}
            </div>
          </section>
        );
      },
    newProducts: () => (
      <>
      <section className="store-container" style={getSectionBoxStyle('newProducts')}>
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-xl font-extrabold text-ink-heading" style={getTitleStyle('newProducts')}>
            {txt('productsTitle', content.productsTitle)}
          </h2>

          <div className="flex flex-wrap items-center gap-2">
            {productTabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setNewTab(tab.id)}
                aria-pressed={newTab === tab.id}
                className={`rounded-pill px-4 py-1.5 text-xs font-bold transition ${
                  newTab === tab.id
                    ? 'bg-brand text-white shadow-sm'
                    : 'bg-surface text-ink-title hover:bg-surface-hover'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <motion.div
          key={newTab}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: LUXURY_EASE }}
        >
          {newProducts.length > 0 ? (
            <div className="relative">
              {newProducts.length > 4 && (
                <>
                  <button
                    type="button"
                    aria-label="محصولات قبلی"
                    disabled={!newCanPrev}
                    onClick={() => scrollNewByPage('prev')}
                    className={`absolute -right-3 top-[42%] z-20 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-stone-200 bg-white/95 text-ink-heading shadow-lg backdrop-blur transition lg:flex ${
                      newCanPrev
                        ? 'cursor-pointer hover:border-brand hover:text-brand active:scale-95'
                        : 'pointer-events-none opacity-35'
                    }`}
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    aria-label="محصولات بعدی"
                    disabled={!newCanNext}
                    onClick={() => scrollNewByPage('next')}
                    className={`absolute -left-3 top-[42%] z-20 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-stone-200 bg-white/95 text-ink-heading shadow-lg backdrop-blur transition lg:flex ${
                      newCanNext
                        ? 'cursor-pointer hover:border-brand hover:text-brand active:scale-95'
                        : 'pointer-events-none opacity-35'
                    }`}
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                </>
              )}

              <div
                ref={newSliderRef}
                onScroll={updateNewSliderMetrics}
                onPointerDown={(e) => {
                  const el = newSliderRef.current;
                  if (!el || e.pointerType === 'touch' || e.button !== 0) return;
                  if (e.target instanceof Element && e.target.closest('button')) return;
                  newDragRef.current = {
                    active: true,
                    startX: e.clientX,
                    scrollLeft: el.scrollLeft,
                    moved: false,
                  };
                  setIsDraggingNew(true);
                }}
                onClickCapture={(e) => {
                  if (newDragRef.current.moved) {
                    e.preventDefault();
                    e.stopPropagation();
                    newDragRef.current.moved = false;
                  }
                }}
                className={`flex items-stretch gap-3 overflow-x-auto pt-2 pb-3 select-none [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:gap-5 ${
                  isDraggingNew
                    ? 'cursor-grabbing snap-none'
                    : 'cursor-grab snap-x snap-mandatory scroll-smooth'
                }`}
              >
                {newProducts.map((product) => (
                  <div
                    key={product.id}
                    className={`flex shrink-0 snap-start sm:w-[calc((100%-20px)/2)] lg:w-[calc((100%-60px)/4)] ${
                      ux.mobileCardColumns === 1 ? 'w-full' : 'w-[calc((100%-12px)/2)]'
                    }`}
                  >
                    <div className="h-full w-full">
                      <ProductCard product={product} />
                    </div>
                  </div>
                ))}
              </div>

              {newPageCount > 1 && (
                <div className="mt-2 flex items-center justify-center gap-0.5" aria-label="صفحه‌های محصولات جدید">
                  {Array.from({ length: newPageCount }).map((_, idx) => (
                    <button
                      key={idx}
                      type="button"
                      aria-label={`رفتن به بخش ${(idx + 1).toLocaleString('fa-IR')}`}
                      aria-current={newActivePage === idx ? 'true' : undefined}
                      onClick={() => {
                        const el = newSliderRef.current;
                        if (!el) return;
                        el.scrollTo({ left: -idx * getNewSliderStep(el), behavior: 'smooth' });
                      }}
                      className="flex min-h-[24px] min-w-[24px] cursor-pointer items-center justify-center rounded-full"
                    >
                      <span
                        className={`block h-2 rounded-full transition-all duration-300 ${
                          newActivePage === idx
                            ? 'w-6 bg-brand'
                            : 'w-2 bg-stone-400 hover:bg-stone-500'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-stone-300 bg-stone-50 px-6 py-10 text-center">
              <p className="text-sm font-bold text-stone-700">{ux.homeProductsEmptyText}</p>
              {activeProductTab?.categorySlug && (
                <Link href={`/${activeProductTab.categorySlug}`} className="mt-3 inline-flex rounded-full bg-brand px-4 py-2 text-xs font-bold text-white">
                  مشاهده دسته‌بندی
                </Link>
              )}
            </div>
          )}
        </motion.div>
      </section>

      {/* 4.5 Smart Size Finder (Classic Charghad Theme) */}
      <div id="smart-size-finder" className="mt-10">
        <SmartSizeFinder variant="classic" copy={content} />
      </div>
      </>
    ),
    promo2Col: () => (
      <section className="store-container">
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {promoRow1.map((banner) => (
            <Link
              key={banner.id}
              href={banner.href}
              className="group relative h-64 overflow-hidden rounded-2xl bg-surface shadow-sm md:h-72"
            >
              <picture className="absolute inset-0">
                {banner.mobileImageUrl && <source media="(max-width: 640px)" srcSet={banner.mobileImageUrl} />}
                <img
                  src={banner.imageUrl}
                  alt={banner.title}
                  className="h-full w-full object-cover object-top transition duration-700 group-hover:scale-105"
                  loading="lazy"
                />
              </picture>
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />
              <div className="absolute right-6 bottom-6 left-6 text-white">
                <h3 className="text-lg font-extrabold">{banner.title}</h3>
                <p className="mt-1 text-xs text-white/85">{banner.subtitle}</p>
                <span className="mt-3 inline-flex items-center gap-1 rounded-pill bg-brand px-4 py-1.5 text-xs font-bold text-white">
                  {banner.ctaText}
                  <ChevronLeft className="h-3.5 w-3.5" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>
    ),
    videos: () => <VideoTestimonialsSection variant="classic" copy={content} />,
    promo3Col: () => (
      <section className="store-container">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {promoRow2.map((banner) => (
            <Link
              key={banner.id}
              href={banner.href}
              className="group relative aspect-square overflow-hidden rounded-2xl bg-surface shadow-sm sm:aspect-[4/3]"
            >
              <picture className="absolute inset-0">
                {banner.mobileImageUrl && <source media="(max-width: 640px)" srcSet={banner.mobileImageUrl} />}
                <img
                  src={banner.imageUrl}
                  alt={banner.title}
                  className="h-full w-full object-cover object-center transition duration-500 group-hover:scale-105"
                  loading="lazy"
                />
              </picture>
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />
              <div className="absolute right-4 bottom-4 left-4 flex items-center justify-between text-white">
                <h3 className="text-sm font-extrabold">{banner.title}</h3>
                <span className="rounded-full bg-brand p-1.5">
                  <ChevronLeft className="h-4 w-4" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>
    ),
    specialOffers: () => (
      <section className="store-container">
        <Reveal>
          <div
            style={getSectionBoxStyle('specialOffers')}
            className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-[var(--brand-primary)] via-[var(--brand-primary-hover)] to-[#7a0645] p-6 shadow-[0_28px_65px_-20px_rgba(228,9,127,0.45)] md:p-10"
          >
            {/* Ambient Glow Orbs */}
            <div className="pointer-events-none absolute -top-24 -left-24 h-72 w-72 rounded-full bg-white/15 blur-3xl" />
            <div className="pointer-events-none absolute -right-20 -bottom-24 h-72 w-72 rounded-full bg-pink-300/20 blur-3xl" />

            <div className="relative mb-8 flex flex-wrap items-center justify-between gap-4 text-white">
              <div className="space-y-1.5">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3.5 py-1 text-[11px] font-bold backdrop-blur-md">
                  <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                  <span style={getTextStyle('specialOffers')}>{txt('offersLabel', content.offersLabel)}</span>
                </span>
                <h2 className="text-2xl font-black md:text-3xl" style={getTitleStyle('specialOffers')}>
                  {txt('offersTitle', content.offersTitle)}
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                {/* Live Countdown Timer */}
                {hb.offersTimerEnabled && (
                <div className="flex items-center gap-2 rounded-2xl border border-white/20 bg-black/25 px-4 py-2 backdrop-blur-md">
                  <span className="text-[11px] font-medium text-white/85">زمان باقی‌مانده:</span>
                  <div dir="ltr" className="flex items-center gap-1 text-sm font-black tracking-wider text-white">
                    <span className="rounded-lg bg-white/20 px-2 py-0.5">{hours}</span>
                    <span>:</span>
                    <span className="rounded-lg bg-white/20 px-2 py-0.5">{minutes}</span>
                    <span>:</span>
                    <span
                      style={hb.styles.specialOffers?.accentColor ? { color: hb.styles.specialOffers.accentColor } : undefined}
                      className="rounded-lg bg-white px-2 py-0.5 text-brand"
                    >
                      {seconds}
                    </span>
                  </div>
                </div>
                )}

                <Link
                  href={offerTab === 'special' ? '/shop?specialOffer=true' : '/healthy-99'}
                  style={hb.styles.specialOffers?.accentColor ? { color: hb.styles.specialOffers.accentColor } : undefined}
                  className="inline-flex items-center gap-1.5 rounded-full bg-white px-5 py-2.5 text-xs font-extrabold text-brand shadow-md transition hover:bg-pink-50"
                >
                  <span>{txt('offersLink', content.offersLink)}</span>
                  <ChevronLeft className="h-4 w-4" />
                </Link>
              </div>
            </div>

            {hb.showHealthy99Tab && (
            <div className="relative mb-6 flex flex-wrap items-center justify-center gap-2.5" role="tablist" aria-label="تب‌های محصولات شگفت‌انگیز">
              <button
                type="button"
                role="tab"
                aria-selected={offerTab === 'special'}
                onClick={() => switchOfferTab('special')}
                className={`cursor-pointer rounded-full px-6 py-2.5 text-xs font-extrabold transition duration-200 sm:text-sm ${
                  offerTab === 'special'
                    ? 'bg-stone-950 text-white shadow-lg ring-2 ring-white/25'
                    : 'bg-white/95 text-brand hover:bg-white'
                }`}
              >
                {txt('offersSpecialTab', 'محصولات ویژه')}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={offerTab === 'healthy99'}
                onClick={() => switchOfferTab('healthy99')}
                className={`cursor-pointer rounded-full px-6 py-2.5 text-xs font-extrabold transition duration-200 sm:text-sm ${
                  offerTab === 'healthy99'
                    ? 'bg-stone-950 text-white shadow-lg ring-2 ring-white/25'
                    : 'bg-white/95 text-brand hover:bg-white'
                }`}
              >
                {txt('offersHealthy99Tab', 'محصولات ۹۹ درصد سالم')}
                {healthy99Products.length > 0 ? ` (${healthy99Products.length.toLocaleString('fa-IR')})` : ''}
              </button>
            </div>
            )}

            {offerTab === 'healthy99' && loadingHealthy99 && healthy99Products.length === 0 ? (
              <div className="rounded-2xl border border-white/20 bg-white/10 px-6 py-12 text-center text-sm font-bold text-white/90 backdrop-blur-xs">
                در حال دریافت محصولات ۹۹ درصد سالم...
              </div>
            ) : offerTab === 'healthy99' && healthy99Products.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-white/35 bg-white/10 px-6 py-10 text-center text-sm font-bold text-white/95 backdrop-blur-xs">
                {isAdmin ? (
                  <>
                    هنوز محصولی در دسته «محصولات ۹۹ درصد سالم» تیک نخورده است. از پنل مدیریت ← دسته‌بندی‌ها دسته با نامک <span dir="ltr" className="font-mono">healthy-99</span> را بسازید و محصولات دلخواهتان را به آن اضافه کنید.
                  </>
                ) : (
                  'در حال حاضر محصولی در این بخش موجود نیست.'
                )}
              </div>
            ) : (
            <div className="relative">
              {specialProducts.length > 2 && (
                <>
                  <button
                    type="button"
                    aria-label="محصول قبلی"
                    onClick={() => {
                      const el = offersSliderRef.current;
                      if (!el) return;
                      const step = el.clientWidth * 0.9;
                      el.scrollBy({ left: step, behavior: 'smooth' });
                    }}
                    className="absolute right-2 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-white/40 bg-white/95 text-brand shadow-lg backdrop-blur transition active:scale-95 sm:hidden"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    aria-label="محصول بعدی"
                    onClick={() => {
                      const el = offersSliderRef.current;
                      if (!el) return;
                      const step = el.clientWidth * 0.9;
                      el.scrollBy({ left: -step, behavior: 'smooth' });
                    }}
                    className="absolute left-2 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-white/40 bg-white/95 text-brand shadow-lg backdrop-blur transition active:scale-95 sm:hidden"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                </>
              )}

              <div
                ref={offersSliderRef}
                onScroll={(e) => {
                  const el = e.currentTarget;
                  if (el.clientWidth <= 0) return;
                  const idx = Math.round(Math.abs(el.scrollLeft) / el.clientWidth);
                  setActiveOfferSlide(Math.max(0, Math.min(specialProducts.length - 1, idx)));
                }}
                onPointerDown={(e) => {
                  const el = offersSliderRef.current;
                  if (!el || e.pointerType === 'touch') return;
                  offersDragRef.current = { active: true, startX: e.clientX, scrollLeft: el.scrollLeft };
                }}
                onPointerMove={(e) => {
                  const el = offersSliderRef.current;
                  if (!el || !offersDragRef.current.active) return;
                  el.scrollLeft = offersDragRef.current.scrollLeft - (e.clientX - offersDragRef.current.startX);
                }}
                onPointerUp={() => { offersDragRef.current.active = false; }}
                onPointerLeave={() => { offersDragRef.current.active = false; }}
                className="flex snap-x snap-mandatory items-stretch gap-3 overflow-x-auto pb-1 select-none [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:grid sm:grid-cols-2 sm:gap-5 sm:overflow-visible sm:pb-0 lg:grid-cols-4"
              >
                {specialProducts.map((product) => (
                  <div
                    key={product.id}
                    className={`${
                      specialProducts.length === 1 || ux.mobileCardColumns === 1
                        ? 'w-full'
                        : 'w-[calc(50%-6px)]'
                    } flex shrink-0 snap-start sm:w-auto sm:shrink`}
                  >
                    <div className="h-full w-full">
                      <ProductCard product={product} />
                    </div>
                  </div>
                ))}
              </div>

              {specialProducts.length > 2 && (
                <div className="mt-3 flex items-center justify-center gap-0.5 sm:hidden">
                  {specialProducts.map((p, idx) => (
                    <button
                      key={p.id}
                      type="button"
                      aria-label={`رفتن به محصول ${idx + 1}`}
                      onClick={() => {
                        const el = offersSliderRef.current;
                        if (!el) return;
                        el.scrollTo({ left: -idx * el.clientWidth, behavior: 'smooth' });
                      }}
                      className="flex min-h-[24px] min-w-[24px] cursor-pointer items-center justify-center rounded-full"
                    >
                      <span
                        className={`block h-1.5 rounded-full transition-all ${
                          activeOfferSlide === idx ? 'w-5 bg-white' : 'w-1.5 bg-white/55'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>
            )}
          </div>
        </Reveal>
      </section>
    ),
    magazine: () =>
      articles.length > 0 ? (
      <section className="store-container" style={getSectionBoxStyle('magazine')}>
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-extrabold text-ink-heading" style={getTitleStyle('magazine')}>
              {txt('magazineTitle', content.magazineTitle)}
            </h2>
            <p className="mt-1 whitespace-pre-line text-xs text-stone-600" style={getTextStyle('magazine')}>
              {txt('magazineText', content.magazineText)}
            </p>
          </div>
          <Link
            href="/mag"
            style={hb.styles.magazine?.accentColor ? { color: hb.styles.magazine.accentColor } : undefined}
            className="flex items-center gap-1 text-sm font-semibold text-brand hover:underline"
          >
            <span>{txt('magazineLink', content.magazineLink)}</span>
            <ChevronLeft className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
          {articles.slice(0, hb.magazineLimit).map((post) => (
            <article
              key={post.slug}
              className="group flex flex-col overflow-hidden rounded-xl border border-line-light bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <div className="relative h-44 overflow-hidden bg-surface">
                <img
                  src={post.coverImage || '/images/mag/chador-size-guide.webp'}
                  alt={post.title}
                  width={400}
                  height={176}
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  loading="lazy"
                  decoding="async"
                />
                <span className="absolute top-3 right-3 rounded-pill bg-brand px-3 py-1 text-[10px] font-bold text-white">
                  {post.category}
                </span>
              </div>

              <div className="flex flex-1 flex-col p-4">
                <span className="text-[11px] text-stone-600">{post.publishedAt}</span>
                <h3 className="mt-1.5 line-clamp-2 text-sm font-bold leading-6 text-ink-heading group-hover:text-brand">
                  {post.title}
                </h3>
                <p className="mt-2 line-clamp-2 text-xs leading-6 text-stone-600">{post.excerpt}</p>
                <div className="mt-auto pt-4">
                  <Link
                    href={`/mag/${post.slug}`}
                    className="inline-flex items-center gap-1 text-xs font-bold text-brand hover:underline"
                  >
                    <span>مطالعه مقاله</span>
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>
      ) : null,
  };

  return (
    <div className={spacingClass}>
      {!hb.enabled.hero && <h1 className="sr-only">حجاب‌سرای چارقد</h1>}
      {hb.order.map((secId) =>
        hb.enabled[secId] ? (
          <div key={secId}>{sectionMap[secId]()}</div>
        ) : null,
      )}
    </div>
  );
}
