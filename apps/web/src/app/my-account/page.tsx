'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRightLeft,
  Bell,
  CheckCircle2,
  Copy,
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

  if (!isAuthenticated || !user) {
    return (
      <div className="container mx-auto max-w-md px-4 py-16">
        <div className="rounded-3xl border border-gray-200 bg-white p-8 shadow-sm">
          <div className="mb-6 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-pink-50 text-[#e4097f]">
              <User className="h-6 w-6" />
            </div>
            <h1 className="text-xl font-black text-gray-900">ورود / ثبت‌نام در حجاب‌سرای چارقد</h1>
            <p className="mt-1 text-xs text-gray-500">با شماره موبایل و کد تایید پیامکی (OTP) وارد شوید</p>
          </div>

          {!otpSent ? (
            <form noValidate onSubmit={handleSendOtp} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-bold text-gray-700">شماره موبایل</label>
                <input
                  type="tel"
                  dir="ltr"
                  placeholder="09162913501"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 text-center text-sm font-bold tracking-wider outline-none focus:border-[#e4097f]"
                />
              </div>
              <button
                type="submit"
                className="w-full rounded-xl bg-[#e4097f] py-3 text-sm font-bold text-white hover:bg-[#c5076d]"
              >
                ارسال کد تایید
              </button>
              <p className="text-center text-[11px] text-gray-400">
                شماره مدیر برای تست پنل مدیریت: <b className="font-mono text-gray-700">09162913501</b>
              </p>
            </form>
          ) : (
            <form noValidate onSubmit={handleVerifyOtp} className="space-y-4">
              {devCodeHint && (
                <div className="rounded-xl bg-emerald-50 p-3 text-center text-xs font-bold text-emerald-700">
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
                className="w-full rounded-xl border border-gray-200 px-4 py-3 text-center font-mono text-lg font-black tracking-[0.4em] outline-none focus:border-[#e4097f]"
              />
              <button
                type="submit"
                className="w-full rounded-xl bg-[#e4097f] py-3 text-sm font-bold text-white hover:bg-[#c5076d]"
              >
                ورود به حساب کاربری
              </button>
              <button
                type="button"
                onClick={() => setOtpSent(false)}
                className="w-full text-center text-xs text-gray-500 hover:text-gray-800"
              >
                تغییر شماره موبایل
              </button>
            </form>
          )}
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

  const handleAddAddress = (e: React.FormEvent) => {
    e.preventDefault();
    if (!addrRecipient.trim() || !addrFull.trim()) {
      toast.error('نام گیرنده و نشانی کامل را وارد کنید.');
      return;
    }
    addAddress({
      title: addrTitle || 'منزل',
      recipientName: addrRecipient,
      recipientPhone: addrPhone || user.phone,
      province: addrProvince,
      city: addrCity,
      postalCode: addrPostal || '1234567890',
      fullAddress: addrFull,
      isDefault: addresses.length === 0,
    });
    setAddrRecipient('');
    setAddrFull('');
    setAddrPostal('');
  };

  const tabs: Array<{ id: AccountTab; label: string; icon: React.ReactNode }> = [
    { id: 'dashboard', label: 'پیشخوان حساب', icon: <LayoutDashboard className="h-4 w-4" /> },
    { id: 'orders', label: 'سفارش‌های من', icon: <ShoppingBag className="h-4 w-4" /> },
    { id: 'size-profile', label: 'پروفایل سایز هوشمند', icon: <Ruler className="h-4 w-4" /> },
    { id: 'wallet', label: 'کیف پول و باشگاه', icon: <Wallet className="h-4 w-4" /> },
    { id: 'returns', label: 'مرجوعی و خبرم‌کن', icon: <ArrowRightLeft className="h-4 w-4" /> },
    { id: 'tickets', label: 'پشتیبانی و نظرات', icon: <MessageSquare className="h-4 w-4" /> },
    { id: 'addresses', label: 'آدرس‌ها', icon: <MapPin className="h-4 w-4" /> },
    { id: 'wishlist', label: 'علاقه‌مندی‌ها', icon: <Heart className="h-4 w-4" /> },
    { id: 'profile', label: 'اطلاعات حساب', icon: <User className="h-4 w-4" /> },
  ];

  return (
    <div className="min-h-screen bg-[#f8f9fb] pb-16 pt-6">
      <div className="container mx-auto max-w-7xl px-4">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-4">
          {/* Sidebar */}
          <aside className="space-y-4">
            <div className="rounded-2xl border border-gray-200 bg-white p-5">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-pink-50 text-lg font-black text-[#e4097f]">
                  {(user.firstName || 'چ')[0]}
                </div>
                <div>
                  <div className="text-sm font-extrabold text-gray-900">
                    {[user.firstName, user.lastName].filter(Boolean).join(' ') || 'کاربر چارقد'}
                  </div>
                  <div className="font-mono text-xs text-gray-500">{user.phone}</div>
                </div>
              </div>

              {user.recommendedSize && (
                <div className="mt-3 flex items-center justify-between rounded-xl bg-pink-50 px-3 py-2 text-xs">
                  <span className="flex items-center gap-1 font-bold text-[#e4097f]">
                    <Sparkles className="h-3.5 w-3.5" /> قد پیشنهادی شما:
                  </span>
                  <span className="font-black text-gray-900">قد {user.recommendedSize}</span>
                </div>
              )}

              {(user.role === 'ADMIN' || user.role === 'STAFF') && (
                <Link
                  href="/admin"
                  className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#1C1917] py-2.5 text-xs font-bold text-white hover:bg-gray-800"
                >
                  <ShieldCheck className="h-4 w-4 text-amber-400" />
                  ورود به پنل مدیریت فروشگاه
                </Link>
              )}
            </div>

            <nav className="rounded-2xl border border-gray-200 bg-white p-2">
              {tabs.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id)}
                  className={`flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-xs font-bold transition ${
                    activeTab === t.id
                      ? 'bg-[#e4097f] text-white'
                      : 'text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  {t.icon}
                  {t.label}
                </button>
              ))}
              <button
                type="button"
                onClick={logout}
                className="mt-1 flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-xs font-bold text-rose-600 hover:bg-rose-50"
              >
                <LogOut className="h-4 w-4" />
                خروج از حساب کاربری
              </button>
            </nav>
          </aside>

          {/* Main Content */}
          <main className="lg:col-span-3">
            {/* 1. DASHBOARD */}
            {activeTab === 'dashboard' && (
              <div className="space-y-6">
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                  <div className="rounded-2xl border border-gray-200 bg-white p-4">
                    <div className="text-xs text-gray-500">کیف پول</div>
                    <div className="mt-1.5 text-lg font-black text-emerald-600">
                      {formatPrice(walletBalance)} <span className="text-[10px]">تومان</span>
                    </div>
                  </div>
                  <div className="rounded-2xl border border-gray-200 bg-white p-4">
                    <div className="text-xs text-gray-500">امتیاز باشگاه</div>
                    <div className="mt-1.5 text-lg font-black text-amber-600">{loyaltyPoints} امتیاز</div>
                  </div>
                  <div className="rounded-2xl border border-gray-200 bg-white p-4">
                    <div className="text-xs text-gray-500">سفارش‌های من</div>
                    <div className="mt-1.5 text-lg font-black text-gray-900">{allOrders.length}</div>
                  </div>
                  <div className="rounded-2xl border border-gray-200 bg-white p-4">
                    <div className="text-xs text-gray-500">قد پیشنهادی</div>
                    <div className="mt-1.5 text-lg font-black text-[#e4097f]">
                      {user.recommendedSize ? `قد ${user.recommendedSize}` : 'ثبت نشده'}
                    </div>
                  </div>
                </div>

                {!user.recommendedSize && (
                  <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-gradient-to-l from-pink-50 to-amber-50 p-5 border border-pink-100">
                    <div>
                      <div className="text-sm font-extrabold text-gray-900">
                        پروفایل سایز و قد خود را تنظیم کنید!
                      </div>
                      <p className="mt-0.5 text-xs text-gray-600">
                        تا در تمام مدل‌های چادر و عبا، سایز دقیق شما به‌صورت هوشمند نمایش داده شود.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab('size-profile')}
                      className="rounded-xl bg-[#e4097f] px-4 py-2 text-xs font-bold text-white"
                    >
                      تنظیم سایز هوشمند
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* 2. ORDERS WITH VISUAL TIMELINE & REORDER */}
            {activeTab === 'orders' && (
              <div className="space-y-4">
                {allOrders.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-gray-200 bg-white p-12 text-center">
                    <Package className="mx-auto mb-2 h-10 w-10 text-gray-300" />
                    <p className="text-sm font-bold text-gray-600">هنوز سفارشی ثبت نکرده‌اید.</p>
                    <Link
                      href="/shop"
                      className="mt-3 inline-block rounded-xl bg-[#e4097f] px-5 py-2 text-xs font-bold text-white"
                    >
                      مشاهده فروشگاه
                    </Link>
                  </div>
                ) : (
                  allOrders.map((order) => {
                    const stepIndex = Math.max(
                      0,
                      TIMELINE_STEPS.findIndex((s) => s.key === order.status),
                    );
                    return (
                      <div key={order.id} className="rounded-2xl border border-gray-200 bg-white p-5">
                        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 pb-3">
                          <div>
                            <span className="font-mono text-sm font-black text-gray-900">
                              {order.orderNumber}
                            </span>
                            <span className="mr-3 text-xs text-gray-400">
                              {new Date(order.createdAt).toLocaleDateString('fa-IR')}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-black text-[#e4097f]">
                              {formatPrice(order.totalAmount)} تومان
                            </span>
                            <button
                              type="button"
                              onClick={() => handleReorder(order)}
                              className="flex items-center gap-1 rounded-xl border border-gray-200 px-3 py-1.5 text-xs font-bold text-gray-700 hover:bg-gray-50"
                            >
                              <RefreshCw className="h-3.5 w-3.5" /> خرید مجدد
                            </button>
                            <button
                              type="button"
                              onClick={() => setActiveTab('returns')}
                              className="rounded-xl bg-pink-50 px-3 py-1.5 text-xs font-bold text-[#e4097f] hover:bg-pink-100"
                            >
                              تعویض سایز / مرجوعی
                            </button>
                          </div>
                        </div>

                        {/* Order Visual Timeline */}
                        {order.status !== 'CANCELLED' && (
                          <div className="mb-4 grid grid-cols-5 gap-2">
                            {TIMELINE_STEPS.map((st, idx) => {
                              const done = idx <= stepIndex;
                              return (
                                <div key={st.key} className="text-center">
                                  <div
                                    className={`mx-auto mb-1.5 flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-bold ${
                                      done
                                        ? 'bg-emerald-500 text-white'
                                        : 'bg-gray-100 text-gray-400'
                                    }`}
                                  >
                                    {done ? <CheckCircle2 className="h-4 w-4" /> : idx + 1}
                                  </div>
                                  <div
                                    className={`text-[10px] font-bold ${
                                      done ? 'text-gray-900' : 'text-gray-400'
                                    }`}
                                  >
                                    {st.label}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}

                        {order.trackingCode && (
                          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-emerald-50 px-3 py-2 text-xs">
                            <span className="font-bold text-emerald-800">
                              کد رهگیری پستی: <span className="font-mono">{order.trackingCode}</span>
                            </span>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  navigator.clipboard.writeText(order.trackingCode || '');
                                  toast.success('کد رهگیری کپی شد.');
                                }}
                                className="flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 font-bold text-emerald-700"
                              >
                                <Copy className="h-3.5 w-3.5" /> کپی
                              </button>
                              <a
                                href="https://tracking.post.ir/"
                                target="_blank"
                                rel="noreferrer"
                                className="flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 font-bold text-white"
                              >
                                رهگیری پست <ExternalLink className="h-3 w-3" />
                              </a>
                            </div>
                          </div>
                        )}

                        <div className="flex flex-wrap gap-2 text-xs text-gray-600">
                          {order.items.map((it) => (
                            <span key={it.id} className="rounded-lg bg-gray-50 px-2.5 py-1">
                              {it.titleSnapshot} {it.variantLabelSnapshot ? `(${it.variantLabelSnapshot})` : ''} × {it.quantity}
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
                  className="grid grid-cols-1 gap-3 rounded-2xl border border-gray-200 bg-white p-5 sm:grid-cols-2"
                >
                  <input
                    type="text"
                    value={addrTitle}
                    onChange={(e) => setAddrTitle(e.target.value)}
                    placeholder="عنوان (منزل / محل کار)"
                    className="rounded-xl border border-gray-200 px-3 py-2 text-xs"
                  />
                  <input
                    type="text"
                    value={addrRecipient}
                    onChange={(e) => setAddrRecipient(e.target.value)}
                    placeholder="نام و نام خانوادگی گیرنده"
                    className="rounded-xl border border-gray-200 px-3 py-2 text-xs"
                  />
                  <input
                    type="text"
                    value={addrProvince}
                    onChange={(e) => setAddrProvince(e.target.value)}
                    placeholder="استان"
                    className="rounded-xl border border-gray-200 px-3 py-2 text-xs"
                  />
                  <input
                    type="text"
                    value={addrCity}
                    onChange={(e) => setAddrCity(e.target.value)}
                    placeholder="شهر"
                    className="rounded-xl border border-gray-200 px-3 py-2 text-xs"
                  />
                  <input
                    type="text"
                    value={addrPhone}
                    onChange={(e) => setAddrPhone(e.target.value)}
                    placeholder="شماره تماس گیرنده"
                    className="rounded-xl border border-gray-200 px-3 py-2 text-xs"
                  />
                  <input
                    type="text"
                    value={addrPostal}
                    onChange={(e) => setAddrPostal(e.target.value)}
                    placeholder="کد پستی ۱۰ رقمی"
                    className="rounded-xl border border-gray-200 px-3 py-2 text-xs"
                  />
                  <textarea
                    rows={2}
                    value={addrFull}
                    onChange={(e) => setAddrFull(e.target.value)}
                    placeholder="نشانی کامل پستی..."
                    className="rounded-xl border border-gray-200 px-3 py-2 text-xs sm:col-span-2"
                  />
                  <button
                    type="submit"
                    className="rounded-xl bg-[#e4097f] py-2.5 text-xs font-bold text-white sm:col-span-2"
                  >
                    ذخیره آدرس جدید
                  </button>
                </form>

                <div className="space-y-2">
                  {addresses.map((a) => (
                    <div key={a.id} className="flex items-start justify-between rounded-2xl border border-gray-200 bg-white p-4 text-xs">
                      <div>
                        <div className="font-bold text-gray-900">
                          {a.title} — {a.recipientName}
                        </div>
                        <div className="mt-1 text-gray-600">
                          {a.province}، {a.city}، {a.fullAddress} (کد پستی: {a.postalCode})
                        </div>
                      </div>
                      <button type="button" onClick={() => removeAddress(a.id)} className="text-rose-500">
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
                  <div className="col-span-full rounded-2xl border border-dashed border-gray-200 bg-white p-10 text-center text-sm text-gray-500">
                    لیست علاقه‌مندی‌های شما خالی است.
                  </div>
                ) : (
                  wishlistProducts.map((p) => (
                    <div key={p.id} className="rounded-2xl border border-gray-200 bg-white p-3">
                      <Link href={`/product/${p.slug}`}>
                        <img
                          src={p.imageUrl}
                          alt={p.title}
                          className="mb-2 aspect-[3/4] w-full rounded-xl object-cover"
                        />
                        <div className="text-xs font-bold text-gray-900">{p.title}</div>
                      </Link>
                      <div className="mt-2 flex items-center justify-between">
                        <span className="text-xs font-black text-[#e4097f]">
                          {formatPrice(p.basePrice)} تومان
                        </span>
                        <button
                          type="button"
                          onClick={() => toggleWishlist(p.id, p.title)}
                          className="text-xs font-bold text-rose-500"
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
                className="space-y-4 rounded-2xl border border-gray-200 bg-white p-6"
              >
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-bold text-gray-700">نام</label>
                    <input
                      type="text"
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      className="w-full rounded-xl border border-gray-200 px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-gray-700">نام خانوادگی</label>
                    <input
                      type="text"
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      className="w-full rounded-xl border border-gray-200 px-3 py-2 text-xs"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-xs font-bold text-gray-700">ایمیل</label>
                    <input
                      type="email"
                      dir="ltr"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full rounded-xl border border-gray-200 px-3 py-2 text-xs"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="rounded-xl bg-[#e4097f] px-6 py-2.5 text-xs font-bold text-white hover:bg-[#c5076d]"
                >
                  ذخیره اطلاعات حساب
                </button>
              </form>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
