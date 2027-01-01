export type HomeSectionId =
  | 'hero'
  | 'valueProps'
  | 'categories'
  | 'newProducts'
  | 'promo2Col'
  | 'videos'
  | 'promo3Col'
  | 'specialOffers'
  | 'magazine';

export type HomeSpacingMode = 'compact' | 'normal' | 'relaxed';

export interface HomeSectionStyle {
  bgColor: string;
  bgColorEnd: string;
  titleColor: string;
  textColor: string;
  accentColor: string;
  titleSizePx: number | null;
  subtitleSizePx: number | null;
}

export interface HomeBuilderTexts {
  qualityTitle: string;
  qualityText: string;
  shoppingTitle: string;
  shoppingText: string;
  varietyTitle: string;
  varietyText: string;
  shippingTitle: string;
  shippingText: string;
  productsTitle: string;
  offersLabel: string;
  offersTitle: string;
  offersLink: string;
  offersSpecialTab: string;
  offersHealthy99Tab: string;
  magazineTitle: string;
  magazineText: string;
  magazineLink: string;
}

export interface HomeBuilderConfig {
  order: HomeSectionId[];
  enabled: Record<HomeSectionId, boolean>;
  sectionSpacing: HomeSpacingMode;
  globalTitleColor: string;
  globalTextColor: string;
  globalTitleSizePx: number | null;
  styles: Record<HomeSectionId, HomeSectionStyle>;
  texts: HomeBuilderTexts;
  productsLimit: number;
  magazineLimit: number;
  showHealthy99Tab: boolean;
  offersTimerEnabled: boolean;
  offersTimerMode: 'rolling' | 'fixed';
  offersTimerRollingHours: number;
  offersTimerEndAt: string;
}

export const HOME_SECTION_ORDER_DEFAULT: HomeSectionId[] = [
  'hero',
  'valueProps',
  'categories',
  'newProducts',
  'promo2Col',
  'videos',
  'promo3Col',
  'specialOffers',
  'magazine',
];

export const HOME_SECTION_META: Record<
  HomeSectionId,
  { label: string; desc: string; supportsGradient?: boolean }
> = {
  hero: {
    label: 'اسلایدر هیرو (اصلی)',
    desc: 'بنر بزرگ بالای صفحه با عنوان اصلی (H1) و دکمه‌های کالکشن',
  },
  valueProps: {
    label: 'نوار ۴ کارت مزیت‌ها',
    desc: 'چهار کارت اعتمادسازی (اصالت پارچه، خرید آسان، تنوع، ارسال)',
  },
  categories: {
    label: 'دسته‌بندی‌های صفحه اول',
    desc: 'کارت‌های دسته‌بندی با لینک مستقیم و چیدمان دلخواه',
  },
  newProducts: {
    label: 'محصولات جدید با تب‌ها',
    desc: 'اسلایدر محصولات جدید با تب‌های چادر / مانتو / روسری',
  },
  promo2Col: {
    label: 'بنرهای تبلیغاتی ۲ستونه',
    desc: 'ردیف دو بنر عریض با عنوان و دکمه کالکشن',
  },
  videos: {
    label: 'ویدیوهای تجربه مشتری',
    desc: 'بخش ویدیوها و اعتماد اجتماعی خریداران',
  },
  promo3Col: {
    label: 'بنرهای تبلیغاتی ۳ستونه',
    desc: 'ردیف سه بنر مربعی در میانه صفحه',
  },
  specialOffers: {
    label: 'باکس فروش ویژه و ۹۹٪ سالم',
    desc: 'پیشنهاد شگفت‌انگیز با تایمر معکوس و تب ۹۹ درصد سالم',
    supportsGradient: true,
  },
  magazine: {
    label: 'مجله و راهنمای خرید',
    desc: 'کارت‌های آخرین مقالات مجله چارقد',
  },
};

export const EMPTY_SECTION_STYLE: HomeSectionStyle = {
  bgColor: '',
  bgColorEnd: '',
  titleColor: '',
  textColor: '',
  accentColor: '',
  titleSizePx: null,
  subtitleSizePx: null,
};

function createDefaultStyles(): Record<HomeSectionId, HomeSectionStyle> {
  return {
    hero: { ...EMPTY_SECTION_STYLE },
    valueProps: { ...EMPTY_SECTION_STYLE },
    categories: { ...EMPTY_SECTION_STYLE },
    newProducts: { ...EMPTY_SECTION_STYLE },
    promo2Col: { ...EMPTY_SECTION_STYLE },
    videos: { ...EMPTY_SECTION_STYLE },
    promo3Col: { ...EMPTY_SECTION_STYLE },
    specialOffers: { ...EMPTY_SECTION_STYLE },
    magazine: { ...EMPTY_SECTION_STYLE },
  };
}

export const DEFAULT_HOME_BUILDER: HomeBuilderConfig = {
  order: [...HOME_SECTION_ORDER_DEFAULT],
  enabled: {
    hero: true,
    valueProps: true,
    categories: true,
    newProducts: true,
    promo2Col: true,
    videos: true,
    promo3Col: true,
    specialOffers: true,
    magazine: true,
  },
  sectionSpacing: 'normal',
  globalTitleColor: '',
  globalTextColor: '',
  globalTitleSizePx: null,
  styles: createDefaultStyles(),
  texts: {
    qualityTitle: '',
    qualityText: '',
    shoppingTitle: '',
    shoppingText: '',
    varietyTitle: '',
    varietyText: '',
    shippingTitle: '',
    shippingText: '',
    productsTitle: '',
    offersLabel: '',
    offersTitle: '',
    offersLink: '',
    offersSpecialTab: 'محصولات ویژه',
    offersHealthy99Tab: 'محصولات ۹۹ درصد سالم',
    magazineTitle: '',
    magazineText: '',
    magazineLink: '',
  },
  productsLimit: 8,
  magazineLimit: 4,
  showHealthy99Tab: true,
  offersTimerEnabled: true,
  offersTimerMode: 'rolling',
  offersTimerRollingHours: 6,
  offersTimerEndAt: '',
};

const HEX_RE = /^#[0-9a-fA-F]{6}$/;

function cleanHex(v: unknown): string {
  return typeof v === 'string' && HEX_RE.test(v.trim()) ? v.trim() : '';
}

function cleanNum(v: unknown, min: number, max: number): number | null {
  if (typeof v !== 'number' || !Number.isFinite(v)) return null;
  return Math.min(max, Math.max(min, Math.round(v)));
}

function cleanText(v: unknown, maxLen = 220): string {
  return typeof v === 'string' ? v.slice(0, maxLen) : '';
}

export function resolveHomeBuilder(raw?: unknown): HomeBuilderConfig {
  const base: HomeBuilderConfig = {
    ...DEFAULT_HOME_BUILDER,
    order: [...HOME_SECTION_ORDER_DEFAULT],
    enabled: { ...DEFAULT_HOME_BUILDER.enabled },
    styles: createDefaultStyles(),
    texts: { ...DEFAULT_HOME_BUILDER.texts },
  };
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return base;
  const src = raw as Partial<HomeBuilderConfig>;

  // Order: keep only valid unique IDs, append any newly added sections automatically
  if (Array.isArray(src.order)) {
    const valid = src.order.filter((id): id is HomeSectionId =>
      HOME_SECTION_ORDER_DEFAULT.includes(id as HomeSectionId),
    );
    const unique = Array.from(new Set(valid));
    for (const id of HOME_SECTION_ORDER_DEFAULT) {
      if (!unique.includes(id)) unique.push(id);
    }
    base.order = unique;
  }

  if (src.enabled && typeof src.enabled === 'object') {
    for (const id of HOME_SECTION_ORDER_DEFAULT) {
      const val = (src.enabled as Record<string, unknown>)[id];
      if (typeof val === 'boolean') base.enabled[id] = val;
    }
  }

  base.sectionSpacing =
    src.sectionSpacing === 'compact' || src.sectionSpacing === 'relaxed'
      ? src.sectionSpacing
      : 'normal';

  base.globalTitleColor = cleanHex(src.globalTitleColor);
  base.globalTextColor = cleanHex(src.globalTextColor);
  base.globalTitleSizePx = cleanNum(src.globalTitleSizePx, 14, 42);

  if (src.styles && typeof src.styles === 'object') {
    for (const id of HOME_SECTION_ORDER_DEFAULT) {
      const st = (src.styles as Record<string, unknown>)[id];
      if (!st || typeof st !== 'object' || Array.isArray(st)) continue;
      const obj = st as Partial<HomeSectionStyle>;
      base.styles[id] = {
        bgColor: cleanHex(obj.bgColor),
        bgColorEnd: cleanHex(obj.bgColorEnd),
        titleColor: cleanHex(obj.titleColor),
        textColor: cleanHex(obj.textColor),
        accentColor: cleanHex(obj.accentColor),
        titleSizePx: cleanNum(obj.titleSizePx, 12, 48),
        subtitleSizePx: cleanNum(obj.subtitleSizePx, 10, 26),
      };
    }
  }

  if (src.texts && typeof src.texts === 'object') {
    const t = src.texts as unknown as Record<string, unknown>;
    (Object.keys(base.texts) as Array<keyof HomeBuilderTexts>).forEach((k) => {
      if (typeof t[k] === 'string') {
        base.texts[k] = cleanText(t[k], k === 'magazineText' ? 400 : 180);
      }
    });
  }

  const pLim = cleanNum(src.productsLimit, 4, 12);
  if (pLim !== null) base.productsLimit = pLim;

  const mLim = cleanNum(src.magazineLimit, 2, 8);
  if (mLim !== null) base.magazineLimit = mLim;

  if (typeof src.showHealthy99Tab === 'boolean') base.showHealthy99Tab = src.showHealthy99Tab;
  if (typeof src.offersTimerEnabled === 'boolean') base.offersTimerEnabled = src.offersTimerEnabled;
  base.offersTimerMode = src.offersTimerMode === 'fixed' ? 'fixed' : 'rolling';

  const rHours = cleanNum(src.offersTimerRollingHours, 1, 72);
  if (rHours !== null) base.offersTimerRollingHours = rHours;

  base.offersTimerEndAt = typeof src.offersTimerEndAt === 'string' ? src.offersTimerEndAt.trim() : '';

  return base;
}

function hexLuminance(hex: string): number | null {
  if (!HEX_RE.test(hex)) return null;
  const rgb = [
    parseInt(hex.slice(1, 3), 16) / 255,
    parseInt(hex.slice(3, 5), 16) / 255,
    parseInt(hex.slice(5, 7), 16) / 255,
  ].map((c) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)));
  return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
}

export function getContrastRatio(hexA: string, hexB: string): number | null {
  const la = hexLuminance(hexA);
  const lb = hexLuminance(hexB);
  if (la === null || lb === null) return null;
  const lighter = Math.max(la, lb);
  const darker = Math.min(la, lb);
  return (lighter + 0.05) / (darker + 0.05);
}
