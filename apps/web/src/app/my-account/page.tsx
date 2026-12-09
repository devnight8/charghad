'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import {
  Copy,
  Heart,
  LayoutDashboard,
  LogOut,
  MapPin,
  Package,
  Plus,
  Shield,
  Smartphone,
  Trash2,
  User,
} from 'lucide-react';
import { useAuth, LocalOrderStatus } from '@/context/AuthContext';
import { FALLBACK_PRODUCTS, formatToman, SITE_ASSETS } from '@/lib/catalog';

const STATUS_LABELS: Record<LocalOrderStatus, { label: string; color: string }> = {
  PENDING_PAYMENT: { label: 'در انتظار پرداخت', color: 'bg-amber-100 text-amber-800' },
  PAID: { label: 'پرداخت شده', color: 'bg-emerald-100 text-emerald-700' },
  PROCESSING: { label: 'در حال آماده‌سازی', color: 'bg-blue-100 text-blue-700' },
  SHIPPED: { label: 'ارسال شده', color: 'bg-purple-100 text-purple-700' },
  DELIVERED: { label: 'تحویل داده شده', color: 'bg-green-100 text-green-800' },
  CANCELLED: { label: 'لغو شده', color: 'bg-red-100 text-red-700' },
};

export default function MyAccountPage() {
  const {
    user,
    addresses,
    orders,
    wishlistIds,
    sendOtp,
    verifyOtp,
    updateProfile,
    logout,
    addAddress,
    removeAddress,
    toggleWishlist,
  } = useAuth();

  // OTP Login state
  const [step, setStep] = useState<'phone' | 'code'>('phone');
  const [phone, setPhone] = useState('09162913501');
  const [otpCode, setOtpCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  // Dashboard tabs
  const [tab, setTab] = useState<'dashboard' | 'orders' | 'addresses' | 'wishlist' | 'profile'>(
    'dashboard',
  );
  const wishlistProducts = FALLBACK_PRODUCTS.filter((p) => wishlistIds.includes(p.id));
  const [firstName, setFirstName] = useState(user?.firstName || '');
  const [lastName, setLastName] = useState(user?.lastName || '');
  const [email, setEmail] = useState(user?.email || '');

  // New Address Form
  const [showAddrForm, setShowAddrForm] = useState(false);
  const [addrTitle, setAddrTitle] = useState('منزل');
  const [recipientName, setRecipientName] = useState('');
  const [recipientPhone, setRecipientPhone] = useState('');
  const [province, setProvince] = useState('خوزستان');
  const [city, setCity] = useState('اهواز');
  const [postalCode, setPostalCode] = useState('');
  const [fullAddress, setFullAddress] = useState('');

  useEffect(() => {
    if (user) {
      setFirstName(user.firstName || '');
      setLastName(user.lastName || '');
      setEmail(user.email || '');
    }
  }, [user]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const res = await sendOtp(phone.trim());
    setLoading(false);
    if (res.ok) {
      setStep('code');
      setCooldown(60);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const ok = await verifyOtp(phone.trim(), otpCode.trim());
    setLoading(false);
    if (ok) {
      setOtpCode('');
      setStep('phone');
    }
  };

  const handleAddAddress = (e: React.FormEvent) => {
    e.preventDefault();
    if (!recipientName.trim() || !fullAddress.trim()) {
      toast.error('لطفاً نام گیرنده و نشانی کامل را وارد کنید');
      return;
    }
    if (!/^\d{10}$/.test(postalCode.trim())) {
      toast.error('کد پستی باید دقیقاً ۱۰ رقم بدون خط تیره باشد');
      return;
    }
    addAddress({
      title: addrTitle.trim() || 'آدرس جدید',
      recipientName: recipientName.trim(),
      recipientPhone: recipientPhone.trim() || user?.phone || '',
      province,
      city,
      postalCode: postalCode.trim(),
      fullAddress: fullAddress.trim(),
      isDefault: addresses.length === 0,
    });
    setShowAddrForm(false);
    setRecipientName('');
    setPostalCode('');
    setFullAddress('');
  };

  if (!user) {
    return (
      <div className="store-container flex min-h-[70vh] items-center justify-center py-12">
        <div className="w-full max-w-md rounded-3xl border border-stone-200 bg-white p-8 shadow-xl">
          <div className="mb-6 flex flex-col items-center text-center">
            <img src={SITE_ASSETS.logoUrl} alt="چارقد" className="mb-4 h-10 w-auto" />
            <h1 className="text-xl font-black text-ink-heading">ورود یا ثبت‌نام در چارقد</h1>
            <p className="mt-1.5 text-xs text-ink-muted">
              {step === 'phone'
                ? 'شماره موبایل خود را وارد کنید تا کد تایید پیامکی ارسال شود.'
                : `کد ۶ رقمی ارسال‌شده به ${phone} را وارد کنید.`}
            </p>
          </div>

          {step === 'phone' ? (
            <form noValidate onSubmit={handleSendOtp} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-bold text-ink-heading">
                  شماره موبایل
                </label>
                <div className="relative">
                  <input
                    type="tel"
                    dir="ltr"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="09162913501"
                    className="h-12 w-full rounded-xl border border-line bg-surface pr-4 pl-11 text-left text-sm font-bold text-ink-heading focus:border-brand focus:outline-none"
                  />
                  <Smartphone className="absolute top-3.5 left-3.5 h-5 w-5 text-ink-muted" />
                </div>
                <p className="mt-1.5 text-[11px] text-ink-muted">
                  نکته تست: شماره <strong dir="ltr">09162913501</strong> با دسترسی <strong>مدیر (پنل ادمین)</strong> وارد می‌شود.
                </p>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="h-12 w-full cursor-pointer rounded-xl bg-brand text-sm font-bold text-white shadow-md transition hover:bg-brand-hover disabled:opacity-60"
              >
                {loading ? 'در حال ارسال...' : 'دریافت کد تایید'}
              </button>
            </form>
          ) : (
            <form noValidate onSubmit={handleVerifyOtp} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-bold text-ink-heading">
                  کد تایید ۶ رقمی
                </label>
                <input
                  type="text"
                  dir="ltr"
                  maxLength={6}
                  autoFocus
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value)}
                  placeholder="123456"
                  className="h-12 w-full rounded-xl border border-line bg-surface text-center text-lg font-black tracking-[0.5em] text-ink-heading focus:border-brand focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="h-12 w-full cursor-pointer rounded-xl bg-brand text-sm font-bold text-white shadow-md transition hover:bg-brand-hover disabled:opacity-60"
              >
                {loading ? 'در حال بررسی...' : 'ورود به حساب کاربری'}
              </button>

              <div className="flex items-center justify-between pt-2 text-xs">
                <button
                  type="button"
                  onClick={() => setStep('phone')}
                  className="cursor-pointer font-semibold text-ink-muted hover:text-brand"
                >
                  تغییر شماره موبایل
                </button>
                <button
                  type="button"
                  disabled={cooldown > 0}
                  onClick={() => sendOtp(phone)}
                  className="cursor-pointer font-bold text-brand disabled:text-ink-muted"
                >
                  {cooldown > 0 ? `ارسال مجدد (${cooldown} ثانیه)` : 'ارسال مجدد کد'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="store-container py-8">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Sidebar */}
        <aside className="space-y-4 lg:col-span-3">
          <div className="rounded-2xl border border-line-light bg-white p-5 shadow-sm">
            <div className="mb-5 flex items-center gap-3 border-b border-line-light pb-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-brand/10 text-lg font-black text-brand">
                {(user.firstName || 'ک')[0]}
              </div>
              <div>
                <p className="text-sm font-extrabold text-ink-heading">
                  {user.firstName} {user.lastName}
                </p>
                <p dir="ltr" className="text-xs text-ink-muted">
                  {user.phone}
                </p>
              </div>
            </div>

            <nav className="space-y-1.5">
              {[
                { id: 'dashboard', label: 'پیشخوان حساب', icon: LayoutDashboard },
                { id: 'orders', label: `سفارش‌های من (${orders.length})`, icon: Package },
                { id: 'addresses', label: `آدرس‌های ارسال (${addresses.length})`, icon: MapPin },
                { id: 'wishlist', label: `علاقه‌مندی‌ها (${wishlistProducts.length})`, icon: Heart },
                { id: 'profile', label: 'اطلاعات حساب کاربری', icon: User },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTab(item.id as typeof tab)}
                    className={`flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-xs font-bold transition ${
                      tab === item.id
                        ? 'bg-brand text-white'
                        : 'text-ink-title hover:bg-surface'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </button>
                );
              })}

              {user.role === 'ADMIN' && (
                <Link
                  href="/admin"
                  className="flex w-full items-center gap-2.5 rounded-xl bg-[#1C1917] px-3.5 py-2.5 text-xs font-bold text-amber-300 transition hover:bg-stone-800"
                >
                  <Shield className="h-4 w-4" />
                  <span>ورود به پنل مدیریت (Admin)</span>
                </Link>
              )}

              <button
                type="button"
                onClick={logout}
                className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-xs font-bold text-red-600 transition hover:bg-red-50"
              >
                <LogOut className="h-4 w-4" />
                <span>خروج از حساب</span>
              </button>
            </nav>
          </div>
        </aside>

        {/* Main Panel */}
        <div className="lg:col-span-9">
          {tab === 'dashboard' && (
            <div className="space-y-5">
              <div className="rounded-2xl bg-gradient-to-l from-brand via-brand-hover to-[#8a064d] p-6 text-white shadow-md">
                <h1 className="text-xl font-black">
                  سلام {user.firstName || 'همراه گرامی'} عزیز! خوش آمدید 🌸
                </h1>
                <p className="mt-1.5 text-xs text-white/85">
                  از این بخش می‌توانید سفارش‌های خود را لحظه‌ای پیگیری کنید، آدرس‌ها را مدیریت نمایید و لیست علاقه‌مندی‌های خود را ببینید.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <button
                  type="button"
                  onClick={() => setTab('orders')}
                  className="cursor-pointer rounded-2xl border border-line-light bg-white p-5 text-right shadow-sm transition hover:border-brand"
                >
                  <Package className="mb-2 h-6 w-6 text-brand" />
                  <p className="text-2xl font-black text-ink-heading">
                    {orders.length.toLocaleString('fa-IR')}
                  </p>
                  <p className="text-xs text-ink-muted">سفارش‌های ثبت‌شده</p>
                </button>
                <button
                  type="button"
                  onClick={() => setTab('addresses')}
                  className="cursor-pointer rounded-2xl border border-line-light bg-white p-5 text-right shadow-sm transition hover:border-brand"
                >
                  <MapPin className="mb-2 h-6 w-6 text-brand" />
                  <p className="text-2xl font-black text-ink-heading">
                    {addresses.length.toLocaleString('fa-IR')}
                  </p>
                  <p className="text-xs text-ink-muted">آدرس‌های ارسال</p>
                </button>
                <button
                  type="button"
                  onClick={() => setTab('wishlist')}
                  className="cursor-pointer rounded-2xl border border-line-light bg-white p-5 text-right shadow-sm transition hover:border-brand"
                >
                  <Heart className="mb-2 h-6 w-6 text-brand" />
                  <p className="text-2xl font-black text-ink-heading">
                    {wishlistProducts.length.toLocaleString('fa-IR')}
                  </p>
                  <p className="text-xs text-ink-muted">محصولات مورد علاقه</p>
                </button>
              </div>
            </div>
          )}

          {tab === 'wishlist' && (
            <div className="rounded-2xl border border-line-light bg-white p-6 shadow-sm">
              <h1 className="mb-5 text-lg font-extrabold text-ink-heading">محصولات مورد علاقه من</h1>
              {wishlistProducts.length === 0 ? (
                <p className="rounded-xl bg-surface p-8 text-center text-xs text-ink-muted">
                  هنوز محصولی به لیست علاقه‌مندی‌ها اضافه نکرده‌اید.
                </p>
              ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
                  {wishlistProducts.map((p) => (
                    <div
                      key={p.id}
                      className="flex flex-col overflow-hidden rounded-xl border border-line-light"
                    >
                      <Link href={`/product/${p.slug}`} className="aspect-[3/4] overflow-hidden bg-surface">
                        <img
                          src={p.imageUrl}
                          alt={p.title}
                          className="h-full w-full object-cover object-center"
                        />
                      </Link>
                      <div className="p-3">
                        <Link
                          href={`/product/${p.slug}`}
                          className="line-clamp-1 text-xs font-bold text-ink-heading hover:text-brand"
                        >
                          {p.title}
                        </Link>
                        <p className="mt-1 text-xs font-black text-brand">
                          {formatToman(p.basePrice)} تومان
                        </p>
                        <button
                          type="button"
                          onClick={() => toggleWishlist(p.id, p.title)}
                          className="mt-2.5 w-full cursor-pointer rounded-lg bg-surface py-1.5 text-[11px] font-bold text-red-600 hover:bg-red-50"
                        >
                          حذف از علاقه‌مندی
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'orders' && (
            <div className="rounded-2xl border border-line-light bg-white p-6 shadow-sm">
              <h1 className="mb-5 text-lg font-extrabold text-ink-heading">سفارش‌های من</h1>
              {orders.length === 0 ? (
                <div className="rounded-xl bg-surface p-10 text-center">
                  <Package className="mx-auto mb-3 h-10 w-10 text-ink-muted" />
                  <p className="text-sm font-bold text-ink-heading">هنوز سفارشی ثبت نکرده‌اید</p>
                  <Link
                    href="/shop"
                    className="mt-4 inline-block rounded-full bg-brand px-5 py-2 text-xs font-bold text-white"
                  >
                    شروع خرید از فروشگاه
                  </Link>
                </div>
              ) : (
                <div className="space-y-4">
                  {orders.map((order) => {
                    const st = STATUS_LABELS[order.status];
                    return (
                      <div key={order.id} className="rounded-xl border border-line-light p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line-light pb-3">
                          <div className="flex items-center gap-3 text-xs">
                            <span className="font-black text-ink-heading">{order.orderNumber}</span>
                            <span className="text-ink-muted">{order.createdAt}</span>
                          </div>
                          <span className={`rounded-full px-3 py-1 text-[11px] font-bold ${st.color}`}>
                            {st.label}
                          </span>
                        </div>

                        <div className="mt-3 space-y-2">
                          {order.items.map((item, idx) => (
                            <div key={idx} className="flex items-center justify-between text-xs">
                              <span className="font-semibold text-ink-title">
                                {item.title}{' '}
                                {item.variantLabel && (
                                  <span className="text-ink-muted">({item.variantLabel})</span>
                                )}{' '}
                                × {item.quantity.toLocaleString('fa-IR')}
                              </span>
                              <span className="font-bold text-ink-heading">
                                {formatToman(item.unitPrice * item.quantity)} تومان
                              </span>
                            </div>
                          ))}
                        </div>

                        <div className="mt-3 flex flex-wrap items-center justify-between border-t border-line-light pt-3 text-xs">
                          <div className="flex items-center gap-2 text-ink-muted">
                            <span>
                              {order.trackingCode
                                ? `کد رهگیری پست: ${order.trackingCode}`
                                : `روش ارسال: ${order.shippingMethod}`}
                            </span>
                            {order.trackingCode && (
                              <button
                                type="button"
                                onClick={() => {
                                  navigator.clipboard?.writeText(order.trackingCode || '');
                                  toast.success('کد رهگیری کپی شد');
                                }}
                                className="inline-flex cursor-pointer items-center gap-1 rounded bg-surface px-2 py-0.5 text-[10px] font-bold text-ink-heading hover:text-brand"
                              >
                                <Copy className="h-3 w-3" />
                                <span>کپی</span>
                              </button>
                            )}
                          </div>
                          <span className="text-sm font-black text-brand">
                            مبلغ کل: {formatToman(order.totalAmount)} تومان
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {tab === 'addresses' && (
            <div className="rounded-2xl border border-line-light bg-white p-6 shadow-sm">
              <div className="mb-5 flex items-center justify-between">
                <h1 className="text-lg font-extrabold text-ink-heading">آدرس‌های ارسال</h1>
                <button
                  type="button"
                  onClick={() => setShowAddrForm((v) => !v)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-brand px-4 py-2 text-xs font-bold text-white hover:bg-brand-hover"
                >
                  <Plus className="h-4 w-4" />
                  <span>افزودن آدرس جدید</span>
                </button>
              </div>

              {showAddrForm && (
                <form
                  noValidate
                  onSubmit={handleAddAddress}
                  className="mb-6 grid grid-cols-1 gap-3 rounded-xl bg-surface p-4 sm:grid-cols-2"
                >
                  <input
                    type="text"
                    value={addrTitle}
                    onChange={(e) => setAddrTitle(e.target.value)}
                    placeholder="عنوان (مثلاً منزل، محل کار)"
                    className="rounded-lg border border-line bg-white px-3 py-2 text-xs"
                  />
                  <input
                    type="text"
                    value={recipientName}
                    onChange={(e) => setRecipientName(e.target.value)}
                    placeholder="نام و نام خانوادگی گیرنده *"
                    className="rounded-lg border border-line bg-white px-3 py-2 text-xs"
                  />
                  <input
                    type="text"
                    value={province}
                    onChange={(e) => setProvince(e.target.value)}
                    placeholder="استان"
                    className="rounded-lg border border-line bg-white px-3 py-2 text-xs"
                  />
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="شهر"
                    className="rounded-lg border border-line bg-white px-3 py-2 text-xs"
                  />
                  <input
                    type="tel"
                    dir="ltr"
                    value={recipientPhone}
                    onChange={(e) => setRecipientPhone(e.target.value)}
                    placeholder="موبایل گیرنده (09...)"
                    className="rounded-lg border border-line bg-white px-3 py-2 text-left text-xs"
                  />
                  <input
                    type="text"
                    dir="ltr"
                    maxLength={10}
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    placeholder="کد پستی ۱۰ رقمی *"
                    className="rounded-lg border border-line bg-white px-3 py-2 text-left text-xs"
                  />
                  <textarea
                    rows={2}
                    value={fullAddress}
                    onChange={(e) => setFullAddress(e.target.value)}
                    placeholder="نشانی کامل پستی *"
                    className="rounded-lg border border-line bg-white p-3 text-xs sm:col-span-2"
                  />
                  <button
                    type="submit"
                    className="cursor-pointer rounded-lg bg-[#1C1917] py-2.5 text-xs font-bold text-white hover:bg-brand sm:col-span-2"
                  >
                    ذخیره آدرس
                  </button>
                </form>
              )}

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {addresses.map((addr) => (
                  <div key={addr.id} className="rounded-xl border border-line-light p-4">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-extrabold text-ink-heading">{addr.title}</span>
                      <button
                        type="button"
                        onClick={() => removeAddress(addr.id)}
                        className="cursor-pointer text-ink-muted hover:text-red-500"
                        aria-label="حذف آدرس"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <p className="mt-2 text-xs leading-6 text-ink-body">
                      {addr.province}، {addr.city} — {addr.fullAddress}
                    </p>
                    <p className="mt-2 text-[11px] text-ink-muted">
                      گیرنده: {addr.recipientName} | کد پستی: {addr.postalCode}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'profile' && (
            <div className="rounded-2xl border border-line-light bg-white p-6 shadow-sm">
              <h1 className="mb-5 text-lg font-extrabold text-ink-heading">اطلاعات حساب کاربری</h1>
              <form
                noValidate
                onSubmit={(e) => {
                  e.preventDefault();
                  updateProfile({ firstName, lastName, email });
                }}
                className="grid max-w-xl grid-cols-1 gap-4 sm:grid-cols-2"
              >
                <div>
                  <label className="mb-1 block text-xs font-bold text-ink-heading">نام</label>
                  <input
                    type="text"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    className="w-full rounded-lg border border-line bg-surface px-3 py-2.5 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-ink-heading">نام خانوادگی</label>
                  <input
                    type="text"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    className="w-full rounded-lg border border-line bg-surface px-3 py-2.5 text-xs"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-bold text-ink-heading">ایمیل (اختیاری)</label>
                  <input
                    type="email"
                    dir="ltr"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-lg border border-line bg-surface px-3 py-2.5 text-left text-xs"
                  />
                </div>
                <button
                  type="submit"
                  className="cursor-pointer rounded-lg bg-brand py-3 text-xs font-bold text-white hover:bg-brand-hover sm:col-span-2"
                >
                  ذخیره تغییرات
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
