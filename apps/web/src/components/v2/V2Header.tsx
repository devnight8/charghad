'use client';

import { fetchLiveProducts } from '@/lib/api';
import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ChevronDown,
  ChevronLeft,
  Heart,
  LayoutGrid,
  LogIn,
  Menu,
  Phone,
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
import { MegaMenu } from './MegaMenu';
import { useMegaCategories } from './useMegaCategories';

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
  const reducedMotion = useReducedMotion();
  const [megaOpen, setMegaOpen] = useState(false);
  const megaCategories = useMegaCategories(header);
  const menuRef = useRef<HTMLDivElement>(null);
  const touchTrigger = useRef(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const keepOpen = () => clearTimeout(closeTimer.current);
  const scheduleClose = () => {
    keepOpen();
    closeTimer.current = setTimeout(() => setMegaOpen(false), 165);
  };
  const triggerRef = useRef<HTMLAnchorElement | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileTab, setMobileTab] = useState<'menu' | 'categories'>('categories');
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (menuRef.current?.contains(document.activeElement)) triggerRef.current?.focus();
        setSearchOpen(false);
        setMegaOpen(false);
        setHoveredNav(null);
        setMobileOpen(false);
      }
    };
    const dismissOutside = (event: PointerEvent) => {
      if (event.target instanceof Node && menuRef.current && !menuRef.current.closest('header')?.contains(event.target)) {
        setMegaOpen(false);
        setHoveredNav(null);
      }
    };
    window.addEventListener('pointerdown', dismissOutside);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('keydown', onKeyDown);
    return () => {
      clearTimeout(closeTimer.current);
      window.removeEventListener('pointerdown', dismissOutside);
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
        onMouseEnter={keepOpen}
        onBlur={(event) => {
          if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setMegaOpen(false);
        }}
        onMouseLeave={() => {
          if (menuRef.current?.contains(document.activeElement) && document.activeElement?.matches(':focus-visible')) return;
          setHoveredNav(null);
          scheduleClose();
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
                width={130}
                height={40}
                className="h-9 w-auto object-contain transition duration-300 group-hover:opacity-85 sm:h-10"
              />
            </Link>

            {/* Center Nav Aligned to charghadhejab.com/home3 */}
            <nav
              className="hidden items-center gap-0.5 rounded-full border p-1 lg:flex"
              style={{ borderColor: header.borderColor, backgroundColor: header.navBackgroundColor }}
            >
              {header.navItems.filter((item) => item.isActive).map((item) => {
                const isHovered = hoveredNav === item.id || (!hoveredNav && item.hasMegaMenu && megaOpen);
                return (
                  <Link
                    key={item.id}
                    href={item.href}
                    onPointerDown={(event) => { touchTrigger.current = event.pointerType === 'touch'; }}
                    onClick={(event) => {
                      if (touchTrigger.current && item.hasMegaMenu && megaCategories.length > 0) {
                        event.preventDefault();
                        triggerRef.current = event.currentTarget;
                        setMegaOpen(true);
                      }
                      touchTrigger.current = false;
                    }}
                    aria-expanded={item.hasMegaMenu ? megaOpen : undefined}
                    onKeyDown={(event) => {
                      if (!item.hasMegaMenu || !megaCategories.length || event.key !== 'ArrowDown') return;
                      event.preventDefault();
                      keepOpen();
                      triggerRef.current = event.currentTarget;
                      setMegaOpen(true);
                      requestAnimationFrame(() => menuRef.current?.querySelector<HTMLElement>('button, a, input, summary')?.focus());
                    }}
                    onMouseEnter={(event) => {
                      if (item.hasMegaMenu) triggerRef.current = event.currentTarget;
                      setHoveredNav(item.id);
                      if (item.hasMegaMenu && megaCategories.length) {
                        keepOpen();
                        setMegaOpen(true);
                      } else if (megaOpen) {
                        scheduleClose();
                      }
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
                    className="absolute top-0.5 left-0.5 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-black leading-none text-white shadow-xs ring-2 ring-white"
                    style={{ backgroundColor: header.accentColor }}
                  >
                    {totalQuantity.toLocaleString('fa-IR')}
                  </span>
                </motion.button>
              )}
            </div>
          </div>
        </div>

        <AnimatePresence>
          {megaOpen && megaCategories.length > 0 && (
            <motion.div ref={menuRef}
              initial={{ opacity: 0, y: reducedMotion ? 0 : -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: reducedMotion ? 0 : -4, pointerEvents: 'none' }}
              transition={{ duration: reducedMotion ? 0 : 0.16, ease: LUXURY_EASE }}
              onMouseEnter={() => { keepOpen(); setHoveredNav(null); }}
              className="absolute inset-x-0 top-full mx-auto hidden max-w-[1080px] px-4 pt-1 lg:block">
              <div className="max-h-[calc(100dvh-9rem)] overflow-y-auto overscroll-contain rounded-xl border shadow-[0_10px_30px_rgba(28,25,23,0.09)]"
                style={{ borderColor: header.borderColor }}>
                <MegaMenu device="desktop" header={header} categories={megaCategories} homeHref={homeHref} onNavigate={() => setMegaOpen(false)} />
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

      {/* 5. Animated Mobile Drawer (2 Tabs: منو / دسته‌بندی‌ها) — always mounted on GPU layer to prevent white flash */}
      {header.showMobileMenu && (
        <>
          <div
            aria-hidden={!mobileOpen}
            onClick={() => setMobileOpen(false)}
            className={`fixed inset-0 z-[70] bg-black/45 transition-opacity duration-300 lg:hidden ${
              mobileOpen ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
            }`}
          />
          <aside
            aria-hidden={!mobileOpen}
            inert={!mobileOpen}
            className={`fixed inset-y-0 right-0 z-[80] flex w-[340px] max-w-[88vw] flex-col bg-white p-3.5 shadow-2xl transition-transform duration-300 ease-out will-change-transform lg:hidden ${
              mobileOpen ? 'translate-x-0' : 'pointer-events-none translate-x-full'
            }`}
            style={{ backgroundColor: header.backgroundColor || '#ffffff', color: header.textColor }}
          >
            <div className="mb-4 flex items-center justify-between border-b pb-4" style={{ borderColor: header.borderColor }}>
              <Link href="/" onClick={() => setMobileOpen(false)} aria-label={general.brandName}>
                <img src={header.logoUrl} alt={general.brandName} width={104} height={32} className="h-8 w-auto" />
              </Link>
              <button
                type="button"
                aria-label="بستن منو"
                onClick={() => setMobileOpen(false)}
                className="cursor-pointer rounded-full p-1 hover:bg-black/5"
              >
                <X className="h-5 w-5 opacity-70" />
              </button>
            </div>

            <div className="mb-3 grid grid-cols-2 rounded-xl p-1 text-center text-xs font-bold" style={{ backgroundColor: header.navBackgroundColor }}>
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
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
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
                <MegaMenu device="mobile" header={header} categories={megaCategories} homeHref={homeHref} onNavigate={() => setMobileOpen(false)} />
              )}
            </div>
          </aside>
        </>
      )}
    </>
  );
}
