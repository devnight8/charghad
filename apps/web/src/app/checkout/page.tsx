'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import {
  CheckCircle2,
  CreditCard,
  MapPin,
  Package,
  ShieldCheck,
  Tag,
  Truck,
  Wallet,
  X,
} from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { LocalOrder, useAuth } from '@/context/AuthContext';
import { useSiteConfig } from '@/context/SiteConfigContext';
import { formatToman } from '@/lib/catalog';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

export default function CheckoutPage() {
  const router = useRouter();
  const { items, subtotal, clearCart, appliedCoupon, setAppliedCoupon } = useCart();
  const { user, token, addresses, addAddress, createLocalOrder, refreshProfile } = useAuth();
  const { general } = useSiteConfig();

  const [couponCode, setCouponCode] = useState('');
  const [couponFeedback, setCouponFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [couponSubmitting, setCouponSubmitting] = useState(false);
  const [selectedAddressId, setSelectedAddressId] = useState<string>(addresses[0]?.id || '');
  const [shippingMethod, setShippingMethod] = useState<'post_pishtaz' | 'tipax'>('post_pishtaz');
  const [gateway, setGateway] = useState<'zarinpal' | 'zibal' | 'sandbox'>('zarinpal');
  const [useWallet, setUseWallet] = useState(false);
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [completedOrder, setCompletedOrder] = useState<LocalOrder | null>(null);
  const [showAddressForm, setShowAddressForm] = useState(addresses.length === 0);
  const [addrTitle, setAddrTitle] = useState('منزل');
  const [addrRecipient, setAddrRecipient] = useState(user?.firstName ? `${user.firstName} ${user.lastName || ''}`.trim() : '');
  const [addrPhone, setAddrPhone] = useState(user?.phone || '');
  const [addrProvince, setAddrProvince] = useState('');
  const [addrCity, setAddrCity] = useState('');
  const [addrPostal, setAddrPostal] = useState('');
  const [addrFull, setAddrFull] = useState('');

  useEffect(() => {
    if (addresses.length > 0 && !selectedAddressId) {
      setSelectedAddressId(addresses.find((address) => address.isDefault)?.id || addresses[0].id);
    }
  }, [addresses, selectedAddressId]);

  useEffect(() => {
    if (appliedCoupon) setCouponCode(appliedCoupon.code);
  }, [appliedCoupon?.code]);

  useEffect(() => {
    if (!appliedCoupon || appliedCoupon.subtotal === subtotal) return;

    const controller = new AbortController();
    const refreshCoupon = async () => {
      try {
        const response = await fetch(`${API_BASE}/coupons/validate`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ code: appliedCoupon.code, subtotal }),
          signal: controller.signal,
        });
        const result = await response.json().catch(() => ({}));
        if (!response.ok) {
          throw new Error(
            Array.isArray(result.message)
              ? result.message[0]
              : result.message || 'کد تخفیف دیگر قابل استفاده نیست.',
          );
        }
        setAppliedCoupon(result);
        setCouponFeedback({
          type: 'success',
          message: `تخفیف ${formatToman(result.discountAmount)} تومانی با مبلغ سفارش هماهنگ شد.`,
        });
      } catch (error) {
        if (controller.signal.aborted) return;
        setAppliedCoupon(null);
        setCouponFeedback({
          type: 'error',
          message: error instanceof Error ? error.message : 'اعتبار کد تخفیف بررسی نشد.',
        });
      }
    };

    void refreshCoupon();
    return () => controller.abort();
  }, [subtotal, appliedCoupon, setAppliedCoupon]);

  const couponDiscount = appliedCoupon?.discountAmount || 0;
  const freeShipping = subtotal - couponDiscount >= general.freeShippingMin;
  const shippingCost = shippingMethod === 'tipax' ? 0 : freeShipping ? 0 : general.pishtazCost;
  const grossTotal = subtotal - couponDiscount + shippingCost;
  const walletAvailable = user?.walletBalance ?? 0;
  const walletDeduction = useWallet ? Math.min(walletAvailable, grossTotal) : 0;
  const totalAmount = Math.max(0, grossTotal - walletDeduction);

  const applyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponCode.trim()) {
      setCouponFeedback({ type: 'error', message: 'کد تخفیف را وارد کنید.' });
      return;
    }

    setCouponSubmitting(true);
    setCouponFeedback(null);
    try {
      const response = await fetch(`${API_BASE}/coupons/validate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: couponCode.trim(), subtotal }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(
          Array.isArray(result.message)
            ? result.message[0]
            : result.message || 'این کد تخفیف معتبر نیست.',
        );
      }

      setAppliedCoupon(result);
      setCouponCode(result.code);
      setCouponFeedback({
        type: 'success',
        message: `${formatToman(result.discountAmount)} تومان تخفیف روی سفارشتان اعمال شد.`,
      });
      toast.success('کد تخفیف اعمال شد.');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'بررسی کد تخفیف انجام نشد.';
      setCouponFeedback({ type: 'error', message });
      toast.error(message);
    } finally {
      setCouponSubmitting(false);
    }
  };

  const handleSaveAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !addrRecipient.trim() ||
      !/^09\d{9}$/.test(addrPhone.trim()) ||
      !addrProvince.trim() ||
      !addrCity.trim() ||
      !/^\d{10}$/.test(addrPostal.trim()) ||
      !addrFull.trim()
    ) {
      toast.error('تمام فیلدهای آدرس و اطلاعات گیرنده را به‌درستی وارد کنید');
      return;
    }

    const created = await addAddress({
      title: addrTitle.trim() || 'منزل',
      recipientName: addrRecipient.trim(),
      recipientPhone: addrPhone.trim(),
      province: addrProvince.trim(),
      city: addrCity.trim(),
      postalCode: addrPostal.trim(),
      fullAddress: addrFull.trim(),
      isDefault: addresses.length === 0,
    });
    if (!created) return;

    setSelectedAddressId(created.id);
    setShowAddressForm(false);
  };

  const handlePlaceOrder = async () => {
    const chosenAddress = addresses.find((a) => a.id === selectedAddressId) || addresses[0];
    if (!chosenAddress) {
      toast.error('لطفاً ابتدا یک آدرس در حساب کاربری ثبت کنید');
      return;
    }
    if (items.length === 0) {
      toast.error('سبد خرید شما خالی است');
      return;
    }

    setSubmitting(true);

    // 1. Live Backend Order + Payment Gateway Flow (when authenticated with real JWT)
    if (token && !token.startsWith('dev-jwt-')) {
      try {
        const orderRes = await fetch(`${API_BASE}/orders/direct-checkout`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            items: items.map((i) => ({
              productId: i.productId,
              slug: i.slug,
              title: i.title,
              variantLabel: i.variantLabel,
              unitPrice: i.unitPrice,
              quantity: i.quantity,
            })),
            addressSnapshot: chosenAddress,
            shippingMethod,
            couponCode: appliedCoupon?.code,
            useWallet,
            customerNote: note || undefined,
          }),
        });

        if (!orderRes.ok) {
          const err = await orderRes.json().catch(() => ({}));
          throw new Error(err.message || 'خطا در ثبت سفارش');
        }

        const { order, payableAmount } = await orderRes.json();

        // If 100% paid via Wallet Balance
        if (payableAmount === 0) {
          clearCart();
          await refreshProfile();
          toast.success(`سفارش ${order.orderNumber} به‌صورت کامل با کیف پول پرداخت شد!`);
          router.push(
            `/checkout/result?status=success&orderNumber=${encodeURIComponent(order.orderNumber)}&refId=WALLET&amount=${grossTotal}`,
          );
          return;
        }

        // Request payment session from Zarinpal / Zibal / Sandbox
        const payRes = await fetch(`${API_BASE}/payments/request`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ orderId: order.id, gateway }),
        });

        if (!payRes.ok) {
          throw new Error('خطا در اتصال به درگاه پرداخت');
        }

        const payData = await payRes.json();
        clearCart();
        if (payData.paymentUrl) {
          toast.info('در حال انتقال به درگاه پرداخت امن...');
          window.location.href = payData.paymentUrl;
          return;
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'خطا در ارتباط با سرور پرداخت';
        toast.error(msg);
        setSubmitting(false);
        return;
      }
    }

    // 2. Fallback local order when browsing as guest without login
    setTimeout(() => {
      const order = createLocalOrder({
        status: 'PAID',
        subtotal,
        discountAmount: couponDiscount + walletDeduction,
        shippingCost,
        totalAmount,
        paymentGateway: gateway,
        shippingMethod: shippingMethod === 'post_pishtaz' ? 'پست پیشتاز' : 'تیپاکس (پس‌کرایه)',
        address: chosenAddress,
        items: items.map((i) => ({
          productId: i.productId,
          title: i.title,
          variantLabel: i.variantLabel,
          quantity: i.quantity,
          unitPrice: i.unitPrice,
          imageUrl: i.imageUrl,
        })),
      });
      clearCart();
      setCompletedOrder(order);
      setSubmitting(false);
      toast.success(`سفارش ${order.orderNumber} با موفقیت ثبت و پرداخت شد!`);
    }, 550);
  };

  if (completedOrder) {
    return (
      <div className="store-container py-12">
        <div className="mx-auto max-w-lg rounded-3xl border border-emerald-200 bg-white p-8 text-center shadow-xl">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
            <CheckCircle2 className="h-9 w-9" />
          </div>
          <h1 className="text-2xl font-black text-ink-heading">سفارش شما با موفقیت ثبت شد!</h1>
          <p className="mt-2 text-xs leading-6 text-ink-body">
            ممنون از خرید شما از حجاب‌سرای چارقد. سفارش شما وارد مرحله آماده‌سازی شد.
          </p>

          <div className="my-6 space-y-2 rounded-2xl bg-surface p-4 text-xs">
            <div className="flex justify-between">
              <span className="text-ink-muted">شماره سفارش:</span>
              <span className="font-black text-ink-heading">{completedOrder.orderNumber}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-ink-muted">مبلغ پرداخت‌شده:</span>
              <span className="font-black text-brand">
                {formatToman(completedOrder.totalAmount)} تومان
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-ink-muted">روش ارسال:</span>
              <span className="font-bold text-ink-heading">{completedOrder.shippingMethod}</span>
            </div>
          </div>

          <div className="flex flex-wrap justify-center gap-3">
            <Link
              href="/my-account"
              className="rounded-full bg-brand px-6 py-3 text-xs font-bold text-white hover:bg-brand-hover"
            >
              پیگیری در حساب کاربری
            </Link>
            <Link
              href="/shop"
              className="rounded-full border border-line bg-white px-6 py-3 text-xs font-bold text-ink-heading hover:border-brand"
            >
              بازگشت به فروشگاه
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="store-container py-8">
      {/* 3-Step Stepper */}
      <div className="mb-8 flex items-center justify-center gap-3 text-xs font-bold sm:gap-6 sm:text-sm">
        <Link href="/cart" className="flex items-center gap-2 text-emerald-600">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-600 text-white">✓</span>
          <span>سبد خرید</span>
        </Link>
        <span className="h-px w-8 bg-brand sm:w-16" />
        <div className="flex items-center gap-2 text-brand">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand text-white">۲</span>
          <span>تسویه حساب</span>
        </div>
        <span className="h-px w-8 bg-line sm:w-16" />
        <div className="flex items-center gap-2 text-ink-muted">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-surface text-ink-muted">۳</span>
          <span>تکمیل سفارش</span>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="mx-auto max-w-md rounded-2xl border border-line-light bg-white p-10 text-center">
          <Package className="mx-auto mb-3 h-10 w-10 text-ink-muted" />
          <p className="text-sm font-bold text-ink-heading">سبد خرید شما خالی است</p>
          <Link
            href="/shop"
            className="mt-4 inline-block rounded-full bg-brand px-6 py-2.5 text-xs font-bold text-white"
          >
            مشاهده محصولات
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-8">
            {/* 1. Address Selection */}
            <div className="rounded-2xl border border-line-light bg-white p-5">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-base font-extrabold text-ink-heading">
                  <MapPin className="h-5 w-5 text-brand" />
                  <span>۱. انتخاب آدرس تحویل سفارش</span>
                </h2>
                <Link href="/my-account" className="text-xs font-bold text-brand hover:underline">
                  مدیریت آدرس‌ها
                </Link>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {addresses.map((addr) => {
                  const active = (selectedAddressId || addresses[0]?.id) === addr.id;
                  return (
                    <button
                      key={addr.id}
                      type="button"
                      onClick={() => setSelectedAddressId(addr.id)}
                      className={`cursor-pointer rounded-xl border p-4 text-right transition ${
                        active
                          ? 'border-2 border-brand bg-pink-50/30'
                          : 'border-line-light bg-surface hover:border-brand/40'
                      }`}
                    >
                      <p className="text-sm font-extrabold text-ink-heading">{addr.title}</p>
                      <p className="mt-1 text-xs leading-6 text-ink-body">
                        {addr.province}، {addr.city} — {addr.fullAddress}
                      </p>
                      <p className="mt-1.5 text-[11px] text-ink-muted">
                        {addr.recipientName} | {addr.postalCode}
                      </p>
                    </button>
                  );
                })}
              </div>

              {!showAddressForm && (
                <button
                  type="button"
                  onClick={() => setShowAddressForm(true)}
                  className="mt-3 w-full rounded-xl border border-dashed border-brand/50 py-3 text-xs font-bold text-brand hover:bg-pink-50"
                >
                  + افزودن آدرس جدید
                </button>
              )}

              {showAddressForm && (
                <form
                  onSubmit={handleSaveAddress}
                  className="mt-4 grid grid-cols-1 gap-3 rounded-xl border border-line-light bg-surface/40 p-4 sm:grid-cols-2"
                >
                  <input
                    required
                    value={addrTitle}
                    onChange={(e) => setAddrTitle(e.target.value)}
                    placeholder="عنوان آدرس (منزل / محل کار)"
                    className="rounded-xl border border-line-light bg-white px-3 py-2.5 text-xs outline-none focus:border-brand"
                  />
                  <input
                    required
                    value={addrRecipient}
                    onChange={(e) => setAddrRecipient(e.target.value)}
                    placeholder="نام و نام خانوادگی گیرنده"
                    className="rounded-xl border border-line-light bg-white px-3 py-2.5 text-xs outline-none focus:border-brand"
                  />
                  <input
                    required
                    dir="ltr"
                    inputMode="tel"
                    maxLength={11}
                    value={addrPhone}
                    onChange={(e) => setAddrPhone(e.target.value)}
                    placeholder="شماره تماس گیرنده"
                    className="rounded-xl border border-line-light bg-white px-3 py-2.5 text-xs outline-none focus:border-brand"
                  />
                  <input
                    required
                    value={addrProvince}
                    onChange={(e) => setAddrProvince(e.target.value)}
                    placeholder="استان"
                    className="rounded-xl border border-line-light bg-white px-3 py-2.5 text-xs outline-none focus:border-brand"
                  />
                  <input
                    required
                    value={addrCity}
                    onChange={(e) => setAddrCity(e.target.value)}
                    placeholder="شهر"
                    className="rounded-xl border border-line-light bg-white px-3 py-2.5 text-xs outline-none focus:border-brand"
                  />
                  <input
                    required
                    dir="ltr"
                    inputMode="numeric"
                    maxLength={10}
                    value={addrPostal}
                    onChange={(e) => setAddrPostal(e.target.value.replace(/\D/g, '').slice(0, 10))}
                    placeholder="کد پستی ۱۰ رقمی"
                    className="rounded-xl border border-line-light bg-white px-3 py-2.5 text-xs outline-none focus:border-brand"
                  />
                  <textarea
                    required
                    rows={3}
                    value={addrFull}
                    onChange={(e) => setAddrFull(e.target.value)}
                    placeholder="نشانی کامل: خیابان، کوچه، پلاک، واحد"
                    className="rounded-xl border border-line-light bg-white px-3 py-2.5 text-xs outline-none focus:border-brand sm:col-span-2"
                  />
                  <button
                    type="submit"
                    className="rounded-xl bg-brand py-3 text-xs font-bold text-white hover:bg-brand-hover sm:col-span-2"
                  >
                    ذخیره آدرس و استفاده برای این سفارش
                  </button>
                </form>
              )}
            </div>

            {/* 2. Shipping Method */}
            <div className="rounded-2xl border border-line-light bg-white p-5">
              <h2 className="mb-4 flex items-center gap-2 text-base font-extrabold text-ink-heading">
                <Truck className="h-5 w-5 text-brand" />
                <span>۲. شیوه ارسال</span>
              </h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setShippingMethod('post_pishtaz')}
                  className={`cursor-pointer rounded-xl border p-4 text-right transition ${
                    shippingMethod === 'post_pishtaz'
                      ? 'border-2 border-brand bg-pink-50/30'
                      : 'border-line-light bg-surface'
                  }`}
                >
                  <p className="text-sm font-bold text-ink-heading">پست پیشتاز سراسری</p>
                  <p className="mt-1 text-xs text-emerald-700">
                    {freeShipping
                      ? `ارسال رایگان (خرید بالای ${formatToman(general.freeShippingMin)} تومان)`
                      : `${formatToman(general.pishtazCost)} تومان`}
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => setShippingMethod('tipax')}
                  className={`cursor-pointer rounded-xl border p-4 text-right transition ${
                    shippingMethod === 'tipax'
                      ? 'border-2 border-brand bg-pink-50/30'
                      : 'border-line-light bg-surface'
                  }`}
                >
                  <p className="text-sm font-bold text-ink-heading">ارسال با تیپاکس</p>
                  <p className="mt-1 text-xs text-ink-muted">پرداخت هزینه ارسال در محل (پس‌کرایه)</p>
                </button>
              </div>
            </div>

            {/* 3. Payment Gateway */}
            <div className="rounded-2xl border border-line-light bg-white p-5">
              <h2 className="mb-4 flex items-center gap-2 text-base font-extrabold text-ink-heading">
                <CreditCard className="h-5 w-5 text-brand" />
                <span>۳. انتخاب درگاه پرداخت اینترنتی</span>
              </h2>
              {/* Optional Wallet Balance Payment Toggle */}
              {walletAvailable > 0 && (
                <label className="mb-4 flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
                  <div className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      checked={useWallet}
                      onChange={(e) => setUseWallet(e.target.checked)}
                      className="h-4 w-4 accent-emerald-600"
                    />
                    <div>
                      <div className="flex items-center gap-1.5 text-xs font-extrabold text-emerald-900">
                        <Wallet className="h-4 w-4 text-emerald-600" />
                        استفاده از موجودی کیف پول چارقد
                      </div>
                      <p className="mt-0.5 text-[11px] text-emerald-700">
                        موجودی قابل استفاده: <b>{formatToman(walletAvailable)} تومان</b>
                      </p>
                    </div>
                  </div>
                  {useWallet && (
                    <span className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-black text-white">
                      -{formatToman(walletDeduction)} تومان
                    </span>
                  )}
                </label>
              )}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {[
                  { id: 'zarinpal', label: 'درگاه زرین‌پال', sub: 'کلیه کارت‌های عضو شتاب' },
                  { id: 'zibal', label: 'درگاه زیبال', sub: 'پرداخت امن و سریع' },
                  { id: 'sandbox', label: 'شبیه‌ساز تست لوکال', sub: 'تست فوری بدون کسر وجه' },
                ].map((gw) => (
                  <button
                    key={gw.id}
                    type="button"
                    onClick={() => setGateway(gw.id as typeof gateway)}
                    className={`cursor-pointer rounded-xl border p-3.5 text-right transition ${
                      gateway === gw.id
                        ? 'border-2 border-brand bg-pink-50/30'
                        : 'border-line-light bg-surface'
                    }`}
                  >
                    <p className="text-xs font-extrabold text-ink-heading">{gw.label}</p>
                    <p className="mt-0.5 text-[11px] text-ink-muted">{gw.sub}</p>
                  </button>
                ))}
              </div>

              <div className="mt-4">
                <label className="mb-1.5 block text-xs font-bold text-ink-heading">
                  توضیحات سفارش (اختیاری)
                </label>
                <textarea
                  rows={2}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="اگر نکته‌ای درباره زمان تحویل یا بسته‌بندی دارید بنویسید..."
                  className="w-full rounded-xl border border-line bg-surface p-3 text-xs focus:border-brand focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Summary Sidebar */}
          <div className="lg:col-span-4">
            <div className="sticky top-28 rounded-2xl border border-line-light bg-white p-5 shadow-sm">
              <h2 className="mb-4 border-b border-line-light pb-3 text-base font-extrabold text-ink-heading">
                خلاصه نهایی سفارش
              </h2>

              <div className="mb-4 max-h-56 space-y-2.5 overflow-y-auto border-b border-line-light pb-4">
                {items.map((item) => (
                  <div key={item.key} className="flex items-center justify-between gap-2 text-xs">
                    <span className="truncate font-semibold text-ink-title">
                      {item.title} × {item.quantity.toLocaleString('fa-IR')}
                    </span>
                    <span className="shrink-0 font-bold text-ink-heading">
                      {formatToman(item.unitPrice * item.quantity)} تومان
                    </span>
                  </div>
                ))}
              </div>

              <div className="mb-4 border-b border-line-light pb-4">
                <h3 className="mb-2 flex items-center gap-1.5 text-xs font-bold text-ink-heading">
                  <Tag className="h-4 w-4 text-brand" />
                  کد تخفیف
                </h3>
                {appliedCoupon && (
                  <div className="mb-2 flex items-center justify-between gap-2 rounded-xl border border-emerald-100 bg-emerald-50/70 px-3 py-2">
                    <span className="min-w-0 truncate text-[11px] font-semibold text-emerald-700">
                      {appliedCoupon.code} · {formatToman(couponDiscount)} تومان تخفیف
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setAppliedCoupon(null);
                        setCouponCode('');
                        setCouponFeedback(null);
                      }}
                      aria-label="حذف کد تخفیف"
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-bold text-ink-muted transition hover:bg-white hover:text-rose-600"
                    >
                      <X className="h-3.5 w-3.5" />
                      حذف
                    </button>
                  </div>
                )}
                <form noValidate onSubmit={applyCoupon} className="space-y-2">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={couponCode}
                      onChange={(e) => {
                        setCouponCode(e.target.value.toUpperCase());
                        setCouponFeedback(null);
                      }}
                      placeholder="کد تخفیف را وارد کنید"
                      aria-label="کد تخفیف"
                      autoComplete="off"
                      dir="ltr"
                      className="min-w-0 flex-1 rounded-xl border border-line-light bg-surface/60 px-3 py-2.5 text-left text-xs font-semibold tracking-wide outline-none transition placeholder:text-right placeholder:font-normal placeholder:tracking-normal focus:border-brand focus:bg-white focus:ring-2 focus:ring-brand/10"
                    />
                    <button
                      type="submit"
                      disabled={couponSubmitting || !couponCode.trim()}
                      className="min-w-20 rounded-xl bg-ink-heading px-3 py-2.5 text-xs font-bold text-white transition hover:bg-brand disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {couponSubmitting ? 'بررسی...' : 'اعمال'}
                    </button>
                  </div>
                  {couponFeedback && (
                    <p
                      role="status"
                      className={`text-[11px] font-medium leading-5 ${
                        couponFeedback.type === 'success' ? 'text-emerald-700' : 'text-rose-600'
                      }`}
                    >
                      {couponFeedback.message}
                    </p>
                  )}
                </form>
              </div>

              <div className="space-y-2.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-ink-body">جمع کالاها</span>
                  <span className="font-bold">{formatToman(subtotal)} تومان</span>
                </div>
                {couponDiscount > 0 && appliedCoupon && (
                  <div className="flex justify-between text-emerald-700">
                    <span>کد تخفیف ({appliedCoupon.code})</span>
                    <span className="font-bold">-{formatToman(couponDiscount)} تومان</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-ink-body">هزینه ارسال</span>
                  <span className="font-bold text-emerald-700">
                    {shippingCost === 0 ? 'رایگان / پس‌کرایه' : `${formatToman(shippingCost)} تومان`}
                  </span>
                </div>
                {walletDeduction > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>کسر از کیف پول</span>
                    <span className="font-bold">-{formatToman(walletDeduction)} تومان</span>
                  </div>
                )}
                <div className="flex items-center justify-between border-t border-line-light pt-3 text-sm">
                  <span className="font-extrabold text-ink-heading">مبلغ قابل پرداخت</span>
                  <span className="text-lg font-black text-brand">
                    {formatToman(totalAmount)} تومان
                  </span>
                </div>
              </div>

              <button
                type="button"
                disabled={submitting}
                onClick={handlePlaceOrder}
                className="mt-5 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-brand py-3.5 text-sm font-bold text-white shadow-md transition hover:bg-brand-hover disabled:opacity-60"
              >
                <ShieldCheck className="h-5 w-5" />
                <span>{submitting ? 'در حال ثبت و اتصال...' : 'پرداخت و ثبت نهایی سفارش'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
