export const methodIds = ['post_pishtaz', 'tipax', 'courier', 'in_person'] as const;
export type ShippingId = (typeof methodIds)[number];

export type ShippingLocation = {
  province?: string | null;
  city?: string | null;
};

export type ShippingRule = {
  enabled: boolean;
  title: string;
  description: string;
  estimatedDelivery?: string;
  collect: boolean;
  fee: number;
  sameProvinceFee?: number | null;
  originProvince?: string;
  packagingFee?: number;
  freeFrom: number | null;
  minOrderAmount?: number | null;
  maxOrderAmount?: number | null;
  allowedCities?: string[];
  allowedProvinces?: string[];
  pickupAddress?: string;
  sortOrder?: number;
  isDefault?: boolean;
};

export type ShippingSettings = Record<ShippingId, ShippingRule>;

export type CheckoutAmounts = {
  subtotal: number;
  discountAmount: number;
  shippingCost: number;
  collect: boolean;
  walletUsed: number;
  payableAmount: number;
};

export const SHIPPING_METHOD_LABELS: Record<ShippingId, string> = {
  post_pishtaz: 'پست پیشتاز',
  tipax: 'تیپاکس',
  courier: 'پیک شهری (ارسال فوری)',
  in_person: 'تحویل حضوری در فروشگاه',
};

export function shippingMethodLabel(id?: string | null): string {
  if (!id) return 'پست پیشتاز';
  if (id in SHIPPING_METHOD_LABELS) {
    return SHIPPING_METHOD_LABELS[id as ShippingId];
  }
  return id;
}

export function normalizeLocationText(raw?: string | null): string {
  if (!raw || typeof raw !== 'string') return '';
  return raw
    .trim()
    .replace(/[\u064A\u0649]/g, '\u06CC') // ي/ى -> ی
    .replace(/\u0643/g, '\u06A9')         // ك -> ک
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/^(استان|شهرستان|شهر)\s+/u, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

function validAmount(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 1_000_000_000;
}

function normalizeStringList(value: unknown): string[] {
  if (Array.isArray(value)) {
    return Array.from(
      new Set(
        value
          .map((item) => (typeof item === 'string' ? item.trim() : ''))
          .filter((item) => item.length > 0),
      ),
    );
  }
  if (typeof value === 'string' && value.trim()) {
    return Array.from(
      new Set(
        value
          .split(/[،,؛;\n]+/)
          .map((s) => s.trim())
          .filter(Boolean),
      ),
    );
  }
  return [];
}

function coerceOptionalAmount(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const num = typeof value === 'number' ? value : Number(value);
  return validAmount(num) ? num : null;
}

function buildDefaults(legacy?: unknown): ShippingSettings {
  const general = legacy as Record<string, unknown> | undefined;
  const fee = Number(general?.pishtazCost ?? 65000);
  const minimum = Number(general?.freeShippingMin ?? 2000000);

  return {
    post_pishtaz: {
      enabled: true,
      title: 'پست پیشتاز سراسری',
      description: 'ارسال به سراسر ایران همراه با کد رهگیری پستی',
      estimatedDelivery: '۲ تا ۴ روز کاری',
      collect: false,
      fee: validAmount(fee) ? fee : 65000,
      sameProvinceFee: null,
      originProvince: 'خوزستان',
      packagingFee: 0,
      freeFrom: validAmount(minimum) ? minimum : 2000000,
      minOrderAmount: null,
      maxOrderAmount: null,
      allowedCities: [],
      allowedProvinces: [],
      pickupAddress: '',
      sortOrder: 1,
      isDefault: true,
    },
    tipax: {
      enabled: true,
      title: 'ارسال با تیپاکس',
      description: 'تحویل درب منزل توسط شبکه تیپاکس',
      estimatedDelivery: '۱ تا ۳ روز کاری',
      collect: true,
      fee: 0,
      sameProvinceFee: null,
      originProvince: 'خوزستان',
      packagingFee: 0,
      freeFrom: null,
      minOrderAmount: null,
      maxOrderAmount: null,
      allowedCities: [],
      allowedProvinces: [],
      pickupAddress: '',
      sortOrder: 2,
      isDefault: false,
    },
    courier: {
      enabled: false,
      title: 'پیک شهری (ارسال فوری)',
      description: 'ارسال سریع درون‌شهری با پیک اختصاصی فروشگاه',
      estimatedDelivery: 'همان روز (۲ تا ۴ ساعت)',
      collect: true,
      fee: 60000,
      sameProvinceFee: null,
      originProvince: 'خوزستان',
      packagingFee: 0,
      freeFrom: null,
      minOrderAmount: null,
      maxOrderAmount: null,
      allowedCities: ['اهواز'],
      allowedProvinces: [],
      pickupAddress: '',
      sortOrder: 3,
      isDefault: false,
    },
    in_person: {
      enabled: false,
      title: 'تحویل حضوری در فروشگاه',
      description: 'تحویل مستقیم بدون هزینه ارسال پس از آماده‌سازی سفارش',
      estimatedDelivery: 'آماده تحویل پس از تایید',
      collect: false,
      fee: 0,
      sameProvinceFee: null,
      originProvince: 'خوزستان',
      packagingFee: 0,
      freeFrom: null,
      minOrderAmount: null,
      maxOrderAmount: null,
      allowedCities: [],
      allowedProvinces: [],
      pickupAddress: '',
      sortOrder: 4,
      isDefault: false,
    },
  };
}

export function shippingSettings(saved?: unknown, legacy?: unknown): ShippingSettings {
  const defaults = buildDefaults(legacy);
  if (!saved || typeof saved !== 'object') return defaults;

  const rawMap = saved as Record<string, unknown>;
  const result = { ...defaults } as ShippingSettings;

  for (const id of methodIds) {
    const base = defaults[id];
    const incoming = rawMap[id];
    if (!incoming || typeof incoming !== 'object') {
      result[id] = base;
      continue;
    }
    const r = incoming as Record<string, unknown>;
    const rawFee = typeof r.fee === 'number' ? r.fee : Number(r.fee);
    const rawPackaging = typeof r.packagingFee === 'number' ? r.packagingFee : Number(r.packagingFee ?? 0);
    const rawSort = typeof r.sortOrder === 'number' ? r.sortOrder : Number(r.sortOrder);

    result[id] = {
      enabled: typeof r.enabled === 'boolean' ? r.enabled : base.enabled,
      title: typeof r.title === 'string' && r.title.trim() ? r.title.slice(0, 60) : base.title,
      description: typeof r.description === 'string' ? r.description.slice(0, 160) : base.description,
      estimatedDelivery:
        typeof r.estimatedDelivery === 'string' ? r.estimatedDelivery.slice(0, 80) : (base.estimatedDelivery ?? ''),
      collect: typeof r.collect === 'boolean' ? r.collect : base.collect,
      fee: validAmount(rawFee) ? rawFee : base.fee,
      sameProvinceFee: coerceOptionalAmount(r.sameProvinceFee),
      originProvince:
        typeof r.originProvince === 'string' && r.originProvince.trim()
          ? r.originProvince.trim().slice(0, 60)
          : (base.originProvince ?? 'خوزستان'),
      packagingFee: validAmount(rawPackaging) ? rawPackaging : 0,
      freeFrom: r.freeFrom === undefined ? base.freeFrom : coerceOptionalAmount(r.freeFrom),
      minOrderAmount: coerceOptionalAmount(r.minOrderAmount),
      maxOrderAmount: coerceOptionalAmount(r.maxOrderAmount),
      allowedCities: r.allowedCities === undefined ? (base.allowedCities ?? []) : normalizeStringList(r.allowedCities),
      allowedProvinces:
        r.allowedProvinces === undefined ? (base.allowedProvinces ?? []) : normalizeStringList(r.allowedProvinces),
      pickupAddress: typeof r.pickupAddress === 'string' ? r.pickupAddress.slice(0, 260) : (base.pickupAddress ?? ''),
      sortOrder: Number.isInteger(rawSort) && rawSort >= 0 && rawSort <= 99 ? rawSort : (base.sortOrder ?? 1),
      isDefault: typeof r.isDefault === 'boolean' ? r.isDefault : Boolean(base.isDefault),
    };
  }

  return result;
}

export function validShipping(value: unknown): value is ShippingSettings {
  if (!value || typeof value !== 'object') return false;
  const settings = value as Partial<ShippingSettings>;
  const hasEnabled = methodIds.some((id) => settings[id]?.enabled === true);
  if (!hasEnabled) return false;

  return methodIds.every((id) => {
    const rule = settings[id];
    if (!rule) return false;
    if (typeof rule.enabled !== 'boolean' || typeof rule.collect !== 'boolean') return false;
    if (typeof rule.title !== 'string' || !rule.title.trim() || rule.title.length > 60) return false;
    if (typeof rule.description !== 'string' || rule.description.length > 160) return false;
    if (rule.estimatedDelivery !== undefined && (typeof rule.estimatedDelivery !== 'string' || rule.estimatedDelivery.length > 80)) {
      return false;
    }
    if (!validAmount(rule.fee)) return false;
    if (rule.freeFrom !== null && !validAmount(rule.freeFrom)) return false;
    if (rule.sameProvinceFee !== undefined && rule.sameProvinceFee !== null && !validAmount(rule.sameProvinceFee)) {
      return false;
    }
    if (rule.packagingFee !== undefined && !validAmount(rule.packagingFee)) return false;
    if (rule.minOrderAmount !== undefined && rule.minOrderAmount !== null && !validAmount(rule.minOrderAmount)) {
      return false;
    }
    if (rule.maxOrderAmount !== undefined && rule.maxOrderAmount !== null && !validAmount(rule.maxOrderAmount)) {
      return false;
    }
    if (
      rule.minOrderAmount != null &&
      rule.maxOrderAmount != null &&
      rule.maxOrderAmount > 0 &&
      rule.minOrderAmount > rule.maxOrderAmount
    ) {
      return false;
    }
    if (rule.pickupAddress !== undefined && (typeof rule.pickupAddress !== 'string' || rule.pickupAddress.length > 260)) {
      return false;
    }
    return true;
  });
}

export function orderedShippingIds(settings: ShippingSettings): ShippingId[] {
  return [...methodIds].sort((a, b) => {
    const orderA = settings[a]?.sortOrder ?? 99;
    const orderB = settings[b]?.sortOrder ?? 99;
    if (orderA !== orderB) return orderA - orderB;
    return methodIds.indexOf(a) - methodIds.indexOf(b);
  });
}

export function defaultShippingMethodId(
  settings: ShippingSettings,
  candidates?: ShippingId[],
): ShippingId | undefined {
  const ordered = candidates ? candidates : orderedShippingIds(settings).filter((id) => settings[id]?.enabled);
  if (ordered.length === 0) return undefined;
  const preferred = ordered.find((id) => settings[id]?.isDefault);
  return preferred ?? ordered[0];
}

export function isShippingRuleAvailable(
  rule: ShippingRule,
  net: number,
  location?: ShippingLocation,
): { available: boolean; reason?: string; locationRestricted?: boolean } {
  if (!rule.enabled) return { available: false, reason: 'این روش ارسال غیرفعال است.' };

  if (rule.allowedProvinces && rule.allowedProvinces.length > 0 && location?.province) {
    const target = normalizeLocationText(location.province);
    const allowed = rule.allowedProvinces.map(normalizeLocationText).filter(Boolean);
    if (allowed.length > 0 && !allowed.includes(target)) {
      return {
        available: false,
        locationRestricted: true,
        reason: `فقط برای استان‌های ${rule.allowedProvinces.join('، ')}`,
      };
    }
  }

  if (rule.allowedCities && rule.allowedCities.length > 0 && location?.city) {
    const target = normalizeLocationText(location.city);
    const allowed = rule.allowedCities.map(normalizeLocationText).filter(Boolean);
    if (allowed.length > 0 && !allowed.includes(target)) {
      return {
        available: false,
        locationRestricted: true,
        reason: `فقط برای شهرهای ${rule.allowedCities.join('، ')}`,
      };
    }
  }

  if (rule.minOrderAmount != null && rule.minOrderAmount > 0 && net < rule.minOrderAmount) {
    return {
      available: false,
      reason: `قابل انتخاب برای سفارش‌های بالای ${rule.minOrderAmount.toLocaleString('fa-IR')} تومان`,
    };
  }

  if (rule.maxOrderAmount != null && rule.maxOrderAmount > 0 && net > rule.maxOrderAmount) {
    return {
      available: false,
      reason: `قابل انتخاب برای سفارش‌های تا ${rule.maxOrderAmount.toLocaleString('fa-IR')} تومان`,
    };
  }

  return { available: true };
}

export function shippingFee(rule: ShippingRule, net: number, location?: ShippingLocation): number {
  if (rule.collect) return 0;
  if (rule.freeFrom !== null && net >= rule.freeFrom) return 0;

  let base = rule.fee;
  if (
    rule.sameProvinceFee !== undefined &&
    rule.sameProvinceFee !== null &&
    rule.originProvince &&
    location?.province &&
    normalizeLocationText(location.province) === normalizeLocationText(rule.originProvince)
  ) {
    base = rule.sameProvinceFee;
  }

  const packaging = typeof rule.packagingFee === 'number' && rule.packagingFee > 0 ? rule.packagingFee : 0;
  return Math.max(0, base + packaging);
}

export function checkoutAmounts(
  subtotal: number,
  discountAmount: number,
  rule: ShippingRule,
  walletBalance: number,
  location?: ShippingLocation,
): CheckoutAmounts {
  const net = Math.max(0, subtotal - discountAmount);
  const shippingCost = shippingFee(rule, net, location);
  const gross = Math.max(0, net + shippingCost);
  const walletUsed = Math.min(Math.max(0, walletBalance), gross);
  return {
    subtotal,
    discountAmount,
    shippingCost,
    collect: rule.collect,
    walletUsed,
    payableAmount: gross - walletUsed,
  };
}
