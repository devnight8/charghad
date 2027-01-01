'use client';
import { MyTransfers } from '@/components/CardTransfer';
import { formatOrderDateTime } from '@/lib/format-order-time';
import { IranLocationSelect } from '@/components/shared/IranLocationSelect';
import { isValidIranPostalCode, normalizeDigits } from '@/data/iran-locations';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Club } from '@/components/Club';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowRightLeft,
  CheckCircle2,
  ChevronLeft,
  Copy,
  Crown,
  ExternalLink,
  Heart,
  LayoutDashboard,
  LogOut,
  MapPin,
  Pencil,
  Printer,
  MessageSquare,
  Package,
  RefreshCw,
  Ruler,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Trash2,
  User,
  Wallet,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/context/AuthContext';
import { useSiteConfig } from '@/context/SiteConfigContext';
import { CustomerLogin } from '@/components/account/CustomerLogin';
import { FirstLoginWelcomeCard } from '@/components/account/FirstLoginWelcomeCard';
import { useCart } from '@/context/CartContext';
import { formatToman as formatPrice } from '@/lib/catalog';
import { useWishlistProducts } from '@/components/shop/useWishlistProducts';
import {
  CustomerReturn,
  CustomerReview,
  CustomerStockAlert,
  CustomerTicket,
  ReturnsAndAlertsTab,
  SmartSizeProfileTab,
  TicketsAndReviewsTab,
  WalletAndLoyaltyTab,
  WalletTx,
} from '@/components/account/CustomerAdvancedTabs';

import { clientApiUrl as API_BASE } from '@/lib/client-api-url';

type AccountTab =
  | 'dashboard'
  | 'orders'
  | 'size-profile'
  | 'wallet'
  | 'returns'
  | 'tickets'
  | 'addresses'
  | 'wishlist'
  | 'profile';

interface LiveOrder {
  id: string;
  orderNumber: string;
  status: string;
  subtotal?: number;
  discountAmount?: number;
  walletUsed?: number;
  shippingCost?: number;
  totalAmount: number;
  paidFullyByWallet?: boolean;
  trackingCode?: string | null;
  createdAt: string;
  items: Array<{
    id: string;
    productId: string;
    titleSnapshot: string;
    variantLabelSnapshot?: string | null;
    unitPrice: number;
    quantity: number;
    totalPrice: number;
  }>;
}

const VALID_ACCOUNT_TABS: AccountTab[] = [
  'dashboard',
  'orders',
  'size-profile',
  'wallet',
  'returns',
  'tickets',
  'addresses',
  'wishlist',
  'profile',
];

const TIMELINE_STEPS = [
  { key: 'PENDING_PAYMENT', label: 'ثبت سفارش' },
  { key: 'PAID', label: 'تایید پرداخت' },
  { key: 'PROCESSING', label: 'آماده‌سازی' },
  { key: 'SHIPPED', label: 'تحویل به پست' },
  { key: 'DELIVERED', label: 'تحویل‌شده' },
];

export default function MyAccountPage() {
  const {
    user,
    token,
    isAuthenticated,
    isLoading,
    addresses,
    orders: localOrders,
    updateProfile,
    saveSizeProfile,
    refreshProfile,
    logout,
    addAddress,
    updateAddress,
    removeAddress,
    toggleWishlist,
  } = useAuth();
  const { ux } = useSiteConfig();
  const { addItem } = useCart();

  // Account Tabs & Live Data
  const [activeTab, setActiveTabState] = useState<AccountTab>('dashboard');
  const mainRef = useRef<HTMLElement>(null);
  const tabButtonRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const raw = new URLSearchParams(window.location.search).get('tab');
    if (raw && VALID_ACCOUNT_TABS.includes(raw as AccountTab)) {
      setActiveTabState(raw as AccountTab);
    }
  }, []);

  const setActiveTab = (tab: AccountTab) => {
    setActiveTabState(tab);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      if (tab === 'dashboard') {
        url.searchParams.delete('tab');
      } else {
        url.searchParams.set('tab', tab);
      }
      window.history.replaceState({}, '', url.pathname + url.search + url.hash);
      requestAnimationFrame(() => {
        tabButtonRefs.current[tab]?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
        if (window.innerWidth < 1024) {
          mainRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
    }
  };
  const { products: wishlistProducts, loading: wishlistLoading, loadFailed: wishlistLoadFailed, retry: retryWishlist } =
    useWishlistProducts(activeTab === 'wishlist');
  const [liveOrders, setLiveOrders] = useState<LiveOrder[]>([]);
  const [walletBalance, setWalletBalance] = useState(0);
  const [loyaltyPoints, setLoyaltyPoints] = useState(0);
  const [walletTxs, setWalletTxs] = useState<WalletTx[]>([]);
  const [returns, setReturns] = useState<CustomerReturn[]>([]);
  const [alerts, setAlerts] = useState<CustomerStockAlert[]>([]);
  const [tickets, setTickets] = useState<CustomerTicket[]>([]);
  const [myReviews, setMyReviews] = useState<CustomerReview[]>([]);

  // Profile Form
  const [draft, setDraft] = useState<{ userId: string; firstName?: string; lastName?: string; email?: string }>();
  const [savingProfile, setSavingProfile] = useState(false);
  const edits = draft?.userId === user?.id ? draft : undefined;

  // New Address Form
  const [addrTitle, setAddrTitle] = useState('منزل');
  const [addrRecipient, setAddrRecipient] = useState('');
  const [addrPhone, setAddrPhone] = useState('');
  const [addrProvince, setAddrProvince] = useState('تهران');
  const [addrCity, setAddrCity] = useState('تهران');
  const [addrPostal, setAddrPostal] = useState('');
  const [addrFull, setAddrFull] = useState('');
  const [editingAddressId, setEditingAddressId] = useState<string | null>(null);

  const loadAccountData = useCallback(async () => {
    if (!token || token.startsWith('dev-jwt-')) return;
    const headers = { Authorization: `Bearer ${token}` };
    try {
      const [ordRes, walRes, retRes, alertRes, tickRes] = await Promise.all([
        fetch(`${API_BASE}/orders/my`, { headers }),
        fetch(`${API_BASE}/account/wallet`, { headers }),
        fetch(`${API_BASE}/account/returns`, { headers }),
        fetch(`${API_BASE}/account/stock-alerts`, { headers }),
        fetch(`${API_BASE}/tickets/my`, { headers }),
      ]);
      if (ordRes.ok) setLiveOrders(await ordRes.json());
      if (walRes.ok) {
        const w = await walRes.json();
        setWalletBalance(w.walletBalance ?? 0);
        setLoyaltyPoints(w.loyaltyPoints ?? 0);
        setWalletTxs(w.transactions ?? []);
      }
      if (retRes.ok) setReturns(await retRes.json());
      if (alertRes.ok) setAlerts(await alertRes.json());
      if (tickRes.ok) setTickets(await tickRes.json());
      setMyReviews([]);
    } catch {
      // keep local fallback
    }
  }, [token]);

  useEffect(() => {
    if (user) {
      setWalletBalance(user.walletBalance ?? 0);
      setLoyaltyPoints(user.loyaltyPoints ?? 0);
    }
  }, [user]);

  useEffect(() => {
    if (isAuthenticated && user) {
      try {
        const params = new URLSearchParams(window.location.search);
        const redirectTo = params.get('redirect') || '';
        if (
          redirectTo.startsWith('/') &&
          !redirectTo.startsWith('//') &&
          !redirectTo.startsWith('/\\') &&
          !/[\\\r\n]/.test(redirectTo)
        ) {
          window.location.replace(redirectTo);
          return;
        }
      } catch {
        // ignore URL parsing errors
      }
      refreshProfile();
      loadAccountData();
    }
    // Depend on user?.id (not whole user object) so profile updates never cause an infinite loop!
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, user?.id, loadAccountData, refreshProfile]);

  if (isLoading) return <p className="p-10 text-center" role="status">در حال بررسی ورود…</p>;
  if (!isAuthenticated || !user) return <CustomerLogin />;

  const allOrders: LiveOrder[] =
    liveOrders.length > 0
      ? liveOrders
      : localOrders.map((o) => ({
          id: o.id,
          orderNumber: o.orderNumber,
          status: o.status,
          totalAmount: o.totalAmount,
          trackingCode: o.trackingCode,
          createdAt: o.createdAt,
          items: o.items.map((it, idx) => ({
            id: `${o.id}-${idx}`,
            productId: it.productId,
            titleSnapshot: it.title,
            variantLabelSnapshot: it.variantLabel,
            unitPrice: it.unitPrice,
            quantity: it.quantity,
            totalPrice: it.unitPrice * it.quantity,
          })),
        }));


  const handleReorder = (order: LiveOrder) => {
    let added = 0;
    for (const item of order.items) {
      if (!item.unitPrice || item.unitPrice <= 0) continue;
      addItem({
        productId: item.productId,
        slug: item.productId,
        title: item.titleSnapshot,
        unitPrice: item.unitPrice,
        imageUrl: '',
        variantLabel: item.variantLabelSnapshot || undefined,
        quantity: item.quantity,
        maxStock: Math.max(1, item.quantity),
      });
      added += 1;
    }
    if (added > 0) {
      toast.info('لطفاً پیش از پرداخت، موجودی و قیمت روز اقلام را در سبد بررسی کنید.');
    } else {
      toast.error('مورد قابل سفارش مجدد یافت نشد.');
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addrRecipient.trim() || !addrProvince.trim() || !addrCity.trim() || !addrFull.trim()) {
      toast.error('نام گیرنده، استان، شهر و نشانی کامل را وارد کنید.');
      return;
    }
    const phone = normalizeDigits(addrPhone.trim() || user.phone).replace(/\D/g, '');
    if (!/^09\d{9}$/.test(phone)) {
      toast.error('شماره موبایل گیرنده معتبر نیست');
      return;
    }
    const cleanPostal = normalizeDigits(addrPostal.trim()).replace(/\D/g, '');
    if (cleanPostal) {
      const postalValid = ux.strictPostalCodeValidation
        ? isValidIranPostalCode(cleanPostal)
        : /^\d{10}$/.test(cleanPostal);
      if (!postalValid) {
        toast.error('کد پستی ۱۰ رقمی معتبر نیست');
        return;
      }
    }
    const payload = {
      title: addrTitle.trim() || 'منزل',
      recipientName: addrRecipient.trim(),
      recipientPhone: phone,
      province: addrProvince,
      city: addrCity,
      postalCode: cleanPostal,
      fullAddress: addrFull.trim(),
      isDefault: editingAddressId
        ? Boolean(addresses.find((a) => a.id === editingAddressId)?.isDefault)
        : addresses.length === 0,
    };

    const result = editingAddressId
      ? await updateAddress(editingAddressId, payload)
      : await addAddress(payload);

    if (!result) return;
    setEditingAddressId(null);
    setAddrTitle('منزل');
    setAddrRecipient('');
    setAddrPhone('');
    setAddrPostal('');
    setAddrFull('');
  };

  const tabs: Array<{ id: AccountTab; label: string; icon: React.ReactNode; count?: number }> = [
    { id: 'dashboard', label: 'پیشخوان حساب', icon: <LayoutDashboard className="h-4 w-4" /> },
    { id: 'orders', label: 'سفارش‌های من', icon: <ShoppingBag className="h-4 w-4" />, count: allOrders.length },
    { id: 'size-profile', label: 'پروفایل سایز هوشمند', icon: <Ruler className="h-4 w-4" /> },
    { id: 'wallet', label: 'کیف پول و باشگاه', icon: <Wallet className="h-4 w-4" /> },
    { id: 'returns', label: 'مرجوعی و خبرم‌کن', icon: <ArrowRightLeft className="h-4 w-4" />, count: alerts.length || undefined },
    { id: 'tickets', label: 'پشتیبانی و نظرات', icon: <MessageSquare className="h-4 w-4" /> },
    { id: 'addresses', label: 'آدرس‌های ارسال', icon: <MapPin className="h-4 w-4" /> },
    { id: 'wishlist', label: 'علاقه‌مندی‌ها', icon: <Heart className="h-4 w-4" />, count: wishlistProducts.length || undefined },
    { id: 'profile', label: 'اطلاعات حساب', icon: <User className="h-4 w-4" /> },
  ];

  return (
    <div className="min-h-dvh bg-[#F7F6F4] pb-16 pt-4 sm:pt-8">
      <div className="container mx-auto max-w-7xl px-4">
        <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-12">
          {/* Luxury Sidebar */}
          <aside className="space-y-4 lg:col-span-3">
            {/* VIP Member Card */}
            <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#1C1917] via-[#2a2320] to-[#141210] p-4 text-white shadow-xl sm:p-5">
              <div className="pointer-events-none absolute -left-10 -top-10 h-32 w-32 rounded-full bg-[var(--brand-primary)]/30 blur-2xl" />
              <div className="relative flex items-center gap-3.5">
                <div className="flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[var(--brand-primary)] to-amber-500 text-lg font-black text-white shadow-lg">
                  {(user.firstName || 'چ')[0]}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1 text-[10px] font-bold text-amber-300">
                    <Crown className="h-3 w-3 shrink-0" /> عضو ویژه چارقد
                  </div>
                  <div className="truncate text-sm font-black">
                    {[user.firstName, user.lastName].filter(Boolean).join(' ') || 'کاربر چارقد'}
                  </div>
                  <div dir="ltr" className="truncate text-right font-mono text-[11px] text-stone-400">{user.phone}</div>
                </div>
                <button
                  type="button"
                  onClick={logout}
                  aria-label="خروج از حساب کاربری"
                  title="خروج از حساب کاربری"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10 text-rose-200 transition hover:bg-rose-500/25 lg:hidden"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2 border-t border-white/10 pt-3.5 text-center">
                <div className="min-w-0 rounded-xl bg-white/5 p-2">
                  <div className="text-[10px] text-stone-400">کیف پول</div>
                  <div className="mt-0.5 truncate text-xs font-black text-emerald-400 tabular-nums">
                    {formatPrice(walletBalance)} <span className="text-[9px]">ت</span>
                  </div>
                </div>
                <div className="min-w-0 rounded-xl bg-white/5 p-2">
                  <div className="text-[10px] text-stone-400">قد پیشنهادی</div>
                  <div className="mt-0.5 truncate text-xs font-black text-[#ff5ca8] tabular-nums">
                    {user.recommendedSize ? `قد ${user.recommendedSize}` : 'ثبت نشده'}
                  </div>
                </div>
              </div>

              {(user.role === 'ADMIN' || user.role === 'STAFF' || user.previewPageEditor) && (
                <Link
                  href="/admin"
                  className="mt-3.5 flex min-h-10 w-full items-center justify-center gap-1.5 rounded-xl bg-gradient-to-l from-amber-500 to-amber-600 py-2.5 text-xs font-black text-stone-950 shadow-md transition hover:brightness-110"
                >
                  <ShieldCheck className="h-4 w-4 shrink-0" />
                  ورود به پنل مدیریت فروشگاه
                </Link>
              )}
            </div>

            {/* Navigation Menu */}
            <nav className="rounded-3xl border border-stone-200/80 bg-white p-2 shadow-2xs sm:p-2.5">
              <div className="flex snap-x gap-1.5 overflow-x-auto pb-1 lg:flex-col lg:space-y-1 lg:overflow-visible lg:pb-0">
                {tabs.map((t) => {
                  const isActive = activeTab === t.id;
                  return (
                    <button
                      key={t.id}
                      ref={(el) => {
                        tabButtonRefs.current[t.id] = el;
                      }}
                      type="button"
                      onClick={() => setActiveTab(t.id)}
                      className={`flex min-h-10 shrink-0 snap-start items-center justify-between gap-2 whitespace-nowrap rounded-2xl px-3.5 py-2.5 text-xs font-bold transition-all lg:w-full ${
                        isActive
                          ? 'bg-gradient-to-l from-[var(--brand-primary)] to-[var(--brand-primary-hover)] text-white shadow-md shadow-pink-500/20'
                          : 'text-stone-600 hover:bg-stone-50 hover:text-stone-900'
                      }`}
                    >
                      <span className="flex items-center gap-2 lg:gap-2.5">
                        <span className={isActive ? 'text-white' : 'text-stone-400'}>{t.icon}</span>
                        {t.label}
                      </span>
                      {t.count ? (
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-black tabular-nums ${
                            isActive ? 'bg-white/20 text-white' : 'bg-pink-50 text-[var(--brand-primary)]'
                          }`}
                        >
                          {t.count}
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
              <div className="mt-2 hidden border-t border-stone-100 pt-2 lg:block">
                <button
                  type="button"
                  onClick={logout}
                  className="flex min-h-10 w-full items-center gap-2.5 rounded-2xl px-3.5 py-2.5 text-xs font-bold text-rose-600 transition hover:bg-rose-50"
                >
                  <LogOut className="h-4 w-4" />
                  خروج از حساب کاربری
                </button>
              </div>
            </nav>
          </aside>

          {/* Main Content Area */}
          <main ref={mainRef} className="scroll-mt-20 lg:col-span-9">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18 }}
              >
                {/* 1. DASHBOARD */}
                {activeTab === 'dashboard' && (
                  <div className="space-y-6">
                    <FirstLoginWelcomeCard
                      user={user}
                      onUpdateProfile={updateProfile}
                      onSaveSizeProfile={saveSizeProfile}
                    />
                    <Club points={loyaltyPoints} />
                    <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
                      <button
                        type="button"
                        onClick={() => setActiveTab('wallet')}
                        className="group min-w-0 rounded-3xl border border-stone-200/80 bg-white p-3.5 text-right shadow-2xs transition hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md sm:p-4 lg:p-5"
                      >
                        <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
                          <Wallet className="h-5 w-5" />
                        </div>
                        <div className="mt-3 text-xs font-semibold text-stone-500">موجودی کیف پول</div>
                        <div className="mt-1 text-sm font-black text-stone-900 tabular-nums sm:text-base xl:text-lg">
                          {formatPrice(walletBalance)} <span className="text-[10px] font-normal text-stone-400">تومان</span>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => setActiveTab('wallet')}
                        className="group min-w-0 rounded-3xl border border-stone-200/80 bg-white p-3.5 text-right shadow-2xs transition hover:-translate-y-0.5 hover:border-amber-300 hover:shadow-md sm:p-4 lg:p-5"
                      >
                        <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
                          <Crown className="h-5 w-5" />
                        </div>
                        <div className="mt-3 text-xs font-semibold text-stone-500">امتیاز باشگاه VIP</div>
                        <div className="mt-1 text-sm font-black text-stone-900 tabular-nums sm:text-base xl:text-lg">{loyaltyPoints} امتیاز</div>
                      </button>

                      <button
                        type="button"
                        onClick={() => setActiveTab('orders')}
                        className="group min-w-0 rounded-3xl border border-stone-200/80 bg-white p-3.5 text-right shadow-2xs transition hover:-translate-y-0.5 hover:border-pink-300 hover:shadow-md sm:p-4 lg:p-5"
                      >
                        <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-pink-50 text-[var(--brand-primary)]">
                          <ShoppingBag className="h-5 w-5" />
                        </div>
                        <div className="mt-3 text-xs font-semibold text-stone-500">سفارش‌های من</div>
                        <div className="mt-1 text-sm font-black text-stone-900 tabular-nums sm:text-base xl:text-lg">{allOrders.length} سفارش</div>
                      </button>

                      <button
                        type="button"
                        onClick={() => setActiveTab('size-profile')}
                        className="group min-w-0 rounded-3xl border border-stone-200/80 bg-white p-3.5 text-right shadow-2xs transition hover:-translate-y-0.5 hover:border-pink-300 hover:shadow-md sm:p-4 lg:p-5"
                      >
                        <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-stone-100 text-stone-800">
                          <Ruler className="h-5 w-5" />
                        </div>
                        <div className="mt-3 text-xs font-semibold text-stone-500">قد پیشنهادی</div>
                        <div className="mt-1 text-sm font-black text-[var(--brand-primary)] tabular-nums sm:text-base xl:text-lg">
                          {user.recommendedSize ? `قد ${user.recommendedSize}` : 'تنظیم کنید'}
                        </div>
                      </button>
                    </div>

                    {/* Smart Size Banner */}
                    <div className="relative overflow-hidden rounded-3xl bg-gradient-to-l from-[#1C1917] to-[#2e2420] p-4 text-white shadow-lg sm:p-6">
                      <div className="pointer-events-none absolute -left-10 -bottom-10 h-40 w-40 rounded-full bg-[var(--brand-primary)]/30 blur-2xl" />
                      <div className="relative flex flex-wrap items-center justify-between gap-4">
                        <div>
                          <div className="flex items-center gap-1.5 text-xs font-bold text-amber-300">
                            <Sparkles className="h-4 w-4" />
                            تجربه شخصی‌سازی‌شده در حجاب‌سرای چارقد
                          </div>
                          <h2 className="mt-1 text-lg font-black">
                            {user.recommendedSize
                              ? `سایز اختصاصی شما (قد ${user.recommendedSize}) در کل فروشگاه فعال است`
                              : 'پروفایل قد و سایز خود را تنظیم کنید تا خریدی بی‌دغدغه داشته باشید'}
                          </h2>
                          <p className="mt-1 text-xs text-stone-300">
                            بدون نیاز به اندازه‌گیری مجدد در هر خرید، قد دقیق خود را روی کارت و صفحه محصولات ببینید.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setActiveTab('size-profile')}
                          className="inline-flex items-center gap-1.5 rounded-2xl bg-[var(--brand-primary)] px-5 py-3 text-xs font-bold text-white shadow-md transition hover:bg-[var(--brand-primary-hover)]"
                        >
                          {user.recommendedSize ? 'ویرایش پروفایل سایز' : 'تنظیم سایز هوشمند'}
                          <ChevronLeft className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* 2. ORDERS WITH CONNECTED TIMELINE & REORDER */}
                {activeTab === 'orders' && (
                  <div className="space-y-4">
                    {token&&<MyTransfers token={token}/>}
                    {allOrders.length === 0 ? (
                      <div className="rounded-3xl border border-dashed border-stone-300 bg-white p-14 text-center">
                        <Package className="mx-auto mb-3 h-12 w-12 text-stone-300" />
                        <p className="text-sm font-extrabold text-stone-700">هنوز سفارشی ثبت نکرده‌اید</p>
                        <p className="mt-1 text-xs text-stone-400">کلکسیون جدید چادر و مانتو عبایی چارقد را ببینید</p>
                        <Link
                          href="/shop"
                          className="mt-4 inline-flex items-center gap-1.5 rounded-2xl bg-[var(--brand-primary)] px-6 py-2.5 text-xs font-bold text-white shadow-md"
                        >
                          مشاهده فروشگاه
                          <ChevronLeft className="h-4 w-4" />
                        </Link>
                      </div>
                    ) : (
                      allOrders.map((order) => {
                        const stepIndex = Math.max(0, TIMELINE_STEPS.findIndex((s) => s.key === order.status));
                        const progressPct = (stepIndex / (TIMELINE_STEPS.length - 1)) * 100;
                        return (
                          <div key={order.id} className="rounded-3xl border border-stone-200/80 bg-white p-4 shadow-2xs sm:p-6">
                            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-4">
                              <div className="flex flex-wrap items-center gap-2">
                                <bdi dir="ltr" className="rounded-xl bg-stone-100 px-3 py-1 font-mono text-sm font-black text-stone-900">
                                  {order.orderNumber}
                                </bdi>
                                <span className="text-xs text-stone-400">
                                  {formatOrderDateTime(order.createdAt)}
                                </span>
                              </div>
                              <div className="flex flex-wrap items-center gap-2">
                                {(() => {
                                  const walletUsed = Math.max(0, Number(order.walletUsed ?? 0));
                                  const itemsSum = order.items.reduce(
                                    (sum, it) => sum + (it.totalPrice > 0 ? it.totalPrice : it.unitPrice * it.quantity),
                                    0,
                                  );
                                  const paidByWallet =
                                    Boolean(order.paidFullyByWallet) ||
                                    (walletUsed > 0 && order.totalAmount === 0 && ['PAID', 'PROCESSING', 'SHIPPED', 'DELIVERED'].includes(order.status));
                                  const displayTotal = order.totalAmount + walletUsed > 0
                                    ? order.totalAmount + walletUsed
                                    : Math.max(0, (order.subtotal ?? itemsSum) - (order.discountAmount ?? 0) + (order.shippingCost ?? 0));
                                  return (
                                    <>
                                      {paidByWallet && (
                                        <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700 ring-1 ring-emerald-200/70">
                                          پرداخت‌شده با کیف پول
                                        </span>
                                      )}
                                      <span className="ml-2 text-base font-black text-[var(--brand-primary)] tabular-nums">
                                        {formatPrice(displayTotal)} <span className="text-[11px] font-normal">تومان</span>
                                      </span>
                                    </>
                                  );
                                })()}
                                {order.status === 'PENDING_PAYMENT' && <a className="inline-flex min-h-10 items-center rounded-xl bg-brand px-4 py-2 text-xs font-bold text-white" href={'/retry?order=' + encodeURIComponent(order.orderNumber)}>ادامه پرداخت</a>}
                                <button
                                  type="button"
                                  onClick={() => handleReorder(order)}
                                  className="flex min-h-10 items-center gap-1.5 rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2 text-xs font-bold text-stone-700 transition hover:border-stone-300 hover:bg-stone-100"
                                >
                                  <RefreshCw className="h-3.5 w-3.5" /> خرید مجدد
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const itemsSum = order.items.reduce(
                                      (sum, it) => sum + (it.totalPrice > 0 ? it.totalPrice : it.unitPrice * it.quantity),
                                      0,
                                    );
                                    const displayTotal = order.totalAmount > 0 ? order.totalAmount : itemsSum;
                                    const paidByWallet = order.totalAmount === 0 && itemsSum > 0;
                                    const esc = (raw: unknown) =>
                                      String(raw ?? '')
                                        .replace(/&/g, '&amp;')
                                        .replace(/</g, '&lt;')
                                        .replace(/>/g, '&gt;')
                                        .replace(/"/g, '&quot;')
                                        .replace(/'/g, '&#39;');
                                    const rows = order.items
                                      .map(
                                        (it, idx) => `<tr>
                                          <td style="padding:8px;border-bottom:1px solid #eee;text-align:center;">${(idx + 1).toLocaleString('fa-IR')}</td>
                                          <td style="padding:8px;border-bottom:1px solid #eee;">${esc(it.titleSnapshot)}${it.variantLabelSnapshot ? `<div style="font-size:11px;color:#666;">${esc(it.variantLabelSnapshot)}</div>` : ''}</td>
                                          <td style="padding:8px;border-bottom:1px solid #eee;text-align:center;">${it.quantity.toLocaleString('fa-IR')}</td>
                                          <td style="padding:8px;border-bottom:1px solid #eee;text-align:left;">${formatPrice(it.unitPrice)} تومان</td>
                                          <td style="padding:8px;border-bottom:1px solid #eee;text-align:left;font-weight:bold;">${formatPrice(it.totalPrice > 0 ? it.totalPrice : it.unitPrice * it.quantity)} تومان</td>
                                        </tr>`,
                                      )
                                      .join('');
                                    const w = window.open('', '_blank', 'width=820,height=700');
                                    if (!w) return;
                                    w.opener = null;
                                    w.document.write(`<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>فاکتور ${esc(order.orderNumber)}</title>
                                      <style>body{font-family:Tahoma,sans-serif;color:#1c1917;padding:16px;background:#fff}h1{margin:0;font-size:20px}.tbl-wrap{overflow-x:auto}table{width:100%;min-width:520px;border-collapse:collapse;margin-top:20px;font-size:13px}th{background:#f5f5f4;padding:10px;border-bottom:2px solid #d6d3d1;text-align:right}.box{border:1px solid #e7e5e4;border-radius:12px;padding:16px}.meta{display:flex;flex-wrap:wrap;gap:8px;justify-content:space-between;margin-top:12px;font-size:13px;color:#57534e}.total{margin-top:18px;text-align:left;font-size:16px;font-weight:900;color:#e4097f}@media print{.noprint{display:none}.tbl-wrap{overflow:visible}table{min-width:0}}</style></head>
                                      <body><div class="box"><div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:space-between;align-items:center;border-bottom:1px solid #e7e5e4;padding-bottom:12px;"><div><h1>حجاب‌سرای چارقد</h1><div style="font-size:12px;color:#78716c;margin-top:4px;">فاکتور فروش آنلاین</div></div><div style="text-align:left;font-family:monospace;font-size:13px;"><bdi dir="ltr">${esc(order.orderNumber)}</bdi></div></div>
                                      <div class="meta"><span>تاریخ ثبت: ${esc(formatOrderDateTime(order.createdAt))}</span><span>${paidByWallet ? 'روش پرداخت: کیف پول (تسویه‌شده)' : 'شماره پیگیری: <bdi dir="ltr">' + esc(order.trackingCode || '—') + '</bdi>'}</span></div>
                                      <div class="tbl-wrap"><table><thead><tr><th style="text-align:center;">#</th><th>شرح کالا</th><th style="text-align:center;">تعداد</th><th style="text-align:left;">قیمت واحد</th><th style="text-align:left;">جمع</th></tr></thead><tbody>${rows}</tbody></table></div>
                                      <div class="total">جمع کل فاکتور: ${formatPrice(displayTotal)} تومان</div></div>
                                      <div class="noprint" style="margin-top:16px;text-align:center;"><button onclick="window.print()" style="padding:10px 24px;border:none;border-radius:10px;background:#e4097f;color:#fff;font-weight:bold;cursor:pointer;">چاپ / ذخیره PDF</button></div></body></html>`);
                                    w.document.close();
                                  }}
                                  className="flex min-h-10 items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-xs font-bold text-stone-700 transition hover:border-brand hover:text-brand"
                                >
                                  <Printer className="h-3.5 w-3.5" /> فاکتور
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setActiveTab('returns')}
                                  className="min-h-10 rounded-xl bg-pink-50 px-3.5 py-2 text-xs font-bold text-[var(--brand-primary)] transition hover:bg-pink-100"
                                >
                                  تعویض سایز / مرجوعی
                                </button>
                              </div>
                            </div>

                            {/* Connected Visual Order Timeline */}
                            {order.status !== 'CANCELLED' && order.status !== 'REFUNDED' && (
                              <div className="relative mb-6 px-1 pt-2 sm:px-2">
                                <div className="absolute left-[10%] right-[10%] top-5.5 h-1 rounded-full bg-stone-100 sm:top-6">
                                  <div
                                    style={{ width: `${progressPct}%` }}
                                    className="h-full rounded-full bg-gradient-to-l from-emerald-500 to-teal-400 transition-all duration-500"
                                  />
                                </div>
                                <div className="relative grid grid-cols-5 gap-1 sm:gap-2">
                                  {TIMELINE_STEPS.map((st, idx) => {
                                    const done = idx <= stepIndex;
                                    const current = idx === stepIndex;
                                    return (
                                      <div key={st.key} className="text-center">
                                        <div
                                          className={`mx-auto mb-1.5 flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-black transition sm:mb-2 sm:h-8 sm:w-8 sm:text-xs ${
                                            done
                                              ? 'bg-emerald-500 text-white shadow-md shadow-emerald-500/25'
                                              : 'border-2 border-stone-200 bg-white text-stone-400'
                                          } ${current ? 'ring-4 ring-emerald-100' : ''}`}
                                        >
                                          {done ? <CheckCircle2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" /> : idx + 1}
                                        </div>
                                        <div className={`text-[9px] leading-tight font-bold sm:text-[11px] ${done ? 'text-stone-900' : 'text-stone-400'}`}>
                                          {st.label}
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            )}

                            {order.trackingCode && (
                              <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-3 text-xs sm:px-4">
                                <span className="min-w-0 font-bold text-emerald-900">
                                  کد رهگیری پستی: <bdi dir="ltr" className="inline-block max-w-full break-all font-mono text-sm select-all">{order.trackingCode}</bdi>
                                </span>
                                <div className="flex flex-wrap items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      navigator.clipboard.writeText(order.trackingCode || '');
                                      toast.success('کد رهگیری کپی شد.');
                                    }}
                                    className="flex min-h-9 items-center gap-1 rounded-xl bg-white px-3 py-1.5 font-bold text-emerald-700 shadow-2xs"
                                  >
                                    <Copy className="h-3.5 w-3.5" /> کپی
                                  </button>
                                  <a
                                    href="https://tracking.post.ir/"
                                    target="_blank"
                                    rel="noreferrer"
                                    className="flex min-h-9 items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 font-bold text-white"
                                  >
                                    رهگیری پست <ExternalLink className="h-3 w-3" />
                                  </a>
                                </div>
                              </div>
                            )}

                            <div className="flex flex-wrap gap-2 text-xs">
                              {order.items.map((it) => (
                                <span key={it.id} className="rounded-xl border border-stone-100 bg-stone-50 px-3 py-1.5 font-semibold text-stone-700">
                                  {it.titleSnapshot} {it.variantLabelSnapshot ? `(${it.variantLabelSnapshot})` : ''} × <b>{it.quantity}</b>
                                </span>
                              ))}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                )}

                {/* 3. SMART SIZE PROFILE */}
                {activeTab === 'size-profile' && (
                  <SmartSizeProfileTab user={user} onSave={saveSizeProfile} />
                )}

                {/* 4. WALLET & LOYALTY */}
                {activeTab === 'wallet' && (
                  <WalletAndLoyaltyTab
                    balance={walletBalance}
                    points={loyaltyPoints}
                    transactions={walletTxs}
                    apiBase={API_BASE}
                    token={token}
                    onRefresh={() => {
                      refreshProfile();
                      loadAccountData();
                    }}
                  />
                )}

                {/* 5. RETURNS & STOCK ALERTS */}
                {activeTab === 'returns' && (
                  <ReturnsAndAlertsTab
                    returns={returns}
                    alerts={alerts}
                    orders={allOrders.map((o) => ({ id: o.id, orderNumber: o.orderNumber }))}
                    apiBase={API_BASE}
                    token={token}
                    onRefresh={loadAccountData}
                  />
                )}

                {/* 6. TICKETS & MY REVIEWS */}
                {activeTab === 'tickets' && (
                  <TicketsAndReviewsTab
                    tickets={tickets}
                    reviews={myReviews}
                    orders={allOrders.map((o) => ({ id: o.id, orderNumber: o.orderNumber }))}
                    apiBase={API_BASE}
                    token={token}
                    onRefresh={loadAccountData}
                  />
                )}

                {/* 7. ADDRESSES */}
                {activeTab === 'addresses' && (
                  <div className="space-y-4">
                    <form
                      noValidate
                      onSubmit={handleAddAddress}
                      className="grid grid-cols-1 items-start gap-3.5 rounded-3xl border border-stone-200/80 bg-white p-5 shadow-2xs sm:grid-cols-2 sm:p-6"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <label htmlFor="account-addr-title" className="text-xs font-bold text-stone-800">
                            عنوان آدرس <span className="font-normal text-stone-400">(کوتاه)</span>
                          </label>
                          <div className="flex items-center gap-1">
                            {['منزل', 'محل کار', 'سایر'].map((preset) => (
                              <button
                                key={preset}
                                type="button"
                                onClick={() => setAddrTitle(preset)}
                                className={`min-h-8 cursor-pointer rounded-full px-2.5 py-1 text-[10px] font-bold transition ${
                                  addrTitle.trim() === preset
                                    ? 'bg-[var(--brand-primary)] text-white'
                                    : 'bg-stone-100 text-stone-600 hover:bg-pink-50 hover:text-[var(--brand-primary)]'
                                }`}
                              >
                                {preset}
                              </button>
                            ))}
                          </div>
                        </div>
                        <input
                          id="account-addr-title"
                          type="text"
                          required
                          maxLength={60}
                          value={addrTitle}
                          onChange={(e) => setAddrTitle(e.target.value)}
                          placeholder="مثلاً: منزل یا محل کار"
                          className="h-10 w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 text-base font-medium text-stone-900 outline-none placeholder:font-normal placeholder:text-stone-400 focus:border-[var(--brand-primary)] focus:bg-white sm:text-xs"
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
                              }}
                              className="cursor-pointer whitespace-nowrap rounded-md bg-amber-600 px-2 py-0.5 text-white hover:bg-amber-700"
                            >
                              انتقال به نشانی کامل
                            </button>
                          </div>
                        )}
                      </div>
                      <label className="block space-y-1">
                        <span className="block text-xs font-bold text-stone-800">نام و نام خانوادگی گیرنده</span>
                        <input
                          type="text"
                          required
                          value={addrRecipient}
                          onChange={(e) => setAddrRecipient(e.target.value)}
                          placeholder="نام کامل گیرنده بسته"
                          className="h-10 w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 text-base outline-none focus:border-[var(--brand-primary)] focus:bg-white sm:text-xs"
                        />
                      </label>
                      <IranLocationSelect
                        province={addrProvince}
                        city={addrCity}
                        onProvinceChange={setAddrProvince}
                        onCityChange={setAddrCity}
                        selectClassName="h-10 w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 text-xs outline-none focus:border-[var(--brand-primary)] focus:bg-white"
                      />
                      <label className="block space-y-1">
                        <span className="block text-xs font-bold text-stone-800">شماره تماس گیرنده</span>
                        <input
                          type="text"
                          required
                          dir="ltr"
                          inputMode="tel"
                          maxLength={11}
                          value={addrPhone}
                          onChange={(e) => setAddrPhone(e.target.value)}
                          placeholder="09123456789"
                          className="h-10 w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 text-left font-mono text-base outline-none placeholder:text-right placeholder:font-sans focus:border-[var(--brand-primary)] focus:bg-white sm:text-xs"
                        />
                      </label>
                      <label className="block space-y-1">
                        <span className="block text-xs font-bold text-stone-800">
                          کد پستی <span className="font-normal text-stone-400">(اختیاری)</span>
                        </span>
                        <input
                          type="text"
                          dir="ltr"
                          inputMode="numeric"
                          maxLength={10}
                          value={addrPostal}
                          onChange={(e) => setAddrPostal(normalizeDigits(e.target.value).replace(/\D/g, '').slice(0, 10))}
                          placeholder="۱۰ رقم بدون خط تیره"
                          className="h-10 w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 text-left font-mono text-base outline-none placeholder:text-right placeholder:font-sans focus:border-[var(--brand-primary)] focus:bg-white sm:text-xs"
                        />
                      </label>
                      <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50/80 px-3 py-2 text-[11px] font-bold leading-6 text-amber-800 sm:col-span-2">
                        <AlertTriangle className="mt-1 h-4 w-4 shrink-0 text-amber-600" />
                        <span>
                          در صورت وارد نکردن کد پستی صحیح و دقیق، احتمال مرجوع شدن بسته توسط اداره پست وجود دارد.
                        </span>
                      </div>
                      <label className="block space-y-1 sm:col-span-2">
                        <span className="block text-xs font-bold text-stone-800">نشانی کامل</span>
                        <textarea
                          rows={2}
                          required
                          value={addrFull}
                          onChange={(e) => setAddrFull(e.target.value)}
                          placeholder="خیابان، کوچه، پلاک، واحد"
                          className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-base outline-none focus:border-[var(--brand-primary)] focus:bg-white sm:text-xs"
                        />
                      </label>
                      <div className="flex flex-wrap gap-2 sm:col-span-2">
                        <button
                          type="submit"
                          className="flex-1 cursor-pointer rounded-xl bg-gradient-to-l from-[var(--brand-primary)] to-[var(--brand-primary-hover)] py-3 text-xs font-bold text-white shadow-sm"
                        >
                          {editingAddressId ? 'ذخیره تغییرات آدرس' : 'ذخیره آدرس جدید'}
                        </button>
                        {editingAddressId && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingAddressId(null);
                              setAddrTitle('منزل');
                              setAddrRecipient('');
                              setAddrPhone('');
                              setAddrPostal('');
                              setAddrFull('');
                            }}
                            className="cursor-pointer rounded-xl border border-stone-200 bg-white px-5 py-3 text-xs font-bold text-stone-600 transition hover:bg-stone-50"
                          >
                            انصراف
                          </button>
                        )}
                      </div>
                    </form>

                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                      {addresses.map((a) => {
                        const isEditing = editingAddressId === a.id;
                        return (
                          <div
                            key={a.id}
                            className={`flex items-start justify-between gap-3 rounded-3xl border bg-white p-4 text-xs shadow-2xs transition sm:p-5 ${
                              isEditing ? 'border-[var(--brand-primary)] ring-2 ring-pink-100' : 'border-stone-200/80'
                            }`}
                          >
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2 font-extrabold text-stone-900">
                                <MapPin className="h-3.5 w-3.5 shrink-0 text-[var(--brand-primary)]" />
                                <span className="break-words">{a.title} — {a.recipientName}</span>
                              </div>
                              <div className="mt-1.5 break-words leading-6 text-stone-600">
                                {a.province}، {a.city}، {a.fullAddress}
                              </div>
                              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-stone-400">
                                {a.recipientPhone && <bdi dir="ltr" className="tabular-nums">{a.recipientPhone}</bdi>}
                                {a.postalCode && <span className="tabular-nums">کد پستی: <bdi dir="ltr">{a.postalCode}</bdi></span>}
                              </div>
                            </div>
                            <div className="flex shrink-0 items-center gap-1.5">
                              <button
                                type="button"
                                title="ویرایش آدرس"
                                aria-label={`ویرایش آدرس ${a.title}`}
                                onClick={() => {
                                  setEditingAddressId(a.id);
                                  setAddrTitle(a.title || 'منزل');
                                  setAddrRecipient(a.recipientName || '');
                                  setAddrPhone(a.recipientPhone || '');
                                  setAddrProvince(a.province || 'تهران');
                                  setAddrCity(a.city || '');
                                  setAddrPostal(a.postalCode || '');
                                  setAddrFull(a.fullAddress || '');
                                  window.scrollTo({ top: 0, behavior: 'smooth' });
                                }}
                                className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl bg-stone-100 text-stone-600 transition hover:bg-pink-50 hover:text-[var(--brand-primary)]"
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                title="حذف آدرس"
                                aria-label={`حذف آدرس ${a.title}`}
                                onClick={() => {
                                  if (editingAddressId === a.id) setEditingAddressId(null);
                                  removeAddress(a.id);
                                }}
                                className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl bg-rose-50 text-rose-500 transition hover:bg-rose-100"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* 8. WISHLIST */}
                {activeTab === 'wishlist' && (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {wishlistLoading ? <p role="status">در حال دریافت قیمت‌ها…</p> : wishlistLoadFailed && (
                      <p className="col-span-full" role="alert">دریافت قیمت‌ها انجام نشد. <button className="font-bold text-brand" onClick={retryWishlist}>تلاش دوباره</button></p>
                    )}
                    {!wishlistLoading && (wishlistProducts.length === 0 ? (
                      <div className="col-span-full rounded-3xl border border-dashed border-stone-300 bg-white p-14 text-center text-sm text-stone-400">
                        لیست علاقه‌مندی‌های شما خالی است.
                      </div>
                    ) : (
                      wishlistProducts.map((p) => (
                        <div key={p.id} className="group overflow-hidden rounded-3xl border border-stone-200/80 bg-white p-3.5 shadow-2xs transition hover:-translate-y-0.5 hover:shadow-md">
                          {p.imageUrl && <img
                              src={p.imageUrl}
                              alt={p.title}
                              className="mb-3 aspect-[3/4] w-full rounded-2xl object-cover"
                            />}
                          <div className="break-words text-xs font-extrabold text-stone-900">
                            {p.slug ? <Link href={`/product/${p.slug}`} className="hover:text-brand">{p.title}</Link> : p.title}
                          </div>
                          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs font-black text-[var(--brand-primary)] tabular-nums">
                              {p.basePrice === undefined ? (wishlistLoadFailed ? 'قیمت در دسترس نیست' : 'محصول در دسترس نیست') : `${formatPrice(p.basePrice)} تومان`}
                            </span>
                            <button
                              type="button"
                              onClick={() => toggleWishlist(p.id, p.title)}
                              className="min-h-9 shrink-0 rounded-lg bg-rose-50 px-3 py-1.5 text-[11px] font-bold text-rose-600 hover:bg-rose-100"
                            >
                              حذف
                            </button>
                          </div>
                        </div>
                      ))
                    ))}
                  </div>
                )}

                {/* 9. PROFILE */}
                {activeTab === 'profile' && (
                  <form
                    onSubmit={async (event) => {
                      event.preventDefault();
                      if (!edits || savingProfile) return;
                      setSavingProfile(true);
                      try {
                        const { firstName, lastName, email } = edits;
                        if (await updateProfile({ firstName, lastName, email })) setDraft(undefined);
                      } finally {
                        setSavingProfile(false);
                      }
                    }}
                    className="space-y-4 rounded-3xl border border-stone-200/80 bg-white p-4 shadow-2xs sm:p-6"
                  >
                    <h3 className="text-sm font-black text-stone-900">ویرایش اطلاعات شخصی</h3>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label className="mb-1.5 block text-xs font-bold text-stone-700">نام</label>
                        <input
                          type="text"
                          value={edits?.firstName ?? user.firstName ?? ''}
                          disabled={savingProfile}
                          onChange={event => setDraft({ ...edits, userId: user.id, firstName: event.target.value })}
                          className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-base outline-none focus:border-[var(--brand-primary)] focus:bg-white sm:text-xs"
                        />
                      </div>
                      <div>
                        <label className="mb-1.5 block text-xs font-bold text-stone-700">نام خانوادگی</label>
                        <input
                          type="text"
                          value={edits?.lastName ?? user.lastName ?? ''}
                          disabled={savingProfile}
                          onChange={event => setDraft({ ...edits, userId: user.id, lastName: event.target.value })}
                          className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-base outline-none focus:border-[var(--brand-primary)] focus:bg-white sm:text-xs"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="mb-1.5 block text-xs font-bold text-stone-700">ایمیل</label>
                        <input
                          type="email"
                          dir="ltr"
                          value={edits?.email ?? user.email ?? ''}
                          disabled={savingProfile}
                          onChange={event => setDraft({ ...edits, userId: user.id, email: event.target.value })}
                          className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-base outline-none focus:border-[var(--brand-primary)] focus:bg-white sm:text-xs"
                        />
                      </div>
                    </div>
                    <button
                      type="submit"
                      disabled={savingProfile || !edits}
                      className="min-h-11 w-full rounded-2xl bg-gradient-to-l from-[var(--brand-primary)] to-[var(--brand-primary-hover)] px-7 py-3 text-xs font-bold text-white shadow-md hover:brightness-110 disabled:opacity-50 sm:w-auto"
                    >
                      {savingProfile ? 'در حال ذخیره…' : 'ذخیره اطلاعات حساب'}
                    </button>
                  </form>
                )}
              </motion.div>
            </AnimatePresence>
          </main>
        </div>
      </div>
    </div>
  );
}
