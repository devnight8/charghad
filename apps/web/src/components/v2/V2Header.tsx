'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ChevronDown,
  ChevronLeft,
  Heart,
  LayoutGrid,
  Menu,
  Phone,
  Ruler,
  Search,
  ShoppingBag,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import { BRAND_CONFIG } from '@charghad/shared';
import {
  FALLBACK_CATEGORIES,
  FALLBACK_PRODUCTS,
  SITE_ASSETS,
  formatToman,
} from '@/lib/catalog';
import { useCart } from '@/context/CartContext';
import { LUXURY_EASE } from '@/components/motion/MotionPrimitives';

const PROMO_MESSAGES = [
  'ارسال رایگان برای سفارش‌های بالای ۲ میلیون تومان به سراسر ایران',
  'ضمانت ۷ روزه تعویض سایز و قدبندی بدون دردسر',
  `مشاوره رایگان انتخاب پارچه و قد چادر: ${BRAND_CONFIG.phonePrimary}`,
];

// Exact main-site menu items from charghadhejab.com/home3
const NAV_ITEMS = [
  { id: 'categories', label: 'دسته‌بندی محصولات', href: '/shop', hasMega: true },
  { id: 'shop', label: 'فروشگاه', href: '/shop' },
  { id: 'mag', label: 'مجله چارقد', href: '/mag' },
  { id: 'contact', label: 'تماس با ما', href: '/contact-us' },
  { id: 'about', label: 'درباره ما', href: '/about-us' },
  { id: 'returns', label: 'شرایط تعویض یا مرجوع', href: '/refund-returns' },
];

const CATEGORY_SUBMENU_MAP: Record<
  string,
  {
    subLinks: { label: string; href: string }[];
    featuredTitle: string;
    featuredSub: string;
    featuredPrice?: string;
    featuredHref: string;
    featuredImage: string;
  }
> = {
  chador: {
    subLinks: [
      { label: 'چادر مشکی مجلسی', href: '/chador' },
      { label: 'چادر جده', href: '/chador' },
      { label: 'چادر حسنی کرپ مات', href: '/product/bahraini-matte-crepe-chador' },
      { label: 'چادر جده نازنین', href: '/product/nazanin-jeddah-chador' },
      { label: 'چادر جده نگین‌دار', href: '/product/negini-jeddah-chador' },
      { label: 'فیلتر بر اساس قد ۱۵۰ تا ۱۷۵', href: '/shop?length=160' },
    ],
    featuredTitle: 'چادر جده مدل نازنین',
    featuredSub: 'کرپ ژرژت اعلا با حاشیه دالبر',
    featuredPrice: '۱۰,۸۰۰,۰۰۰ تومان',
    featuredHref: '/product/nazanin-jeddah-chador',
    featuredImage: '/images/products/nazanin-3.webp',
  },
  'abaya-manto': {
    subLinks: [
      { label: 'عبا جده مدل لعیا', href: '/product/laya-jeddah-abaya' },
      { label: 'عبای مجلسی مچ جواهری احلام', href: '/product/ahlam-jeweled-abaya' },
      { label: 'عبا جده مدل رویا', href: '/product/rose-barani-abaya' },
      { label: 'عباهای چهارفصل و روزمره', href: '/abaya-manto' },
    ],
    featuredTitle: 'عبا جده مدل لعیا',
    featuredSub: 'پرفروش‌ترین عبا با کار دست مچ',
    featuredPrice: '۱۴,۱۵۰,۰۰۰ تومان',
    featuredHref: '/product/laya-jeddah-abaya',
    featuredImage: '/images/products/laya-2.webp',
  },
  'scarves-and-shawls': {
    subLinks: [
      { label: 'روسری ابریشم ژاکارد', href: '/product/jacquard-silk-scarf' },
      { label: 'روسری مجلسی نگین‌دار', href: '/product/majlesi-scarf-charghad' },
      { label: 'قواره ۱۲۰ سانتی‌متر', href: '/scarves-and-shawls' },
      { label: 'قواره ۱۴۰ سانتی‌متر', href: '/scarves-and-shawls' },
    ],
    featuredTitle: 'روسری ابریشم ژاکارد',
    featuredSub: 'دور دست‌دوز با ایستایی عالی',
    featuredPrice: '۲,۸۰۰,۰۰۰ تومان',
    featuredHref: '/product/jacquard-silk-scarf',
    featuredImage: 'https://charghadhejab.com/wp-content/uploads/2026/10/03-navy-scarf-nobg.webp',
  },
  'wedding-chador': {
    subLinks: [
      { label: 'چادر جده سحر مجلسی', href: '/product/wedding-chador-pearl' },
      { label: 'چادر عقد سفید مرواریددوزی', href: '/wedding-chador' },
      { label: 'چادر رنگی مجلسی', href: '/wedding-chador' },
    ],
    featuredTitle: 'چادر جده سحر مجلسی',
    featuredSub: 'آستین پیلی‌دار و نگین‌دوزی ظریف',
    featuredPrice: '۹,۸۰۰,۰۰۰ تومان',
    featuredHref: '/product/wedding-chador-pearl',
    featuredImage: '/images/products/sahar-2.webp',
  },
};

export function V2Header() {
  const pathname = usePathname();
  const isV2 = pathname.startsWith('/v2');
  const homeHref = isV2 ? '/v2' : '/';
  const { totalQuantity, openDrawer } = useCart();

  const [scrolled, setScrolled] = useState(false);
  const [promoIdx, setPromoIdx] = useState(0);
  const [hoveredNav, setHoveredNav] = useState<string | null>(null);
  const [megaOpen, setMegaOpen] = useState(false);
  const [activeMegaCatSlug, setActiveMegaCatSlug] = useState<string>('chador');
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileTab, setMobileTab] = useState<'menu' | 'categories'>('menu');
  const hoverIntentTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleCategoryHover = (slug: string) => {
    if (hoverIntentTimer.current) clearTimeout(hoverIntentTimer.current);
    hoverIntentTimer.current = setTimeout(() => {
      setActiveMegaCatSlug(slug);
    }, 110);
  };

  const cancelCategoryHover = () => {
    if (hoverIntentTimer.current) {
      clearTimeout(hoverIntentTimer.current);
      hoverIntentTimer.current = null;
    }
  };

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSearchOpen(false);
        setMegaOpen(false);
        setMobileOpen(false);
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      setPromoIdx((prev) => (prev + 1) % PROMO_MESSAGES.length);
    }, 4200);
    return () => clearInterval(interval);
  }, []);

  const liveSearchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return FALLBACK_PRODUCTS.slice(0, 4);
    return FALLBACK_PRODUCTS.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.categoryName.toLowerCase().includes(q) ||
        (p.shortDescription?.toLowerCase().includes(q) ?? false),
    ).slice(0, 5);
  }, [searchQuery]);

  const activeMegaCategory =
    FALLBACK_CATEGORIES.find((c) => c.slug === activeMegaCatSlug) || FALLBACK_CATEGORIES[0];

  const activeMegaDetail = CATEGORY_SUBMENU_MAP[activeMegaCategory.slug] || {
    subLinks: [
      { label: `مشاهده همه مدل‌های ${activeMegaCategory.name}`, href: `/${activeMegaCategory.slug}` },
      { label: 'جدیدترین محصولات این دسته', href: `/${activeMegaCategory.slug}` },
      { label: 'پرفروش‌ترین‌ها', href: '/shop' },
      { label: 'محصولات دارای تخفیف ویژه', href: '/shop?specialOffer=true' },
    ],
    featuredTitle: activeMegaCategory.name,
    featuredSub: activeMegaCategory.badgeText || 'مدل‌های منتخب حجاب‌سرای چارقد',
    featuredHref: `/${activeMegaCategory.slug}`,
    featuredImage: activeMegaCategory.imageUrl,
  };

  return (
    <>
      {/* 1. Animated Luxury Top Promo Ribbon */}
      <div className="relative overflow-hidden bg-gradient-to-l from-[#1C1917] via-[#341427] to-[#1C1917] text-stone-100">
        <div className="store-container flex h-9 items-center justify-between text-[11px]">
          <div className="hidden items-center gap-1.5 text-amber-300/90 md:flex">
            <Sparkles className="h-3.5 w-3.5" />
            <span className="font-semibold">{BRAND_CONFIG.supportHours}</span>
          </div>

          <div className="relative flex flex-1 items-center justify-center overflow-hidden">
            <AnimatePresence mode="wait">
              <motion.p
                key={promoIdx}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.35, ease: LUXURY_EASE }}
                className="truncate text-center font-medium text-stone-100"
              >
                {PROMO_MESSAGES[promoIdx]}
              </motion.p>
            </AnimatePresence>
          </div>

          <a
            href={`tel:${BRAND_CONFIG.phonePrimary}`}
            dir="ltr"
            className="hidden items-center gap-1.5 font-semibold text-stone-300 transition hover:text-amber-300 md:flex"
          >
            <Phone className="h-3 w-3 text-amber-400" />
            <span>{BRAND_CONFIG.phonePrimary}</span>
          </a>
        </div>
      </div>

      {/* 2. Morphing Floating Glassmorphic Header */}
      <header
        className={`sticky top-0 z-40 transition-all duration-300 ${
          scrolled ? 'py-2.5' : 'py-0'
        }`}
        onMouseLeave={() => {
          setHoveredNav(null);
          setMegaOpen(false);
        }}
      >
        <div
          className={`mx-auto transition-all duration-300 ${
            scrolled
              ? 'max-w-[1250px] rounded-full border border-stone-200/90 bg-white/88 px-5 shadow-[0_12px_36px_-12px_rgba(28,25,23,0.18)] backdrop-blur-xl'
              : 'w-full border-b border-stone-200/80 bg-white/95 px-4 backdrop-blur-md'
          }`}
        >
          <div
            className={`mx-auto flex max-w-store items-center justify-between gap-3 transition-all duration-300 ${
              scrolled ? 'h-16' : 'h-20'
            }`}
          >
            {/* Mobile Hamburger */}
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="باز کردن منو"
              className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full text-stone-800 transition hover:bg-stone-100 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>

            {/* Brand Signature (Full Clean Wordmark Logo) */}
            <Link href={homeHref} className="group flex shrink-0 items-center">
              <img
                src={SITE_ASSETS.logoUrl}
                alt={BRAND_CONFIG.name}
                className="h-9 w-auto object-contain transition duration-300 group-hover:opacity-85 sm:h-10"
              />
            </Link>

            {/* Center Nav Aligned to charghadhejab.com/home3 */}
            <nav className="hidden items-center gap-0.5 rounded-full border border-stone-200/70 bg-[#FAFAF9] p-1 lg:flex">
              {NAV_ITEMS.map((item) => {
                const isHovered = hoveredNav === item.id || (item.hasMega && megaOpen);
                return (
                  <Link
                    key={item.id}
                    href={item.href}
                    onMouseEnter={() => {
                      setHoveredNav(item.id);
                      setMegaOpen(Boolean(item.hasMega));
                    }}
                    className={`relative flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-2 text-[12.5px] font-bold transition-colors xl:px-3.5 xl:text-[13px] ${
                      isHovered
                        ? 'text-white'
                        : item.hasMega
                          ? 'text-brand'
                          : 'text-stone-700'
                    }`}
                  >
                    {isHovered && (
                      <motion.span
                        layoutId="v2-nav-pill"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className={`absolute inset-0 rounded-full shadow-sm ${
                          item.hasMega ? 'bg-brand' : 'bg-[#1C1917]'
                        }`}
                      />
                    )}
                    {item.hasMega && <LayoutGrid className="relative z-10 h-3.5 w-3.5" />}
                    <span className="relative z-10">{item.label}</span>
                    {item.hasMega && (
                      <ChevronDown
                        className={`relative z-10 h-3.5 w-3.5 transition-transform duration-200 ${
                          megaOpen ? 'rotate-180' : ''
                        }`}
                      />
                    )}
                  </Link>
                );
              })}
            </nav>

            {/* Right Interactive Action Cluster */}
            <div className="flex shrink-0 items-center gap-2">
              <motion.button
                whileHover={{ scale: 1.04 }}
                whileTap={{ scale: 0.96 }}
                type="button"
                onClick={() => setSearchOpen(true)}
                aria-label="جستجوی محصولات"
                className="flex h-10 shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap rounded-full border border-stone-200 bg-[#FAFAF9] px-3 text-xs font-semibold text-stone-600 transition hover:border-brand hover:text-[#1C1917]"
              >
                <Search className="h-4 w-4 text-brand" />
                <span className="hidden xl:inline">جستجو...</span>
              </motion.button>

              <Link
                href="/wishlist"
                aria-label="علاقه‌مندی‌ها"
                className="hidden h-10 w-10 items-center justify-center rounded-full border border-stone-200 bg-white text-stone-700 transition hover:border-brand hover:text-brand sm:flex"
              >
                <Heart className="h-4 w-4" />
              </Link>

              <Link
                href="/my-account"
                className="hidden h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-stone-200 bg-white px-3.5 text-xs font-bold text-[#1C1917] transition hover:border-[#1C1917] sm:flex"
              >
                <User className="h-4 w-4" />
                <span className="hidden md:inline">ورود</span>
              </Link>

              <motion.button
                key={totalQuantity}
                initial={{ scale: 0.94 }}
                animate={{ scale: 1 }}
                whileHover={{ scale: 1.04 }}
                whileTap={{ scale: 0.95 }}
                transition={{ type: 'spring', stiffness: 450, damping: 20 }}
                type="button"
                onClick={openDrawer}
                className="flex h-10 shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap rounded-full bg-gradient-to-l from-[#1C1917] to-[#2e1724] px-4 text-xs font-bold text-white shadow-md transition hover:from-brand hover:to-brand-hover"
              >
                <ShoppingBag className="h-4 w-4" />
                <span className="hidden sm:inline">سبد خرید</span>
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-brand px-1.5 text-[11px] font-black text-white">
                  {totalQuantity.toLocaleString('fa-IR')}
                </span>
              </motion.button>
            </div>
          </div>
        </div>

        {/* 3. Interactive 2-Panel Luxury Mega-Menu */}
        <AnimatePresence>
          {megaOpen && (
            <motion.div
              initial={{ opacity: 0, y: 12, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.985 }}
              transition={{ duration: 0.24, ease: LUXURY_EASE }}
              onMouseEnter={() => setMegaOpen(true)}
              onMouseLeave={() => {
                setMegaOpen(false);
                setHoveredNav(null);
              }}
              className="mx-auto mt-2 hidden max-w-[1180px] overflow-hidden rounded-3xl border border-stone-200/90 bg-white/98 shadow-[0_30px_80px_-20px_rgba(28,25,23,0.28)] backdrop-blur-xl lg:block"
            >
              <div className="grid grid-cols-12">
                {/* Right Column: V2 = 2-Column Clickable | V1 = Single-Column Hover-Intent */}
                <div
                  className={`${
                    isV2 ? 'col-span-4 p-4' : 'col-span-3 p-3'
                  } border-l border-stone-200/80 bg-[#FAFAF9]`}
                >
                  <p className="mb-2.5 px-2 text-[11px] font-black text-[#A16207]">
                    {isV2
                      ? 'دسته‌بندی‌ها (برای مشاهده زیردسته‌ها کلیک کنید)'
                      : 'دسته‌بندی‌های فروشگاه چارقد'}
                  </p>

                  {isV2 ? (
                    <div className="grid grid-cols-2 gap-1.5">
                      {FALLBACK_CATEGORIES.map((cat) => {
                        const active = cat.slug === activeMegaCategory.slug;
                        return (
                          <button
                            key={cat.slug}
                            type="button"
                            onClick={() => setActiveMegaCatSlug(cat.slug)}
                            className={`flex cursor-pointer items-center gap-2 rounded-xl px-2.5 py-2 text-right text-xs font-bold transition ${
                              active
                                ? 'bg-[#1C1917] text-white shadow-sm'
                                : 'text-stone-700 hover:bg-white hover:text-brand'
                            }`}
                          >
                            <img
                              src={cat.imageUrl}
                              alt={cat.name}
                              className="h-6 w-6 shrink-0 rounded-full object-cover ring-1 ring-black/10"
                            />
                            <span className="truncate">{cat.name}</span>
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="flex max-h-[380px] flex-col gap-0.5 overflow-y-auto pl-1 [scrollbar-width:thin]">
                      {FALLBACK_CATEGORIES.map((cat) => {
                        const active = cat.slug === activeMegaCategory.slug;
                        return (
                          <Link
                            key={cat.slug}
                            href={`/${cat.slug}`}
                            onMouseEnter={() => handleCategoryHover(cat.slug)}
                            onMouseLeave={cancelCategoryHover}
                            onClick={() => setMegaOpen(false)}
                            className={`flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-xs font-bold transition ${
                              active
                                ? 'bg-[#1C1917] text-white shadow-sm'
                                : 'text-stone-700 hover:bg-white hover:text-brand'
                            }`}
                          >
                            <span className="flex min-w-0 items-center gap-2">
                              <img
                                src={cat.imageUrl}
                                alt={cat.name}
                                className="h-6 w-6 shrink-0 rounded-full object-cover ring-1 ring-black/10"
                              />
                              <span className="truncate">{cat.name}</span>
                            </span>
                            <ChevronLeft
                              className={`h-3.5 w-3.5 shrink-0 transition ${
                                active ? 'text-amber-300 opacity-100' : 'opacity-30'
                              }`}
                            />
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Left Column: Dynamic Live Preview Panel */}
                <div
                  className={`${
                    isV2 ? 'col-span-8' : 'col-span-9'
                  } flex flex-col justify-between p-6`}
                >
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={activeMegaCategory.slug}
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 8 }}
                      transition={{ duration: 0.18, ease: LUXURY_EASE }}
                      className="grid grid-cols-12 gap-6"
                    >
                      {/* Sub-links & Category Info */}
                      <div className="col-span-7 flex flex-col justify-between">
                        <div>
                          <div className="mb-4 flex items-center justify-between border-b border-stone-200 pb-3">
                            <div>
                              <h3 className="text-base font-black text-[#1C1917]">
                                {activeMegaCategory.name}
                              </h3>
                              {activeMegaCategory.badgeText && (
                                <p className="text-[11px] font-semibold text-brand">
                                  {activeMegaCategory.badgeText}
                                </p>
                              )}
                            </div>
                            <Link
                              href={`/${activeMegaCategory.slug}`}
                              onClick={() => setMegaOpen(false)}
                              className="inline-flex items-center gap-1 rounded-full bg-[#FAFAF9] px-3 py-1.5 text-[11px] font-bold text-[#1C1917] transition hover:bg-brand hover:text-white"
                            >
                              <span>مشاهده همه</span>
                              <ChevronLeft className="h-3.5 w-3.5" />
                            </Link>
                          </div>

                          <div className="grid grid-cols-2 gap-2">
                            {activeMegaDetail.subLinks.map((sub) => (
                              <Link
                                key={sub.label}
                                href={sub.href}
                                onClick={() => setMegaOpen(false)}
                                className="flex items-center justify-between rounded-xl border border-stone-200/70 bg-[#FAFAF9] px-3 py-2.5 text-xs font-semibold text-stone-700 transition hover:border-brand/40 hover:bg-pink-50/40 hover:text-brand"
                              >
                                <span className="truncate">{sub.label}</span>
                                <ChevronLeft className="h-3.5 w-3.5 shrink-0 opacity-50" />
                              </Link>
                            ))}
                          </div>
                        </div>

                        {/* Quick Utility Strip inside Mega-Menu */}
                        <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-stone-200 pt-4">
                          <Link
                            href={`${homeHref}#smart-size-finder`}
                            onClick={() => setMegaOpen(false)}
                            className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3.5 py-1.5 text-[11px] font-bold text-[#A16207] transition hover:bg-amber-100"
                          >
                            <Ruler className="h-3.5 w-3.5" />
                            <span>دستیار انتخاب قد چادر</span>
                          </Link>
                          <Link
                            href="/shop?specialOffer=true"
                            onClick={() => setMegaOpen(false)}
                            className="inline-flex items-center gap-1.5 rounded-full bg-brand/10 px-3.5 py-1.5 text-[11px] font-bold text-brand transition hover:bg-brand hover:text-white"
                          >
                            <Sparkles className="h-3.5 w-3.5" />
                            <span>پیشنهادهای شگفت‌انگیز</span>
                          </Link>
                        </div>
                      </div>

                      {/* Editorial Featured Product / Category Card */}
                      <div className="col-span-5">
                        <Link
                          href={activeMegaDetail.featuredHref}
                          onClick={() => setMegaOpen(false)}
                          className="group relative block h-72 overflow-hidden rounded-2xl bg-stone-100 shadow-md"
                        >
                          <img
                            src={activeMegaDetail.featuredImage}
                            alt={activeMegaDetail.featuredTitle}
                            className="h-full w-full object-cover object-top transition duration-700 group-hover:scale-105"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent" />
                          <div className="absolute right-4 bottom-4 left-4 text-white">
                            <span className="inline-block rounded-full bg-brand px-2.5 py-0.5 text-[10px] font-bold">
                              پیشنهاد ویژه این دسته
                            </span>
                            <p className="mt-1.5 text-sm font-black">
                              {activeMegaDetail.featuredTitle}
                            </p>
                            <p className="text-[11px] text-stone-200">
                              {activeMegaDetail.featuredSub}
                            </p>
                            {activeMegaDetail.featuredPrice && (
                              <p className="mt-1.5 text-xs font-extrabold text-amber-300">
                                {activeMegaDetail.featuredPrice}
                              </p>
                            )}
                          </div>
                        </Link>
                      </div>
                    </motion.div>
                  </AnimatePresence>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* 4. Command-Style Live Search Modal */}
      <AnimatePresence>
        {searchOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 flex items-start justify-center bg-black/55 px-4 pt-20 backdrop-blur-sm"
            onClick={() => setSearchOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, y: -20, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12, scale: 0.96 }}
              transition={{ duration: 0.25, ease: LUXURY_EASE }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-2xl overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-2xl"
            >
              <form
                action="/shop"
                method="GET"
                className="flex items-center gap-3 border-b border-stone-200 px-5 py-4"
              >
                <Search className="h-5 w-5 text-brand" />
                <input
                  type="text"
                  name="search"
                  autoFocus
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="جستجوی مدل، چادر، عبا، روسری یا رنگ..."
                  className="flex-1 bg-transparent text-sm font-medium text-[#1C1917] placeholder:text-stone-400 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setSearchOpen(false)}
                  aria-label="بستن جستجو"
                  className="cursor-pointer rounded-full p-1.5 text-stone-400 hover:bg-stone-100 hover:text-stone-800"
                >
                  <X className="h-5 w-5" />
                </button>
              </form>

              <div className="p-4">
                <p className="mb-3 px-2 text-xs font-bold text-stone-400">
                  {searchQuery ? 'نتایج لحظه‌ای' : 'پیشنهادهای محبوب چارقد'}
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {liveSearchResults.map((p) => (
                    <Link
                      key={p.id}
                      href={`/product/${p.slug}`}
                      onClick={() => setSearchOpen(false)}
                      className="flex items-center gap-3 rounded-xl p-2 transition hover:bg-[#FAFAF9]"
                    >
                      <img
                        src={p.imageUrl}
                        alt={p.title}
                        className="h-14 w-14 rounded-lg object-cover object-top"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-bold text-[#1C1917]">{p.title}</p>
                        <p className="text-[11px] text-stone-400">{p.categoryName}</p>
                        <p className="mt-0.5 text-xs font-black text-brand">
                          {formatToman(p.basePrice)} تومان
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 5. Animated Mobile Drawer (2 Tabs: منو / دسته‌بندی‌ها) */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex lg:hidden"
          >
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', stiffness: 360, damping: 34 }}
              className="flex w-80 max-w-[85vw] flex-col bg-white p-5 shadow-2xl"
            >
              <div className="mb-4 flex items-center justify-between border-b border-stone-200 pb-4">
                <img src={SITE_ASSETS.logoUrl} alt={BRAND_CONFIG.name} className="h-8 w-auto" />
                <button
                  type="button"
                  aria-label="بستن منو"
                  onClick={() => setMobileOpen(false)}
                >
                  <X className="h-5 w-5 text-stone-600" />
                </button>
              </div>

              <div className="mb-3 grid grid-cols-2 rounded-xl bg-stone-100 p-1 text-center text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setMobileTab('menu')}
                  className={`rounded-lg py-2 transition ${
                    mobileTab === 'menu' ? 'bg-white text-brand shadow-sm' : 'text-stone-500'
                  }`}
                >
                  منو
                </button>
                <button
                  type="button"
                  onClick={() => setMobileTab('categories')}
                  className={`rounded-lg py-2 transition ${
                    mobileTab === 'categories' ? 'bg-white text-brand shadow-sm' : 'text-stone-500'
                  }`}
                >
                  دسته‌بندی‌ها
                </button>
              </div>

              <div className="flex-1 overflow-y-auto">
                {mobileTab === 'menu' ? (
                  <nav className="flex flex-col gap-1">
                    {NAV_ITEMS.filter((i) => !i.hasMega).map((item) => (
                      <Link
                        key={item.id}
                        href={item.href}
                        onClick={() => setMobileOpen(false)}
                        className="rounded-xl px-3.5 py-3 text-sm font-bold text-stone-700 hover:bg-[#FAFAF9] hover:text-brand"
                      >
                        {item.label}
                      </Link>
                    ))}
                  </nav>
                ) : (
                  <nav className="flex flex-col gap-1">
                    {FALLBACK_CATEGORIES.map((cat) => (
                      <Link
                        key={cat.slug}
                        href={`/${cat.slug}`}
                        onClick={() => setMobileOpen(false)}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-bold text-stone-700 hover:bg-[#FAFAF9] hover:text-brand"
                      >
                        <img
                          src={cat.imageUrl}
                          alt={cat.name}
                          className="h-7 w-7 rounded-full object-cover"
                        />
                        <span>{cat.name}</span>
                      </Link>
                    ))}
                  </nav>
                )}
              </div>
            </motion.div>
            <div className="flex-1 bg-black/45" onClick={() => setMobileOpen(false)} />
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
