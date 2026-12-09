'use client';

import Link from 'next/link';
import { useState } from 'react';
import {
  Search,
  ShoppingBag,
  User,
  Menu,
  X,
  Phone,
  LayoutGrid,
  Store,
  BookOpen,
  Info,
  RotateCcw,
} from 'lucide-react';
import { BRAND_CONFIG } from '@charghad/shared';
import { useCart } from '@/context/CartContext';
import { SITE_ASSETS } from '@/lib/catalog';

const NAV_LINKS = [
  { href: '/shop', label: 'فروشگاه', icon: Store },
  { href: '/mag', label: 'مجله چارقد', icon: BookOpen },
  { href: '/contact-us', label: 'تماس با ما', icon: Phone },
  { href: '/about-us', label: 'درباره ما', icon: Info },
  { href: '/refund-returns', label: 'شرایط تعویض یا مرجوع', icon: RotateCcw },
];

const QUICK_CATEGORIES = [
  { name: 'چادر', slug: 'chador' },
  { name: 'شال و روسری', slug: 'scarves-and-shawls' },
  { name: 'مقنعه', slug: 'maghnaeh' },
  { name: 'مانتو عبایی', slug: 'abaya-manto' },
  { name: 'محصولات حجاب', slug: 'hijab-products' },
  { name: 'اکسسوری حجاب', slug: 'hijab-accessories' },
  { name: 'عقد و عروسی', slug: 'wedding-chador' },
  { name: 'استایل حجاب', slug: 'hijab-style' },
];

export function Header() {
  const { totalQuantity, openDrawer } = useCart();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileTab, setMobileTab] = useState<'menu' | 'categories'>('menu');
  const [catDropdownOpen, setCatDropdownOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 bg-white shadow-sm">
      {/* Desktop Top Row (90px) */}
      <div className="hidden border-b border-line-light lg:block">
        <div className="store-container flex h-[86px] items-center justify-between gap-6">
          {/* Logo */}
          <Link href="/" className="flex shrink-0 items-center gap-2.5">
            <img
              src={SITE_ASSETS.logoUrl}
              alt={BRAND_CONFIG.name}
              className="h-12 w-auto rounded-lg object-contain"
            />
          </Link>

          {/* Pill Search Bar */}
          <form
            action="/shop"
            method="GET"
            className="relative flex max-w-xl flex-1 items-center"
          >
            <input
              type="text"
              name="search"
              placeholder="جستجوی محصولات (چادر، عبا، روسری...)"
              className="h-11 w-full rounded-pill bg-surface pr-5 pl-14 text-sm text-ink-title placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-brand/30"
            />
            <button
              type="submit"
              aria-label="جستجو"
              className="absolute left-1.5 flex h-8 w-8 items-center justify-center rounded-full bg-brand text-white transition hover:bg-brand-hover"
            >
              <Search className="h-4 w-4" />
            </button>
          </form>

          {/* Actions: Login CTA + Cart */}
          <div className="flex shrink-0 items-center gap-3">
            <Link
              href="/my-account"
              className="flex items-center gap-2 rounded-pill bg-brand px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-hover"
            >
              <User className="h-4 w-4" />
              <span>ورود / ثبت نام</span>
            </Link>

            <button
              type="button"
              onClick={openDrawer}
              aria-label="سبد خرید"
              className="relative flex h-11 w-11 items-center justify-center rounded-full bg-surface text-ink-title transition hover:bg-surface-hover hover:text-brand"
            >
              <ShoppingBag className="h-5 w-5" />
              <span className="absolute -top-1 -left-1 flex h-5 w-5 items-center justify-center rounded-full bg-brand text-[11px] font-bold text-white">
                {totalQuantity.toLocaleString('fa-IR')}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Desktop Bottom Row (50px) */}
      <div className="hidden border-b border-line-light bg-white lg:block">
        <div className="store-container flex h-[50px] items-center justify-between">
          <div className="flex items-center gap-6">
            {/* Categories Dropdown */}
            <div
              className="relative"
              onMouseEnter={() => setCatDropdownOpen(true)}
              onMouseLeave={() => setCatDropdownOpen(false)}
            >
              <button
                type="button"
                className="flex items-center gap-2 py-3 text-[13px] font-semibold text-ink-heading transition hover:text-brand"
              >
                <LayoutGrid className="h-4 w-4 text-brand" />
                <span>دسته‌بندی محصولات</span>
              </button>

              {catDropdownOpen && (
                <div className="absolute right-0 top-full z-50 w-60 rounded-b-card border border-line-light bg-white py-2 shadow-lg">
                  {QUICK_CATEGORIES.map((cat) => (
                    <Link
                      key={cat.slug}
                      href={`/${cat.slug}`}
                      className="block px-4 py-2 text-sm text-ink-title transition hover:bg-surface hover:text-brand"
                    >
                      {cat.name}
                    </Link>
                  ))}
                </div>
              )}
            </div>

            <span className="h-4 w-px bg-line-light" />

            {/* Main Nav Links */}
            <nav className="flex items-center gap-5">
              {NAV_LINKS.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="flex items-center gap-1.5 text-[13px] font-semibold text-ink-title transition hover:text-brand"
                  >
                    <Icon className="h-3.5 w-3.5 text-ink-muted" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Support Hours & Phone */}
          <div className="flex items-center gap-3 text-xs">
            <span className="text-ink-muted">{BRAND_CONFIG.supportHours}</span>
            <a
              href={`tel:${BRAND_CONFIG.phonePrimary}`}
              dir="ltr"
              className="flex items-center gap-1.5 font-bold text-ink-heading transition hover:text-brand"
            >
              <Phone className="h-3.5 w-3.5 text-brand" />
              <span>{BRAND_CONFIG.phonePrimary}</span>
            </a>
          </div>
        </div>
      </div>

      {/* Mobile Header (60px) */}
      <div className="flex h-[60px] items-center justify-between border-b border-line-light px-4 lg:hidden">
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          className="flex items-center gap-1.5 text-sm font-semibold text-ink-heading"
          aria-label="باز کردن منو"
        >
          <Menu className="h-5 w-5" />
          <span>منو</span>
        </button>

        <Link href="/" className="flex items-center">
          <img
            src={SITE_ASSETS.logoUrl}
            alt={BRAND_CONFIG.name}
            className="h-10 w-auto object-contain"
          />
        </Link>

        <div className="flex items-center gap-3">
          <Link href="/my-account" aria-label="حساب کاربری" className="text-ink-title">
            <User className="h-5 w-5" />
          </Link>
          <button type="button" onClick={openDrawer} aria-label="سبد خرید" className="relative text-ink-title">
            <ShoppingBag className="h-5 w-5" />
            <span className="absolute -top-1.5 -left-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-brand text-[10px] font-bold text-white">
              {totalQuantity.toLocaleString('fa-IR')}
            </span>
          </button>
        </div>
      </div>

      {/* Mobile Off-Canvas Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="relative flex w-80 max-w-[85vw] flex-col bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-line-light p-4">
              <span className="font-bold text-ink-heading">{BRAND_CONFIG.name}</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="بستن منو"
              >
                <X className="h-5 w-5 text-ink-title" />
              </button>
            </div>

            <form action="/shop" method="GET" className="p-3">
              <div className="relative flex items-center">
                <input
                  type="text"
                  name="search"
                  placeholder="جستجوی محصولات..."
                  className="h-10 w-full rounded-pill bg-surface pr-4 pl-10 text-sm focus:outline-none"
                />
                <Search className="absolute left-3 h-4 w-4 text-ink-muted" />
              </div>
            </form>

            {/* 2-Tab Switcher matching charghadhejab.com mobile */}
            <div className="grid grid-cols-2 border-b border-line-light text-center text-sm font-semibold">
              <button
                type="button"
                onClick={() => setMobileTab('menu')}
                className={`py-3 ${
                  mobileTab === 'menu'
                    ? 'border-b-2 border-brand text-brand'
                    : 'text-ink-muted'
                }`}
              >
                منو
              </button>
              <button
                type="button"
                onClick={() => setMobileTab('categories')}
                className={`py-3 ${
                  mobileTab === 'categories'
                    ? 'border-b-2 border-brand text-brand'
                    : 'text-ink-muted'
                }`}
              >
                دسته‌بندی‌ها
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-2">
              {mobileTab === 'menu' ? (
                <ul className="divide-y divide-line-light/60">
                  <li>
                    <Link
                      href="/"
                      onClick={() => setMobileMenuOpen(false)}
                      className="block px-3 py-3 text-sm font-medium text-ink-title"
                    >
                      صفحه نخست
                    </Link>
                  </li>
                  {NAV_LINKS.map((item) => (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={() => setMobileMenuOpen(false)}
                        className="block px-3 py-3 text-sm font-medium text-ink-title"
                      >
                        {item.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <ul className="divide-y divide-line-light/60">
                  {QUICK_CATEGORIES.map((cat) => (
                    <li key={cat.slug}>
                      <Link
                        href={`/${cat.slug}`}
                        onClick={() => setMobileMenuOpen(false)}
                        className="block px-3 py-3 text-sm font-medium text-ink-title"
                      >
                        {cat.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <div
            className="flex-1 bg-black/40"
            onClick={() => setMobileMenuOpen(false)}
          />
        </div>
      )}
    </header>
  );
}
