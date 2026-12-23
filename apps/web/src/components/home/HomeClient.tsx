'use client';

import { useEffect, useState } from 'react';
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
import { ProductCard } from '@/components/shop/ProductCard';
import { SmartSizeFinder } from '@/components/v2/SmartSizeFinder';
import { VideoTestimonialsSection } from '@/components/shared/VideoTestimonialsSection';
import { EmblaHeroSlider } from '@/components/shared/EmblaHeroSlider';
import { useSiteConfig } from '@/context/SiteConfigContext';
import type { MagazineArticle } from '@/data/magazine';
import type { PageContent } from '@/lib/page-content';
import type { HomeCatalog } from '@/lib/home-catalog';
import {
  LUXURY_EASE,
  Reveal,
  StaggerContainer,
  StaggerItem,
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
    imageUrl: 'https://charghadhejab.com/wp-content/uploads/2026/11/03-4.webp',
    chipTitle: 'تضمین اصالت پارچه',
    chipSub: 'کرپ الیزه، کن‌کن ژاپنی و ابریشم',
  },
  {
    id: 2,
    badge: 'پرفروش‌ترین‌های چادر مشکی',
    title: 'چادرهای مجلسی و روزمره',
    highlight: 'مشکی پرکلاغی با ریزش بی‌نقص',
    subtitle: 'قدبندی دقیق از ۱۵۰ تا ۱۷۵ سانتی‌متر به همراه ضمانت ۷ روزه تعویض سایز.',
    ctaText: 'خرید چادر مشکی',
    ctaHref: '/chador',
    secondaryText: 'راهنمای قدبندی',
    secondaryHref: '/shop',
    imageUrl: 'https://charghadhejab.com/wp-content/uploads/2026/11/chador-1.webp',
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
    ctaHref: '/abaya-manto',
    secondaryText: 'عبا جده مدل لعیا',
    secondaryHref: '/product/laya-jeddah-abaya',
    imageUrl: 'https://charghadhejab.com/wp-content/uploads/2026/11/abaya-manteau-1.webp',
    chipTitle: 'ارسال سریع سراسری',
    chipSub: 'رایگان برای سفارش بالای ۲ میلیون',
  },
];

export function HomeClient({ articles, content, catalog }: { articles: MagazineArticle[]; content: PageContent<'home'>; catalog: HomeCatalog }) {
  const { banners, ux, homeCategories } = useSiteConfig();
  const productTabs = ux.homeProductTabs.filter((tab) => tab.enabled);
  const [newTab, setNewTab] = useState('all');
  const [tabProducts, setTabProducts] = useState<Record<string, StoreProduct[]>>(() => ({
    all: catalog.latest.all,
    chador: catalog.latest.chador,
    manto: catalog.latest.manto,
    scarf: catalog.latest.scarf,
  }));
  const [secondsLeft, setSecondsLeft] = useState(6 * 3600 + 24 * 60 + 59);

  useEffect(() => {
    const countdown = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 6 * 3600));
    }, 1000);
    return () => clearInterval(countdown);
  }, []);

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
        ? { category: tab.categorySlug, includeDescendants: true, sort: 'newest', limit: 4 }
        : { sort: 'newest', limit: 4 },
      [],
    ).then((products) => {
      if (active) setTabProducts((current) => ({ ...current, [tab.id]: products }));
    });
    return () => {
      active = false;
    };
  }, [newTab, productTabs, tabProducts]);

  const hours = String(Math.floor(secondsLeft / 3600)).padStart(2, '0');
  const minutes = String(Math.floor((secondsLeft % 3600) / 60)).padStart(2, '0');
  const seconds = String(secondsLeft % 60).padStart(2, '0');

  const activeProductTab = productTabs.find((tab) => tab.id === newTab) || productTabs[0];
  const newProducts = tabProducts[newTab] || [];
  const specialProducts = catalog.offers;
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

  return (
    <div className="space-y-14 py-6">
      {/* 1. Embla Carousel Fade Hero Slider */}
      <EmblaHeroSlider />

      {/* 2. Value Proposition Strip (4 cards) */}
      <section className="store-container">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {VALUE_PROPS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="flex items-center gap-3.5 rounded-xl bg-surface p-4 transition hover:bg-surface-hover"
              >
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-brand shadow-sm">
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-ink-heading">{content[item.title]}</h2>
                  <p className="text-xs font-medium text-brand">{content[item.text]}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3. Featured Categories Grid (Customizable via Admin > دسته‌بندی‌های صفحه اصلی) */}
      {(() => {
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
                <span className="font-bold text-[#A16207]" style={{ fontSize: homeCategories.labelFontSize ? `${homeCategories.labelFontSize}px` : 'calc(var(--fs-body) - 1px)' }}>{secLabel}</span>
                <h2 className="mt-1 font-black text-ink-heading" style={{ fontSize: homeCategories.titleFontSize ? `${homeCategories.titleFontSize}px` : 'var(--fs-h2)' }}>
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

            <StaggerContainer
              className={
                isScrollMobile
                  ? `flex gap-3 overflow-x-auto pb-2 sm:grid sm:gap-4 sm:overflow-visible sm:pb-0 ${colClass}`
                  : `grid grid-cols-2 gap-3 sm:gap-4 ${colClass}`
              }
              staggerDelay={0.04}
            >
              {cards.map((card) => (
                <StaggerItem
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
                            src={card.imageUrl}
                            alt={card.title}
                            className={imgFitClass}
                            loading="lazy"
                          />
                        )}
                      </div>
                      <div className="flex items-center justify-between gap-2 border-t border-stone-100 px-3 py-2.5">
                        <div className="min-w-0">
                          <h3 className="truncate font-black text-ink-heading" style={{ fontSize: homeCategories.cardTitleFontSize ? `${homeCategories.cardTitleFontSize}px` : 'var(--fs-product-title)' }}>
                            {card.title}
                          </h3>
                          {card.subtitle && (
                            <p className="mt-0.5 truncate text-ink-muted" style={{ fontSize: homeCategories.cardSubtitleFontSize ? `${homeCategories.cardSubtitleFontSize}px` : 'calc(var(--fs-body) - 3px)' }}>{card.subtitle}</p>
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
                          src={card.imageUrl}
                          alt={card.title}
                          className={imgFitClass}
                          loading="lazy"
                        />
                      )}
                      <div className="absolute inset-x-2.5 bottom-2.5 flex items-center justify-between rounded-2xl bg-black/55 px-3.5 py-2.5 text-white backdrop-blur-md transition group-hover:bg-[#1C1917]/90">
                        <div className="min-w-0">
                          <h3 className="truncate font-black" style={{ fontSize: homeCategories.cardTitleFontSize ? `${homeCategories.cardTitleFontSize}px` : 'var(--fs-product-title)' }}>{card.title}</h3>
                          {card.subtitle && (
                            <p className="mt-0.5 truncate text-stone-200" style={{ fontSize: homeCategories.cardSubtitleFontSize ? `${homeCategories.cardSubtitleFontSize}px` : 'calc(var(--fs-body) - 3px)' }}>{card.subtitle}</p>
                          )}
                        </div>
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/20 backdrop-blur-md transition group-hover:bg-brand">
                          <ChevronLeft className="h-4 w-4" />
                        </span>
                      </div>
                    </Link>
                  )}
                </StaggerItem>
              ))}
            </StaggerContainer>
          </section>
        );
      })()}

      {/* 4. New Products Section with Tabs (چادر / مانتو / روسری) */}
      <section className="store-container">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-xl font-extrabold text-ink-heading">{content.productsTitle}</h2>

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
          className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4"
        >
          {newProducts.length > 0 ? newProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          )) : (
            <div className="col-span-full rounded-2xl border border-dashed border-stone-300 bg-stone-50 px-6 py-10 text-center">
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
      <div id="smart-size-finder">
        <SmartSizeFinder variant="classic" copy={content} />
      </div>

      {/* 5. Promo Banner Row 1 (2 Columns) */}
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

      {/* 6. Video Testimonials (Shoppable Reels) */}
      <VideoTestimonialsSection variant="classic" copy={content} />

      {/* 7. Promo Banner Row 2 (3 Columns) */}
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

      {/* 8. Upgraded Flash-Deal Special Products Strip */}
      <section className="store-container">
        <Reveal>
          <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-[var(--brand-primary)] via-[var(--brand-primary-hover)] to-[#7a0645] p-6 shadow-[0_28px_65px_-20px_rgba(228,9,127,0.45)] md:p-10">
            {/* Ambient Glow Orbs */}
            <div className="pointer-events-none absolute -top-24 -left-24 h-72 w-72 rounded-full bg-white/15 blur-3xl" />
            <div className="pointer-events-none absolute -right-20 -bottom-24 h-72 w-72 rounded-full bg-pink-300/20 blur-3xl" />

            <div className="relative mb-8 flex flex-wrap items-center justify-between gap-4 text-white">
              <div className="space-y-1.5">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3.5 py-1 text-[11px] font-bold backdrop-blur-md">
                  <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                  <span>{content.offersLabel}</span>
                </span>
                <h2 className="text-2xl font-black md:text-3xl">
                  {content.offersTitle}
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                {/* Live Countdown Timer */}
                <div className="flex items-center gap-2 rounded-2xl border border-white/20 bg-black/25 px-4 py-2 backdrop-blur-md">
                  <span className="text-[11px] font-medium text-white/85">زمان باقی‌مانده:</span>
                  <div dir="ltr" className="flex items-center gap-1 text-sm font-black tracking-wider text-white">
                    <span className="rounded-lg bg-white/20 px-2 py-0.5">{hours}</span>
                    <span>:</span>
                    <span className="rounded-lg bg-white/20 px-2 py-0.5">{minutes}</span>
                    <span>:</span>
                    <span className="rounded-lg bg-white px-2 py-0.5 text-brand">{seconds}</span>
                  </div>
                </div>

                <Link
                  href="/shop?specialOffer=true"
                  className="inline-flex items-center gap-1.5 rounded-full bg-white px-5 py-2.5 text-xs font-extrabold text-brand shadow-md transition hover:bg-pink-50"
                >
                  <span>{content.offersLink}</span>
                  <ChevronLeft className="h-4 w-4" />
                </Link>
              </div>
            </div>

            <div className="relative grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {specialProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </div>
        </Reveal>
      </section>

      {/* 9. Blog / Magazine Carousel (مجله چارقد) */}
      {articles.length > 0 && <section className="store-container">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-extrabold text-ink-heading">{content.magazineTitle}</h2>
            <p className="mt-1 whitespace-pre-line text-xs text-ink-muted">{content.magazineText}</p>
          </div>
          <Link href="/mag" className="flex items-center gap-1 text-sm font-semibold text-brand hover:underline">
            <span>{content.magazineLink}</span>
            <ChevronLeft className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {articles.map((post) => (
            <article
              key={post.slug}
              className="group flex flex-col overflow-hidden rounded-xl border border-line-light bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <div className="relative h-44 overflow-hidden bg-surface">
                <img
                  src={post.coverImage}
                  alt={post.title}
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  loading="lazy"
                />
                <span className="absolute top-3 right-3 rounded-pill bg-brand px-3 py-1 text-[10px] font-bold text-white">
                  {post.category}
                </span>
              </div>

              <div className="flex flex-1 flex-col p-4">
                <span className="text-[11px] text-ink-muted">{post.publishedAt}</span>
                <h3 className="mt-1.5 line-clamp-2 text-sm font-bold leading-6 text-ink-heading group-hover:text-brand">
                  {post.title}
                </h3>
                <p className="mt-2 line-clamp-2 text-xs leading-6 text-ink-body">{post.excerpt}</p>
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
      </section>}
    </div>
  );
}
