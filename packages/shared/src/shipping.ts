export const methodIds = ['post_pishtaz', 'tipax'] as const;
export type ShippingId = typeof methodIds[number];
export type ShippingRule = {
  enabled: boolean;
  title: string;
  description: string;
  collect: boolean;
  fee: number;
  freeFrom: number | null;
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

export function checkoutAmounts(subtotal: number, discountAmount: number, rule: ShippingRule, walletBalance: number): CheckoutAmounts {
  const shippingCost = shippingFee(rule, subtotal - discountAmount);
  const gross = Math.max(0, subtotal - discountAmount + shippingCost);
  const walletUsed = Math.min(Math.max(0, walletBalance), gross);
  return { subtotal, discountAmount, shippingCost, collect: rule.collect, walletUsed, payableAmount: gross - walletUsed };
}

function validAmount(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 1_000_000_000;
}

export function validShipping(value: unknown): value is ShippingSettings {
  const settings = value as ShippingSettings;
  return methodIds.every(id => {
    const rule = settings?.[id];
    return typeof rule?.enabled === 'boolean' && typeof rule.collect === 'boolean'
      && typeof rule.title === 'string' && !!rule.title.trim() && rule.title.length <= 60
      && typeof rule.description === 'string' && rule.description.length <= 160
      && validAmount(rule.fee) && (rule.freeFrom === null || validAmount(rule.freeFrom));
  }) && methodIds.some(id => settings[id].enabled);
}

export function shippingSettings(saved?: unknown, legacy?: unknown): ShippingSettings {
  if (validShipping(saved)) return saved;
  const general = legacy as Record<string, unknown> | undefined;
  const fee = Number(general?.pishtazCost ?? 65000);
  const minimum = Number(general?.freeShippingMin ?? 2000000);
  return {
    post_pishtaz: { enabled: true, title: 'پست پیشتاز سراسری', description: '', collect: false,
      fee: validAmount(fee) ? fee : 65000, freeFrom: validAmount(minimum) ? minimum : 2000000 },
    tipax: { enabled: true, title: 'ارسال با تیپاکس', description: '', collect: true, fee: 0, freeFrom: null },
  };
}

export function shippingFee(rule: ShippingRule, net: number) {
  return rule.collect || (rule.freeFrom !== null && net >= rule.freeFrom) ? 0 : rule.fee;
}
