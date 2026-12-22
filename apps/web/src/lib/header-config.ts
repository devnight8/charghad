import { FALLBACK_CATEGORIES, SITE_ASSETS } from './catalog';

export interface HeaderMenuLink {
  label: string;
  href: string;
}

export interface HeaderNavItem extends HeaderMenuLink {
  id: string;
  isActive: boolean;
  hasMegaMenu: boolean;
}

export interface MegaMenuLink extends HeaderMenuLink {
  children?: MegaMenuLink[];
  // Only present for a live category whose descendants were not in the index.
  pendingSlug?: string;
}

export interface HeaderMegaCategory {
  slug: string;
  name: string;
  href: string;
  imageUrl: string;
  badgeText: string;
  subLinks: MegaMenuLink[];
  featuredTitle: string;
  featuredSub: string;
  featuredPrice: string;
  featuredHref: string;
  featuredImage: string;
}

// Keep the stored IDs stable when changing the presentation.
export const MEGA_MENU_LAYOUTS = [
  { id: 'atlas', label: 'فهرست ساده', description: 'دسته‌ها در سمت راست و زیردسته‌ها در سمت چپ', mobile: 'با لمس هر دسته، زیردسته‌هایش همان‌جا باز می‌شوند' },
  { id: 'pleats', label: 'فشرده', description: 'دو ردیف برای دسته‌ها، با زیردسته‌ها در پایین', mobile: 'دسته‌ها و زیردسته‌ها کنار هم دیده می‌شوند' },
  { id: 'termeh', label: 'ستونی', description: 'زیردسته‌ها بین دو فهرست اصلی قرار می‌گیرند', mobile: 'دسته‌ها در دو ستون و زیردسته‌ها در پایین' },
  { id: 'journal', label: 'تک‌تصویر', description: 'فقط عکس دستهٔ انتخاب‌شده نمایش داده می‌شود', mobile: 'با لمس هر دسته، عکس و زیردسته‌های آن را ببینید' },
  { id: 'bow', label: 'جستجو', description: 'جستجو در نام دسته‌ها و زیردسته‌ها', mobile: 'نام دسته یا زیردسته را بنویسید تا فهرست کوتاه‌تر شود' },
] as const;

export type MegaMenuLayout = typeof MEGA_MENU_LAYOUTS[number]['id'];
export type MenuDevice = 'desktop' | 'mobile';

export function resolveMegaMenuLayout(value: unknown, device: MenuDevice = 'desktop'): MegaMenuLayout {
  return MEGA_MENU_LAYOUTS.find(({ id }) => id === value)?.id ?? (device === 'mobile' ? 'pleats' : 'atlas');
}

export interface LiveHeaderSettings {
  megaMenuLayout: MegaMenuLayout;
  mobileMegaMenuLayout: MegaMenuLayout;
  logoUrl: string;
  showPromoBar: boolean;
  promoMessages: string[];
  promoIntervalMs: number;
  supportHours: string;
  promoGradientStart: string;
  promoGradientMiddle: string;
  promoGradientEnd: string;
  promoTextColor: string;
  backgroundColor: string;
  textColor: string;
  borderColor: string;
  accentColor: string;
  navBackgroundColor: string;
  megaMenuBackgroundColor: string;
  megaMenuSideBackgroundColor: string;
  megaMenuTextColor: string;
  megaMenuTitle: string;
  viewAllLabel: string;
  featuredBadgeLabel: string;
  sizeHelperLabel: string;
  sizeHelperHref: string;
  specialOfferLabel: string;
  specialOfferHref: string;
  searchPlaceholder: string;
  searchLabel: string;
  guestAccountLabel: string;
  accountLabel: string;
  wishlistLabel: string;
  cartLabel: string;
  mobileMenuLabel: string;
  mobileMenuTabLabel: string;
  mobileCategoriesTabLabel: string;
  showSearch: boolean;
  showWishlist: boolean;
  showAccount: boolean;
  showCart: boolean;
  showMobileMenu: boolean;
  navItems: HeaderNavItem[];
  megaCategories: HeaderMegaCategory[];
}

const CATEGORY_MEGA_CONTENT: Record<
  string,
  Pick<HeaderMegaCategory, 'subLinks' | 'featuredTitle' | 'featuredSub' | 'featuredPrice' | 'featuredHref' | 'featuredImage'>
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

const defaultMegaCategories: HeaderMegaCategory[] = FALLBACK_CATEGORIES.map((category) => {
  const details = CATEGORY_MEGA_CONTENT[category.slug];
  return {
    slug: category.slug,
    name: category.name,
    href: `/${category.slug}`,
    imageUrl: category.imageUrl,
    badgeText: category.badgeText || '',
    subLinks: details?.subLinks || [
      { label: `مشاهده همه مدل‌های ${category.name}`, href: `/${category.slug}` },
      { label: `جدیدترین محصولات ${category.name}`, href: `/${category.slug}` },
      { label: 'پرفروش‌ترین‌ها', href: '/shop' },
      { label: 'محصولات دارای تخفیف ویژه', href: '/shop?specialOffer=true' },
    ],
    featuredTitle: details?.featuredTitle || category.name,
    featuredSub: details?.featuredSub || category.badgeText || 'مدل‌های منتخب حجاب‌سرای چارقد',
    featuredPrice: details?.featuredPrice || '',
    featuredHref: details?.featuredHref || `/${category.slug}`,
    featuredImage: details?.featuredImage || category.imageUrl,
  };
});

export const DEFAULT_HEADER_SETTINGS: LiveHeaderSettings = {
  megaMenuLayout: 'atlas',
  mobileMegaMenuLayout: 'pleats',
  logoUrl: SITE_ASSETS.logoUrl,
  showPromoBar: true,
  promoMessages: [
    'ارسال رایگان برای سفارش‌های بالای ۲ میلیون تومان به سراسر ایران',
    'ضمانت ۷ روزه تعویض سایز و قدبندی بدون دردسر',
    'مشاوره رایگان انتخاب پارچه و قد چادر: {phone}',
  ],
  promoIntervalMs: 4200,
  supportHours: 'پاسخگویی از 9 الی 22',
  promoGradientStart: '#1c1917',
  promoGradientMiddle: '#341427',
  promoGradientEnd: '#1c1917',
  promoTextColor: '#f5f5f4',
  backgroundColor: '#ffffff',
  textColor: '#44403c',
  borderColor: '#e7e5e4',
  accentColor: '#e4097f',
  navBackgroundColor: '#fafaf9',
  megaMenuBackgroundColor: '#ffffff',
  megaMenuSideBackgroundColor: '#fafaf9',
  megaMenuTextColor: '#44403c',
  megaMenuTitle: 'دسته‌بندی‌ها (برای مشاهده زیردسته‌ها کلیک کنید)',
  viewAllLabel: 'مشاهده همه',
  featuredBadgeLabel: 'پیشنهاد ویژه این دسته',
  sizeHelperLabel: 'دستیار انتخاب قد چادر',
  sizeHelperHref: '/#smart-size-finder',
  specialOfferLabel: 'پیشنهادهای شگفت‌انگیز',
  specialOfferHref: '/shop?specialOffer=true',
  searchPlaceholder: 'جستجوی مدل، چادر، عبا، روسری یا رنگ...',
  searchLabel: 'جستجوی محصولات',
  guestAccountLabel: 'ورود / ثبت نام',
  accountLabel: 'پنل کاربری',
  wishlistLabel: 'علاقه‌مندی‌ها',
  cartLabel: 'سبد خرید',
  mobileMenuLabel: 'منو',
  mobileMenuTabLabel: 'منو',
  mobileCategoriesTabLabel: 'دسته‌بندی‌ها',
  showSearch: true,
  showWishlist: true,
  showAccount: true,
  showCart: true,
  showMobileMenu: true,
  navItems: [
    { id: 'categories', label: 'دسته‌بندی محصولات', href: '/shop', isActive: true, hasMegaMenu: true },
    { id: 'shop', label: 'فروشگاه', href: '/shop', isActive: true, hasMegaMenu: false },
    { id: 'mag', label: 'مجله چارقد', href: '/mag', isActive: true, hasMegaMenu: false },
    { id: 'contact', label: 'تماس با ما', href: '/contact-us', isActive: true, hasMegaMenu: false },
    { id: 'about', label: 'درباره ما', href: '/about-us', isActive: true, hasMegaMenu: false },
    { id: 'returns', label: 'شرایط تعویض یا مرجوع', href: '/refund-returns', isActive: true, hasMegaMenu: false },
  ],
  megaCategories: defaultMegaCategories,
};
