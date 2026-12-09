'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import {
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
import { useCart } from '@/context/CartContext';
import { FALLBACK_PRODUCTS, formatToman as formatPrice } from '@/lib/catalog';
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

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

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
  totalAmount: number;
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
    addresses,
    orders: localOrders,
    wishlistIds,
    sendOtp,
    verifyOtp,
    updateProfile,
    saveSizeProfile,
    refreshProfile,
    logout,
    addAddress,
    removeAddress,
    toggleWishlist,
  } = useAuth();
  const { addItem } = useCart();

  // OTP Login State
  const [phone, setPhone] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [devCodeHint, setDevCodeHint] = useState<string | undefined>();

  // Account Tabs & Live Data
  const [activeTab, setActiveTab] = useState<AccountTab>('dashboard');
  const [liveOrders, setLiveOrders] = useState<LiveOrder[]>([]);
  const [walletBalance, setWalletBalance] = useState(0);
  const [loyaltyPoints, setLoyaltyPoints] = useState(0);
  const [walletTxs, setWalletTxs] = useState<WalletTx[]>([]);
  const [returns, setReturns] = useState<CustomerReturn[]>([]);
  const [alerts, setAlerts] = useState<CustomerStockAlert[]>([]);
  const [tickets, setTickets] = useState<CustomerTicket[]>([]);
  const [myReviews, setMyReviews] = useState<CustomerReview[]>([]);

  // Profile Form
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');

  // New Address Form
  const [addrTitle, setAddrTitle] = useState('منزل');
  const [addrRecipient, setAddrRecipient] = useState('');
  const [addrPhone, setAddrPhone] = useState('');
  const [addrProvince, setAddrProvince] = useState('تهران');
  const [addrCity, setAddrCity] = useState('تهران');
  const [addrPostal, setAddrPostal] = useState('');
  const [addrFull, setAddrFull] = useState('');

  const loadAccountData = useCallback(async () => {
    if (!token || token.startsWith('dev-jwt-')) return;
    const headers = { Authorization: `Bearer ${token}` };
    try {
      const [ordRes, walRes, retRes, alertRes, tickRes, revRes] = await Promise.all([
        fetch(`${API_BASE}/orders/my`, { headers }),
        fetch(`${API_BASE}/account/wallet`, { headers }),
        fetch(`${API_BASE}/account/returns`, { headers }),
        fetch(`${API_BASE}/account/stock-alerts`, { headers }),
        fetch(`${API_BASE}/account/tickets`, { headers }),
        fetch(`${API_BASE}/account/reviews`, { headers }),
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
      if (revRes.ok) setMyReviews(await revRes.json());
    } catch {
      // keep local fallback
    }
  }, [token]);

  useEffect(() => {
    if (user) {
      setFirstName(user.firstName || '');
      setLastName(user.lastName || '');
      setEmail(user.email || '');
      setWalletBalance(user.walletBalance ?? 0);
      setLoyaltyPoints(user.loyaltyPoints ?? 0);
    }
  }, [user]);

  useEffect(() => {
    if (isAuthenticated) {
      refreshProfile();
      loadAccountData();
    }
  }, [isAuthenticated, loadAccountData]);

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await sendOtp(phone.trim());
    if (res.ok) {
      setOtpSent(true);
      setDevCodeHint(res.devCode);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await verifyOtp(phone.trim(), otpCode.trim());
    if (ok) {
      setOtpSent(false);
      setOtpCode('');
    }
  };

  // LUXURY BOUTIQUE OTP LOGIN
  if (!isAuthenticated || !user) {
    return (
      <div className="min-h-[75vh] bg-gradient-to-b from-[#FAFAF9] via-pink-50/30 to-[#FAFAF9] px-4 py-14">
        <div className="mx-auto grid max-w-4xl overflow-hidden rounded-3xl border border-stone-200/80 bg-white shadow-2xl shadow-stone-200/70 md:grid-cols-2">
          {/* Brand Showcase Side */}
          <div className="relative flex flex-col justify-between bg-gradient-to-br from-[#1C1917] via-[#27201d] to-[#141210] p-8 text-white">
            <div className="pointer-events-none absolute -left-16 -top-16 h-52 w-52 rounded-full bg-[#e4097f]/25 blur-3xl" />
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-3 py-1 text-[11px] font-bold text-amber-300">
                <Crown className="h-3.5 w-3.5" /> باشگاه مشتریان حجاب‌سرای چارقد
              </span>
              <h2 className="mt-4 text-2xl font-black leading-snug">
                تجربه خریدی اصیل، هوشمند و اختصاصی
              </h2>
              <p className="mt-2 text-xs leading-6 text-stone-300">
                با ورود به حساب کاربری، از پروفایل سایز اختصاصی، پیگیری لحظه‌ای سفارش‌ها، کیف پول و امتیاز باشگاه مشتریان بهره‌مند شوید.
              </p>
            </div>

            <div className="mt-8 space-y-2.5 text-xs text-stone-200">
              <div className="flex items-center gap-2.5 rounded-xl bg-white/5 px-3.5 py-2.5">
                <Sparkles className="h-4 w-4 text-[#ff5ca8]" />
                پیشنهاد هوشمند قد چادر و عبا در تمام محصولات
              </div>
              <div className="flex items-center gap-2.5 rounded-xl bg-white/5 px-3.5 py-2.5">
                <ArrowRightLeft className="h-4 w-4 text-amber-300" />
                ضمانت تعویض سایز آنلاین و بازگشت وجه آنی به کیف پول
              </div>
            </div>
          </div>

          {/* OTP Form Side */}
          <div className="flex flex-col justify-center p-8 sm:p-10">
            <div className="mb-6">
              <h1 className="text-xl font-black text-stone-900">ورود یا ثبت‌نام سریع</h1>
              <p className="mt-1 text-xs text-stone-500">
                شماره موبایل خود را وارد کنید تا کد تایید ۶ رقمی ارسال شود
              </p>
            </div>

            {!otpSent ? (
              <form noValidate onSubmit={handleSendOtp} className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-stone-700">شماره موبایل</label>
                  <input
                    type="tel"
                    dir="ltr"
                    placeholder="09162913501"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full rounded-2xl border border-stone-200 bg-stone-50 px-4 py-3.5 text-center text-sm font-black tracking-widest outline-none transition focus:border-[#e4097f] focus:bg-white focus:ring-4 focus:ring-pink-500/10"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full rounded-2xl bg-gradient-to-l from-[#e4097f] to-[#c5076d] py-3.5 text-sm font-bold text-white shadow-lg shadow-pink-500/20 transition hover:brightness-110"
                >
                  دریافت کد تایید پیامکی
                </button>
                <div className="rounded-xl bg-stone-50 p-3 text-center text-[11px] text-stone-500">
                  شماره تست پنل مدیریت: <b className="font-mono text-stone-900">09162913501</b>
                </div>
              </form>
            ) : (
              <form noValidate onSubmit={handleVerifyOtp} className="space-y-4">
                {devCodeHint && (
                  <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-3 text-center text-xs font-bold text-emerald-700">
                    کد تایید محیط توسعه: <span className="font-mono text-base">{devCodeHint}</span>
                  </div>
                )}
                <input
                  type="text"
                  dir="ltr"
                  maxLength={6}
                  placeholder="کد ۶ رقمی"
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value)}
                  className="w-full rounded-2xl border border-stone-200 bg-stone-50 px-4 py-3.5 text-center font-mono text-xl font-black tracking-[0.45em] outline-none focus:border-[#e4097f] focus:bg-white"
                />
                <button
                  type="submit"
                  className="w-full rounded-2xl bg-[#1C1917] py-3.5 text-sm font-bold text-white shadow-md transition hover:bg-[#e4097f]"
                >
                  تایید و ورود به حساب
                </button>
                <button
                  type="button"
                  onClick={() => setOtpSent(false)}
                  className="w-full text-center text-xs font-bold text-stone-500 hover:text-stone-900"
                >
                  ویرایش شماره موبایل
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    );
  }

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

  const wishlistProducts = FALLBACK_PRODUCTS.filter((p) => wishlistIds.includes(p.id));

  const handleReorder = (order: LiveOrder) => {
    for (const item of order.items) {
      addItem({
        productId: item.productId,
        slug: item.productId,
        title: item.titleSnapshot,
        unitPrice: item.unitPrice,
        imageUrl: '/images/products/laya-2.webp',
        variantLabel: item.variantLabelSnapshot || undefined,
        quantity: item.quantity,
        maxStock: 10,
      });
    }
    toast.success('اقلام سفارش مجدداً به سبد خرید اضافه شد.');
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addrRecipient.trim() || !addrProvince.trim() || !addrCity.trim() || !addrFull.trim()) {
      toast.error('نام گیرنده، استان، شهر و نشانی کامل را وارد کنید.');
      return;
    }
    const phone = addrPhone.trim() || user.phone;
    if (!/^09\d{9}$/.test(phone)) {
      toast.error('شماره موبایل گیرنده معتبر نیست');
      return;
    }
    if (!/^\d{10}$/.test(addrPostal.trim())) {
      toast.error('کد پستی باید ۱۰ رقم باشد');
      return;
    }
    await addAddress({
      title: addrTitle || 'منزل',
      recipientName: addrRecipient,
      recipientPhone: phone,
      province: addrProvince,
      city: addrCity,
      postalCode: addrPostal.trim(),
      fullAddress: addrFull,
      isDefault: addresses.length === 0,
    });
    setAddrRecipient('');
    setAddrFull('');
    setAddrPostal('');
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
    <div className="min-h-screen bg-[#F7F6F4] pb-16 pt-8">
      <div className="container mx-auto max-w-7xl px-4">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Luxury Sidebar */}
          <aside className="space-y-4 lg:col-span-3">
            {/* VIP Member Card */}
            <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#1C1917] via-[#2a2320] to-[#141210] p-5 text-white shadow-xl">
              <div className="pointer-events-none absolute -left-10 -top-10 h-32 w-32 rounded-full bg-[#e4097f]/30 blur-2xl" />
              <div className="relative flex items-center gap-3.5">
                <div className="flex h-13 w-13 items-center justify-center rounded-2xl bg-gradient-to-br from-[#e4097f] to-amber-500 text-lg font-black text-white shadow-lg">
                  {(user.firstName || 'چ')[0]}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1 text-[10px] font-bold text-amber-300">
                    <Crown className="h-3 w-3" /> عضو ویژه چارقد
                  </div>
                  <div className="truncate text-sm font-black">
                    {[user.firstName, user.lastName].filter(Boolean).join(' ') || 'کاربر چارقد'}
                  </div>
                  <div className="font-mono text-[11px] text-stone-400">{user.phone}</div>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2 border-t border-white/10 pt-3.5 text-center">
                <div className="rounded-xl bg-white/5 p-2">
                  <div className="text-[10px] text-stone-400">کیف پول</div>
                  <div className="mt-0.5 text-xs font-black text-emerald-400">
                    {formatPrice(walletBalance)} <span className="text-[9px]">ت</span>
                  </div>
                </div>
                <div className="rounded-xl bg-white/5 p-2">
                  <div className="text-[10px] text-stone-400">قد پیشنهادی</div>
                  <div className="mt-0.5 text-xs font-black text-[#ff5ca8]">
                    {user.recommendedSize ? `قد ${user.recommendedSize}` : 'ثبت نشده'}
                  </div>
                </div>
              </div>

              {(user.role === 'ADMIN' || user.role === 'STAFF') && (
                <Link
                  href="/admin"
                  className="mt-3.5 flex w-full items-center justify-center gap-1.5 rounded-xl bg-gradient-to-l from-amber-500 to-amber-600 py-2.5 text-xs font-black text-stone-950 shadow-md transition hover:brightness-110"
                >
                  <ShieldCheck className="h-4 w-4" />
                  ورود به پنل مدیریت فروشگاه
                </Link>
              )}
            </div>

            {/* Navigation Menu */}
            <nav className="rounded-3xl border border-stone-200/80 bg-white p-2.5 shadow-2xs">
              <div className="space-y-1">
                {tabs.map((t) => {
                  const isActive = activeTab === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setActiveTab(t.id)}
                      className={`flex w-full items-center justify-between rounded-2xl px-3.5 py-2.5 text-xs font-bold transition-all ${
                        isActive
                          ? 'bg-gradient-to-l from-[#e4097f] to-[#c5076d] text-white shadow-md shadow-pink-500/20'
                          : 'text-stone-600 hover:bg-stone-50 hover:text-stone-900'
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <span className={isActive ? 'text-white' : 'text-stone-400'}>{t.icon}</span>
                        {t.label}
                      </span>
                      {t.count ? (
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-black ${
                            isActive ? 'bg-white/20 text-white' : 'bg-pink-50 text-[#e4097f]'
                          }`}
                        >
                          {t.count}
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
              <div className="mt-2 border-t border-stone-100 pt-2">
                <button
                  type="button"
                  onClick={logout}
                  className="flex w-full items-center gap-2.5 rounded-2xl px-3.5 py-2.5 text-xs font-bold text-rose-600 transition hover:bg-rose-50"
                >
                  <LogOut className="h-4 w-4" />
                  خروج از حساب کاربری
                </button>
              </div>
            </nav>
          </aside>

          {/* Main Content Area */}
          <main className="lg:col-span-9">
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
                    <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                      <button
                        type="button"
                        onClick={() => setActiveTab('wallet')}
                        className="group rounded-3xl border border-stone-200/80 bg-white p-5 text-right shadow-2xs transition hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md"
                      >
                        <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
                          <Wallet className="h-5 w-5" />
                        </div>
                        <div className="mt-3 text-xs font-semibold text-stone-500">موجودی کیف پول</div>
                        <div className="mt-1 text-lg font-black text-stone-900">
                          {formatPrice(walletBalance)} <span className="text-[10px] font-normal text-stone-400">تومان</span>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => setActiveTab('wallet')}
                        className="group rounded-3xl border border-stone-200/80 bg-white p-5 text-right shadow-2xs transition hover:-translate-y-0.5 hover:border-amber-300 hover:shadow-md"
                      >
                        <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
                          <Crown className="h-5 w-5" />
                        </div>
                        <div className="mt-3 text-xs font-semibold text-stone-500">امتیاز باشگاه VIP</div>
                        <div className="mt-1 text-lg font-black text-stone-900">{loyaltyPoints} امتیاز</div>
                      </button>

                      <button
                        type="button"
                        onClick={() => setActiveTab('orders')}
                        className="group rounded-3xl border border-stone-200/80 bg-white p-5 text-right shadow-2xs transition hover:-translate-y-0.5 hover:border-pink-300 hover:shadow-md"
                      >
                        <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-pink-50 text-[#e4097f]">
                          <ShoppingBag className="h-5 w-5" />
                        </div>
                        <div className="mt-3 text-xs font-semibold text-stone-500">سفارش‌های من</div>
                        <div className="mt-1 text-lg font-black text-stone-900">{allOrders.length} سفارش</div>
                      </button>

                      <button
                        type="button"
                        onClick={() => setActiveTab('size-profile')}
                        className="group rounded-3xl border border-stone-200/80 bg-white p-5 text-right shadow-2xs transition hover:-translate-y-0.5 hover:border-pink-300 hover:shadow-md"
                      >
                        <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-stone-100 text-stone-800">
                          <Ruler className="h-5 w-5" />
                        </div>
                        <div className="mt-3 text-xs font-semibold text-stone-500">قد پیشنهادی</div>
                        <div className="mt-1 text-lg font-black text-[#e4097f]">
                          {user.recommendedSize ? `قد ${user.recommendedSize}` : 'تنظیم کنید'}
                        </div>
                      </button>
                    </div>

                    {/* Smart Size Banner */}
                    <div className="relative overflow-hidden rounded-3xl bg-gradient-to-l from-[#1C1917] to-[#2e2420] p-6 text-white shadow-lg">
                      <div className="pointer-events-none absolute -left-10 -bottom-10 h-40 w-40 rounded-full bg-[#e4097f]/30 blur-2xl" />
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
                          className="inline-flex items-center gap-1.5 rounded-2xl bg-[#e4097f] px-5 py-3 text-xs font-bold text-white shadow-md transition hover:bg-[#c5076d]"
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
                    {allOrders.length === 0 ? (
                      <div className="rounded-3xl border border-dashed border-stone-300 bg-white p-14 text-center">
                        <Package className="mx-auto mb-3 h-12 w-12 text-stone-300" />
                        <p className="text-sm font-extrabold text-stone-700">هنوز سفارشی ثبت نکرده‌اید</p>
                        <p className="mt-1 text-xs text-stone-400">کلکسیون جدید چادر و مانتو عبایی چارقد را ببینید</p>
                        <Link
                          href="/shop"
                          className="mt-4 inline-flex items-center gap-1.5 rounded-2xl bg-[#e4097f] px-6 py-2.5 text-xs font-bold text-white shadow-md"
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
                          <div key={order.id} className="rounded-3xl border border-stone-200/80 bg-white p-6 shadow-2xs">
                            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-4">
                              <div>
                                <span className="rounded-xl bg-stone-100 px-3 py-1 font-mono text-sm font-black text-stone-900">
                                  {order.orderNumber}
                                </span>
                                <span className="mr-3 text-xs text-stone-400">
                                  {new Date(order.createdAt).toLocaleDateString('fa-IR')}
                                </span>
                              </div>
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="ml-2 text-base font-black text-[#e4097f]">
                                  {formatPrice(order.totalAmount)} <span className="text-[11px] font-normal">تومان</span>
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleReorder(order)}
                                  className="flex items-center gap-1.5 rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2 text-xs font-bold text-stone-700 transition hover:border-stone-300 hover:bg-stone-100"
                                >
                                  <RefreshCw className="h-3.5 w-3.5" /> خرید مجدد
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setActiveTab('returns')}
                                  className="rounded-xl bg-pink-50 px-3.5 py-2 text-xs font-bold text-[#e4097f] transition hover:bg-pink-100"
                                >
                                  تعویض سایز / مرجوعی
                                </button>
                              </div>
                            </div>

                            {/* Connected Visual Order Timeline */}
                            {order.status !== 'CANCELLED' && (
                              <div className="relative mb-6 px-2 pt-2">
                                <div className="absolute left-8 right-8 top-5.5 h-1 rounded-full bg-stone-100">
                                  <div
                                    style={{ width: `${progressPct}%` }}
                                    className="h-full rounded-full bg-gradient-to-l from-emerald-500 to-teal-400 transition-all duration-500"
                                  />
                                </div>
                                <div className="relative grid grid-cols-5 gap-2">
                                  {TIMELINE_STEPS.map((st, idx) => {
                                    const done = idx <= stepIndex;
                                    const current = idx === stepIndex;
                                    return (
                                      <div key={st.key} className="text-center">
                                        <div
                                          className={`mx-auto mb-2 flex h-8 w-8 items-center justify-center rounded-full text-xs font-black transition ${
                                            done
                                              ? 'bg-emerald-500 text-white shadow-md shadow-emerald-500/25'
                                              : 'border-2 border-stone-200 bg-white text-stone-400'
                                          } ${current ? 'ring-4 ring-emerald-100' : ''}`}
                                        >
                                          {done ? <CheckCircle2 className="h-4 w-4" /> : idx + 1}
                                        </div>
                                        <div className={`text-[11px] font-bold ${done ? 'text-stone-900' : 'text-stone-400'}`}>
                                          {st.label}
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            )}

                            {order.trackingCode && (
                              <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-xs">
                                <span className="font-bold text-emerald-900">
                                  کد رهگیری پستی: <span className="font-mono text-sm">{order.trackingCode}</span>
                                </span>
                                <div className="flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      navigator.clipboard.writeText(order.trackingCode || '');
                                      toast.success('کد رهگیری کپی شد.');
                                    }}
                                    className="flex items-center gap-1 rounded-xl bg-white px-3 py-1.5 font-bold text-emerald-700 shadow-2xs"
                                  >
                                    <Copy className="h-3.5 w-3.5" /> کپی
                                  </button>
                                  <a
                                    href="https://tracking.post.ir/"
                                    target="_blank"
                                    rel="noreferrer"
                                    className="flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 font-bold text-white"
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
                      className="grid grid-cols-1 gap-3 rounded-3xl border border-stone-200/80 bg-white p-6 shadow-2xs sm:grid-cols-2"
                    >
                      <input
                        type="text"
                        required
                        value={addrTitle}
                        onChange={(e) => setAddrTitle(e.target.value)}
                        placeholder="عنوان (منزل / محل کار)"
                        className="rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-xs outline-none focus:border-[#e4097f] focus:bg-white"
                      />
                      <input
                        type="text"
                        required
                        value={addrRecipient}
                        onChange={(e) => setAddrRecipient(e.target.value)}
                        placeholder="نام و نام خانوادگی گیرنده"
                        className="rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-xs outline-none focus:border-[#e4097f] focus:bg-white"
                      />
                      <input
                        type="text"
                        required
                        value={addrProvince}
                        onChange={(e) => setAddrProvince(e.target.value)}
                        placeholder="استان"
                        className="rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-xs outline-none focus:border-[#e4097f] focus:bg-white"
                      />
                      <input
                        type="text"
                        required
                        value={addrCity}
                        onChange={(e) => setAddrCity(e.target.value)}
                        placeholder="شهر"
                        className="rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-xs outline-none focus:border-[#e4097f] focus:bg-white"
                      />
                      <input
                        type="text"
                        required
                        dir="ltr"
                        inputMode="tel"
                        value={addrPhone}
                        onChange={(e) => setAddrPhone(e.target.value)}
                        placeholder="شماره تماس گیرنده"
                        className="rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-xs outline-none focus:border-[#e4097f] focus:bg-white"
                      />
                      <input
                        type="text"
                        required
                        dir="ltr"
                        inputMode="numeric"
                        maxLength={10}
                        value={addrPostal}
                        onChange={(e) => setAddrPostal(e.target.value.replace(/\D/g, '').slice(0, 10))}
                        placeholder="کد پستی ۱۰ رقمی"
                        className="rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-xs outline-none focus:border-[#e4097f] focus:bg-white"
                      />
                      <textarea
                        rows={2}
                        required
                        value={addrFull}
                        onChange={(e) => setAddrFull(e.target.value)}
                        placeholder="نشانی کامل پستی..."
                        className="rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-xs outline-none focus:border-[#e4097f] focus:bg-white sm:col-span-2"
                      />
                      <button
                        type="submit"
                        className="rounded-xl bg-gradient-to-l from-[#e4097f] to-[#c5076d] py-3 text-xs font-bold text-white shadow-sm sm:col-span-2"
                      >
                        ذخیره آدرس جدید
                      </button>
                    </form>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {addresses.map((a) => (
                        <div key={a.id} className="flex items-start justify-between rounded-3xl border border-stone-200/80 bg-white p-5 text-xs shadow-2xs">
                          <div>
                            <div className="flex items-center gap-2 font-extrabold text-stone-900">
                              <MapPin className="h-3.5 w-3.5 text-[#e4097f]" />
                              {a.title} — {a.recipientName}
                            </div>
                            <div className="mt-1.5 leading-6 text-stone-600">
                              {a.province}، {a.city}، {a.fullAddress}
                            </div>
                            <div className="mt-1 text-[11px] text-stone-400">کد پستی: {a.postalCode}</div>
                          </div>
                          <button type="button" onClick={() => removeAddress(a.id)} className="rounded-xl bg-rose-50 p-2 text-rose-500 hover:bg-rose-100">
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* 8. WISHLIST */}
                {activeTab === 'wishlist' && (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {wishlistProducts.length === 0 ? (
                      <div className="col-span-full rounded-3xl border border-dashed border-stone-300 bg-white p-14 text-center text-sm text-stone-400">
                        لیست علاقه‌مندی‌های شما خالی است.
                      </div>
                    ) : (
                      wishlistProducts.map((p) => (
                        <div key={p.id} className="group overflow-hidden rounded-3xl border border-stone-200/80 bg-white p-3.5 shadow-2xs transition hover:-translate-y-0.5 hover:shadow-md">
                          <Link href={`/product/${p.slug}`}>
                            <img
                              src={p.imageUrl}
                              alt={p.title}
                              className="mb-3 aspect-[3/4] w-full rounded-2xl object-cover"
                            />
                            <div className="text-xs font-extrabold text-stone-900 group-hover:text-[#e4097f]">{p.title}</div>
                          </Link>
                          <div className="mt-2.5 flex items-center justify-between">
                            <span className="text-xs font-black text-[#e4097f]">
                              {formatPrice(p.basePrice)} تومان
                            </span>
                            <button
                              type="button"
                              onClick={() => toggleWishlist(p.id, p.title)}
                              className="rounded-lg bg-rose-50 px-2.5 py-1 text-[11px] font-bold text-rose-600 hover:bg-rose-100"
                            >
                              حذف
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                )}

                {/* 9. PROFILE */}
                {activeTab === 'profile' && (
                  <form
                    noValidate
                    onSubmit={async (e) => {
                      e.preventDefault();
                      await updateProfile({ firstName, lastName, email });
                    }}
                    className="space-y-4 rounded-3xl border border-stone-200/80 bg-white p-6 shadow-2xs"
                  >
                    <h3 className="text-sm font-black text-stone-900">ویرایش اطلاعات شخصی</h3>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label className="mb-1.5 block text-xs font-bold text-stone-700">نام</label>
                        <input
                          type="text"
                          value={firstName}
                          onChange={(e) => setFirstName(e.target.value)}
                          className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-xs outline-none focus:border-[#e4097f] focus:bg-white"
                        />
                      </div>
                      <div>
                        <label className="mb-1.5 block text-xs font-bold text-stone-700">نام خانوادگی</label>
                        <input
                          type="text"
                          value={lastName}
                          onChange={(e) => setLastName(e.target.value)}
                          className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-xs outline-none focus:border-[#e4097f] focus:bg-white"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="mb-1.5 block text-xs font-bold text-stone-700">ایمیل</label>
                        <input
                          type="email"
                          dir="ltr"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-xs outline-none focus:border-[#e4097f] focus:bg-white"
                        />
                      </div>
                    </div>
                    <button
                      type="submit"
                      className="rounded-2xl bg-gradient-to-l from-[#e4097f] to-[#c5076d] px-7 py-3 text-xs font-bold text-white shadow-md hover:brightness-110"
                    >
                      ذخیره اطلاعات حساب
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
