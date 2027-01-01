'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import {
  AlertTriangle,
  Award,
  Check,
  Clock,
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
import { useSiteConfig } from '@/context/SiteConfigContext';
import { Transfer, type Receipt } from '@/components/CardTransfer';
import { IranLocationSelect } from '@/components/shared/IranLocationSelect';
import { isValidIranPostalCode, normalizeDigits } from '@/data/iran-locations';
import { useAuth, type UserAddress } from '@/context/AuthContext';
import { CustomerLogin } from '@/components/account/CustomerLogin';
import {
  checkoutAmounts,
  defaultShippingMethodId,
  isShippingRuleAvailable,
  orderedShippingIds,
  shippingFee,
  shippingSettings,
  type ShippingId,
  type ShippingSettings,
} from '@charghad/shared';
import { clientApiUrl as API_BASE } from '@/lib/client-api-url';
import { formatToman } from '@/lib/catalog';

type CheckoutQuoteItem = {
  productId: string;
  variantId?: string | null;
  slug: string;
  title: string;
  variantLabel?: string | null;
  imageUrl?: string | null;
  unitPrice: number;
  availableStock?: number;
  quantity: number;
  lineTotal: number;
};

type CheckoutQuote = {
  items?: CheckoutQuoteItem[];
  subtotal: number;
  discountAmount: number;
  shipping: ShippingSettings;
  walletBalance: number;
};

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
              className="absolute left-3 top-3 z-20 flex h-10 w-10 items-center justify-center rounded-full border border-stone-200/90 bg-white/95 text-stone-600 shadow-md backdrop-blur transition hover:bg-stone-100 hover:text-stone-900"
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

const CHECKOUT_ADDR_CACHE_KEY = 'charghad_checkout_addresses_v1';

function readCachedAddresses(): UserAddress[] | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(CHECKOUT_ADDR_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as UserAddress[]) : null;
  } catch {
    return null;
  }
}

function writeCachedAddresses(list: UserAddress[]) {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(CHECKOUT_ADDR_CACHE_KEY, JSON.stringify(list));
  } catch {
    // ignore storage errors
  }
}

function CheckoutAccount({ token }: { token: string }) {
  const { logout } = useAuth();
  const [addresses, setAddresses] = useState<UserAddress[] | null>(() => readCachedAddresses());
  const [loadError, setLoadError] = useState(false);
  const [attempt, setAttempt] = useState(0);

  const handleSetAddresses = (next: UserAddress[]) => {
    setAddresses(next);
    writeCachedAddresses(next);
  };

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
        if (!controller.signal.aborted) {
          setAddresses(result);
          writeCachedAddresses(result);
        }
      } catch {
        if (!controller.signal.aborted && !readCachedAddresses()) {
          setLoadError(true);
        }
      }
    }
    void loadAddresses();
    return () => controller.abort();
  }, [attempt, logout, token]);

  if (loadError) {
    return (
      <div className="store-container py-16 text-center">
        <div className="mx-auto max-w-md space-y-3 rounded-3xl border border-stone-200 bg-white p-8 shadow-2xs">
          <p className="text-sm font-bold text-stone-800" role="alert">بارگذاری اطلاعات تسویه انجام نشد.</p>
          <button
            type="button"
            className="cursor-pointer rounded-xl bg-brand px-5 py-2.5 text-xs font-bold text-white transition hover:bg-brand-hover"
            onClick={() => { setLoadError(false); setAttempt(attempt + 1); }}
          >
            تلاش دوباره
          </button>
        </div>
      </div>
    );
  }
  if (!addresses) {
    return (
      <div className="store-container py-8 lg:py-10" role="status" aria-label="در حال بارگذاری تسویه‌حساب">
        <div className="mb-6 h-7 w-48 animate-pulse rounded-xl bg-stone-200/80" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-8">
            <div className="rounded-3xl border border-stone-200/80 bg-white p-6">
              <div className="mb-4 h-5 w-36 animate-pulse rounded-lg bg-stone-200/80" />
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="h-28 animate-pulse rounded-2xl bg-stone-100" />
                <div className="h-28 animate-pulse rounded-2xl bg-stone-100" />
              </div>
            </div>
            <div className="rounded-3xl border border-stone-200/80 bg-white p-6">
              <div className="mb-4 h-5 w-28 animate-pulse rounded-lg bg-stone-200/80" />
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="h-20 animate-pulse rounded-2xl bg-stone-100" />
                <div className="h-20 animate-pulse rounded-2xl bg-stone-100" />
              </div>
            </div>
            <div className="rounded-3xl border border-stone-200/80 bg-white p-6">
              <div className="mb-4 h-5 w-32 animate-pulse rounded-lg bg-stone-200/80" />
              <div className="h-16 animate-pulse rounded-2xl bg-stone-100" />
            </div>
          </div>
          <div className="lg:col-span-4">
            <div className="space-y-4 rounded-3xl border border-stone-200/80 bg-white p-6">
              <div className="h-5 w-32 animate-pulse rounded-lg bg-stone-200/80" />
              <div className="h-16 animate-pulse rounded-2xl bg-stone-100" />
              <div className="h-16 animate-pulse rounded-2xl bg-stone-100" />
              <div className="h-10 animate-pulse rounded-xl bg-stone-100" />
              <div className="h-12 animate-pulse rounded-2xl bg-pink-100/80" />
            </div>
          </div>
        </div>
      </div>
    );
  }
  return <CheckoutDetails token={token} addresses={addresses} setAddresses={handleSetAddresses} />;
}

function CheckoutDetails({ token, addresses, setAddresses }: {
  token: string;
  addresses: UserAddress[];
  setAddresses: (addresses: UserAddress[]) => void;
}) {
  const router = useRouter();
  const { items, subtotal, removeOrderedItems, appliedCoupon, setAppliedCoupon } = useCart();
  const { ux } = useSiteConfig();
  const { user, addAddress, refreshProfile, logout } = useAuth();

  const [couponCode, setCouponCode] = useState('');
  const [couponFeedback, setCouponFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [couponSubmitting, setCouponSubmitting] = useState(false);
  const [selectedAddressId, setSelectedAddressId] = useState<string>(
    () => addresses.find((a) => a.isDefault)?.id || addresses[0]?.id || '',
  );
  const [selectedShipping, setShippingMethod] = useState<ShippingId | ''>('');
  const submittingRef = useRef(false);
  const [pendingOrder, setPendingOrder] = useState<{ id: string; orderNumber: string; totalAmount: number; walletUsed: number } | null>(null);
  const [transferOrderedSnapshot, setTransferOrderedSnapshot] = useState<Array<{ productId: string; variantId?: string; quantity: number }>>([]);
  const [recoverableOrder, setRecoverableOrder] = useState<{ id: string; orderNumber: string; totalAmount: number } | null>(null);
  const idempRef = useRef<{ sig: string; key: string } | null>(null);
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
  const [completedRedirect, setCompletedRedirect] = useState(false);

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
      .catch(() => {
        setShowSandbox(false);
        toast.error('خطا در دریافت وضعیت درگاه‌های پرداخت.');
      })
      .finally(() => setOptionsLoaded(true));
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const p = new URLSearchParams(window.location.search);
    if (p.get('payment') === 'failed') {
      const r = p.get('reason');
      toast.error(
        r === 'cancelled'
          ? 'پرداخت لغو شد. می‌توانید مجدداً تلاش کنید.'
          : 'پرداخت انجام نشد یا تأیید نشد. لطفاً دوباره بررسی کنید.',
      );
    }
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
  const [addrTouched, setAddrTouched] = useState<Record<string, boolean>>({});
  const markAddrTouched = (field: string) =>
    setAddrTouched((prev) => (prev[field] ? prev : { ...prev, [field]: true }));

  const cleanPhonePreview = normalizeDigits(addrPhone.trim()).replace(/\D/g, '');
  const cleanPostalPreview = normalizeDigits(addrPostal.trim()).replace(/\D/g, '');
  const fullTrimmed = addrFull.trim();
  const fullWords = fullTrimmed ? fullTrimmed.split(/\s+/).filter(Boolean).length : 0;

  const addrErrors = {
    title: addrTitle.trim().length < 2 ? 'عنوان آدرس را کامل وارد کنید (مثلاً منزل یا محل کار).' : '',
    recipient: addrRecipient.trim().length < 3 ? 'نام و نام خانوادگی گیرنده را کامل وارد کنید.' : '',
    phone: !/^09\d{9}$/.test(cleanPhonePreview) ? 'شماره تماس باید ۱۱ رقم باشد و با 09 شروع شود.' : '',
    postal:
      cleanPostalPreview &&
      !(ux.strictPostalCodeValidation
        ? isValidIranPostalCode(cleanPostalPreview)
        : /^\d{10}$/.test(cleanPostalPreview))
        ? 'کد پستی ۱۰ رقمی واردشده معتبر نیست.'
        : '',
    full:
      fullTrimmed.length < 15 || fullWords < 3
        ? 'لطفاً نشانی کامل را دقیق وارد کنید (حداقل ۱۵ کاراکتر شامل خیابان، کوچه و پلاک).'
        : '',
  };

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
          body: JSON.stringify({
            code: appliedCoupon.code,
            subtotal,
            items: items.map(({ productId, slug, variantId, quantity }) => ({ productId, slug, variantId, quantity })),
          }),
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
        setAppliedCoupon({ ...result, subtotal });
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
  }, [subtotal, appliedCoupon, items, setAppliedCoupon]);

  const checkoutPayload = {
    items: items.map(({ productId, slug, variantId, variantLabel, quantity }) => ({
      productId, slug, variantId, variantLabel, quantity,
    })),
    couponCode: appliedCoupon?.code,
  };
  const checkoutCart = items.length ? JSON.stringify(checkoutPayload) : '';
  const quoteKey = quoteAttempt + ':' + checkoutCart;

  // Invalidate pending order & idempotency key whenever buyer modifies cart, address, shipping, wallet, gateway, or note.
  useEffect(() => {
    if (transfer || sandbox || completedRedirect) return;
    setPendingOrder(null);
    idempRef.current = null;
  }, [checkoutCart, selectedAddressId, selectedShipping, useWallet, gateway, note, transfer, sandbox, completedRedirect]);

  // Recover any active unpaid order on reload if cart is already cleared or browser reloaded mid-flow.
  useEffect(() => {
    if (!token || pendingOrder || transfer || sandbox || completedRedirect) return;
    let active = true;
    fetch(`${API_BASE}/orders/pending-latest`, {
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
      cache: 'no-store',
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { order?: { id: string; orderNumber: string; totalAmount: number } | null } | null) => {
        if (active && data?.order?.id) {
          setRecoverableOrder({
            id: String(data.order.id),
            orderNumber: String(data.order.orderNumber),
            totalAmount: Number(data.order.totalAmount) || 0,
          });
        }
      })
      .catch(() => {});
    return () => { active = false; };
  }, [token, pendingOrder, transfer, sandbox, completedRedirect]);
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

  const normalizedShipping = quote ? shippingSettings(quote.shipping) : undefined;
  const activeAddress = addresses.find((a) => a.id === selectedAddressId) || addresses[0];
  const customerLocation = activeAddress
    ? { province: activeAddress.province, city: activeAddress.city }
    : undefined;
  const netBeforeShipping = quote ? Math.max(0, quote.subtotal - quote.discountAmount) : 0;

  // Ordered enabled methods filtered by location restrictions (city/province); amount-restricted ones stay visible with reason
  const displayMethods = normalizedShipping
    ? orderedShippingIds(normalizedShipping).filter((id) => {
        const rule = normalizedShipping[id];
        if (!rule?.enabled) return false;
        const check = isShippingRuleAvailable(rule, netBeforeShipping, customerLocation);
        return check.available || !check.locationRestricted;
      })
    : [];
  const availableMethods = normalizedShipping
    ? displayMethods.filter((id) =>
        isShippingRuleAvailable(normalizedShipping[id], netBeforeShipping, customerLocation).available,
      )
    : [];
  const shippingMethod = selectedShipping && availableMethods.includes(selectedShipping)
    ? selectedShipping
    : normalizedShipping
      ? defaultShippingMethodId(normalizedShipping, availableMethods)
      : undefined;
  const walletAvailable = quote?.walletBalance ?? 0;
  const applyWallet = useWallet && gateway !== 'sandbox';
  const amounts =
    quote && normalizedShipping && shippingMethod
      ? checkoutAmounts(
          quote.subtotal,
          quote.discountAmount,
          normalizedShipping[shippingMethod],
          applyWallet ? walletAvailable : 0,
          customerLocation,
        )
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
        body: JSON.stringify({
          code: couponCode.trim(),
          subtotal,
          items: items.map(({ productId, slug, variantId, quantity }) => ({ productId, slug, variantId, quantity })),
        }),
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
    setAddrTouched({ title: true, recipient: true, phone: true, postal: true, full: true });
    const cleanPhone = normalizeDigits(addrPhone.trim()).replace(/\D/g, '');
    const cleanPostal = normalizeDigits(addrPostal.trim()).replace(/\D/g, '');
    if (addrErrors.title) {
      toast.error(addrErrors.title);
      return;
    }
    if (addrErrors.recipient) {
      toast.error(addrErrors.recipient);
      return;
    }
    if (addrErrors.phone) {
      toast.error(addrErrors.phone);
      return;
    }
    if (!addrProvince.trim() || !addrCity.trim()) {
      toast.error('لطفاً استان و شهر را انتخاب کنید.');
      return;
    }
    if (addrErrors.full) {
      toast.error(addrErrors.full);
      return;
    }
    if (addrErrors.postal) {
      toast.error(addrErrors.postal);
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
    if (!amounts || submitting || submittingRef.current || couponSubmitting) return;
    const chosenAddress = addresses.find((a) => a.id === selectedAddressId) || addresses[0];
    if (!chosenAddress) {
      toast.error('لطفاً ابتدا یک آدرس در حساب کاربری ثبت کنید');
      return;
    }
    if (items.length === 0) {
      toast.error('سبد خرید شما خالی است');
      return;
    }
    if (amounts.payableAmount > 0 && !gateway) {
      toast.error('در حال حاضر هیچ درگاه پرداخت فعالی انتخاب نشده است. لطفاً روش پرداخت را بررسی کنید.');
      return;
    }
    submittingRef.current = true;
    setSubmitting(true);

    try {
      let order = pendingOrder;
      let payableAmount = order ? order.totalAmount : amounts.payableAmount;
      let walletUsed = order ? order.walletUsed : walletDeduction;

      // Reuse existing order if direct-checkout already succeeded and only payment request failed.
      if (!order) {
        const intentSig = JSON.stringify({
          items: checkoutPayload.items,
          couponCode: checkoutPayload.couponCode || null,
          addressId: chosenAddress.id,
          shippingMethod,
          useWallet: applyWallet,
          payableAmount: amounts.payableAmount,
        });
        if (!idempRef.current || idempRef.current.sig !== intentSig) {
          const randKey =
            typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
              ? crypto.randomUUID()
              : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
          idempRef.current = { sig: intentSig, key: randKey };
        }

        const orderRes = await fetch(`${API_BASE}/orders/direct-checkout`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
            'Idempotency-Key': idempRef.current.key,
          },
          body: JSON.stringify({
            ...checkoutPayload,
            addressSnapshot: chosenAddress,
            shippingMethod,
            useWallet: applyWallet,
            paymentGateway: gateway || 'sepehr',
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
          if (orderRes.status === 409) {
            idempRef.current = null;
            setQuoteAttempt((attempt) => attempt + 1);
          }
          throw new Error(err.message || 'خطا در ثبت سفارش');
        }

        const created = await orderRes.json();
        order = {
          id: created.order.id,
          orderNumber: created.order.orderNumber,
          totalAmount: created.payableAmount,
          walletUsed: created.walletUsed,
        };
        payableAmount = created.payableAmount;
        walletUsed = created.walletUsed;
        setPendingOrder(order);
      }

      // If 100% paid via Wallet Balance
      if (payableAmount === 0) {
        setCompletedRedirect(true);
        setPendingOrder(null);
        idempRef.current = null;
        removeOrderedItems(
          items.map(({ productId, variantId, quantity }) => ({ productId, variantId, quantity })),
        );
        void refreshProfile();
        toast.success(`سفارش ${order.orderNumber} به‌صورت کامل با کیف پول پرداخت شد!`);
        router.replace(`/checkout/result?order=${encodeURIComponent(order.orderNumber)}`);
        return;
      }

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
      const isSafePaymentRedirect = (url: unknown): url is string => {
        if (typeof url !== 'string' || !url.trim()) return false;
        const s = url.trim();
        return /^(\/(?!\/|\\)|https:\/\/|http:\/\/)/i.test(s) && !/[\\\r\n]/.test(s);
      };
      if (payRes.ok && gateway === 'sepehr' && payData.gateway === 'sepehr' && isSafePaymentRedirect(payData.redirectUrl)) {
        try {
          sessionStorage.setItem('payment:' + order.orderNumber, JSON.stringify(items));
        } catch {
          // ignore storage quota errors
        }
        window.location.href = payData.redirectUrl;
        return;
      }
      if (payRes.ok && gateway === 'card' && payData.gateway === 'card') {
        setTransferOrderedSnapshot(
          items.map(({ productId, variantId, quantity }) => ({ productId, variantId, quantity })),
        );
        setPendingOrder(null);
        idempRef.current = null;
        setTransfer(payData);
        window.scrollTo(0, 0);
        return;
      }
      if (payRes.ok && gateway === 'sandbox' && payData.gateway === 'sandbox' && payData.authority) {
        try {
          sessionStorage.setItem('payment:' + order.orderNumber, JSON.stringify(items));
        } catch {
          // ignore storage quota errors
        }
        setSandbox(payData);
        submittingRef.current = false;
        setSubmitting(false);
        window.scrollTo(0, 0);
        return;
      }
      if (!payRes.ok || !isSafePaymentRedirect(payData.paymentUrl)) {
        throw new Error(payData.message || 'خطا در اتصال به درگاه پرداخت. سفارش شما ثبت شده است؛ دوباره روی پرداخت کلیک کنید.');
      }
      try {
        sessionStorage.setItem('payment:' + order.orderNumber, JSON.stringify(items));
      } catch {
        // ignore storage quota errors
      }
      toast.info('در حال انتقال به درگاه پرداخت امن...');
      window.location.href = payData.paymentUrl;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'خطا در ارتباط با سرور پرداخت';
      toast.error(msg);
      submittingRef.current = false;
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
      const params = new URLSearchParams({ order: sandbox.orderNumber });
      if (result.ok) {
        setCompletedRedirect(true);
        setPendingOrder(null);
        idempRef.current = null;
      } else {
        params.set('reason', 'verify_failed');
      }
      router.replace(`/checkout/result?${params}`);
    } catch {
      toast.error('نتیجه پرداخت دریافت نشد. دوباره تلاش کنید.');
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  if (completedRedirect) return (
    <div className="flex min-h-[65vh] items-center justify-center px-4 py-16">
      <div className="w-full max-w-md rounded-3xl border border-emerald-100 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-emerald-100 border-t-emerald-600" />
        <p className="text-base font-black text-ink-heading">پرداخت با موفقیت انجام شد!</p>
        <p className="mt-2 text-xs text-ink-muted">در حال انتقال به صفحه رسید سفارش...</p>
      </div>
    </div>
  );
  if (transfer) return <Transfer token={token} row={transfer} onSent={() => removeOrderedItems(transferOrderedSnapshot)}/>;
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
    <div className="store-container py-5 sm:py-8">
      {recoverableOrder && !pendingOrder && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50/90 px-4 py-3 text-xs text-amber-900">
          <span>
            شما یک سفارش در انتظار پرداخت به شماره <bdi dir="ltr" className="font-mono font-bold">{recoverableOrder.orderNumber}</bdi> دارید (مبلغ {formatToman(recoverableOrder.totalAmount)} تومان).
          </span>
          <Link href="/my-account?tab=orders" className="rounded-xl bg-amber-900 px-3 py-1.5 font-bold text-white hover:bg-amber-800">
            مشاهده و ادامه پرداخت
          </Link>
        </div>
      )}
      {/* 3-Step Stepper */}
      <div className="mb-6 flex items-center justify-center gap-1.5 text-[11px] font-bold sm:mb-8 sm:gap-5 sm:text-sm">
        <Link href="/cart" className="flex shrink-0 items-center gap-1.5 whitespace-nowrap text-emerald-600 sm:gap-2">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-[11px] text-white sm:h-7 sm:w-7 sm:text-xs">✓</span>
          <span>سبد خرید</span>
        </Link>
        <span className="h-px w-4 shrink-0 bg-brand sm:w-14" />
        <div className="flex shrink-0 items-center gap-1.5 whitespace-nowrap text-brand sm:gap-2">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand text-[11px] text-white sm:h-7 sm:w-7 sm:text-xs">۲</span>
          <span>تسویه حساب</span>
        </div>
        <span className="h-px w-4 shrink-0 bg-line sm:w-14" />
        <div className="flex shrink-0 items-center gap-1.5 whitespace-nowrap text-ink-muted sm:gap-2">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-surface text-[11px] text-ink-muted sm:h-7 sm:w-7 sm:text-xs">۳</span>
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
        <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-12">
          <div className="space-y-4 sm:space-y-6 lg:col-span-8">
            {/* 1. Address Selection */}
            <div className="rounded-2xl border border-line-light bg-white p-4 sm:p-5">
              <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2 sm:mb-4">
                <h2 className="flex items-center gap-1.5 text-sm font-extrabold text-ink-heading sm:gap-2 sm:text-base">
                  <MapPin className="h-4 w-4 shrink-0 text-brand sm:h-5 sm:w-5" />
                  <span>۱. انتخاب آدرس تحویل سفارش</span>
                </h2>
                <Link href="/my-account" className="shrink-0 whitespace-nowrap text-xs font-bold text-brand hover:underline">
                  مدیریت آدرس‌ها
                </Link>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-3">
                {addresses.map((addr) => {
                  const active = (selectedAddressId || addresses[0]?.id) === addr.id;
                  const metaDetail = addr.postalCode?.trim() || addr.recipientPhone?.trim();
                  return (
                    <button
                      key={addr.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setSelectedAddressId(addr.id)}
                      className={`relative cursor-pointer rounded-xl border p-3.5 text-right transition sm:p-4 ${
                        active
                          ? 'border-2 border-brand bg-pink-50/30'
                          : 'border-line-light bg-surface hover:border-brand/40'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-extrabold text-ink-heading">{addr.title}</p>
                        <span
                          aria-hidden="true"
                          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition ${
                            active
                              ? 'border-brand bg-brand text-white'
                              : 'border-stone-300 bg-white'
                          }`}
                        >
                          {active && <Check className="h-3 w-3" strokeWidth={3} />}
                        </span>
                      </div>
                      <p className="mt-1 text-xs leading-6 text-ink-body">
                        {addr.province}، {addr.city} — {addr.fullAddress}
                      </p>
                      <p className="mt-1.5 text-[11px] text-ink-muted">
                        <span>{addr.recipientName}</span>
                        {metaDetail && (
                          <>
                            <span className="mx-1.5 text-stone-300">|</span>
                            <span dir="ltr" className="inline-block tabular-nums">{metaDetail}</span>
                          </>
                        )}
                      </p>
                    </button>
                  );
                })}
                {!showAddressForm && (
                  <button
                    type="button"
                    onClick={() => setShowAddressForm(true)}
                    className="flex min-h-[56px] cursor-pointer items-center justify-center rounded-xl border border-dashed border-brand/50 px-4 py-3 text-xs font-bold text-brand transition hover:bg-pink-50 sm:min-h-[104px]"
                  >
                    + افزودن آدرس جدید
                  </button>
                )}
              </div>

              {showAddressForm && (
                <form
                  noValidate
                  onSubmit={handleSaveAddress}
                  className="mt-4 grid grid-cols-1 items-start gap-3.5 rounded-xl border border-line-light bg-surface/40 p-4 sm:grid-cols-2"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <label htmlFor="checkout-addr-title" className="text-xs font-bold text-ink-heading">
                        عنوان آدرس <span className="font-normal text-ink-muted">(کوتاه)</span>
                      </label>
                      <div className="flex items-center gap-1">
                        {['منزل', 'محل کار', 'سایر'].map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => setAddrTitle(preset)}
                            className={`cursor-pointer rounded-full px-2 py-0.5 text-[10px] font-bold transition ${
                              addrTitle.trim() === preset
                                ? 'bg-brand text-white'
                                : 'bg-white text-stone-600 ring-1 ring-stone-200 hover:ring-brand/40'
                            }`}
                          >
                            {preset}
                          </button>
                        ))}
                      </div>
                    </div>
                    <input
                      id="checkout-addr-title"
                      required
                      maxLength={60}
                      value={addrTitle}
                      onChange={(e) => setAddrTitle(e.target.value)}
                      onBlur={() => markAddrTouched('title')}
                      placeholder="مثلاً: منزل یا محل کار"
                      className={`h-10 w-full rounded-xl border bg-white px-3 text-xs font-medium text-stone-900 outline-none placeholder:font-normal placeholder:text-stone-400 focus:border-brand ${
                        addrTouched.title && addrErrors.title ? 'border-rose-400' : 'border-line-light'
                      }`}
                    />
                    {(/خیابان|کوچه|پلاک|بلوار|میدان|واحد|طبقه|فاز/.test(addrTitle) ||
                      addrTitle.trim().split(/\s+/).filter(Boolean).length >= 4) && (
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[10px] font-bold text-amber-900">
                        <span>به نظر می‌رسد نشانی کامل را اینجا نوشته‌اید.</span>
                        <button
                          type="button"
                          onClick={() => {
                            const moved = addrTitle.trim();
                            setAddrFull((prev) => (prev.trim() ? `${prev.trim()} ${moved}` : moved));
                            setAddrTitle('منزل');
                            markAddrTouched('full');
                          }}
                          className="cursor-pointer whitespace-nowrap rounded-md bg-amber-600 px-2 py-0.5 text-white hover:bg-amber-700"
                        >
                          انتقال به نشانی کامل
                        </button>
                      </div>
                    )}
                    {addrTouched.title && addrErrors.title && (
                      <p className="text-[10px] font-bold text-rose-600">{addrErrors.title}</p>
                    )}
                  </div>
                  <label className="block space-y-1">
                    <span className="block text-xs font-bold text-ink-heading">نام و نام خانوادگی گیرنده</span>
                    <input
                      required
                      value={addrRecipient}
                      onChange={(e) => setAddrRecipient(e.target.value)}
                      onBlur={() => markAddrTouched('recipient')}
                      placeholder="نام کامل گیرنده بسته"
                      className={`h-10 w-full rounded-xl border bg-white px-3 text-xs outline-none focus:border-brand ${
                        addrTouched.recipient && addrErrors.recipient ? 'border-rose-400' : 'border-line-light'
                      }`}
                    />
                    {addrTouched.recipient && addrErrors.recipient && (
                      <p className="text-[10px] font-bold text-rose-600">{addrErrors.recipient}</p>
                    )}
                  </label>
                  <IranLocationSelect
                    province={addrProvince}
                    city={addrCity}
                    onProvinceChange={setAddrProvince}
                    onCityChange={setAddrCity}
                    selectClassName="h-10 w-full rounded-xl border border-line-light bg-white px-3 text-xs outline-none focus:border-brand"
                  />
                  <label className="block space-y-1">
                    <span className="block text-xs font-bold text-ink-heading">شماره تماس گیرنده</span>
                    <input
                      required
                      dir="ltr"
                      inputMode="tel"
                      maxLength={11}
                      value={addrPhone}
                      onChange={(e) => setAddrPhone(e.target.value)}
                      onBlur={() => markAddrTouched('phone')}
                      placeholder="09123456789"
                      className={`h-10 w-full rounded-xl border bg-white px-3 text-left font-mono text-xs outline-none focus:border-brand placeholder:text-right placeholder:font-sans ${
                        addrTouched.phone && addrErrors.phone ? 'border-rose-400' : 'border-line-light'
                      }`}
                    />
                    {addrTouched.phone && addrErrors.phone && (
                      <p className="text-[10px] font-bold text-rose-600">{addrErrors.phone}</p>
                    )}
                  </label>
                  <label className="block space-y-1">
                    <span className="block text-xs font-bold text-ink-heading">
                      کد پستی <span className="font-normal text-ink-muted">(اختیاری)</span>
                    </span>
                    <input
                      dir="ltr"
                      inputMode="numeric"
                      maxLength={10}
                      value={addrPostal}
                      onChange={(e) => setAddrPostal(normalizeDigits(e.target.value).replace(/\D/g, '').slice(0, 10))}
                      onBlur={() => markAddrTouched('postal')}
                      placeholder="۱۰ رقم بدون خط تیره"
                      className={`h-10 w-full rounded-xl border bg-white px-3 text-left font-mono text-xs outline-none focus:border-brand placeholder:text-right placeholder:font-sans ${
                        addrTouched.postal && addrErrors.postal ? 'border-rose-400' : 'border-line-light'
                      }`}
                    />
                    {addrTouched.postal && addrErrors.postal && (
                      <p className="text-[10px] font-bold text-rose-600">{addrErrors.postal}</p>
                    )}
                  </label>
                  <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50/80 px-3 py-2 text-[11px] font-bold leading-6 text-amber-800 sm:col-span-2">
                    <AlertTriangle className="mt-1 h-4 w-4 shrink-0 text-amber-600" />
                    <span>
                      در صورت وارد نکردن کد پستی صحیح و دقیق، احتمال مرجوع شدن بسته توسط اداره پست وجود دارد.
                    </span>
                  </div>
                  <label className="block space-y-1 sm:col-span-2">
                    <span className="block text-xs font-bold text-ink-heading">نشانی کامل</span>
                    <textarea
                      required
                      rows={3}
                      value={addrFull}
                      onChange={(e) => setAddrFull(e.target.value)}
                      onBlur={() => markAddrTouched('full')}
                      placeholder="خیابان، کوچه، پلاک، واحد"
                      className={`w-full rounded-xl border bg-white px-3 py-2.5 text-xs outline-none focus:border-brand ${
                        addrTouched.full && addrErrors.full ? 'border-rose-400' : 'border-line-light'
                      }`}
                    />
                    {addrTouched.full && addrErrors.full && (
                      <p className="text-[10px] font-bold text-rose-600">{addrErrors.full}</p>
                    )}
                  </label>
                  <button
                    type="submit"
                    className="cursor-pointer rounded-xl bg-brand py-3 text-xs font-bold text-white hover:bg-brand-hover sm:col-span-2"
                  >
                    ذخیره آدرس و استفاده برای این سفارش
                  </button>
                </form>
              )}
            </div>

            {/* 2. Shipping Method */}
            <div className="rounded-2xl border border-line-light bg-white p-4 sm:p-5">
              <h2 className="mb-3.5 flex items-center gap-1.5 text-sm font-extrabold text-ink-heading sm:mb-4 sm:gap-2 sm:text-base">
                <Truck className="h-4 w-4 shrink-0 text-brand sm:h-5 sm:w-5" />
                <span>۲. شیوه ارسال</span>
              </h2>
              {!quote && !quoteError ? (
                <div className="grid gap-3 sm:grid-cols-2" aria-label="در حال بارگذاری شیوه‌های ارسال">
                  <div className="h-24 animate-pulse rounded-xl border border-line-light bg-stone-100/80" />
                  <div className="h-24 animate-pulse rounded-xl border border-line-light bg-stone-100/80" />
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
              ) : displayMethods.length === 0 ? (
                <div className="rounded-xl border border-line-light bg-surface p-4 text-xs text-ink-muted">
                  در حال حاضر هیچ شیوه ارسالی برای آدرس انتخاب‌شده فعال نیست. لطفاً آدرس را بررسی کنید یا با پشتیبانی تماس بگیرید.
                </div>
              ) : (
                <div className={displayMethods.length > 1 ? 'grid gap-2.5 sm:grid-cols-2 sm:gap-3' : 'grid'}>
                  {displayMethods.map((id) => {
                    const rule = normalizedShipping![id];
                    const check = isShippingRuleAvailable(rule, netBeforeShipping, customerLocation);
                    const fee = shippingFee(rule, netBeforeShipping, customerLocation);
                    const active = shippingMethod === id && check.available;
                    const missingForFree =
                      !rule.collect && rule.freeFrom !== null && rule.freeFrom > 0 && fee > 0 && netBeforeShipping < rule.freeFrom
                        ? rule.freeFrom - netBeforeShipping
                        : 0;
                    return (
                      <button
                        key={id}
                        type="button"
                        aria-pressed={active}
                        disabled={submitting || !check.available}
                        onClick={() => check.available && setShippingMethod(id)}
                        className={`rounded-xl border p-3.5 text-right transition sm:p-4 ${
                          !check.available
                            ? 'cursor-not-allowed border-stone-200 bg-stone-50/80 opacity-65'
                            : active
                              ? 'cursor-pointer border-2 border-brand bg-pink-50/30'
                              : 'cursor-pointer border-line-light bg-surface hover:border-brand/40'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="block text-sm font-bold text-ink-heading">{rule.title}</span>
                          <span
                            aria-hidden="true"
                            className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition ${
                              active
                                ? 'border-brand bg-brand text-white'
                                : 'border-stone-300 bg-white'
                            }`}
                          >
                            {active && <Check className="h-3 w-3" strokeWidth={3} />}
                          </span>
                        </div>

                        <div className="mt-2 flex flex-wrap items-center gap-1.5">
                          <span
                            className={`inline-flex rounded-md px-2 py-0.5 text-[11px] font-bold ${
                              rule.collect
                                ? 'bg-amber-50 text-amber-700'
                                : !fee
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : 'bg-white text-stone-800 ring-1 ring-stone-200 tabular-nums'
                            }`}
                          >
                            {rule.collect
                              ? 'پرداخت هزینه ارسال در محل (پس‌کرایه)'
                              : fee
                                ? formatToman(fee) + ' تومان'
                                : 'ارسال رایگان'}
                          </span>
                          {rule.estimatedDelivery && (
                            <span className="inline-flex items-center gap-1 rounded-md bg-stone-100 px-2 py-0.5 text-[10.5px] font-semibold text-stone-600">
                              <Clock className="h-3 w-3 text-stone-400" />
                              {rule.estimatedDelivery}
                            </span>
                          )}
                        </div>

                        {!check.available && check.reason && (
                          <span className="mt-1.5 block text-[11px] font-bold text-rose-600">{check.reason}</span>
                        )}
                        {check.available && missingForFree > 0 && (
                          <span className="mt-1.5 block text-[11px] font-bold text-emerald-700">
                            فقط {formatToman(missingForFree)} تومان تا ارسال رایگان با این روش!
                          </span>
                        )}
                        {rule.description && (
                          <span className="mt-1 block text-xs leading-6 text-ink-muted">{rule.description}</span>
                        )}
                        {id === 'in_person' && rule.pickupAddress && (
                          <span className="mt-1.5 flex items-start gap-1 rounded-lg bg-emerald-50/70 px-2.5 py-1.5 text-[11px] leading-5 font-semibold text-emerald-900">
                            <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                            <span>{rule.pickupAddress}</span>
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* 3. Payment Gateway */}
            <div className="rounded-2xl border border-line-light bg-white p-4 sm:p-5">
              <h2 className="mb-3.5 flex items-center gap-1.5 text-sm font-extrabold text-ink-heading sm:mb-4 sm:gap-2 sm:text-base">
                <CreditCard className="h-4 w-4 shrink-0 text-brand sm:h-5 sm:w-5" />
                <span>۳. انتخاب درگاه پرداخت اینترنتی</span>
              </h2>
              {/* Optional Wallet Balance Payment Toggle */}
              {walletAvailable > 0 && gateway !== 'sandbox' && (
                <label className="mb-4 flex cursor-pointer flex-wrap items-center justify-between gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 sm:gap-3 sm:p-4">
                  <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
                    <input
                      type="checkbox"
                      checked={useWallet}
                      onChange={(e) => setUseWallet(e.target.checked)}
                      className="h-4 w-4 shrink-0 accent-emerald-600"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-xs font-extrabold text-emerald-900">
                        <Wallet className="h-4 w-4 shrink-0 text-emerald-600" />
                        <span>استفاده از موجودی کیف پول چارقد</span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-emerald-700">
                        موجودی قابل استفاده: <b className="tabular-nums">{formatToman(walletAvailable)} تومان</b>
                      </p>
                    </div>
                  </div>
                  {useWallet && (
                    <span className="shrink-0 whitespace-nowrap rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-black text-white tabular-nums">
                      -{formatToman(walletDeduction)} تومان
                    </span>
                  )}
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
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-3">
                    {availableGateways.map((gw) => {
                      const active = gateway === gw.id;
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
                          className={`cursor-pointer rounded-xl border p-3.5 text-right transition sm:p-4 ${
                            active
                              ? 'border-2 border-brand bg-pink-50/30'
                              : 'border-line-light bg-surface hover:border-brand/40'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-xs font-extrabold text-ink-heading sm:text-sm">{gw.label}</p>
                            <span
                              aria-hidden="true"
                              className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition ${
                                active
                                  ? 'border-brand bg-brand text-white'
                                  : 'border-stone-300 bg-white'
                              }`}
                            >
                              {active && <Check className="h-3 w-3" strokeWidth={3} />}
                            </span>
                          </div>
                          <p className="mt-1 text-[11px] text-ink-muted">{gw.sub}</p>
                        </button>
                      );
                    })}
                  </div>
                );
              })()}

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
            <div className="space-y-4 rounded-3xl border border-stone-200/90 bg-white p-4 shadow-sm sm:p-5 lg:sticky lg:top-28">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-black text-ink-heading sm:text-base">خلاصه نهایی سفارش</h2>
                <div className="flex shrink-0 items-center gap-2">
                  <Link href="/cart" className="whitespace-nowrap text-[11px] font-bold text-brand hover:underline">
                    ویرایش سبد
                  </Link>
                  <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-[11px] font-bold text-stone-600 whitespace-nowrap">
                    {items.reduce((sum, i) => sum + i.quantity, 0).toLocaleString('fa-IR')} کالا
                  </span>
                </div>
              </div>

              <div className="max-h-60 space-y-2.5 overflow-y-auto pt-1 pr-0.5">
                {(quote?.items?.length ? quote.items : items.map((i) => ({
                  productId: i.productId,
                  variantId: i.variantId ?? null,
                  slug: i.slug,
                  title: i.title,
                  variantLabel: i.variantLabel ?? null,
                  imageUrl: i.imageUrl,
                  unitPrice: i.unitPrice,
                  quantity: i.quantity,
                  lineTotal: i.unitPrice * i.quantity,
                }))).map((item) => (
                  <div key={`${item.productId}::${item.variantId ?? 'default'}`} className="flex items-center gap-3 rounded-2xl border border-stone-100 bg-stone-50/60 p-2">
                    <div className="relative h-14 w-12 shrink-0">
                      <div className="h-full w-full overflow-hidden rounded-xl bg-white ring-1 ring-stone-200/60">
                        <img
                          src={item.imageUrl || '/images/products/laya-2.webp'}
                          alt={item.title}
                          className="h-full w-full object-cover object-top"
                        />
                      </div>
                      <span className="absolute -left-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-stone-900 px-1 text-[10px] font-bold text-white ring-2 ring-white">
                        {item.quantity.toLocaleString('fa-IR')}
                      </span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-1 text-xs font-bold text-stone-800">{item.title}</p>
                      {item.variantLabel && (
                        <p className="mt-0.5 line-clamp-1 text-[10px] text-stone-500">{item.variantLabel}</p>
                      )}
                      <p className="mt-1 text-xs font-extrabold text-stone-900 tabular-nums">
                        {formatToman(item.lineTotal)}{' '}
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
                  <div className="mt-2 flex items-center justify-between gap-2 rounded-2xl border border-pink-100 bg-pink-50/40 px-3.5 py-3.5 sm:px-4">
                    <span className="whitespace-nowrap text-xs font-extrabold text-stone-700">مبلغ قابل پرداخت</span>
                    <span className="whitespace-nowrap text-lg font-black text-brand tabular-nums sm:text-xl">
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
                  <span>{ux.checkoutTrustBadges[0]}</span>
                </div>
                <div className="flex flex-col items-center gap-1 rounded-xl bg-stone-50/80 py-2">
                  <Award className="h-4 w-4 text-brand" />
                  <span>{ux.checkoutTrustBadges[1]}</span>
                </div>
                <div className="flex flex-col items-center gap-1 rounded-xl bg-stone-50/80 py-2">
                  <Truck className="h-4 w-4 text-stone-600" />
                  <span>{ux.checkoutTrustBadges[2]}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
