import { DEFAULT_HOME_BUILDER, resolveHomeBuilder, type HomeBuilderConfig } from './home-builder';

export interface ChadorModelRow {
  name: string;
  sleeve: string;
  coverage: string;
  occasion: string;
  fabric: string;
  drape: string;
}

export interface HomeProductTab {
  id: string;
  label: string;
  categorySlug: string;
  enabled: boolean;
}

export type LoadingStyle = 'bar' | 'brand' | 'skeleton';
export type CheckoutAuthMode = 'modal' | 'redirect';
export type VariantStockDisplayMode = 'grouped' | 'minimal';
export type MobileCardColumns = 1 | 2;

export interface StorefrontUxSettings {
  loadingStyle: LoadingStyle;
  checkoutAuthMode: CheckoutAuthMode;
  variantStockDisplayMode: VariantStockDisplayMode;
  mobileCardColumns: MobileCardColumns;
  homeProductTabs: HomeProductTab[];
  homeProductsEmptyText: string;
  popularSearchTerms: string[];
  showFreeShippingBar: boolean;
  showCartCrossSell: boolean;
  showSizeAssistant: boolean;
  showModelComparison: boolean;
  showCompleteTheLook: boolean;
  completeTheLookTitle: string;
  showFabricZoom: boolean;
  showStickyBuyBar: boolean;
  showDeliveryEstimate: boolean;
  deliveryEstimateText: string;
  showOrderTrackingLink: boolean;
  chadorModels: ChadorModelRow[];
  cardSmsEnabled: boolean;
  cardApproveSmsText: string;
  cardRejectSmsText: string;
  // Bulk Print & Postal Label Sender Settings
  senderName: string;
  senderPhone: string;
  senderPostalCode: string;
  senderAddress: string;
  invoiceFooterNote: string;
  // Address & Postal Validation Settings
  defaultProvince: string;
  strictPostalCodeValidation: boolean;
  // In-Article Magazine Products Settings
  showArticleProducts: boolean;
  articleProductsTitle: string;
  articleProductsCount: number;
  // SEO Analyzer Thresholds
  seoMinProductWords: number;
  seoMinArticleWords: number;
  // Cart & Checkout Mini Trust Strip Labels
  checkoutTrustBadges: [string, string, string];
  // Homepage Builder Config (stored inside storefrontUx so zero DB migration is needed)
  homeBuilder: HomeBuilderConfig;
}

export const DEFAULT_CHADOR_MODELS: ChadorModelRow[] = [
  {
    name: 'عربی اصیل (جده)',
    sleeve: 'آستین‌دار آزاد با مچ کارشده',
    coverage: 'پوشش کامل و بسیار راحت برای حرکت دست',
    occasion: 'مجلسی و رسمی',
    fabric: 'کن‌کن ژاپنی / حریر اسود / کرپ ندا',
    drape: 'ریزش سنگین، مجلل و بدون چسبندگی',
  },
  {
    name: 'بحرینی',
    sleeve: 'آستین‌دار با برش ظریف از آرنج',
    coverage: 'پوشش بالا، ظاهری مرتب و کشیده',
    occasion: 'مجلسی و روزمره شیک',
    fabric: 'کرپ ندا / کن‌کن مات',
    drape: 'ایستایی عالی روی سر و شانه',
  },
  {
    name: 'لبنانی (صدفی)',
    sleeve: 'آستین مچ‌دار همراه با نقاب و بندک',
    coverage: 'بیشترین پوشش و فیکس روی سر',
    occasion: 'دانشجویی، اداری و روزمره',
    fabric: 'کرپ سبک / کن‌کن تابستانی',
    drape: 'سبک، تنفس‌پذیر و کاربردی',
  },
  {
    name: 'حسنی (حجاب دانشجویی)',
    sleeve: 'آستین‌دار بدون برش اضافه در جلو',
    coverage: 'پوشش کامل بدون نیاز به نگه‌داشتن با دست',
    occasion: 'اداری، دانشگاه و مادران',
    fabric: 'کرپ الگانس / کن‌کن سوپر',
    drape: 'بسیار سبک و ضدچروک',
  },
  {
    name: 'عبا و مانتو عبایی',
    sleeve: 'کیمونو یا مچ‌دار آزاد',
    coverage: 'آزاد، خنک و مدرن با قد بلند',
    occasion: 'روزمره، سفر و مهمانی',
    fabric: 'ابروبادی / کرپ حریر / لینن',
    drape: 'خنک، لطیف و خوش‌فرم',
  },
];

export const DEFAULT_UX_SETTINGS: StorefrontUxSettings = {
  loadingStyle: 'bar',
  checkoutAuthMode: 'modal',
  variantStockDisplayMode: 'grouped',
  mobileCardColumns: 2,
  homeProductTabs: [
    { id: 'all', label: 'همه', categorySlug: '', enabled: true },
    { id: 'chador', label: 'چادر', categorySlug: 'chador', enabled: true },
    { id: 'manto', label: 'مانتو و عبا', categorySlug: 'abaya-manteau', enabled: true },
    { id: 'scarf', label: 'روسری و شال', categorySlug: 'scarves-and-shawls', enabled: true },
  ],
  homeProductsEmptyText: 'در این دسته‌بندی هنوز محصولی ثبت نشده است.',
  popularSearchTerms: ['چادر عربی', 'چادر کن‌کن', 'عبا', 'روسری نخی', 'شال مجلسی'],
  showFreeShippingBar: true,
  showCartCrossSell: true,
  showSizeAssistant: true,
  showModelComparison: true,
  showCompleteTheLook: true,
  completeTheLookTitle: 'محصولاتی که توی این ست استفاده شدن',
  showFabricZoom: true,
  showStickyBuyBar: true,
  showDeliveryEstimate: true,
  deliveryEstimateText: 'ارسال سریع از فروشگاه چارقد · تحویل تقریبی ۲ تا ۴ روز کاری',
  showOrderTrackingLink: true,
  chadorModels: DEFAULT_CHADOR_MODELS,
  cardSmsEnabled: true,
  cardApproveSmsText:
    'حجاب‌سرای چارقد: واریز کارت‌به‌کارت سفارش {orderNumber} تأیید شد و سفارش شما در صف آماده‌سازی قرار گرفت.',
  cardRejectSmsText:
    'حجاب‌سرای چارقد: رسید کارت‌به‌کارت سفارش {orderNumber} تأیید نشد. لطفاً کد پیگیری را در حساب کاربری اصلاح کنید.',
  senderName: 'حجاب‌سرای چارقد',
  senderPhone: '',
  senderPostalCode: '',
  senderAddress: 'اهواز — فروشگاه اینترنتی حجاب‌سرای چارقد',
  invoiceFooterNote: 'از اعتماد و خرید شما سپاسگزاریم · ضمانت اصالت پارچه و دوخت مزونی',
  defaultProvince: 'خوزستان',
  strictPostalCodeValidation: true,
  showArticleProducts: true,
  articleProductsTitle: 'محصولات پیشنهادی مرتبط با این راهنما',
  articleProductsCount: 3,
  seoMinProductWords: 180,
  seoMinArticleWords: 300,
  checkoutTrustBadges: ['پرداخت امن', 'اصالت کالا', 'ارسال سریع'],
  homeBuilder: DEFAULT_HOME_BUILDER,
};

export function resolveUxSettings(raw?: unknown): StorefrontUxSettings {
  if (!raw || typeof raw !== 'object') return DEFAULT_UX_SETTINGS;
  const src = raw as Partial<StorefrontUxSettings>;
  const models = Array.isArray(src.chadorModels)
    ? src.chadorModels.filter(
        (m): m is ChadorModelRow =>
          Boolean(m && typeof m === 'object' && typeof m.name === 'string' && m.name.trim().length > 0),
      )
    : DEFAULT_CHADOR_MODELS;

  const terms = Array.isArray(src.popularSearchTerms)
    ? src.popularSearchTerms.filter((t): t is string => typeof t === 'string' && t.trim().length > 0)
    : DEFAULT_UX_SETTINGS.popularSearchTerms;
  const rawHomeProductTabs = Array.isArray(src.homeProductTabs)
    ? src.homeProductTabs
        .filter(
          (tab): tab is HomeProductTab =>
            Boolean(
              tab &&
                typeof tab === 'object' &&
                typeof tab.id === 'string' &&
                typeof tab.label === 'string' &&
                typeof tab.categorySlug === 'string',
            ),
        )
        .map((tab) => ({
          ...tab,
          categorySlug: tab.categorySlug === 'abaya-manto' ? 'abaya-manteau' : tab.categorySlug,
        }))
    : DEFAULT_UX_SETTINGS.homeProductTabs;

  const hasAllTab = rawHomeProductTabs.some(
    (tab) => tab.id === 'all' || tab.categorySlug.trim() === '',
  );
  const homeProductTabs = hasAllTab
    ? rawHomeProductTabs
    : [{ id: 'all', label: 'همه', categorySlug: '', enabled: true }, ...rawHomeProductTabs];

  return {
    ...DEFAULT_UX_SETTINGS,
    ...src,
    loadingStyle:
      src.loadingStyle === 'bar' || src.loadingStyle === 'brand' || src.loadingStyle === 'skeleton'
        ? src.loadingStyle
        : DEFAULT_UX_SETTINGS.loadingStyle,
    checkoutAuthMode:
      src.checkoutAuthMode === 'redirect' ? 'redirect' : 'modal',
    variantStockDisplayMode:
      src.variantStockDisplayMode === 'minimal' ? 'minimal' : 'grouped',
    mobileCardColumns: src.mobileCardColumns === 1 ? 1 : 2,
    homeProductTabs: homeProductTabs.length > 0 ? homeProductTabs : DEFAULT_UX_SETTINGS.homeProductTabs,
    homeProductsEmptyText:
      typeof src.homeProductsEmptyText === 'string' && src.homeProductsEmptyText.trim()
        ? src.homeProductsEmptyText.trim()
        : DEFAULT_UX_SETTINGS.homeProductsEmptyText,
    popularSearchTerms: terms,
    chadorModels: models.length > 0 ? models : DEFAULT_CHADOR_MODELS,
    completeTheLookTitle:
      typeof src.completeTheLookTitle === 'string' && src.completeTheLookTitle.trim()
        ? src.completeTheLookTitle.trim()
        : DEFAULT_UX_SETTINGS.completeTheLookTitle,
    deliveryEstimateText:
      typeof src.deliveryEstimateText === 'string' && src.deliveryEstimateText.trim()
        ? src.deliveryEstimateText.trim()
        : DEFAULT_UX_SETTINGS.deliveryEstimateText,
    articleProductsCount:
      Number.isInteger(src.articleProductsCount) && src.articleProductsCount! >= 1 && src.articleProductsCount! <= 6
        ? src.articleProductsCount!
        : DEFAULT_UX_SETTINGS.articleProductsCount,
    seoMinProductWords:
      Number.isInteger(src.seoMinProductWords) && src.seoMinProductWords! >= 50 && src.seoMinProductWords! <= 2000
        ? src.seoMinProductWords!
        : DEFAULT_UX_SETTINGS.seoMinProductWords,
    seoMinArticleWords:
      Number.isInteger(src.seoMinArticleWords) && src.seoMinArticleWords! >= 100 && src.seoMinArticleWords! <= 5000
        ? src.seoMinArticleWords!
        : DEFAULT_UX_SETTINGS.seoMinArticleWords,
    checkoutTrustBadges:
      Array.isArray(src.checkoutTrustBadges) && src.checkoutTrustBadges.length === 3
        ? [
            String(src.checkoutTrustBadges[0] || DEFAULT_UX_SETTINGS.checkoutTrustBadges[0]),
            String(src.checkoutTrustBadges[1] || DEFAULT_UX_SETTINGS.checkoutTrustBadges[1]),
            String(src.checkoutTrustBadges[2] || DEFAULT_UX_SETTINGS.checkoutTrustBadges[2]),
          ]
        : DEFAULT_UX_SETTINGS.checkoutTrustBadges,
    homeBuilder: resolveHomeBuilder(src.homeBuilder),
  };
}
