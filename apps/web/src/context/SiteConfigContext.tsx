'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { BRAND_CONFIG, shippingSettings, type ShippingSettings } from '@charghad/shared';
import { DEFAULT_HEADER_SETTINGS, LiveHeaderSettings, resolveMegaMenuLayout } from '@/lib/header-config';
import { DEFAULT_UX_SETTINGS, resolveUxSettings, StorefrontUxSettings } from '@/lib/ux-settings';

export interface LiveGeneralSettings {
  brandName: string;
  promoText: string;
  phonePrimary: string;
  phoneSecondary: string;
  instagram: string;
  telegram: string;
  eitaa: string;
  rubika: string;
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
  items: HomeCategoryCard[];
}

export const DEFAULT_HOME_CATEGORIES: HomeCategoriesSettings = {
  label: 'دسته‌بندی‌های منتخب',
  title: 'استایل حجاب خود را انتخاب کنید',
  linkText: 'مشاهده همه ۱۲ دسته‌بندی',
  linkHref: '/shop',
  columns: 4,
  aspectRatio: '4/3',
  customHeight: 240,
  imageFit: 'contain',
  cardBgColor: '#fafaf9',
  labelPosition: 'below',
  mobileLayout: 'grid',
  items: [],
};

export interface ThemeSettings {
  primary: string;
  primaryHover: string;
  secondary: string;
  surface: string;
  applyToAdmin: boolean;
}

export const DEFAULT_THEME_SETTINGS: ThemeSettings = {
  primary: '#e4097f',
  primaryHover: '#c5076d',
  secondary: '#1c1917',
  surface: '#f7f7f7',
  applyToAdmin: true,
};

export function applyThemeCssVars(theme: ThemeSettings) {
  if (typeof document === 'undefined') return;
  const isAdmin = typeof window !== 'undefined' && window.location.pathname.startsWith('/admin');
  const root = document.documentElement.style;
  if (isAdmin && theme.applyToAdmin === false) {
    root.setProperty('--brand-primary', DEFAULT_THEME_SETTINGS.primary);
    root.setProperty('--brand-primary-hover', DEFAULT_THEME_SETTINGS.primaryHover);
    root.setProperty('--brand-secondary', DEFAULT_THEME_SETTINGS.secondary);
    root.setProperty('--surface-bg', DEFAULT_THEME_SETTINGS.surface);
    return;
  }
  if (/^#[0-9a-fA-F]{6}$/.test(theme.primary)) root.setProperty('--brand-primary', theme.primary);
  if (/^#[0-9a-fA-F]{6}$/.test(theme.primaryHover)) root.setProperty('--brand-primary-hover', theme.primaryHover);
  if (/^#[0-9a-fA-F]{6}$/.test(theme.secondary)) root.setProperty('--brand-secondary', theme.secondary);
  if (/^#[0-9a-fA-F]{6}$/.test(theme.surface)) root.setProperty('--surface-bg', theme.surface);
}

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
  { title: '۷ روز ضمانت تعویض', subtitle: 'تعویض قد بدون دردسر' },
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
  homeCategories: HomeCategoriesSettings;
  theme: ThemeSettings;
  productSets: Record<string, string[]>;
  videos: LiveVideoTestimonial[];
  banners: LiveBanner[];
}>({
  general: DEFAULT_GENERAL,
  footer: DEFAULT_FOOTER_SETTINGS,
  header: DEFAULT_HEADER_SETTINGS,
  ux: DEFAULT_UX_SETTINGS,
  homeCategories: DEFAULT_HOME_CATEGORIES,
  theme: DEFAULT_THEME_SETTINGS,
  productSets: {},
  videos: [],
  banners: [],
});

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

export function SiteConfigProvider({ children }: { children: React.ReactNode }) {
  const [general, setGeneral] = useState<LiveGeneralSettings>(DEFAULT_GENERAL);
  const [footer, setFooter] = useState<LiveFooterSettings>(DEFAULT_FOOTER_SETTINGS);
  const [header, setHeader] = useState<LiveHeaderSettings>(DEFAULT_HEADER_SETTINGS);
  const [ux, setUx] = useState<StorefrontUxSettings>(DEFAULT_UX_SETTINGS);
  const [homeCategories, setHomeCategories] = useState<HomeCategoriesSettings>(DEFAULT_HOME_CATEGORIES);
  const [theme, setTheme] = useState<ThemeSettings>(DEFAULT_THEME_SETTINGS);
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
            shipping: shippingSettings(data.settings?.shipping, g),
          };
          setGeneral(nextGeneral);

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
          if (data.settings?.theme && typeof data.settings.theme === 'object' && !Array.isArray(data.settings.theme)) {
            const rawTheme = data.settings.theme as Partial<ThemeSettings>;
            const nextTheme: ThemeSettings = {
              primary: typeof rawTheme.primary === 'string' && /^#[0-9a-fA-F]{6}$/.test(rawTheme.primary) ? rawTheme.primary : DEFAULT_THEME_SETTINGS.primary,
              primaryHover: typeof rawTheme.primaryHover === 'string' && /^#[0-9a-fA-F]{6}$/.test(rawTheme.primaryHover) ? rawTheme.primaryHover : DEFAULT_THEME_SETTINGS.primaryHover,
              secondary: typeof rawTheme.secondary === 'string' && /^#[0-9a-fA-F]{6}$/.test(rawTheme.secondary) ? rawTheme.secondary : DEFAULT_THEME_SETTINGS.secondary,
              surface: typeof rawTheme.surface === 'string' && /^#[0-9a-fA-F]{6}$/.test(rawTheme.surface) ? rawTheme.surface : DEFAULT_THEME_SETTINGS.surface,
              applyToAdmin: rawTheme.applyToAdmin !== false,
            };
            setTheme(nextTheme);
            applyThemeCssVars(nextTheme);
            try {
              localStorage.setItem('charghad_theme', JSON.stringify(nextTheme));
            } catch {
              // Ignore storage quota errors
            }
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
              items: Array.isArray(hc.items)
                ? hc.items.filter(
                    (it): it is HomeCategoryCard =>
                      Boolean(it) && typeof it === 'object' && typeof (it as HomeCategoryCard).title === 'string',
                  )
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
    <SiteConfigContext.Provider value={{ general, footer, header, ux, homeCategories, theme, productSets, videos, banners }}>
      {children}
    </SiteConfigContext.Provider>
  );
}

export function useSiteConfig() {
  return useContext(SiteConfigContext);
}
