'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { BRAND_CONFIG, shippingSettings, type ShippingSettings } from '@charghad/shared';
import { DEFAULT_HEADER_SETTINGS, LiveHeaderSettings, resolveMegaMenuLayout } from '@/lib/header-config';
import { DEFAULT_UX_SETTINGS, resolveUxSettings, StorefrontUxSettings } from '@/lib/ux-settings';
import { AuthSettings, DEFAULT_AUTH_SETTINGS, resolveAuthSettings } from '@/lib/auth-settings';
import { DEFAULT_MEDIA_SETTINGS, resolveMediaSettings, type MediaSettings } from '@/lib/media-settings';

export interface LiveGeneralSettings {
  brandName: string;
  promoText: string;
  phonePrimary: string;
  phoneSecondary: string;
  instagram: string;
  telegram: string;
  eitaa: string;
  rubika: string;
  faviconUrl?: string;
  shipping: ShippingSettings;
}

export interface LiveFooterLink {
  label: string;
  href: string;
}

export interface LiveFooterSocialLink {
  id: string;
  name: string;
  url: string;
  icon: string;
  customIconUrl?: string;
  color: string;
  bgColor?: string;
  isActive: boolean;
}

export type FooterLayoutStyle = 'atelier' | 'obsidian' | 'split' | 'floating' | 'centered' | 'digikala' | 'digistyle' | 'khanoumi' | 'banimo' | 'dark-luxury' | 'classic' | 'editorial' | 'luxury-dark' | 'bento' | 'magazine';

export interface LiveFooterServiceItem {
  title: string;
  subtitle: string;
}

export interface LiveFooterSettings {
  footerLayout?: FooterLayoutStyle;
  showBackToTop?: boolean;
  showServiceBar?: boolean;
  showNewsletter?: boolean;
  newsletterTitle?: string;
  newsletterPlaceholder?: string;
  serviceItems?: LiveFooterServiceItem[];
  logoUrl: string;
  contactBarBackgroundColor: string;
  contactBarTextColor: string;
  contactBarBorderColor: string;
  footerBackgroundColor: string;
  footerTextColor: string;
  footerHeadingColor: string;
  accentColor: string;
  trustBadgeBackgroundColor: string;
  trustBadgeBorderColor: string;
  copyrightBackgroundColor: string;
  copyrightTextColor: string;
  aboutTitle: string;
  aboutDescription: string;
  guideTitle: string;
  guideLinks: LiveFooterLink[];
  contactTitle: string;
  contactAddress: string;
  supportHours: string;
  trustTitle: string;
  trustLabel: string;
  trustDescription: string;
  trustImageUrl?: string;
  trustLinkUrl?: string;
  trustHtml?: string;
  footerPaddingTop?: number;
  footerPaddingBottom?: number;
  footerMinHeight?: number;
  logoHeight?: number;
  socialIconBgColor?: string;
  socialIconColor?: string;
  socialIconRadius?: 'square' | 'rounded' | 'circle';
  copyrightText: string;
  socialLinks: LiveFooterSocialLink[];
  whatsappUrl: string;
  baleUrl: string;
}

export interface LiveVideoTestimonial {
  id: string;
  title: string;
  customerName: string;
  city: string;
  quote: string;
  duration?: string | null;
  videoUrl: string;
  posterUrl: string;
  productTitle: string;
  productSlug: string;
  rating: number;
  sortOrder: number;
  isActive: boolean;
}

export interface HomeCategoryCard {
  id: string;
  title: string;
  subtitle: string;
  href: string;
  imageUrl: string;
  isActive: boolean;
}

export interface HomeCategoriesSettings {
  label: string;
  title: string;
  linkText: string;
  linkHref: string;
  columns: 2 | 3 | 4 | 5 | 6;
  aspectRatio: '1/1' | '4/3' | '16/10' | '4/5' | 'custom';
  customHeight: number;
  imageFit: 'contain' | 'cover';
  cardBgColor: string;
  labelPosition: 'below' | 'overlay';
  mobileLayout: 'grid' | 'scroll';
  titleFontSize?: number;
  labelFontSize?: number;
  cardTitleFontSize?: number;
  cardSubtitleFontSize?: number;
  items: HomeCategoryCard[];
}

const LOCAL_CATEGORY_IMAGES = new Set([
  'chador-1.webp',
  'scarves-and-shawls.webp',
  'maghnaeh.webp',
  'abaya-manteau-1.webp',
  'hijab-products.webp',
  'hijab-accessories.webp',
  'wedding.webp',
  'women-style.webp',
  'kids-and-teens.webp',
  'bags-and-shoes.webp',
  'pants.webp',
  'cultural-products.webp',
]);

const MIGRATED_CATEGORY_MEDIA_MAP: Record<string, string> = {
  '9a33e1cb-4145-4731-ac24-d94ddeb2526e': '/images/categories/chador-1.webp',
  '98142a79-b4dc-4988-9908-7cad70360cc9': '/images/categories/scarves-and-shawls.webp',
  'db404b35-920a-4bbf-a8f4-c8171a8a99e3': '/images/categories/maghnaeh.webp',
  'd8c81c2b-ed09-469b-90a0-f999914ef479': '/images/categories/abaya-manteau-1.webp',
  '8a020cf5-480d-466a-b9d9-58c87d48e577': '/images/categories/hijab-products.webp',
  '2651716c-11ed-4cc1-abfa-7017bfbc5dcb': '/images/categories/hijab-accessories.webp',
  'bc9104c8-d6a4-448d-a9e5-2f2f76f7e4b0': '/images/categories/wedding.webp',
  'df708f97-e836-461f-977f-258126092eee': '/images/categories/women-style.webp',
  '5227e8f9-6265-4538-91d6-8240bdb4e368': '/images/categories/kids-and-teens.webp',
  '2f393435-0bda-40ca-a72a-f458694c393b': '/images/categories/bags-and-shoes.webp',
  '9f80e812-33ca-4427-be96-b8f72992f231': '/images/categories/pants.webp',
  'b2c45c7c-7f35-41d2-84da-aa81c568c6e1': '/images/categories/cultural-products.webp',
};

function resolveHomeCategoryImage(raw: string): string {
  const mediaMatch = raw.match(/\/api\/v1\/media\/([0-9a-f-]{36})/i);
  if (mediaMatch && MIGRATED_CATEGORY_MEDIA_MAP[mediaMatch[1].toLowerCase()]) {
    return MIGRATED_CATEGORY_MEDIA_MAP[mediaMatch[1].toLowerCase()];
  }
  const match = raw.match(/\/wp-content\/uploads\/2026\/11\/([^/?#]+)$/i);
  if (match && LOCAL_CATEGORY_IMAGES.has(match[1].toLowerCase())) {
    return `/images/categories/${match[1].toLowerCase()}`;
  }
  return raw;
}

export const DEFAULT_HOME_CATEGORIES: HomeCategoriesSettings = {
  label: 'دسته‌بندی‌های منتخب',
  title: 'استایل حجاب خود را انتخاب کنید',
  linkText: 'مشاهده همه ۱۲ دسته‌بندی',
  linkHref: '/shop',
  columns: 6,
  aspectRatio: '4/5',
  customHeight: 240,
  imageFit: 'cover',
  cardBgColor: '#fafaf9',
  labelPosition: 'overlay',
  mobileLayout: 'grid',
  items: [],
};

export type SiteFontFamily = 'iransansx' | 'vazirmatn' | 'noto' | 'readex' | 'tahoma' | 'custom';

export interface ThemeSettings {
  primary: string;
  primaryHover: string;
  secondary: string;
  surface: string;
  applyToAdmin: boolean;
  fontFamily: SiteFontFamily;
  customFontName: string;
  customFontUrl: string;
  fontScale: number;
  lineHeight: number;
  fontSizeBody: number;
  fontSizeH1: number;
  fontSizeH2: number;
  fontSizeMenu: number;
  fontSizeButton: number;
  fontSizeProductTitle: number;
  fontSizePrice: number;
  fontSizeFooter: number;
}

export const DEFAULT_THEME_SETTINGS: ThemeSettings = {
  primary: '#e4097f',
  primaryHover: '#c5076d',
  secondary: '#1c1917',
  surface: '#f7f7f7',
  applyToAdmin: true,
  fontFamily: 'iransansx',
  customFontName: '',
  customFontUrl: '',
  fontScale: 100,
  lineHeight: 1.8,
  fontSizeBody: 14,
  fontSizeH1: 28,
  fontSizeH2: 22,
  fontSizeMenu: 13,
  fontSizeButton: 13,
  fontSizeProductTitle: 14,
  fontSizePrice: 15,
  fontSizeFooter: 13,
};

const FONT_STACK_MAP: Record<Exclude<SiteFontFamily, 'custom'>, string> = {
  iransansx: "'IRANSansX', Tahoma, sans-serif",
  vazirmatn: "'Vazirmatn', 'IRANSansX', Tahoma, sans-serif",
  noto: "'Noto Sans Arabic', 'IRANSansX', Tahoma, sans-serif",
  readex: "'Readex Pro', 'IRANSansX', Tahoma, sans-serif",
  tahoma: "Tahoma, Arial, sans-serif",
};

const GOOGLE_FONT_HREF_MAP: Partial<Record<SiteFontFamily, string>> = {
  vazirmatn: 'https://fonts.googleapis.com/css2?family=Vazirmatn:wght@300;400;500;600;700;800;900&display=swap',
  noto: 'https://fonts.googleapis.com/css2?family=Noto+Sans+Arabic:wght@300;400;500;600;700;800&display=swap',
  readex: 'https://fonts.googleapis.com/css2?family=Readex+Pro:wght@300;400;500;600;700&display=swap',
};

export function resolveFontStack(theme: ThemeSettings): string {
  if (theme.fontFamily === 'custom' && theme.customFontUrl.trim()) {
    const safeName = (theme.customFontName.trim() || 'CharghadCustomFont').replace(/['"]/g, '');
    return `'${safeName}', 'IRANSansX', Tahoma, sans-serif`;
  }
  return FONT_STACK_MAP[theme.fontFamily as Exclude<SiteFontFamily, 'custom'>] || FONT_STACK_MAP.iransansx;
}

export function applyThemeCssVars(theme: ThemeSettings) {
  if (typeof document === 'undefined') return;
  const isAdmin = typeof window !== 'undefined' && window.location.pathname.startsWith('/admin');
  const root = document.documentElement.style;
  if (isAdmin && theme.applyToAdmin === false) {
    root.setProperty('--brand-primary', DEFAULT_THEME_SETTINGS.primary);
    root.setProperty('--brand-primary-hover', DEFAULT_THEME_SETTINGS.primaryHover);
    root.setProperty('--brand-secondary', DEFAULT_THEME_SETTINGS.secondary);
    root.setProperty('--surface-bg', DEFAULT_THEME_SETTINGS.surface);
    root.setProperty('--site-font-family', FONT_STACK_MAP.iransansx);
    root.setProperty('font-size', '100%');
    return;
  }
  if (/^#[0-9a-fA-F]{6}$/.test(theme.primary)) root.setProperty('--brand-primary', theme.primary);
  if (/^#[0-9a-fA-F]{6}$/.test(theme.primaryHover)) root.setProperty('--brand-primary-hover', theme.primaryHover);
  if (/^#[0-9a-fA-F]{6}$/.test(theme.secondary)) root.setProperty('--brand-secondary', theme.secondary);
  if (/^#[0-9a-fA-F]{6}$/.test(theme.surface)) root.setProperty('--surface-bg', theme.surface);

  // Dynamic Google font link (loaded ONLY when selected)
  const gHref = GOOGLE_FONT_HREF_MAP[theme.fontFamily];
  const existingLink = document.getElementById('charghad-dynamic-font') as HTMLLinkElement | null;
  if (gHref) {
    if (existingLink) {
      if (existingLink.href !== gHref) existingLink.href = gHref;
    } else {
      const link = document.createElement('link');
      link.id = 'charghad-dynamic-font';
      link.rel = 'stylesheet';
      link.href = gHref;
      document.head.appendChild(link);
    }
  } else if (existingLink) {
    existingLink.remove();
  }

  // Dynamic custom @font-face (loaded ONLY when safe custom font URL provided)
  const existingCustom = document.getElementById('charghad-custom-font');
  const rawFontUrl = theme.customFontUrl.trim();
  const isSafeFontUrl =
    /^(\/(?!\/|\\)|https:\/\/)/i.test(rawFontUrl) && !/['"\\()\r\n{}]/.test(rawFontUrl);
  if (theme.fontFamily === 'custom' && isSafeFontUrl) {
    const safeName = (theme.customFontName.trim() || 'CharghadCustomFont').replace(/['"\\{};()\r\n<>]/g, '').slice(0, 60) || 'CharghadCustomFont';
    const fmt = /\.ttf(\?|$)/i.test(rawFontUrl) ? 'truetype' : /\.otf(\?|$)/i.test(rawFontUrl) ? 'opentype' : 'woff2';
    const css = `@font-face{font-family:'${safeName}';src:url('${rawFontUrl}') format('${fmt}');font-display:swap;}`;
    if (existingCustom) {
      existingCustom.textContent = css;
    } else {
      const style = document.createElement('style');
      style.id = 'charghad-custom-font';
      style.textContent = css;
      document.head.appendChild(style);
    }
  } else if (existingCustom) {
    existingCustom.remove();
  }

  root.setProperty('--site-font-family', resolveFontStack(theme));
  root.setProperty('font-size', '100%');
  root.setProperty('--site-line-height', '1.8');
  root.setProperty('--fs-body', `${theme.fontSizeBody || 14}px`);
  root.setProperty('--fs-h1', `${theme.fontSizeH1 || 28}px`);
  root.setProperty('--fs-h2', `${theme.fontSizeH2 || 22}px`);
  root.setProperty('--fs-menu', `${theme.fontSizeMenu || 13}px`);
  root.setProperty('--fs-button', `${theme.fontSizeButton || 13}px`);
  root.setProperty('--fs-product-title', `${theme.fontSizeProductTitle || 14}px`);
  root.setProperty('--fs-price', `${theme.fontSizePrice || 15}px`);
  root.setProperty('--fs-footer', `${theme.fontSizeFooter || 13}px`);
}

export interface VirtualTryOnPublicSettings {
  enabled: boolean;
  mode: 'overlay' | 'ai';
  buttonLabel: string;
  privacyNote: string;
  dailyLimit: number;
  requireLogin: boolean;
  allowedCategorySlugs: string[];
  hasApiKey: boolean;
}

export const DEFAULT_VIRTUAL_TRY_ON: VirtualTryOnPublicSettings = {
  enabled: false,
  mode: 'overlay',
  buttonLabel: 'پرو مجازی',
  privacyNote: 'تصویر شما کاملاً محفوظ است، روی سرور ذخیره نمی‌شود و بلافاصله بعد از پرو حذف می‌گردد.',
  dailyLimit: 5,
  requireLogin: true,
  allowedCategorySlugs: [],
  hasApiKey: false,
};

export interface LiveBanner {
  id: string;
  placement: 'HERO_SLIDER' | 'PROMO_2COL' | 'PROMO_3COL';
  title?: string | null;
  subtitle?: string | null;
  ctaText?: string | null;
  ctaUrl?: string | null;
  imageUrl: string;
  mobileImageUrl?: string | null;
  sortOrder: number;
  isActive: boolean;
}

const DEFAULT_GENERAL: LiveGeneralSettings = {
  brandName: BRAND_CONFIG.name,
  promoText: 'ارسال رایگان برای سفارش‌های بالای ۲ میلیون تومان به سراسر ایران',
  phonePrimary: BRAND_CONFIG.phonePrimary,
  phoneSecondary: BRAND_CONFIG.phoneSecondary,
  instagram: 'https://instagram.com/charghadhejab',
  telegram: 'https://t.me/charghadhejab',
  eitaa: 'https://eitaa.com/charghadhejab',
  rubika: 'https://rubika.ir/charghadhejab',
  shipping: shippingSettings(),
};

export const DEFAULT_FOOTER_SERVICES: LiveFooterServiceItem[] = [
  { title: 'ارسال سریع سراسری', subtitle: 'بسته‌بندی شیک و مطمئن' },
  { title: 'پشتیبانی پاسخگو', subtitle: '۷ روز هفته کنار شما' },
  { title: 'پرداخت امن شاپرک', subtitle: 'درگاه رسمی و مطمئن' },
  { title: 'دوخت مزونی دقیق', subtitle: 'کنترل کیفیت پیش از ارسال' },
  { title: 'ضمانت اصالت پارچه', subtitle: 'دوخت مزونی درجه‌یک' },
];

export const DEFAULT_FOOTER_SETTINGS: LiveFooterSettings = {
  footerLayout: 'classic',
  showBackToTop: true,
  showServiceBar: false,
  showNewsletter: true,
  newsletterTitle: 'با ثبت ایمیل یا شماره، از جدیدترین کالکشن‌ها و تخفیف‌ها باخبر شوید',
  newsletterPlaceholder: 'شماره موبایل یا ایمیل شما',
  serviceItems: DEFAULT_FOOTER_SERVICES,
  logoUrl: '/images/logo.png',
  contactBarBackgroundColor: '#ffffff',
  contactBarTextColor: '#242424',
  contactBarBorderColor: '#dedede',
  footerBackgroundColor: '#32373c',
  footerTextColor: '#d1d5db',
  footerHeadingColor: '#ffffff',
  accentColor: '#e4097f',
  trustBadgeBackgroundColor: '#3d4247',
  trustBadgeBorderColor: '#55595e',
  copyrightBackgroundColor: '#e4097f',
  copyrightTextColor: '#ffffff',
  aboutTitle: 'درباره {brandName}',
  aboutDescription:
    'فروشگاه تخصصی محصولات حجاب، چادرهای مجلسی و روزمره، عبا، شال و روسری با ضمانت کیفیت پارچه و دوخت مزونی.',
  guideTitle: 'راهنمای مشتریان',
  guideLinks: [
    { label: 'فروشگاه محصولات', href: '/shop' },
    { label: 'شرایط تعویض یا مرجوع', href: '/refund-returns' },
    { label: 'مجله چارقد', href: '/mag' },
    { label: 'درباره ما', href: '/about-us' },
  ],
  contactTitle: 'اطلاعات تماس',
  contactAddress: 'اهواز — پاسخگویی آنلاین و ارسال به سراسر کشور',
  supportHours: 'پاسخگویی از 9 الی 22',
  trustTitle: 'اعتماد شما افتخار ماست',
  trustLabel: 'نماد اعتماد الکترونیکی',
  trustDescription: 'پرداخت امن شاپرک و ضمانت تعویض سایز',
  trustImageUrl: '',
  trustLinkUrl: '',
  trustHtml: '',
  footerPaddingTop: 64,
  footerPaddingBottom: 40,
  footerMinHeight: 0,
  logoHeight: 48,
  socialIconBgColor: '#000000',
  socialIconColor: '#ffffff',
  socialIconRadius: 'rounded',
  copyrightText: 'تمامی حقوق مادی و معنوی این وب‌سایت متعلق به {brandName} می‌باشد.',
  socialLinks: [
    { id: 'instagram', name: 'اینستاگرام', url: 'https://instagram.com/charghadhejab', icon: 'Instagram', color: '#E1306C', isActive: true },
    { id: 'telegram', name: 'تلگرام', url: 'https://t.me/charghadhejab', icon: 'Send', color: '#229ED9', isActive: true },
    { id: 'whatsapp', name: 'واتساپ', url: 'https://wa.me/989162913501', icon: 'MessageCircle', color: '#25D366', isActive: true },
    { id: 'eitaa', name: 'ایتا', url: 'https://eitaa.com/charghadhejab', icon: 'Send', color: '#64748B', isActive: true },
    { id: 'rubika', name: 'روبیکا', url: 'https://rubika.ir/charghadhejab', icon: 'Globe', color: '#8B5CF6', isActive: true },
    { id: 'bale', name: 'بله', url: 'https://ble.ir', icon: 'MessageCircle', color: '#2563EB', isActive: true },
  ],
  whatsappUrl: '',
  baleUrl: 'https://ble.ir',
};

function isFooterSocialLink(value: unknown): value is LiveFooterSocialLink {
  if (!value || typeof value !== 'object') return false;
  const link = value as Partial<LiveFooterSocialLink>;
  return (
    typeof link.id === 'string' &&
    typeof link.name === 'string' &&
    typeof link.url === 'string' &&
    typeof link.icon === 'string' &&
    typeof link.color === 'string' &&
    typeof link.isActive === 'boolean'
  );
}

const SiteConfigContext = createContext<{
  general: LiveGeneralSettings;
  footer: LiveFooterSettings;
  header: LiveHeaderSettings;
  ux: StorefrontUxSettings;
  auth: AuthSettings;
  media: MediaSettings;
  homeCategories: HomeCategoriesSettings;
  theme: ThemeSettings;
  virtualTryOn: VirtualTryOnPublicSettings;
  productSets: Record<string, string[]>;
  videos: LiveVideoTestimonial[];
  banners: LiveBanner[];
}>({
  general: DEFAULT_GENERAL,
  footer: DEFAULT_FOOTER_SETTINGS,
  header: DEFAULT_HEADER_SETTINGS,
  ux: DEFAULT_UX_SETTINGS,
  auth: DEFAULT_AUTH_SETTINGS,
  media: DEFAULT_MEDIA_SETTINGS,
  homeCategories: DEFAULT_HOME_CATEGORIES,
  theme: DEFAULT_THEME_SETTINGS,
  virtualTryOn: DEFAULT_VIRTUAL_TRY_ON,
  productSets: {},
  videos: [],
  banners: [],
});

import { clientApiUrl as API_BASE } from '@/lib/client-api-url';

export function SiteConfigProvider({ children }: { children: React.ReactNode }) {
  const [general, setGeneral] = useState<LiveGeneralSettings>(DEFAULT_GENERAL);
  const [footer, setFooter] = useState<LiveFooterSettings>(DEFAULT_FOOTER_SETTINGS);
  const [header, setHeader] = useState<LiveHeaderSettings>(DEFAULT_HEADER_SETTINGS);
  const [ux, setUx] = useState<StorefrontUxSettings>(DEFAULT_UX_SETTINGS);
  const [auth, setAuth] = useState<AuthSettings>(DEFAULT_AUTH_SETTINGS);
  const [media, setMedia] = useState<MediaSettings>(DEFAULT_MEDIA_SETTINGS);
  const [homeCategories, setHomeCategories] = useState<HomeCategoriesSettings>(DEFAULT_HOME_CATEGORIES);
  const [theme, setTheme] = useState<ThemeSettings>(DEFAULT_THEME_SETTINGS);
  const [virtualTryOn, setVirtualTryOn] = useState<VirtualTryOnPublicSettings>(DEFAULT_VIRTUAL_TRY_ON);
  const [productSets, setProductSets] = useState<Record<string, string[]>>({});
  const [videos, setVideos] = useState<LiveVideoTestimonial[]>([]);
  const [banners, setBanners] = useState<LiveBanner[]>([]);

  useEffect(() => {
    let active = true;
    const refreshSiteConfig = () => {
      fetch(`${API_BASE}/site-config`)
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (!active || !data) return;
          if (Array.isArray(data.banners)) setBanners(data.banners as LiveBanner[]);
          if (Array.isArray(data.videos)) setVideos(data.videos as LiveVideoTestimonial[]);
          const g = (data.settings?.general || {}) as Partial<LiveGeneralSettings>;
          const nextGeneral: LiveGeneralSettings = {
            brandName: g.brandName || DEFAULT_GENERAL.brandName,
            promoText: g.promoText || DEFAULT_GENERAL.promoText,
            phonePrimary: g.phonePrimary || DEFAULT_GENERAL.phonePrimary,
            phoneSecondary: g.phoneSecondary || DEFAULT_GENERAL.phoneSecondary,
            instagram: g.instagram || DEFAULT_GENERAL.instagram,
            telegram: g.telegram || DEFAULT_GENERAL.telegram,
            eitaa: g.eitaa || DEFAULT_GENERAL.eitaa,
            rubika: g.rubika || DEFAULT_GENERAL.rubika,
            faviconUrl: typeof g.faviconUrl === 'string' ? g.faviconUrl.trim() : '',
            shipping: shippingSettings(data.settings?.shipping, g),
          };
          setGeneral(nextGeneral);

          if (nextGeneral.faviconUrl && typeof document !== 'undefined') {
            const url = nextGeneral.faviconUrl;
            (['icon', 'shortcut icon', 'apple-touch-icon'] as const).forEach((rel) => {
              let link = document.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`);
              if (!link) {
                link = document.createElement('link');
                link.rel = rel;
                document.head.appendChild(link);
              }
              link.href = url;
            });
          }

          const f = (data.settings?.footer || {}) as Partial<LiveFooterSettings>;
          const legacySocialUrls: Record<string, string> = {
            instagram: nextGeneral.instagram,
            telegram: nextGeneral.telegram,
            whatsapp:
              f.whatsappUrl ||
              `https://wa.me/98${nextGeneral.phonePrimary.replace(/^0/, '')}`,
            eitaa: nextGeneral.eitaa,
            rubika: nextGeneral.rubika,
            bale: f.baleUrl || DEFAULT_FOOTER_SETTINGS.socialLinks.find((link) => link.id === 'bale')?.url || '',
          };
          setFooter({
            ...DEFAULT_FOOTER_SETTINGS,
            ...f,
            guideLinks: Array.isArray(f.guideLinks)
              ? f.guideLinks
              : DEFAULT_FOOTER_SETTINGS.guideLinks,
            socialLinks: Array.isArray(f.socialLinks)
              ? f.socialLinks.filter(isFooterSocialLink)
              : DEFAULT_FOOTER_SETTINGS.socialLinks.map((link) => ({
                  ...link,
                  url: legacySocialUrls[link.id] || link.url,
                })),
          });

          if (data.settings?.header && typeof data.settings.header === 'object') {
            const h = data.settings.header as Partial<LiveHeaderSettings>;
            setHeader({
              ...DEFAULT_HEADER_SETTINGS,
              ...h,
              megaMenuLayout: resolveMegaMenuLayout(h.megaMenuLayout),
              mobileMegaMenuLayout: resolveMegaMenuLayout(h.mobileMegaMenuLayout, 'mobile'),
              promoIntervalMs:
                Number.isFinite(h.promoIntervalMs) && Number(h.promoIntervalMs) >= 1500
                  ? Number(h.promoIntervalMs)
                  : DEFAULT_HEADER_SETTINGS.promoIntervalMs,
              promoMessages: Array.isArray(h.promoMessages)
                ? h.promoMessages.filter((message): message is string => typeof message === 'string')
                : DEFAULT_HEADER_SETTINGS.promoMessages,
              navItems: Array.isArray(h.navItems) ? h.navItems : DEFAULT_HEADER_SETTINGS.navItems,
              megaCategories: Array.isArray(h.megaCategories)
                ? h.megaCategories
                : DEFAULT_HEADER_SETTINGS.megaCategories,
            });
          } else {
            setHeader({
              ...DEFAULT_HEADER_SETTINGS,
              promoMessages: [nextGeneral.promoText, ...DEFAULT_HEADER_SETTINGS.promoMessages.slice(1)],
            });
          }
          setUx(resolveUxSettings(data.settings?.storefrontUx));
          setAuth(resolveAuthSettings(data.settings?.authSettings));
          setMedia(resolveMediaSettings(data.settings?.mediaSettings));
          if (data.settings?.theme && typeof data.settings.theme === 'object' && !Array.isArray(data.settings.theme)) {
            const rawTheme = data.settings.theme as Partial<ThemeSettings>;
            const num = (v: unknown, min: number, max: number, fallback: number) =>
              typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fallback;
            const ff: SiteFontFamily =
              rawTheme.fontFamily === 'vazirmatn' ||
              rawTheme.fontFamily === 'noto' ||
              rawTheme.fontFamily === 'readex' ||
              rawTheme.fontFamily === 'tahoma' ||
              rawTheme.fontFamily === 'custom'
                ? rawTheme.fontFamily
                : 'iransansx';
            const nextTheme: ThemeSettings = {
              primary: typeof rawTheme.primary === 'string' && /^#[0-9a-fA-F]{6}$/.test(rawTheme.primary) ? rawTheme.primary : DEFAULT_THEME_SETTINGS.primary,
              primaryHover: typeof rawTheme.primaryHover === 'string' && /^#[0-9a-fA-F]{6}$/.test(rawTheme.primaryHover) ? rawTheme.primaryHover : DEFAULT_THEME_SETTINGS.primaryHover,
              secondary: typeof rawTheme.secondary === 'string' && /^#[0-9a-fA-F]{6}$/.test(rawTheme.secondary) ? rawTheme.secondary : DEFAULT_THEME_SETTINGS.secondary,
              surface: typeof rawTheme.surface === 'string' && /^#[0-9a-fA-F]{6}$/.test(rawTheme.surface) ? rawTheme.surface : DEFAULT_THEME_SETTINGS.surface,
              applyToAdmin: rawTheme.applyToAdmin !== false,
              fontFamily: ff,
              customFontName: typeof rawTheme.customFontName === 'string' ? rawTheme.customFontName : '',
              customFontUrl: typeof rawTheme.customFontUrl === 'string' ? rawTheme.customFontUrl : '',
              fontScale: num(rawTheme.fontScale, 85, 120, DEFAULT_THEME_SETTINGS.fontScale),
              lineHeight: num(rawTheme.lineHeight, 1.4, 2.2, DEFAULT_THEME_SETTINGS.lineHeight),
              fontSizeBody: num(rawTheme.fontSizeBody, 11, 20, DEFAULT_THEME_SETTINGS.fontSizeBody),
              fontSizeH1: num(rawTheme.fontSizeH1, 18, 44, DEFAULT_THEME_SETTINGS.fontSizeH1),
              fontSizeH2: num(rawTheme.fontSizeH2, 15, 34, DEFAULT_THEME_SETTINGS.fontSizeH2),
              fontSizeMenu: num(rawTheme.fontSizeMenu, 11, 18, DEFAULT_THEME_SETTINGS.fontSizeMenu),
              fontSizeButton: num(rawTheme.fontSizeButton, 11, 18, DEFAULT_THEME_SETTINGS.fontSizeButton),
              fontSizeProductTitle: num(rawTheme.fontSizeProductTitle, 11, 20, DEFAULT_THEME_SETTINGS.fontSizeProductTitle),
              fontSizePrice: num(rawTheme.fontSizePrice, 12, 24, DEFAULT_THEME_SETTINGS.fontSizePrice),
              fontSizeFooter: num(rawTheme.fontSizeFooter, 10, 18, DEFAULT_THEME_SETTINGS.fontSizeFooter),
            };
            setTheme(nextTheme);
            applyThemeCssVars(nextTheme);
            try {
              localStorage.setItem('charghad_theme', JSON.stringify(nextTheme));
            } catch {
              // Ignore storage quota errors
            }
          }
          if (data.settings?.virtualTryOn && typeof data.settings.virtualTryOn === 'object') {
            const tv = data.settings.virtualTryOn as Partial<VirtualTryOnPublicSettings>;
            setVirtualTryOn({
              enabled: tv.enabled === true,
              mode: tv.mode === 'ai' ? 'ai' : 'overlay',
              buttonLabel: typeof tv.buttonLabel === 'string' && tv.buttonLabel.trim() ? tv.buttonLabel : DEFAULT_VIRTUAL_TRY_ON.buttonLabel,
              privacyNote: typeof tv.privacyNote === 'string' && tv.privacyNote.trim() ? tv.privacyNote : DEFAULT_VIRTUAL_TRY_ON.privacyNote,
              dailyLimit: typeof tv.dailyLimit === 'number' && Number.isFinite(tv.dailyLimit) ? tv.dailyLimit : DEFAULT_VIRTUAL_TRY_ON.dailyLimit,
              requireLogin: tv.requireLogin !== false,
              allowedCategorySlugs: Array.isArray(tv.allowedCategorySlugs)
                ? tv.allowedCategorySlugs.filter((s): s is string => typeof s === 'string')
                : [],
              hasApiKey: tv.hasApiKey === true,
            });
          }
          if (data.settings?.productSets && typeof data.settings.productSets === 'object' && !Array.isArray(data.settings.productSets)) {
            const rawSets = data.settings.productSets as Record<string, unknown>;
            const cleanSets: Record<string, string[]> = {};
            for (const [k, v] of Object.entries(rawSets)) {
              if (Array.isArray(v)) {
                cleanSets[k] = v.filter((item): item is string => typeof item === 'string' && item.trim().length > 0);
              }
            }
            setProductSets(cleanSets);
          }
          if (data.settings?.homeCategories && typeof data.settings.homeCategories === 'object') {
            const hc = data.settings.homeCategories as Partial<HomeCategoriesSettings>;
            const cols =
              hc.columns === 2 || hc.columns === 3 || hc.columns === 4 || hc.columns === 5 || hc.columns === 6
                ? hc.columns
                : 4;
            const aspect =
              hc.aspectRatio === '1/1' ||
              hc.aspectRatio === '4/3' ||
              hc.aspectRatio === '16/10' ||
              hc.aspectRatio === '4/5' ||
              hc.aspectRatio === 'custom'
                ? hc.aspectRatio
                : DEFAULT_HOME_CATEGORIES.aspectRatio;
            const customH =
              typeof hc.customHeight === 'number' && Number.isFinite(hc.customHeight)
                ? Math.min(460, Math.max(150, Math.round(hc.customHeight)))
                : DEFAULT_HOME_CATEGORIES.customHeight;
            setHomeCategories({
              label: typeof hc.label === 'string' && hc.label.trim() ? hc.label : DEFAULT_HOME_CATEGORIES.label,
              title: typeof hc.title === 'string' && hc.title.trim() ? hc.title : DEFAULT_HOME_CATEGORIES.title,
              linkText: typeof hc.linkText === 'string' && hc.linkText.trim() ? hc.linkText : DEFAULT_HOME_CATEGORIES.linkText,
              linkHref: typeof hc.linkHref === 'string' && hc.linkHref.trim() ? hc.linkHref : DEFAULT_HOME_CATEGORIES.linkHref,
              columns: cols,
              aspectRatio: aspect,
              customHeight: customH,
              imageFit: hc.imageFit === 'cover' ? 'cover' : 'contain',
              cardBgColor:
                typeof hc.cardBgColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(hc.cardBgColor)
                  ? hc.cardBgColor
                  : DEFAULT_HOME_CATEGORIES.cardBgColor,
              labelPosition: hc.labelPosition === 'overlay' ? 'overlay' : 'below',
              mobileLayout: hc.mobileLayout === 'scroll' ? 'scroll' : 'grid',
              titleFontSize: typeof hc.titleFontSize === 'number' && Number.isFinite(hc.titleFontSize) ? hc.titleFontSize : undefined,
              labelFontSize: typeof hc.labelFontSize === 'number' && Number.isFinite(hc.labelFontSize) ? hc.labelFontSize : undefined,
              cardTitleFontSize: typeof hc.cardTitleFontSize === 'number' && Number.isFinite(hc.cardTitleFontSize) ? hc.cardTitleFontSize : undefined,
              cardSubtitleFontSize: typeof hc.cardSubtitleFontSize === 'number' && Number.isFinite(hc.cardSubtitleFontSize) ? hc.cardSubtitleFontSize : undefined,
              items: Array.isArray(hc.items)
                ? hc.items
                    .filter(
                      (it): it is HomeCategoryCard =>
                        Boolean(it) && typeof it === 'object' && typeof (it as HomeCategoryCard).title === 'string',
                    )
                    .map((it) => ({
                      ...it,
                      imageUrl: typeof it.imageUrl === 'string' ? resolveHomeCategoryImage(it.imageUrl) : it.imageUrl,
                    }))
                : [],
            });
          }
        })
        .catch(() => {
          // Keep the last loaded configuration when the API is unavailable.
        });
    };

    refreshSiteConfig();
    window.addEventListener('site-config:refresh', refreshSiteConfig);
    return () => {
      active = false;
      window.removeEventListener('site-config:refresh', refreshSiteConfig);
    };
  }, []);

  return (
    <SiteConfigContext.Provider value={{ general, footer, header, ux, auth, media, homeCategories, theme, virtualTryOn, productSets, videos, banners }}>
      {children}
    </SiteConfigContext.Provider>
  );
}

export function useSiteConfig() {
  return useContext(SiteConfigContext);
}
