'use client';

import { fetchLiveCategoryTree, fetchLiveProducts, type LiveCategoryNode } from '@/lib/api';
import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ChevronDown,
  ChevronLeft,
  Heart,
  LayoutGrid,
  LogIn,
  Menu,
  Phone,
  Ruler,
  Search,
  ShoppingBag,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import { FALLBACK_PRODUCTS, formatToman } from '@/lib/catalog';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';
import { useSiteConfig } from '@/context/SiteConfigContext';
import { LUXURY_EASE } from '@/components/motion/MotionPrimitives';

export function V2Header() {
  const pathname = usePathname();
  const isV2 = pathname.startsWith('/v2');
  const homeHref = isV2 ? '/v2' : '/';
  const { totalQuantity, openDrawer } = useCart();
  const { user, isAuthenticated } = useAuth();
  const accountName =
    [user?.firstName, user?.lastName].filter(Boolean).join(' ').trim() || user?.phone;
  const { general, header, ux } = useSiteConfig();
  const accountLabel = isAuthenticated ? header.accountLabel : header.guestAccountLabel;
  const promoMessages = useMemo(
    () => {
      const messages = header.promoMessages
        .map((message) => message.replaceAll('{phone}', general.phonePrimary))
        .filter(Boolean);
      return messages.length ? messages : [general.promoText];
    },
    [header.promoMessages, general.phonePrimary],
  );

  const [scrolled, setScrolled] = useState(false);
  const [promoIdx, setPromoIdx] = useState(0);
  const [hoveredNav, setHoveredNav] = useState<string | null>(null);
  const [megaOpen, setMegaOpen] = useState(false);
  const [liveCategories, setLiveCategories] = useState<LiveCategoryNode[] | null>(null);

  useEffect(() => {
    let active = true;
    fetchLiveCategoryTree().then((tree) => {
      if (active && tree && tree.length > 0) {
        setLiveCategories(tree);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const megaCategories = useMemo(() => {
    if (!liveCategories || liveCategories.length === 0) {
      return header.megaCategories;
    }

    const bySlug = new Map(header.megaCategories.map((c) => [c.slug, c]));
    const byName = new Map(header.megaCategories.map((c) => [c.name.trim(), c]));
    const defaultImg = header.megaCategories[0]?.imageUrl || '';

    return liveCategories
      .filter((cat) => cat.isActive !== false)
      .sort((a, b) => (a.sortOrder ?? 999) - (b.sortOrder ?? 999))
      .map((cat) => {
        const matched = bySlug.get(cat.slug) || byName.get(cat.name.trim());
        const liveChildren = (cat.children || [])
          .filter((child) => child.isActive !== false)
          .sort((a, b) => (a.sortOrder ?? 999) - (b.sortOrder ?? 999));

        const imageUrl = cat.imageUrl || matched?.imageUrl || defaultImg;
        const catHref = `/${cat.slug}`;

        return {
          slug: cat.slug,
          name: cat.name,
          href: catHref,
          imageUrl,
          badgeText: cat.badgeText || matched?.badgeText || (liveChildren.length > 0 ? `${liveChildren.length.toLocaleString('fa-IR')} زیردسته` : ''),
          subLinks: liveChildren.map((child) => ({
            label: child.name,
            href: `/${child.slug}`,
          })),
          featuredImage: matched?.featuredImage || imageUrl,
          featuredTitle: matched?.featuredTitle || cat.name,
          featuredSub: matched?.featuredSub || (cat._count?.products ? `${cat._count.products.toLocaleString('fa-IR')} محصول فعال` : 'مشاهده محصولات این دسته‌بندی'),
          featuredPrice: matched?.featuredPrice || '',
          featuredHref: matched?.featuredHref || catHref,
        };
      });
  }, [liveCategories, header.megaCategories]);

  const [activeMegaCatSlug, setActiveMegaCatSlug] = useState<string>(
    header.megaCategories[0]?.slug || '',
  );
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
    if (!megaCategories.some((category) => category.slug === activeMegaCatSlug)) {
      setActiveMegaCatSlug(megaCategories[0]?.slug || '');
    }
  }, [activeMegaCatSlug, megaCategories]);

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
    if (promoMessages.length < 2) return;
    const interval = setInterval(() => {
      setPromoIdx((prev) => (prev + 1) % promoMessages.length);
    }, header.promoIntervalMs);
    return () => clearInterval(interval);
  }, [header.promoIntervalMs, promoMessages.length]);

  const [liveSearchResults, setResults] = useState(FALLBACK_PRODUCTS.slice(0, 4));
  useEffect(() => {
    if (!searchOpen) return;
    let active = true;
    const timer = setTimeout(async () => {
      const results = await fetchLiveProducts({ search: searchQuery.trim(), limit: 5 }, []);
      if (active) setResults(results);
    }, 220);
    return () => { active = false; clearTimeout(timer); };
  }, [searchOpen, searchQuery]);

  const activeMegaCategory = megaCategories.find(
    (category) => category.slug === activeMegaCatSlug,
  );

  return (
    <>
      {/* 1. Animated Luxury Top Promo Ribbon */}
      {header.showPromoBar && (
        <div
          className="relative overflow-hidden"
          style={{
            background: `linear-gradient(to left, ${header.promoGradientStart}, ${header.promoGradientMiddle}, ${header.promoGradientEnd})`,
            color: header.promoTextColor,
          }}
        >
          <div className="store-container flex h-9 items-center justify-between text-[11px]">
            <div className="hidden items-center gap-1.5 opacity-90 md:flex">
              <Sparkles className="h-3.5 w-3.5" />
              <span className="font-semibold">{header.supportHours}</span>
            </div>

            <div className="relative flex flex-1 items-center justify-center overflow-hidden">
              <AnimatePresence mode="wait">
                <motion.p
                  key={promoIdx}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.35, ease: LUXURY_EASE }}
                  className="truncate text-center font-medium"
                >
                  {promoMessages[promoIdx % promoMessages.length]}
                </motion.p>
              </AnimatePresence>
            </div>

            <a
              href={`tel:${general.phonePrimary}`}
              dir="ltr"
              className="hidden items-center gap-1.5 font-semibold opacity-80 transition hover:opacity-100 md:flex"
            >
              <Phone className="h-3 w-3" />
              <span>{general.phonePrimary}</span>
            </a>
          </div>
        </div>
      )}

      {/* 2. Lightweight Sticky Header (Zero layout-reflow on scroll) */}
      <header
        className="sticky top-0 z-40"
        style={{ color: header.textColor }}
        onMouseLeave={() => {
          setHoveredNav(null);
          setMegaOpen(false);
        }}
      >
        <div
          className={`mx-auto w-full border-b px-4 backdrop-blur-sm transition-shadow duration-200 ${
            scrolled
              ? 'shadow-[0_8px_24px_-12px_rgba(28,25,23,0.16)]'
              : ''
          }`}
          style={{ backgroundColor: header.backgroundColor, borderColor: header.borderColor }}
        >
          <div className="mx-auto flex h-[68px] max-w-store items-center justify-between gap-3">
            {/* Mobile Hamburger */}
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label={header.mobileMenuLabel}
              className={`h-10 w-10 cursor-pointer items-center justify-center rounded-full transition hover:bg-black/5 lg:hidden ${header.showMobileMenu ? 'flex' : 'hidden'}`}
              style={{ color: header.textColor }}
            >
              <Menu className="h-5 w-5" />
            </button>

            {/* Brand Signature (Full Clean Wordmark Logo) */}
            <Link href="/" className="group flex shrink-0 items-center">
              <img
                src={header.logoUrl}
                alt={general.brandName}
                className="h-9 w-auto object-contain transition duration-300 group-hover:opacity-85 sm:h-10"
              />
            </Link>

            {/* Center Nav Aligned to charghadhejab.com/home3 */}
            <nav
              className="hidden items-center gap-0.5 rounded-full border p-1 lg:flex"
              style={{ borderColor: header.borderColor, backgroundColor: header.navBackgroundColor }}
            >
              {header.navItems.filter((item) => item.isActive).map((item) => {
                const isHovered = hoveredNav === item.id || (item.hasMegaMenu && megaOpen);
                return (
                  <Link
                    key={item.id}
                    href={item.href}
                    onMouseEnter={() => {
                      setHoveredNav(item.id);
                      setMegaOpen(Boolean(item.hasMegaMenu && megaCategories.length));
                    }}
                    className="relative flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-2 text-[12.5px] font-bold transition-colors xl:px-3.5 xl:text-[13px]"
                    style={{ color: isHovered ? '#ffffff' : header.textColor }}
                  >
                    {isHovered && (
                      <motion.span
                        layoutId="v2-nav-pill"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-full shadow-sm"
                        style={{ backgroundColor: header.accentColor }}
                      />
                    )}
                    {item.hasMegaMenu && <LayoutGrid className="relative z-10 h-3.5 w-3.5" />}
                    <span className="relative z-10">{item.label}</span>
                    {item.hasMegaMenu && (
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

            {/* Minimal Luxury Utility Icons */}
            <div className="flex shrink-0 items-center gap-1">
              {header.showSearch && (
                <motion.button
                  whileTap={{ scale: 0.92 }}
                  type="button"
                  onClick={() => setSearchOpen(true)}
                  aria-label={header.searchLabel}
                  title={header.searchLabel}
                  className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full transition hover:bg-black/5"
                  style={{ color: header.textColor }}
                >
                  <Search className="h-[18px] w-[18px]" strokeWidth={1.8} />
                </motion.button>
              )}

              {header.showWishlist && (
                <Link
                  href="/wishlist"
                  aria-label={header.wishlistLabel}
                  title={header.wishlistLabel}
                  className="hidden h-9 w-9 items-center justify-center rounded-full transition hover:bg-black/5 sm:flex"
                  style={{ color: header.textColor }}
                >
                  <Heart className="h-[18px] w-[18px]" strokeWidth={1.8} />
                </Link>
              )}

              {header.showAccount && (
                <Link
                  href="/my-account"
                  aria-label={isAuthenticated ? `${accountLabel} ${accountName ?? ''}` : accountLabel}
                  title={isAuthenticated ? `${accountLabel} - ${accountName ?? ''}` : accountLabel}
                  className="hidden min-h-9 max-w-56 items-center gap-2 rounded-full border bg-white/80 px-3 transition hover:bg-black/5 sm:flex"
                  style={{ color: header.textColor, borderColor: header.borderColor }}
                >
                  {isAuthenticated ? (
                    <User className="h-[18px] w-[18px] shrink-0" strokeWidth={1.8} />
                  ) : (
                    <LogIn className="h-[18px] w-[18px] shrink-0" strokeWidth={1.8} />
                  )}
                  <span className="flex min-w-0 items-center gap-1.5 whitespace-nowrap text-xs font-bold">
                    <span>{accountLabel}</span>
                    {isAuthenticated && accountName && (
                      <span className="max-w-28 truncate opacity-70">{accountName}</span>
                    )}
                  </span>
                </Link>
              )}

              {(header.showWishlist || header.showAccount) && (
                <span
                  className="mx-1 hidden h-4 w-px sm:block"
                  style={{ backgroundColor: header.borderColor }}
                  aria-hidden="true"
                />
              )}

              {header.showCart && (
                <motion.button
                  key={totalQuantity}
                  initial={{ scale: 0.92 }}
                  animate={{ scale: 1 }}
                  whileTap={{ scale: 0.92 }}
                  transition={{ type: 'spring', stiffness: 450, damping: 22 }}
                  type="button"
                  onClick={openDrawer}
                  aria-label={header.cartLabel}
                  title={header.cartLabel}
                  className="relative flex h-9 w-9 cursor-pointer items-center justify-center rounded-full transition hover:bg-black/5"
                  style={{ color: header.textColor }}
                >
                  <ShoppingBag className="h-[19px] w-[19px]" strokeWidth={1.9} />
                  <span
                    className="absolute -top-0.5 -left-0.5 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-black leading-none text-white shadow-xs"
                    style={{ backgroundColor: header.accentColor }}
                  >
                    {totalQuantity.toLocaleString('fa-IR')}
                  </span>
                </motion.button>
              )}
            </div>
          </div>
        </div>

        {/* 3. Interactive 2-Panel Luxury Mega-Menu */}
        <AnimatePresence>
          {megaOpen && activeMegaCategory && (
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
              className="mx-auto mt-2 hidden max-w-[1180px] overflow-hidden rounded-3xl border shadow-[0_30px_80px_-20px_rgba(28,25,23,0.28)] backdrop-blur-xl lg:block"
              style={{ backgroundColor: header.megaMenuBackgroundColor, borderColor: header.borderColor }}
            >
              <div className="grid grid-cols-12">
                {/* Right Column: 2-Column Clickable Categories (Unified V2 Mega-Menu) */}
                <div
                  className="col-span-4 border-l p-4"
                  style={{ backgroundColor: header.megaMenuSideBackgroundColor, borderColor: header.borderColor }}
                >
                  <p className="mb-2.5 px-2 text-[11px] font-black" style={{ color: header.megaMenuTextColor }}>
                    {header.megaMenuTitle}
                  </p>

                  <div className="grid grid-cols-2 gap-1.5">
                    {megaCategories.map((cat) => {
                      const active = cat.slug === activeMegaCategory.slug;
                      return (
                        <button
                          key={cat.slug}
                          type="button"
                          onClick={() => setActiveMegaCatSlug(cat.slug)}
                          className="flex cursor-pointer items-center gap-2 rounded-xl px-2.5 py-2 text-right text-xs font-bold transition hover:bg-white/70"
                          style={{
                            backgroundColor: active ? header.accentColor : 'transparent',
                            color: active ? '#ffffff' : header.megaMenuTextColor,
                          }}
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
                </div>

                {/* Left Column: Dynamic Live Preview Panel */}
                <div className="col-span-8 flex flex-col justify-between p-6" style={{ color: header.megaMenuTextColor }}>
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
                          <div className="mb-4 flex items-center justify-between border-b pb-3" style={{ borderColor: header.borderColor }}>
                            <div>
                              <h3 className="text-base font-black">
                                {activeMegaCategory.name}
                              </h3>
                              {activeMegaCategory.badgeText && (
                                <p className="text-[11px] font-semibold" style={{ color: header.accentColor }}>
                                  {activeMegaCategory.badgeText}
                                </p>
                              )}
                            </div>
                            <Link
                              href={activeMegaCategory.href}
                              onClick={() => setMegaOpen(false)}
                              className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-bold text-white transition"
                              style={{ backgroundColor: header.accentColor }}
                            >
                              <span>{header.viewAllLabel}</span>
                              <ChevronLeft className="h-3.5 w-3.5" />
                            </Link>
                          </div>

                          <div className="grid grid-cols-2 gap-2">
                            {(activeMegaCategory.subLinks.length > 0
                              ? activeMegaCategory.subLinks
                              : [
                                  {
                                    label: `همه محصولات ${activeMegaCategory.name}`,
                                    href: activeMegaCategory.href,
                                  },
                                  {
                                    label: 'جدیدترین مدل‌ها',
                                    href: `${activeMegaCategory.href}?sort=newest`,
                                  },
                                  {
                                    label: 'محبوب‌ترین‌ها',
                                    href: `${activeMegaCategory.href}?sort=popular`,
                                  },
                                  {
                                    label: 'پیشنهادهای ویژه',
                                    href: '/shop?special=true',
                                  },
                                ]
                            ).map((sub, index) => (
                              <Link
                                key={`${sub.label}-${index}`}
                                href={sub.href}
                                onClick={() => setMegaOpen(false)}
                                className="flex items-center justify-between rounded-xl border px-3 py-2.5 text-xs font-semibold transition hover:opacity-75"
                                style={{ borderColor: header.borderColor, backgroundColor: header.navBackgroundColor, color: header.megaMenuTextColor }}
                              >
                                <span className="truncate">{sub.label}</span>
                                <ChevronLeft className="h-3.5 w-3.5 shrink-0 opacity-50" />
                              </Link>
                            ))}
                          </div>
                        </div>

                        {/* Quick Utility Strip inside Mega-Menu */}
                        <div className="mt-5 flex flex-wrap items-center gap-2 border-t pt-4" style={{ borderColor: header.borderColor }}>
                          <Link
                            href={header.sizeHelperHref.replace(/^\/#/, `${homeHref}#`)}
                            onClick={() => setMegaOpen(false)}
                            className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[11px] font-bold transition hover:opacity-75"
                            style={{ backgroundColor: `${header.accentColor}18`, color: header.accentColor }}
                          >
                            <Ruler className="h-3.5 w-3.5" />
                            <span>{header.sizeHelperLabel}</span>
                          </Link>
                          <Link
                            href={header.specialOfferHref}
                            onClick={() => setMegaOpen(false)}
                            className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[11px] font-bold transition hover:opacity-75"
                            style={{ backgroundColor: `${header.accentColor}18`, color: header.accentColor }}
                          >
                            <Sparkles className="h-3.5 w-3.5" />
                            <span>{header.specialOfferLabel}</span>
                          </Link>
                        </div>
                      </div>

                      {/* Editorial Featured Product / Category Card */}
                      <div className="col-span-5">
                        <Link
                          href={activeMegaCategory.featuredHref}
                          onClick={() => setMegaOpen(false)}
                          className="group relative block h-72 overflow-hidden rounded-2xl bg-stone-100 shadow-md"
                        >
                          <img
                            src={activeMegaCategory.featuredImage || activeMegaCategory.imageUrl}
                            alt={activeMegaCategory.featuredTitle}
                            className="h-full w-full object-cover object-top transition duration-700 group-hover:scale-105"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent" />
                          <div className="absolute right-4 bottom-4 left-4 text-white">
                            <span className="inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold" style={{ backgroundColor: header.accentColor }}>
                              {header.featuredBadgeLabel}
                            </span>
                            <p className="mt-1.5 text-sm font-black">
                              {activeMegaCategory.featuredTitle}
                            </p>
                            <p className="text-[11px] text-stone-200">
                              {activeMegaCategory.featuredSub}
                            </p>
                            {activeMegaCategory.featuredPrice && (
                              <p className="mt-1.5 text-xs font-extrabold text-amber-300">
                                {activeMegaCategory.featuredPrice}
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
              className="w-full max-w-2xl overflow-hidden rounded-3xl border shadow-2xl"
              style={{ backgroundColor: header.megaMenuBackgroundColor, borderColor: header.borderColor }}
            >
              <form
                action="/shop"
                method="GET"
                className="flex items-center gap-3 border-b px-5 py-4"
                style={{ borderColor: header.borderColor }}
              >
                <Search className="h-5 w-5" style={{ color: header.accentColor }} />
                <input
                  type="text"
                  name="search"
                  autoFocus
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={header.searchPlaceholder}
                  className="flex-1 bg-transparent text-sm font-medium placeholder:text-stone-400 focus:outline-none"
                  style={{ color: header.textColor }}
                />
                <button
                  type="button"
                  onClick={() => setSearchOpen(false)}
                  aria-label="بستن جستجو"
                  className="cursor-pointer rounded-full p-1.5 opacity-60 hover:bg-black/5 hover:opacity-100"
                  style={{ color: header.textColor }}
                >
                  <X className="h-5 w-5" />
                </button>
              </form>

              <div className="p-4">
                {ux.popularSearchTerms.length > 0 && (
                  <div className="mb-3 flex flex-wrap items-center gap-1.5 px-1">
                    <span className="text-[11px] font-bold opacity-60" style={{ color: header.textColor }}>
                      جستجوهای پرتکرار:
                    </span>
                    {ux.popularSearchTerms.map((term) => (
                      <button
                        key={term}
                        type="button"
                        onClick={() => setSearchQuery(term)}
                        className="cursor-pointer rounded-full border border-stone-200 px-2.5 py-1 text-[11px] font-semibold transition hover:border-brand hover:text-brand"
                        style={{ color: header.textColor }}
                      >
                        {term}
                      </button>
                    ))}
                  </div>
                )}
                <p className="mb-3 px-2 text-xs font-bold opacity-60" style={{ color: header.textColor }}>
                  {searchQuery ? 'نتایج لحظه‌ای' : 'پیشنهادهای محبوب چارقد'}
                </p>
                {liveSearchResults.length === 0 ? (
                  <p className="rounded-xl bg-black/5 py-6 text-center text-xs font-medium opacity-70" style={{ color: header.textColor }}>
                    محصولی با عبارت «{searchQuery}» یافت نشد.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {liveSearchResults.map((p) => (
                      <Link
                        key={p.id}
                        href={`/product/${p.slug}`}
                        onClick={() => setSearchOpen(false)}
                        className="flex items-center gap-3 rounded-xl p-2 transition hover:bg-black/5"
                      >
                        <img
                          src={p.imageUrl}
                          alt={p.title}
                          className="h-14 w-14 rounded-lg object-cover object-top"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-bold" style={{ color: header.textColor }}>{p.title}</p>
                          <p className="text-[11px] text-stone-400">{p.categoryName}</p>
                          <p className="mt-0.5 text-xs font-black" style={{ color: header.accentColor }}>
                            {formatToman(p.basePrice)} تومان
                          </p>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
                {searchQuery.trim() && (
                  <div className="mt-3 border-t pt-3 text-center" style={{ borderColor: header.borderColor }}>
                    <Link
                      href={`/shop?search=${encodeURIComponent(searchQuery.trim())}`}
                      onClick={() => setSearchOpen(false)}
                      className="inline-flex items-center gap-1.5 text-xs font-extrabold transition hover:opacity-80"
                      style={{ color: header.accentColor }}
                    >
                      مشاهده همه نتایج برای «{searchQuery.trim()}»
                      <ChevronLeft className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 5. Animated Mobile Drawer (2 Tabs: منو / دسته‌بندی‌ها) */}
      <AnimatePresence>
        {mobileOpen && header.showMobileMenu && (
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
              className="flex w-80 max-w-[85vw] flex-col p-5 shadow-2xl"
              style={{ backgroundColor: header.backgroundColor, color: header.textColor }}
            >
              <div className="mb-4 flex items-center justify-between border-b pb-4" style={{ borderColor: header.borderColor }}>
                <Link href="/" onClick={() => setMobileOpen(false)} aria-label={general.brandName}>
                  <img src={header.logoUrl} alt={general.brandName} className="h-8 w-auto" />
                </Link>
                <button
                  type="button"
                  aria-label="بستن منو"
                  onClick={() => setMobileOpen(false)}
                >
                  <X className="h-5 w-5 opacity-70" />
                </button>
              </div>

              <div className="mb-3 grid grid-cols-2 rounded-xl p-1 text-center text-xs font-bold" style={{ backgroundColor: header.navBackgroundColor }}>
                <button
                  type="button"
                  onClick={() => setMobileTab('menu')}
                  className="rounded-lg py-2 transition"
                  style={{
                    backgroundColor: mobileTab === 'menu' ? header.backgroundColor : 'transparent',
                    color: mobileTab === 'menu' ? header.accentColor : header.textColor,
                  }}
                >
                  {header.mobileMenuTabLabel}
                </button>
                <button
                  type="button"
                  onClick={() => setMobileTab('categories')}
                  className="rounded-lg py-2 transition"
                  style={{
                    backgroundColor: mobileTab === 'categories' ? header.backgroundColor : 'transparent',
                    color: mobileTab === 'categories' ? header.accentColor : header.textColor,
                  }}
                >
                  {header.mobileCategoriesTabLabel}
                </button>
              </div>

              <div className="flex-1 overflow-y-auto">
                {mobileTab === 'menu' ? (
                  <nav className="flex flex-col gap-1">
                    {header.navItems.filter((item) => item.isActive && !item.hasMegaMenu).map((item) => (
                      <Link
                        key={item.id}
                        href={item.href}
                        onClick={() => setMobileOpen(false)}
                        className="rounded-xl px-3.5 py-3 text-sm font-bold hover:bg-black/5"
                        style={{ color: header.textColor }}
                      >
                        {item.label}
                      </Link>
                    ))}
                  </nav>
                ) : (
                  <nav className="flex flex-col gap-1">
                    {megaCategories.map((cat) => (
                      <Link
                        key={cat.slug}
                        href={cat.href}
                        onClick={() => setMobileOpen(false)}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-bold hover:bg-black/5"
                        style={{ color: header.textColor }}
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
