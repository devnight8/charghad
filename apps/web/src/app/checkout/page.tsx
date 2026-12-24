'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import {
  CreditCard,
  MapPin,
  Package,
  RefreshCcw,
  ShieldCheck,
  Tag,
  Truck,
  Wallet,
  X,
} from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { useSiteConfig } from '@/context/SiteConfigContext';
import { Transfer, type Receipt } from '@/components/CardTransfer';
import { IranLocationSelect } from '@/components/shared/IranLocationSelect';
import { isValidIranPostalCode, normalizeDigits } from '@/data/iran-locations';
import { useAuth, type UserAddress } from '@/context/AuthContext';
import { CustomerLogin } from '@/components/account/CustomerLogin';
import { checkoutAmounts, methodIds, shippingFee, type ShippingId, type ShippingSettings } from '@charghad/shared';
import { clientApiUrl as API_BASE } from '@/lib/client-api-url';
import { formatToman } from '@/lib/catalog';

type CheckoutQuote = { subtotal: number; discountAmount: number; shipping: ShippingSettings; walletBalance: number };

export default function CheckoutPage() {
  const router = useRouter();
  const { isLoading, isAuthenticated, token } = useAuth();
  const { ux } = useSiteConfig();
  const needsLogin = !isLoading && (!isAuthenticated || !token || token.startsWith('dev-jwt-'));
  const isRedirectMode = ux.checkoutAuthMode === 'redirect';

  useEffect(() => {
    if (needsLogin && isRedirectMode) {
      router.replace('/my-account?redirect=/checkout');
    }
  }, [needsLogin, isRedirectMode, router]);

  if (isLoading) return <p className="p-10 text-center" role="status">در حال بررسی ورود…</p>;

  if (needsLogin) {
    if (isRedirectMode) {
      return (
        <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 p-10 text-center" role="status">
          <div className="h-7 w-7 animate-spin rounded-full border-2 border-stone-200 border-t-[var(--brand-primary)]" />
          <p className="text-sm font-bold text-stone-700">در حال انتقال به صفحه ورود و ثبت‌نام…</p>
          <Link href="/my-account?redirect=/checkout" className="text-xs font-bold text-[var(--brand-primary)] underline">
            اگر منتقل نشدید اینجا کلیک کنید
          </Link>
        </div>
      );
    }

    return (
      <div className="min-h-[70vh] bg-stone-50/70">
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-stone-900/55 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="ورود یا ثبت‌نام برای تکمیل خرید"
        >
          <div className="relative my-auto w-full max-w-4xl">
            <Link
              href="/cart"
              aria-label="بازگشت به سبد خرید"
              title="بازگشت به سبد خرید"
              className="absolute left-4 top-4 z-20 flex h-9 w-9 items-center justify-center rounded-full border border-stone-200/90 bg-white/95 text-stone-600 shadow-md backdrop-blur transition hover:bg-stone-100 hover:text-stone-900"
            >
              <X className="h-4 w-4" />
            </Link>
            <CustomerLogin checkout modal />
          </div>
        </div>
      </div>
    );
  }

  return <CheckoutAccount key={token} token={token!} />;
}

function CheckoutAccount({ token }: { token: string }) {
  const { logout } = useAuth();
  const [addresses, setAddresses] = useState<UserAddress[] | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    async function loadAddresses() {
      try {
        const response = await fetch(`${API_BASE}/addresses`, {
          headers: { Authorization: `Bearer ${token}` },
          signal: controller.signal,
        });
        if (controller.signal.aborted) return;
        if (response.status === 401) {
          logout();
          return;
        }
        if (!response.ok) throw new Error('Could not load checkout addresses');
        const result: UserAddress[] = await response.json();
        if (!controller.signal.aborted) setAddresses(result);
      } catch {
        if (!controller.signal.aborted) setLoadError(true);
      }
    }
    void loadAddresses();
    return () => controller.abort();
  }, [attempt, logout, token]);

  if (loadError) {
    return (
      <div className="space-y-3 p-10 text-center">
        <p role="alert">بارگذاری اطلاعات تسویه انجام نشد.</p>
        <button type="button" className="font-bold text-brand" onClick={() => { setLoadError(false); setAttempt(attempt + 1); }}>
          تلاش دوباره
        </button>
      </div>
    );
  }
  if (!addresses) return <p className="p-10 text-center" role="status">در حال آماده‌سازی تسویه حساب…</p>;
  return <CheckoutDetails token={token} addresses={addresses} setAddresses={setAddresses} />;
}

function CheckoutDetails({ token, addresses, setAddresses }: {
  token: string;
  addresses: UserAddress[];
  setAddresses: (addresses: UserAddress[]) => void;
}) {
  const router = useRouter();
  const { items, subtotal, clearCart, appliedCoupon, setAppliedCoupon } = useCart();
  const { ux } = useSiteConfig();
  const { user, addAddress, refreshProfile, logout } = useAuth();

  const [couponCode, setCouponCode] = useState('');
  const [couponFeedback, setCouponFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [couponSubmitting, setCouponSubmitting] = useState(false);
  const [selectedAddressId, setSelectedAddressId] = useState<string>(addresses[0]?.id || '');
  const [selectedShipping, setShippingMethod] = useState<ShippingId>('post_pishtaz');
  const [quoteAttempt, setQuoteAttempt] = useState(0);
  const [quoteResult, setQuoteResult] = useState<{ key: string; quote: CheckoutQuote } | { key: string; error: string }>();
  const [gateway, setGateway] = useState<'sepehr' | 'card' | 'sandbox' | ''>('');
  const [sepehrEnabled, setSepehrEnabled] = useState(false);
  const [sepehrTitle, setSepehrTitle] = useState('پرداخت آنلاین سپهر پی (بانک صادرات)');
  const [sepehrDesc, setSepehrDesc] = useState('پرداخت امن با تمامی کارت‌های عضو شبکه شتاب');
  const [cardEnabled, setCardEnabled] = useState(false);
  const [optionsLoaded, setOptionsLoaded] = useState(false);
  const [transfer, setTransfer] = useState<Receipt>();
  const [useWallet, setUseWallet] = useState(false);
  const [showSandbox, setShowSandbox] = useState(false);
  const [sandbox, setSandbox] = useState<{ authority: string; amount: number; orderNumber: string } | null>(null);
  const [openStep, setOpenStep] = useState<1 | 2 | 3>(1);
  const layoutStyle = ux.checkoutLayoutStyle || 'digikala';
  const isDigikala = layoutStyle === 'digikala';
  const isSidebarBar = layoutStyle === 'sidebar-bar';
  const isAccordion = layoutStyle === 'accordion';

  useEffect(() => {
    fetch(`${API_BASE}/payments/options`, { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((options) => {
        const sEnabled = options?.sepehr === true;
        const cEnabled = options?.card === true;
        const sbEnabled = options?.sandbox === true;
        setSepehrEnabled(sEnabled);
        if (typeof options?.sepehrTitle === 'string' && options.sepehrTitle.trim()) {
          setSepehrTitle(options.sepehrTitle);
        }
        if (typeof options?.sepehrDescription === 'string' && options.sepehrDescription.trim()) {
          setSepehrDesc(options.sepehrDescription);
        }
        setCardEnabled(cEnabled);
        setShowSandbox(sbEnabled);
        setGateway((prev) => {
          if (prev === 'sepehr' && sEnabled) return prev;
          if (prev === 'card' && cEnabled) return prev;
          if (prev === 'sandbox' && sbEnabled) return prev;
          if (sEnabled) return 'sepehr';
          if (cEnabled) return 'card';
          if (sbEnabled) return 'sandbox';
          return '';
        });
      })
      .catch(() => setShowSandbox(false))
      .finally(() => setOptionsLoaded(true));
  }, []);
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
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

  const checkoutPayload = {
    items: items.map(({ productId, slug, variantId, variantLabel, quantity }) => ({
      productId, slug, variantId, variantLabel, quantity,
    })),
    couponCode: appliedCoupon?.code,
  };
  const checkoutCart = items.length ? JSON.stringify(checkoutPayload) : '';
  const quoteKey = quoteAttempt + ':' + checkoutCart;
  const currentQuote = quoteResult?.key === quoteKey ? quoteResult : undefined;
  const quote = currentQuote && 'quote' in currentQuote ? currentQuote.quote : undefined;
  const quoteError = currentQuote && 'error' in currentQuote ? currentQuote.error : undefined;

  useEffect(() => {
    if (!checkoutCart) return;
    const controller = new AbortController();
    async function loadQuote() {
      try {
        const response = await fetch(`${API_BASE}/orders/checkout-quote`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: checkoutCart,
          signal: controller.signal,
        });
        if (controller.signal.aborted) return;
        if (response.status === 401) return logout();
        const data = await response.json();
        if (!response.ok) throw new Error(typeof data.message === 'string' ? data.message : 'محاسبهٔ مبلغ سفارش انجام نشد.');
        if (!controller.signal.aborted) setQuoteResult({ key: quoteKey, quote: data });
      } catch (error) {
        if (!controller.signal.aborted) {
          setQuoteResult({ key: quoteKey, error: error instanceof Error ? error.message : 'محاسبهٔ مبلغ سفارش انجام نشد.' });
        }
      }
    }
    void loadQuote();
    return () => controller.abort();
  }, [checkoutCart, logout, quoteKey, token]);

  const methods = quote ? methodIds.filter(id => Boolean(quote.shipping?.[id]?.enabled)) : [];
  const shippingMethod = methods.includes(selectedShipping) ? selectedShipping : methods[0];
  const walletAvailable = quote?.walletBalance ?? 0;
  const applyWallet = useWallet && gateway !== 'sandbox';
  const amounts = quote && shippingMethod
    ? checkoutAmounts(quote.subtotal, quote.discountAmount, quote.shipping[shippingMethod], applyWallet ? walletAvailable : 0)
    : undefined;
  const walletDeduction = amounts?.walletUsed ?? 0;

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
    const cleanPhone = normalizeDigits(addrPhone.trim()).replace(/\D/g, '');
    const cleanPostal = normalizeDigits(addrPostal.trim()).replace(/\D/g, '');
    if (!addrTitle.trim()) {
      toast.error('لطفاً عنوان آدرس (مثلاً منزل یا محل کار) را وارد کنید.');
      return;
    }
    if (!addrRecipient.trim()) {
      toast.error('لطفاً نام و نام خانوادگی گیرنده را وارد کنید.');
      return;
    }
    if (!/^09\d{9}$/.test(cleanPhone)) {
      toast.error('شماره تماس گیرنده باید ۱۱ رقم باشد و با 09 شروع شود.');
      return;
    }
    if (!addrProvince.trim() || !addrCity.trim()) {
      toast.error('لطفاً استان و شهر را انتخاب کنید.');
      return;
    }
    if (!cleanPostal) {
      toast.error('لطفاً کد پستی ۱۰ رقمی را وارد کنید.');
      return;
    }
    if (!addrFull.trim()) {
      toast.error('لطفاً نشانی کامل را وارد کنید.');
      return;
    }
    const postalValid = ux.strictPostalCodeValidation
      ? isValidIranPostalCode(cleanPostal)
      : /^\d{10}$/.test(cleanPostal);
    if (!postalValid) {
      toast.error('کد پستی ۱۰ رقمی واردشده معتبر نیست');
      return;
    }

    const created = await addAddress({
      title: addrTitle.trim() || 'منزل',
      recipientName: addrRecipient.trim(),
      recipientPhone: cleanPhone,
      province: addrProvince.trim(),
      city: addrCity.trim(),
      postalCode: cleanPostal,
      fullAddress: addrFull.trim(),
      isDefault: addresses.length === 0,
    });
    if (!created) return;

    setAddresses([...addresses, created]);
    setSelectedAddressId(created.id);
    setShowAddressForm(false);
  };

  const handlePlaceOrder = async () => {
    if (!amounts || submitting || couponSubmitting) return;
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

    try {
      const orderRes = await fetch(`${API_BASE}/orders/direct-checkout`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          ...checkoutPayload,
          addressSnapshot: chosenAddress,
          shippingMethod,
          useWallet: applyWallet,
          expectedAmounts: amounts,
          customerNote: note || undefined,
        }),
      });
      if (orderRes.status === 401) {
        logout();
        return;
      }

      if (!orderRes.ok) {
        const err = await orderRes.json().catch(() => ({}));
        if (orderRes.status === 409) setQuoteAttempt(attempt => attempt + 1);
        throw new Error(err.message || 'خطا در ثبت سفارش');
      }

      const { order, payableAmount, walletUsed } = await orderRes.json();

      // If 100% paid via Wallet Balance
      if (payableAmount === 0) {
        clearCart();
        await refreshProfile();
        toast.success(`سفارش ${order.orderNumber} به‌صورت کامل با کیف پول پرداخت شد!`);
        router.push(
          `/checkout/result?status=success&orderNumber=${encodeURIComponent(order.orderNumber)}&refId=WALLET&amount=${order.subtotal - order.discountAmount + order.shippingCost + walletUsed}`,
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
      if (payRes.status === 401) {
        logout();
        return;
      }

      const payData = await payRes.json().catch(() => ({}));
      if (payRes.ok && gateway === 'sepehr' && payData.gateway === 'sepehr' && payData.redirectUrl) {
        window.location.href = payData.redirectUrl;
        return;
      }
      if (payRes.ok && gateway === 'card' && payData.gateway === 'card') {
        setTransfer(payData);
        window.scrollTo(0,0);
        return;
      }
      if (payRes.ok && gateway === 'sandbox' && payData.gateway === 'sandbox' && payData.authority) {
        setSandbox(payData);
        setSubmitting(false);
        window.scrollTo(0, 0);
        return;
      }
      if (!payRes.ok || !payData.paymentUrl) {
        throw new Error(payData.message || 'خطا در اتصال به درگاه پرداخت');
      }
      sessionStorage.setItem('payment:' + order.orderNumber, JSON.stringify(items));
      toast.info('در حال انتقال به درگاه پرداخت امن...');
      window.location.href = payData.paymentUrl;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'خطا در ارتباط با سرور پرداخت';
      toast.error(msg);
      setSubmitting(false);
      return;
    }
  };

  const finishSandbox = async (status: 'OK' | 'NOK') => {
    if (!sandbox || submitting) return;
    setSubmitting(true);
    try {
      const response = await fetch(`${API_BASE}/payments/sandbox`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ authority: sandbox.authority, status }),
      });
      if (response.status === 401) return logout();
      if (!response.ok) throw new Error();
      const result = await response.json();
      const params = new URLSearchParams({
        gateway: 'sandbox', status: result.ok ? 'success' : 'failed',
        orderNumber: sandbox.orderNumber, amount: String(sandbox.amount),
      });
      if (result.ok) {
        params.set('refId', result.refId);
        clearCart();
      } else {
        params.set('reason', result.reason || 'پرداخت آزمایشی ناموفق بود.');
      }
      router.replace(`/checkout/result?${params}`);
    } catch {
      toast.error('نتیجه پرداخت دریافت نشد. دوباره تلاش کنید.');
      setSubmitting(false);
    }
  };

  if (transfer) return <Transfer token={token} row={transfer} onSent={clearCart}/>;
  if (sandbox) return (
    <section className="mx-auto my-16 max-w-md rounded-3xl border border-line-light bg-white p-6 text-center shadow-sm">
      <CreditCard className="mx-auto mb-3 text-brand" size={36} />
      <h1 className="text-xl font-black text-ink-heading">درگاه پرداخت تستی</h1>
      <p className="mt-2 text-sm">نتیجه را انتخاب کنید. هیچ مبلغی از حساب شما کسر نمی‌شود.</p>
      <div className="my-6 rounded-xl bg-surface p-4">
        <p className="text-xs">سفارش {sandbox.orderNumber}</p>
        <p className="mt-2 text-lg font-bold text-ink-heading">{formatToman(sandbox.amount)} تومان</p>
      </div>
      <div className="grid grid-cols-2 gap-3 text-sm font-bold">
        <button disabled={submitting} onClick={() => finishSandbox('OK')} className="rounded-xl bg-emerald-700 py-3 text-white disabled:opacity-50">پرداخت موفق</button>
        <button disabled={submitting} onClick={() => finishSandbox('NOK')} className="rounded-xl border border-rose-200 bg-rose-50 py-3 text-rose-800 disabled:opacity-50">پرداخت ناموفق</button>
      </div>
    </section>
  );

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
          <div className={isDigikala ? 'divide-y divide-stone-100 overflow-hidden rounded-2xl border border-stone-200/90 bg-white lg:col-span-8' : 'space-y-4 lg:col-span-8'}>
            {/* 1. Address Selection */}
            <div className={isDigikala ? 'p-5' : 'rounded-2xl border border-stone-200/80 bg-white p-5'}>
              <div className="flex items-center justify-between gap-2">
                <h2 className="flex items-center gap-2.5 text-sm font-extrabold text-stone-900">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-stone-100 text-[11px] font-black text-stone-700">
                    ۱
                  </span>
                  <span>انتخاب آدرس تحویل سفارش</span>
                </h2>
                <div className="flex items-center gap-3">
                  {isAccordion && openStep !== 1 && (
                    <button
                      type="button"
                      onClick={() => setOpenStep(1)}
                      className="cursor-pointer rounded-lg border border-stone-200 px-2.5 py-1 text-[11px] font-bold text-stone-700 transition hover:bg-stone-50"
                    >
                      تغییر
                    </button>
                  )}
                  <Link href="/my-account" className="text-xs font-bold text-stone-500 transition hover:text-stone-900">
                    مدیریت آدرس‌ها
                  </Link>
                </div>
              </div>

              {isAccordion && openStep !== 1 ? (() => {
                const chosen = addresses.find((a) => a.id === (selectedAddressId || addresses[0]?.id)) || addresses[0];
                return chosen ? (
                  <p className="mt-2.5 truncate pr-8 text-xs text-stone-600">
                    <b className="text-stone-900">{chosen.title}:</b> {chosen.province}، {chosen.city} — {chosen.fullAddress}
                  </p>
                ) : (
                  <p className="mt-2.5 pr-8 text-xs text-amber-700">هنوز آدرسی انتخاب نشده است.</p>
                );
              })() : (
                <div className="mt-4">
                  <div className={isDigikala ? 'divide-y divide-stone-100 border-t border-stone-100' : 'grid grid-cols-1 gap-3 sm:grid-cols-2'}>
                    {addresses.map((addr) => {
                      const active = (selectedAddressId || addresses[0]?.id) === addr.id;
                      const cardCls = isDigikala
                        ? `flex w-full cursor-pointer items-center justify-between gap-3 py-3.5 text-right transition ${active ? 'bg-stone-50/70 px-3 -mx-3 rounded-xl' : 'hover:bg-stone-50/40'}`
                        : isSidebarBar
                          ? `cursor-pointer rounded-xl border p-4 text-right transition ${active ? 'border-stone-200 border-r-4 border-r-brand bg-pink-50/15' : 'border-stone-200 bg-white hover:border-stone-300'}`
                          : `cursor-pointer rounded-xl border p-4 text-right transition ${active ? 'border-brand/60 bg-pink-50/20' : 'border-stone-200 bg-white hover:border-stone-300'}`;
                      return (
                        <button
                          key={addr.id}
                          type="button"
                          onClick={() => {
                            setSelectedAddressId(addr.id);
                            if (isAccordion) setOpenStep(2);
                          }}
                          className={cardCls}
                        >
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-extrabold text-stone-900">{addr.title}</p>
                            <p className="mt-1 text-xs leading-6 text-stone-600">
                              {addr.province}، {addr.city} — {addr.fullAddress}
                            </p>
                            <p className="mt-1 text-[11px] text-stone-400">
                              {addr.recipientName} | <span dir="ltr">{addr.postalCode}</span>
                            </p>
                          </div>
                          {active && (
                            <span className="shrink-0 rounded-full bg-stone-900 px-2.5 py-0.5 text-[10px] font-bold text-white">
                              انتخاب شده
                            </span>
                          )}
                        </button>
                      );
                    })}

                    {!showAddressForm && (
                      <button
                        type="button"
                        onClick={() => setShowAddressForm(true)}
                        className={
                          isDigikala
                            ? 'flex w-full cursor-pointer items-center justify-center gap-1.5 py-3 text-xs font-bold text-stone-600 transition hover:text-stone-900'
                            : 'flex min-h-[104px] cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-stone-300 bg-stone-50/40 px-4 py-4 text-xs font-bold text-stone-600 transition hover:border-stone-500 hover:bg-stone-50 hover:text-stone-900'
                        }
                      >
                        <span className="text-base font-medium leading-none">+</span>
                        <span>افزودن آدرس جدید</span>
                      </button>
                    )}
                  </div>

                  {showAddressForm && (
                    <form
                      noValidate
                      onSubmit={handleSaveAddress}
                      className="mt-4 grid grid-cols-1 gap-3 rounded-xl border border-stone-200 bg-stone-50/50 p-4 sm:grid-cols-2"
                    >
                      <input
                        required
                        value={addrTitle}
                        onChange={(e) => setAddrTitle(e.target.value)}
                        placeholder="عنوان آدرس (منزل / محل کار)"
                        className="rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-xs outline-none focus:border-stone-900"
                      />
                      <input
                        required
                        value={addrRecipient}
                        onChange={(e) => setAddrRecipient(e.target.value)}
                        placeholder="نام و نام خانوادگی گیرنده"
                        className="rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-xs outline-none focus:border-stone-900"
                      />
                      <input
                        required
                        dir="ltr"
                        inputMode="tel"
                        maxLength={11}
                        value={addrPhone}
                        onChange={(e) => setAddrPhone(e.target.value)}
                        placeholder="شماره تماس گیرنده"
                        className="rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-xs outline-none focus:border-stone-900"
                      />
                      <IranLocationSelect
                        province={addrProvince}
                        city={addrCity}
                        onProvinceChange={setAddrProvince}
                        onCityChange={setAddrCity}
                        selectClassName="w-full rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-xs outline-none focus:border-stone-900"
                      />
                      <input
                        required
                        dir="ltr"
                        inputMode="numeric"
                        maxLength={10}
                        value={addrPostal}
                        onChange={(e) => setAddrPostal(normalizeDigits(e.target.value).replace(/\D/g, '').slice(0, 10))}
                        placeholder="کد پستی ۱۰ رقمی (بدون خط تیره)"
                        className="rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-xs outline-none focus:border-stone-900"
                      />
                      <textarea
                        required
                        rows={3}
                        value={addrFull}
                        onChange={(e) => setAddrFull(e.target.value)}
                        placeholder="نشانی کامل: خیابان، کوچه، پلاک، واحد"
                        className="resize-none rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-xs outline-none focus:border-stone-900 sm:col-span-2"
                      />
                      <button
                        type="submit"
                        className="rounded-xl bg-stone-900 py-3 text-xs font-bold text-white transition hover:bg-stone-800 sm:col-span-2"
                      >
                        ذخیره آدرس و استفاده برای این سفارش
                      </button>
                    </form>
                  )}
                </div>
              )}
            </div>

            {/* 2. Shipping Method */}
            <div className={isDigikala ? 'p-5' : 'rounded-2xl border border-stone-200/80 bg-white p-5'}>
              <div className="flex items-center justify-between gap-2">
                <h2 className="flex items-center gap-2.5 text-sm font-extrabold text-stone-900">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-stone-100 text-[11px] font-black text-stone-700">
                    ۲
                  </span>
                  <span>شیوه ارسال</span>
                </h2>
                {isAccordion && openStep !== 2 && (
                  <button
                    type="button"
                    onClick={() => setOpenStep(2)}
                    className="cursor-pointer rounded-lg border border-stone-200 px-2.5 py-1 text-[11px] font-bold text-stone-700 transition hover:bg-stone-50"
                  >
                    تغییر
                  </button>
                )}
              </div>

              {isAccordion && openStep !== 2 ? (
                <p className="mt-2.5 pr-8 text-xs text-stone-600">
                  {quote?.shipping[shippingMethod]?.title || 'انتخاب نشده'}
                </p>
              ) : (
                <div className="mt-4">
                  {!quote && !quoteError ? (
                    <div className="grid gap-3 sm:grid-cols-2" aria-label="در حال بارگذاری شیوه‌های ارسال">
                      <div className="h-20 animate-pulse rounded-xl border border-stone-200 bg-stone-100/80" />
                      <div className="h-20 animate-pulse rounded-xl border border-stone-200 bg-stone-100/80" />
                    </div>
                  ) : quoteError ? (
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-xs text-amber-900">
                      <span>{quoteError}</span>
                      <button
                        type="button"
                        onClick={() => setQuoteAttempt((prev) => prev + 1)}
                        className="cursor-pointer rounded-lg bg-white px-3 py-1.5 font-bold text-amber-900 shadow-2xs ring-1 ring-amber-200 transition hover:bg-amber-100"
                      >
                        تلاش مجدد
                      </button>
                    </div>
                  ) : methods.length === 0 ? (
                    <div className="rounded-xl border border-stone-200 bg-stone-50 p-4 text-xs text-stone-500">
                      در حال حاضر هیچ شیوه ارسالی فعال نیست. لطفاً با پشتیبانی تماس بگیرید.
                    </div>
                  ) : (
                    <div className={isDigikala ? 'divide-y divide-stone-100 border-t border-stone-100' : methods.length > 1 ? 'grid gap-3 sm:grid-cols-2' : 'grid'}>
                      {methods.map(id => {
                        const rule = quote!.shipping[id];
                        const fee = shippingFee(rule, quote!.subtotal - quote!.discountAmount);
                        const active = shippingMethod === id;
                        const cls = isDigikala
                          ? `flex w-full cursor-pointer items-center justify-between gap-3 py-3.5 text-right transition ${active ? 'bg-stone-50/70 px-3 -mx-3 rounded-xl' : 'hover:bg-stone-50/40'}`
                          : isSidebarBar
                            ? `cursor-pointer rounded-xl border p-4 text-right transition ${active ? 'border-stone-200 border-r-4 border-r-brand bg-pink-50/15' : 'border-stone-200 bg-white hover:border-stone-300'}`
                            : `cursor-pointer rounded-xl border p-4 text-right transition ${active ? 'border-brand/60 bg-pink-50/20' : 'border-stone-200 bg-white hover:border-stone-300'}`;
                        return (
                          <button
                            key={id}
                            type="button"
                            aria-pressed={active}
                            disabled={submitting}
                            onClick={() => {
                              setShippingMethod(id);
                              if (isAccordion) setOpenStep(3);
                            }}
                            className={cls}
                          >
                            <div>
                              <span className="block text-sm font-extrabold text-stone-900">{rule.title}</span>
                              <span className="mt-1 block text-xs font-medium text-stone-600">
                                {rule.collect ? 'پس‌کرایه (پرداخت هنگام تحویل)' : fee ? formatToman(fee) + ' تومان' : 'ارسال رایگان'}
                              </span>
                              {!rule.collect && rule.fee > 0 && rule.freeFrom !== null && rule.freeFrom > 0 && (
                                <span className="mt-0.5 block text-[11px] text-stone-400">ارسال رایگان از {formatToman(rule.freeFrom)} تومان</span>
                              )}
                              {rule.description && (
                                <span className="mt-0.5 block text-[11px] text-stone-400">{rule.description}</span>
                              )}
                            </div>
                            {active && (
                              <span className="shrink-0 rounded-full bg-stone-900 px-2.5 py-0.5 text-[10px] font-bold text-white">
                                انتخاب شده
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* 3. Payment Gateway */}
            <div className={isDigikala ? 'p-5' : 'rounded-2xl border border-stone-200/80 bg-white p-5'}>
              <div className="flex items-center justify-between gap-2">
                <h2 className="flex items-center gap-2.5 text-sm font-extrabold text-stone-900">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-stone-100 text-[11px] font-black text-stone-700">
                    ۳
                  </span>
                  <span>انتخاب روش پرداخت</span>
                </h2>
                {isAccordion && openStep !== 3 && (
                  <button
                    type="button"
                    onClick={() => setOpenStep(3)}
                    className="cursor-pointer rounded-lg border border-stone-200 px-2.5 py-1 text-[11px] font-bold text-stone-700 transition hover:bg-stone-50"
                  >
                    تغییر
                  </button>
                )}
              </div>

              {isAccordion && openStep !== 3 ? (
                <p className="mt-2.5 pr-8 text-xs text-stone-600">
                  {gateway === 'sepehr' ? sepehrTitle : gateway === 'card' ? 'کارت به کارت' : gateway === 'sandbox' ? 'درگاه تستی' : 'انتخاب نشده'}
                  {useWallet ? ' + کیف پول' : ''}
                </p>
              ) : (
                <div className="mt-4">
                  {/* Optional Wallet Balance Payment Toggle */}
                  {walletAvailable > 0 && gateway !== 'sandbox' && (
                    <label className={`mb-4 flex cursor-pointer flex-wrap items-center justify-between gap-3 rounded-xl border p-3.5 transition ${
                      useWallet
                        ? 'border-emerald-400 bg-emerald-50/75'
                        : 'border-stone-200 bg-stone-50/60 hover:border-stone-300'
                    }`}>
                      <div className="flex items-center gap-2.5">
                        <input
                          type="checkbox"
                          checked={useWallet}
                          onChange={(e) => setUseWallet(e.target.checked)}
                          className="h-4 w-4 shrink-0 cursor-pointer accent-emerald-600"
                        />
                        <Wallet className={`h-4 w-4 shrink-0 ${useWallet ? 'text-emerald-600' : 'text-stone-500'}`} />
                        <span className="text-xs font-extrabold text-stone-900">
                          استفاده از موجودی کیف پول چارقد
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="rounded-md bg-white/90 px-2 py-0.5 text-[11px] font-bold text-stone-700 ring-1 ring-stone-200">
                          موجودی: {formatToman(walletAvailable)} تومان
                        </span>
                        {useWallet && (
                          <span className="rounded-md bg-emerald-600 px-2 py-0.5 text-[11px] font-bold text-white">
                            -{formatToman(walletDeduction)} تومان
                          </span>
                        )}
                      </div>
                    </label>
                  )}

                  {(() => {
                    const availableGateways = [
                      ...(sepehrEnabled ? [{ id: 'sepehr', label: sepehrTitle, sub: sepehrDesc }] : []),
                      ...(cardEnabled ? [{ id: 'card', label: 'کارت به کارت', sub: 'واریز و ثبت کد پیگیری برای تأیید فروشگاه' }] : []),
                      ...(showSandbox ? [{ id: 'sandbox', label: 'درگاه پرداخت تستی', sub: 'موفق یا ناموفق، بدون کسر وجه' }] : []),
                    ];

                    if (!optionsLoaded) {
                      return (
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <div className="h-16 animate-pulse rounded-xl bg-stone-100" />
                          <div className="h-16 animate-pulse rounded-xl bg-stone-100" />
                        </div>
                      );
                    }

                    if (availableGateways.length === 0) {
                      return (
                        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs font-bold text-amber-800">
                          در حال حاضر هیچ درگاه پرداختی فعال نیست. لطفاً از پنل مدیریت → درگاه‌های پرداخت یک روش پرداخت را فعال کنید.
                        </div>
                      );
                    }

                    return (
                      <div className={isDigikala ? 'divide-y divide-stone-100 border-t border-stone-100' : 'grid grid-cols-1 gap-3 sm:grid-cols-2'}>
                        {availableGateways.map((gw) => {
                          const active = gateway === gw.id;
                          const cls = isDigikala
                            ? `flex w-full cursor-pointer items-center justify-between gap-3 py-3.5 text-right transition ${active ? 'bg-stone-50/70 px-3 -mx-3 rounded-xl' : 'hover:bg-stone-50/40'}`
                            : isSidebarBar
                              ? `cursor-pointer rounded-xl border p-3.5 text-right transition ${active ? 'border-stone-200 border-r-4 border-r-brand bg-pink-50/15' : 'border-stone-200 bg-white hover:border-stone-300'}`
                              : `cursor-pointer rounded-xl border p-3.5 text-right transition ${active ? 'border-brand/60 bg-pink-50/20' : 'border-stone-200 bg-white hover:border-stone-300'}`;
                          return (
                            <button
                              key={gw.id}
                              type="button"
                              disabled={submitting}
                              aria-pressed={active}
                              onClick={() => {
                                if (gw.id === 'sandbox') setUseWallet(false);
                                setGateway(gw.id as typeof gateway);
                              }}
                              className={cls}
                            >
                              <div>
                                <p className="text-xs font-extrabold text-stone-900">{gw.label}</p>
                                <p className="mt-0.5 text-[11px] text-stone-500">{gw.sub}</p>
                              </div>
                              {active && (
                                <span className="shrink-0 rounded-full bg-stone-900 px-2.5 py-0.5 text-[10px] font-bold text-white">
                                  انتخاب شده
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    );
                  })()}

                  <div className="mt-5">
                    <label className="mb-1.5 block text-xs font-bold text-stone-700">
                      توضیحات سفارش (اختیاری)
                    </label>
                    <textarea
                      rows={2}
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder="اگر نکته‌ای درباره زمان تحویل یا بسته‌بندی دارید بنویسید..."
                      className="w-full resize-none rounded-xl border border-stone-200 bg-stone-50/50 p-3 text-xs transition placeholder:text-stone-400 focus:border-stone-900 focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Summary Sidebar */}
          <div className="lg:col-span-4">
            <div className="sticky top-28 space-y-4 rounded-3xl border border-stone-200/90 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-black text-ink-heading">خلاصه نهایی سفارش</h2>
                <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-[11px] font-bold text-stone-600">
                  {items.reduce((sum, i) => sum + i.quantity, 0).toLocaleString('fa-IR')} کالا
                </span>
              </div>

              <div className="max-h-60 space-y-2.5 overflow-y-auto pr-0.5">
                {items.map((item) => (
                  <div key={item.key} className="flex items-center gap-3 rounded-2xl border border-stone-100 bg-stone-50/60 p-2">
                    <div className="relative h-14 w-12 shrink-0 overflow-hidden rounded-xl bg-white ring-1 ring-stone-200/60">
                      <img
                        src={item.imageUrl || '/images/products/laya-2.webp'}
                        alt={item.title}
                        className="h-full w-full object-cover object-top"
                      />
                      <span className="absolute -left-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-stone-900 px-1 text-[10px] font-bold text-white">
                        {item.quantity.toLocaleString('fa-IR')}
                      </span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-1 text-xs font-bold text-stone-800">{item.title}</p>
                      {item.variantLabel && (
                        <p className="mt-0.5 line-clamp-1 text-[10px] text-stone-500">{item.variantLabel}</p>
                      )}
                      <p className="mt-1 text-xs font-extrabold text-stone-900 tabular-nums">
                        {formatToman(item.unitPrice * item.quantity)}{' '}
                        <span className="text-[10px] font-normal text-stone-500">تومان</span>
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              <div className={`rounded-2xl border p-3 transition ${
                appliedCoupon
                  ? 'border-emerald-200 bg-emerald-50/60'
                  : 'border-dashed border-stone-200 bg-stone-50/60'
              }`}>
                <h3 className="mb-2 flex items-center gap-1.5 text-xs font-bold text-stone-800">
                  <Tag className="h-4 w-4 text-brand" />
                  کد تخفیف
                </h3>
                {appliedCoupon && (
                  <div className="mb-2 flex items-center justify-between gap-2 rounded-xl border border-emerald-100 bg-white/90 px-3 py-2">
                    <span className="min-w-0 truncate text-[11px] font-semibold text-emerald-700">
                      {appliedCoupon.code}{amounts ? ` · ${formatToman(amounts.discountAmount)} تومان تخفیف` : ''}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setAppliedCoupon(null);
                        setCouponCode('');
                        setCouponFeedback(null);
                      }}
                      aria-label="حذف کد تخفیف"
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-bold text-ink-muted transition hover:bg-stone-50 hover:text-rose-600"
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
                      className="min-w-0 flex-1 rounded-xl border border-stone-200 bg-white px-3 py-2 text-left text-xs font-semibold tracking-wide outline-none transition placeholder:text-right placeholder:font-normal placeholder:tracking-normal focus:border-brand focus:ring-2 focus:ring-brand/10"
                    />
                    <button
                      type="submit"
                      disabled={couponSubmitting || !couponCode.trim()}
                      className="min-w-20 cursor-pointer rounded-xl bg-brand/10 px-3 py-2 text-xs font-bold text-brand transition hover:bg-brand hover:text-white disabled:cursor-not-allowed disabled:bg-stone-200 disabled:text-stone-400"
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

              {amounts ? (
                <div className="space-y-2.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-stone-500">جمع کالاها</span>
                    <span className="font-bold text-stone-800 tabular-nums">{formatToman(amounts.subtotal)} تومان</span>
                  </div>
                  {amounts.discountAmount > 0 && appliedCoupon && (
                    <div className="flex items-center justify-between text-emerald-700">
                      <span>کد تخفیف ({appliedCoupon.code})</span>
                      <span className="font-bold tabular-nums">-{formatToman(amounts.discountAmount)} تومان</span>
                    </div>
                  )}
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-stone-500">
                      <Truck className="h-3.5 w-3.5 text-stone-400" />
                      <span>هزینه ارسال</span>
                    </span>
                    <span
                      className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${
                        amounts.collect
                          ? 'bg-amber-50 text-amber-700'
                          : amounts.shippingCost === 0
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'text-stone-800 tabular-nums'
                      }`}
                    >
                      {amounts.collect ? 'پس‌کرایه' : amounts.shippingCost === 0 ? 'ارسال رایگان' : `${formatToman(amounts.shippingCost)} تومان`}
                    </span>
                  </div>
                  {walletDeduction > 0 && (
                    <div className="flex items-center justify-between text-emerald-700">
                      <span>کسر از کیف پول</span>
                      <span className="font-bold tabular-nums">-{formatToman(walletDeduction)} تومان</span>
                    </div>
                  )}
                  <div className="mt-2 flex items-center justify-between rounded-2xl border border-pink-100 bg-pink-50/40 px-4 py-3.5">
                    <span className="text-xs font-extrabold text-stone-700">مبلغ قابل پرداخت</span>
                    <span className="text-xl font-black text-brand tabular-nums">
                      {formatToman(amounts.payableAmount)}{' '}
                      <span className="text-xs font-bold text-stone-600">تومان</span>
                    </span>
                  </div>
                </div>
              ) : quoteError ? (
                <div className="space-y-2 rounded-2xl border border-rose-100 bg-rose-50/60 p-3 text-xs text-rose-700" role="alert">
                  <p>{quoteError}</p>
                  <button type="button" className="font-bold text-brand hover:underline" onClick={() => setQuoteAttempt(attempt => attempt + 1)}>
                    محاسبهٔ دوباره
                  </button>
                </div>
              ) : (
                <p className="rounded-2xl bg-stone-50 p-3 text-center text-xs text-stone-500" role="status">
                  در حال محاسبهٔ مبلغ سفارش و کرایه…
                </p>
              )}

              <button
                type="button"
                disabled={submitting || couponSubmitting || !amounts}
                onClick={handlePlaceOrder}
                className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-brand py-3.5 text-sm font-extrabold text-white shadow-md shadow-pink-500/20 transition hover:bg-brand-hover active:scale-[0.99] disabled:opacity-60"
              >
                <ShieldCheck className="h-5 w-5" />
                <span>{submitting ? 'در حال ثبت و اتصال...' : gateway === 'card' ? 'ثبت سفارش و نمایش شماره کارت' : gateway === 'sandbox' ? 'ورود به درگاه تستی' : 'پرداخت و ثبت نهایی سفارش'}</span>
              </button>

              <div className="grid grid-cols-3 gap-2 pt-1 text-center text-[10px] font-bold text-stone-500">
                <div className="flex flex-col items-center gap-1 rounded-xl bg-stone-50/80 py-2">
                  <ShieldCheck className="h-4 w-4 text-emerald-600" />
                  <span>پرداخت امن</span>
                </div>
                <div className="flex flex-col items-center gap-1 rounded-xl bg-stone-50/80 py-2">
                  <RefreshCcw className="h-4 w-4 text-brand" />
                  <span>۷ روز تعویض</span>
                </div>
                <div className="flex flex-col items-center gap-1 rounded-xl bg-stone-50/80 py-2">
                  <Truck className="h-4 w-4 text-stone-600" />
                  <span>ارسال سریع</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
