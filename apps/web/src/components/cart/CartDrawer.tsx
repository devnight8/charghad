'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, Minus, Plus, ShoppingBag, Sparkles, Tag, Trash2, Truck, X } from 'lucide-react';
import { toast } from 'sonner';
import { useCart } from '@/context/CartContext';
import { useSiteConfig } from '@/context/SiteConfigContext';
import { fetchLiveProducts } from '@/lib/api';
import { formatToman, StoreProduct } from '@/lib/catalog';

import { clientApiUrl as API_BASE } from '@/lib/client-api-url';
import { defaultShippingMethodId } from '@charghad/shared';

export function CartDrawer() {
  const {
    items,
    isDrawerOpen,
    closeDrawer,
    cancelAutoClose,
    subtotal,
    updateQuantity,
    removeItem,
    addItem,
    appliedCoupon,
    setAppliedCoupon,
  } = useCart();
  const { general, ux } = useSiteConfig();
  const [suggestions, setSuggestions] = useState<StoreProduct[]>([]);
  const [couponInput, setCouponInput] = useState('');
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponError, setCouponError] = useState('');

  const discountAmount = appliedCoupon ? Math.max(0, Number(appliedCoupon.discountAmount) || 0) : 0;
  const finalSubtotal = Math.max(0, subtotal - discountAmount);

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = couponInput.trim();
    if (!code) {
      setCouponError('کد تخفیف را وارد کنید.');
      return;
    }
    setCouponLoading(true);
    setCouponError('');
    try {
      const res = await fetch(`${API_BASE}/coupons/validate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ code, subtotal }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg = Array.isArray(data?.message)
          ? data.message[0]
          : typeof data?.message === 'string'
            ? data.message
            : 'کد تخفیف معتبر نیست.';
        setCouponError(msg);
        return;
      }
      setAppliedCoupon(data);
      setCouponInput('');
      toast.success(`کد تخفیف ${data.code} با موفقیت اعمال شد.`);
    } catch {
      setCouponError('ارتباط با سرور برقرار نشد.');
    } finally {
      setCouponLoading(false);
    }
  };

  const defaultShipId = defaultShippingMethodId(general.shipping);
  const defaultShipRule = defaultShipId ? general.shipping?.[defaultShipId] : undefined;
  const activeFreeFrom =
    defaultShipRule && !defaultShipRule.collect && defaultShipRule.freeFrom !== null
      ? defaultShipRule.freeFrom
      : Object.values(general.shipping || {}).find((r) => r?.enabled && !r.collect && r.freeFrom !== null)?.freeFrom ??
        2_000_000;
  const netAfterCoupon = Math.max(0, subtotal - (appliedCoupon?.discountAmount || 0));
  const freeFrom = activeFreeFrom;
  const remaining = Math.max(0, freeFrom - netAfterCoupon);
  const progress = freeFrom > 0 ? Math.min(100, Math.round((netAfterCoupon / freeFrom) * 100)) : 100;

  useEffect(() => {
    if (!isDrawerOpen || items.length === 0 || remaining <= 0) return;
    let active = true;
    fetchLiveProducts({ sort: 'price_asc', limit: 8 }, []).then((list) => {
      if (!active) return;
      const inCartIds = new Set(items.map((item) => item.productId));
      const picks = list
        .filter((p) => p.totalStock > 0 && !inCartIds.has(p.id) && p.variants.some((v) => v.stock > 0))
        .slice(0, 2);
      setSuggestions(picks);
    });
    return () => { active = false; };
  }, [isDrawerOpen, items, remaining]);

  const handleQuickAddSuggestion = (product: StoreProduct) => {
    const variant = product.variants.find((v) => v.stock > 0);
    if (!variant) return;
    const variantLabel = variant.attributes.map((a) => `${a.attributeName}: ${a.label}`).join(' | ');
    addItem({
      productId: product.id,
      slug: product.slug,
      title: product.title,
      imageUrl: product.imageUrl,
      variantId: variant.id,
      variantLabel,
      unitPrice: variant.price,
      quantity: 1,
      maxStock: variant.stock,
    });
    toast.success(`«${product.title}» به سبد خرید اضافه شد.`);
  };

  return (
    <AnimatePresence>
      {isDrawerOpen && (
        <div className="fixed inset-0 z-50">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="fixed inset-0 bg-black/45 backdrop-blur-[2px]"
            onClick={closeDrawer}
          />

          <motion.div
            initial={{ x: '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: '-100%' }}
            transition={{ type: 'spring', stiffness: 360, damping: 34 }}
            onPointerDown={cancelAutoClose}
            onMouseEnter={cancelAutoClose}
            onFocusCapture={cancelAutoClose}
            className="fixed top-0 bottom-0 left-0 z-10 flex w-full max-w-sm flex-col bg-white shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-line-light px-5 py-4">
              <div className="flex items-center gap-2 font-extrabold text-ink-heading">
                <ShoppingBag className="h-5 w-5 text-brand" />
                <span>سبد خرید</span>
              </div>
              <button
                type="button"
                onClick={closeDrawer}
                className="cursor-pointer rounded-full p-1 text-ink-muted hover:bg-surface hover:text-ink-heading"
                aria-label="بستن سبد خرید"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Free Shipping Progress Bar */}
            {ux.showFreeShippingBar && items.length > 0 && freeFrom > 0 && (
              <div className="border-b border-line-light bg-gradient-to-l from-pink-50/80 to-white px-5 py-3">
                <div className="flex items-center gap-2 text-xs font-bold">
                  {remaining === 0 ? (
                    <>
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                      <span className="text-emerald-700">تبریک! ارسال سفارش شما رایگان شد</span>
                    </>
                  ) : (
                    <>
                      <Truck className="h-4 w-4 shrink-0 text-brand" />
                      <span className="text-ink-heading">
                        فقط <strong className="text-brand">{formatToman(remaining)} تومان</strong> تا ارسال رایگان!
                      </span>
                    </>
                  )}
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-stone-200">
                  <motion.div
                    initial={false}
                    animate={{ width: `${progress}%` }}
                    transition={{ duration: 0.35 }}
                    className={`h-full rounded-full ${remaining === 0 ? 'bg-emerald-500' : 'bg-brand'}`}
                  />
                </div>
              </div>
            )}

            {/* Items */}
            <div className="flex-1 overflow-y-auto p-4">
              {items.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center">
                  <ShoppingBag className="mb-3 h-12 w-12 text-line" />
                  <p className="text-sm font-bold text-ink-heading">سبد خرید شما خالی است</p>
                  <Link
                    href="/shop"
                    onClick={closeDrawer}
                    className="mt-4 rounded-pill bg-brand px-5 py-2 text-xs font-bold text-white hover:bg-brand-hover"
                  >
                    مشاهده محصولات
                  </Link>
                </div>
              ) : (
                <ul className="divide-y divide-line-light">
                  <AnimatePresence initial={false}>
                    {items.map((item) => (
                      <motion.li
                        key={item.key}
                        layout
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, x: -30 }}
                        transition={{ duration: 0.22 }}
                        className="flex gap-3 py-3.5"
                      >
                        <Link
                          href={`/product/${item.slug}`}
                          onClick={closeDrawer}
                          className="h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-surface"
                        >
                          {item.imageUrl ? (
                            <img
                              src={item.imageUrl}
                              alt={item.title}
                              className="h-full w-full object-cover object-top"
                            />
                          ) : (
                            <span className="flex h-full w-full items-center justify-center text-base font-extrabold text-brand">
                              چ
                            </span>
                          )}
                        </Link>
                        <div className="flex flex-1 flex-col">
                          <div className="flex items-start justify-between gap-2">
                            <Link
                              href={`/product/${item.slug}`}
                              onClick={closeDrawer}
                              className="text-xs font-bold text-ink-heading hover:text-brand"
                            >
                              {item.title}
                            </Link>
                            <button
                              type="button"
                              onClick={() => removeItem(item.key)}
                              className="cursor-pointer text-ink-muted hover:text-red-500"
                              aria-label="حذف"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>

                          {item.variantLabel && (
                            <span className="mt-0.5 text-[11px] text-ink-muted">
                              {item.variantLabel}
                            </span>
                          )}

                          <div className="mt-2 flex items-center justify-between">
                            <div className="flex items-center rounded border border-line">
                              <button
                                type="button"
                                onClick={() => updateQuantity(item.key, item.quantity - 1)}
                                className="cursor-pointer px-2 py-1 text-ink-heading hover:text-brand"
                              >
                                <Minus className="h-3 w-3" />
                              </button>
                              <span className="px-2 text-xs font-bold">
                                {item.quantity.toLocaleString('fa-IR')}
                              </span>
                              <button
                                type="button"
                                onClick={() => updateQuantity(item.key, item.quantity + 1)}
                                className="cursor-pointer px-2 py-1 text-ink-heading hover:text-brand"
                              >
                                <Plus className="h-3 w-3" />
                              </button>
                            </div>

                            <span className="text-xs font-extrabold text-brand">
                              {formatToman(item.unitPrice * item.quantity)} تومان
                            </span>
                          </div>
                        </div>
                      </motion.li>
                    ))}
                  </AnimatePresence>
                </ul>
              )}

              {/* Cross-sell suggestions to reach free shipping */}
              {ux.showCartCrossSell && items.length > 0 && remaining > 0 && suggestions.length > 0 && (
                <div className="mt-4 rounded-2xl border border-stone-200/80 bg-stone-50/70 p-3">
                  <p className="mb-2.5 flex items-center gap-1.5 text-[11px] font-extrabold text-ink-heading">
                    <Sparkles className="h-3.5 w-3.5 text-brand" />
                    تکمیل سبد برای ارسال رایگان
                  </p>
                  <div className="space-y-2">
                    {suggestions.map((p) => {
                      const v = p.variants.find((item) => item.stock > 0);
                      return (
                        <div key={p.id} className="flex items-center gap-2.5 rounded-xl bg-white p-2 shadow-2xs">
                          <img src={p.imageUrl} alt={p.title} className="h-11 w-11 shrink-0 rounded-lg object-cover object-top" />
                          <div className="min-w-0 flex-1">
                            <Link href={`/product/${p.slug}`} onClick={closeDrawer} className="block truncate text-[11px] font-bold text-ink-heading hover:text-brand">
                              {p.title}
                            </Link>
                            <span className="text-[11px] font-extrabold text-brand">
                              {formatToman(v?.price ?? p.basePrice)} تومان
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleQuickAddSuggestion(p)}
                            className="shrink-0 cursor-pointer rounded-lg bg-[#1C1917] px-2.5 py-1.5 text-[11px] font-bold text-white transition hover:bg-brand"
                          >
                            + افزودن
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            {items.length > 0 && (
              <div className="space-y-3 border-t border-line-light bg-surface p-4">
                {/* Coupon Code Input */}
                {appliedCoupon ? (
                  <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs">
                    <div className="flex min-w-0 items-center gap-1.5 font-bold text-emerald-800">
                      <Tag className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">کد {appliedCoupon.code}</span>
                      <span className="shrink-0 text-[11px] text-emerald-700">
                        (-{formatToman(discountAmount)} تومان)
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setAppliedCoupon(null);
                        setCouponError('');
                      }}
                      className="cursor-pointer rounded-md p-0.5 text-emerald-700 hover:bg-emerald-100"
                      aria-label="حذف کد تخفیف"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleApplyCoupon} className="space-y-1">
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        value={couponInput}
                        onChange={(e) => {
                          setCouponInput(e.target.value);
                          if (couponError) setCouponError('');
                        }}
                        placeholder="کد تخفیف دارید؟"
                        className="min-w-0 flex-1 rounded-lg border border-line bg-white px-3 py-2 text-xs outline-none focus:border-brand"
                      />
                      <button
                        type="submit"
                        disabled={couponLoading}
                        className="shrink-0 cursor-pointer rounded-lg bg-[#1C1917] px-3.5 py-2 text-xs font-bold text-white transition hover:bg-brand disabled:opacity-60"
                      >
                        {couponLoading ? '…' : 'اعمال'}
                      </button>
                    </div>
                    {couponError && (
                      <p className="text-[11px] font-bold text-rose-600">{couponError}</p>
                    )}
                  </form>
                )}

                <div className="space-y-1 text-sm">
                  {discountAmount > 0 && (
                    <div className="flex items-center justify-between text-xs text-ink-muted">
                      <span>جمع جزء:</span>
                      <span>{formatToman(subtotal)} تومان</span>
                    </div>
                  )}
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-ink-title">
                      {discountAmount > 0 ? 'مبلغ قابل پرداخت:' : 'جمع جزء:'}
                    </span>
                    <span className="text-base font-extrabold text-brand">
                      {formatToman(finalSubtotal)} تومان
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <Link
                    href="/cart"
                    onClick={closeDrawer}
                    className="rounded-lg border border-line bg-white py-2.5 text-center text-xs font-bold text-ink-heading transition hover:border-brand hover:text-brand"
                  >
                    مشاهده سبد خرید
                  </Link>
                  <Link
                    href="/checkout"
                    onClick={closeDrawer}
                    className="rounded-lg bg-brand py-2.5 text-center text-xs font-bold text-white transition hover:bg-brand-hover"
                  >
                    تسویه حساب
                  </Link>
                </div>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
