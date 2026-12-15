export interface ChadorModelRow {
  name: string;
  sleeve: string;
  coverage: string;
  occasion: string;
  fabric: string;
  drape: string;
}

export interface StorefrontUxSettings {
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
  popularSearchTerms: ['چادر عربی', 'چادر کن‌کن', 'عبا', 'روسری نخی', 'شال مجلسی'],
  showFreeShippingBar: true,
  showCartCrossSell: true,
  showSizeAssistant: true,
  showModelComparison: true,
  showCompleteTheLook: true,
  completeTheLookTitle: 'ست پیشنهادی با این محصول',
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

  return {
    ...DEFAULT_UX_SETTINGS,
    ...src,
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
  };
}
