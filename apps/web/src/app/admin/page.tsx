'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import {
  ArrowRight,
  Box,
  Database,
  ExternalLink,
  LayoutDashboard,
  Package,
  Search,
  ShoppingBag,
  TrendingUp,
} from 'lucide-react';
import {
  FALLBACK_CATEGORIES,
  FALLBACK_PRODUCTS,
  SITE_ASSETS,
  formatToman,
} from '@/lib/catalog';
import { LocalOrderStatus, useAuth } from '@/context/AuthContext';

const ORDER_STATUSES: { value: LocalOrderStatus; label: string }[] = [
  { value: 'PENDING_PAYMENT', label: 'در انتظار پرداخت' },
  { value: 'PAID', label: 'پرداخت شده' },
  { value: 'PROCESSING', label: 'در حال آماده‌سازی' },
  { value: 'SHIPPED', label: 'ارسال شده' },
  { value: 'DELIVERED', label: 'تحویل داده شده' },
  { value: 'CANCELLED', label: 'لغو شده' },
];

export default function AdminDashboardPage() {
  const { orders, updateOrderStatus } = useAuth();
  const [activeTab, setActiveTab] = useState<'overview' | 'products' | 'orders' | 'system'>(
    'overview',
  );
  const [productSearch, setProductSearch] = useState('');
  const [trackingDrafts, setTrackingDrafts] = useState<Record<string, string>>({});

  const totalRevenue = useMemo(
    () => orders.filter((o) => o.status !== 'CANCELLED').reduce((s, o) => s + o.totalAmount, 0),
    [orders],
  );

  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    if (!q) return FALLBACK_PRODUCTS;
    return FALLBACK_PRODUCTS.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        (p.sku?.toLowerCase().includes(q) ?? false) ||
        p.categoryName.toLowerCase().includes(q),
    );
  }, [productSearch]);

  return (
    <div className="min-h-screen bg-[#F5F5F4] text-[#1C1917]">
      {/* Top Admin Bar */}
      <header className="sticky top-0 z-30 border-b border-stone-200 bg-white px-6 py-3.5 shadow-sm">
        <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <img src={SITE_ASSETS.logoUrl} alt="چارقد" className="h-8 w-auto" />
            <span className="h-5 w-px bg-stone-200" />
            <span className="text-sm font-black text-[#1C1917]">پنل مدیریت فروشگاه چارقد</span>
          </div>

          <div className="flex items-center gap-3">
            <a
              href="http://localhost:4000/api/docs"
              target="_blank"
              rel="noreferrer"
              className="hidden items-center gap-1.5 rounded-full border border-stone-200 bg-stone-50 px-4 py-2 text-xs font-bold text-stone-700 hover:border-brand hover:text-brand sm:inline-flex"
            >
              <span>مستندات API (Swagger)</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#1C1917] px-4 py-2 text-xs font-bold text-white transition hover:bg-brand"
            >
              <ArrowRight className="h-3.5 w-3.5" />
              <span>بازگشت به فروشگاه</span>
            </Link>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-[1400px] grid-cols-1 gap-6 p-6 lg:grid-cols-12">
        {/* Sidebar */}
        <aside className="lg:col-span-3 xl:col-span-2">
          <nav className="space-y-1.5 rounded-2xl border border-stone-200 bg-white p-3 shadow-sm">
            {[
              { id: 'overview', label: 'داشبورد و آمار', icon: LayoutDashboard },
              { id: 'products', label: `محصولات (${FALLBACK_PRODUCTS.length})`, icon: Box },
              { id: 'orders', label: `سفارش‌ها (${orders.length})`, icon: Package },
              { id: 'system', label: 'دیتابیس و اتصالات', icon: Database },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id as typeof activeTab)}
                  className={`flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-xs font-bold transition ${
                    activeTab === item.id
                      ? 'bg-brand text-white shadow-sm'
                      : 'text-stone-700 hover:bg-stone-100'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Main Content */}
        <main className="space-y-6 lg:col-span-9 xl:col-span-10">
          {/* KPI Stats Row */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between text-xs text-stone-500">
                <span>مجموع فروش ثبت‌شده</span>
                <TrendingUp className="h-4 w-4 text-emerald-600" />
              </div>
              <p className="mt-2 text-xl font-black text-[#1C1917]">
                {formatToman(totalRevenue)}{' '}
                <span className="text-xs font-normal text-stone-400">تومان</span>
              </p>
            </div>

            <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between text-xs text-stone-500">
                <span>تعداد سفارش‌ها</span>
                <ShoppingBag className="h-4 w-4 text-brand" />
              </div>
              <p className="mt-2 text-xl font-black text-[#1C1917]">
                {orders.length.toLocaleString('fa-IR')}
              </p>
            </div>

            <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between text-xs text-stone-500">
                <span>محصولات کاتالوگ</span>
                <Box className="h-4 w-4 text-amber-600" />
              </div>
              <p className="mt-2 text-xl font-black text-[#1C1917]">
                {FALLBACK_PRODUCTS.length.toLocaleString('fa-IR')}
              </p>
            </div>

            <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between text-xs text-stone-500">
                <span>دسته‌بندی‌های فعال</span>
                <Database className="h-4 w-4 text-indigo-600" />
              </div>
              <p className="mt-2 text-xl font-black text-[#1C1917]">
                {FALLBACK_CATEGORIES.length.toLocaleString('fa-IR')}
              </p>
            </div>
          </div>

          {/* Products Table */}
          {(activeTab === 'overview' || activeTab === 'products') && (
            <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-base font-black text-[#1C1917]">مدیریت محصولات</h2>
                <div className="relative w-full sm:w-72">
                  <input
                    type="text"
                    value={productSearch}
                    onChange={(e) => setProductSearch(e.target.value)}
                    placeholder="جستجو بر اساس نام یا کد کالا (SKU)..."
                    className="h-10 w-full rounded-xl border border-stone-200 bg-stone-50 pr-3.5 pl-9 text-xs focus:border-brand focus:outline-none"
                  />
                  <Search className="absolute top-3 left-3 h-4 w-4 text-stone-400" />
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-right text-xs">
                  <thead className="border-b border-stone-200 bg-stone-50 text-stone-500">
                    <tr>
                      <th className="px-3 py-3">محصول</th>
                      <th className="px-3 py-3">کد کالا (SKU)</th>
                      <th className="px-3 py-3">دسته‌بندی</th>
                      <th className="px-3 py-3">قیمت پایه</th>
                      <th className="px-3 py-3">موجودی کل</th>
                      <th className="px-3 py-3">عملیات</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {filteredProducts.map((p) => (
                      <tr key={p.id} className="hover:bg-stone-50/70">
                        <td className="px-3 py-3">
                          <div className="flex items-center gap-3">
                            <img
                              src={p.imageUrl}
                              alt={p.title}
                              className="h-12 w-9 rounded-md object-cover"
                            />
                            <span className="font-bold text-[#1C1917]">{p.title}</span>
                          </div>
                        </td>
                        <td className="px-3 py-3 font-mono text-[11px] text-stone-500">{p.sku}</td>
                        <td className="px-3 py-3">{p.categoryName}</td>
                        <td className="px-3 py-3 font-extrabold text-brand">
                          {formatToman(p.basePrice)} تومان
                        </td>
                        <td className="px-3 py-3">
                          <span className="rounded-full bg-emerald-50 px-2.5 py-1 font-bold text-emerald-700">
                            {p.totalStock.toLocaleString('fa-IR')} عدد
                          </span>
                        </td>
                        <td className="px-3 py-3">
                          <Link
                            href={`/product/${p.slug}`}
                            className="font-bold text-stone-600 hover:text-brand"
                          >
                            مشاهده
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Orders Management */}
          {(activeTab === 'overview' || activeTab === 'orders') && (
            <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
              <h2 className="mb-4 text-base font-black text-[#1C1917]">مدیریت سفارش‌ها</h2>
              {orders.length === 0 ? (
                <p className="rounded-xl bg-stone-50 p-6 text-center text-xs text-stone-500">
                  هنوز سفارشی ثبت نشده است. یک محصول را از فروشگاه به سبد اضافه کنید و مراحل `/checkout` را تست کنید تا اینجا نمایش داده شود.
                </p>
              ) : (
                <div className="space-y-4">
                  {orders.map((order) => (
                    <div
                      key={order.id}
                      className="rounded-xl border border-stone-200 p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-3">
                        <div className="space-y-0.5 text-xs">
                          <p className="font-black text-[#1C1917]">
                            سفارش {order.orderNumber} — {order.address.recipientName}
                          </p>
                          <p className="text-stone-500">
                            {order.address.province}، {order.address.city} — {order.address.fullAddress}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <select
                            value={order.status}
                            onChange={(e) =>
                              updateOrderStatus(order.id, e.target.value as LocalOrderStatus)
                            }
                            className="rounded-lg border border-stone-300 bg-stone-50 px-3 py-1.5 text-xs font-bold"
                          >
                            {ORDER_STATUSES.map((s) => (
                              <option key={s.value} value={s.value}>
                                {s.label}
                              </option>
                            ))}
                          </select>

                          <input
                            type="text"
                            dir="ltr"
                            placeholder="کد رهگیری پست..."
                            value={trackingDrafts[order.id] ?? order.trackingCode ?? ''}
                            onChange={(e) =>
                              setTrackingDrafts((prev) => ({ ...prev, [order.id]: e.target.value }))
                            }
                            className="w-40 rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-left text-xs"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              updateOrderStatus(
                                order.id,
                                order.status,
                                trackingDrafts[order.id] ?? order.trackingCode ?? '',
                              );
                            }}
                            className="cursor-pointer rounded-lg bg-[#1C1917] px-3 py-1.5 text-xs font-bold text-white hover:bg-brand"
                          >
                            ثبت کد
                          </button>
                        </div>
                      </div>

                      <div className="mt-3 flex flex-wrap items-center justify-between text-xs">
                        <span className="text-stone-600">
                          {order.items.map((i) => `${i.title} (×${i.quantity})`).join(' | ')}
                        </span>
                        <span className="font-black text-brand">
                          {formatToman(order.totalAmount)} تومان
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* System & Future Integrations */}
          {activeTab === 'system' && (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <div className="rounded-2xl border border-stone-200 bg-white p-5">
                <h3 className="text-sm font-black text-[#1C1917]">دیتابیس PostgreSQL + Redis</h3>
                <p className="mt-2 text-xs leading-6 text-stone-500">
                  فایل `docker-compose.yml` و اسکیما Prisma آماده است. پس از باز کردن Docker Desktop دستور `docker compose up -d` را اجرا کنید.
                </p>
              </div>
              <div className="rounded-2xl border border-stone-200 bg-white p-5">
                <h3 className="text-sm font-black text-[#1C1917]">مهاجرت ۱۰۰۰ محصول از وردپرس</h3>
                <p className="mt-2 text-xs leading-6 text-stone-500">
                  فیلدهای `wpPostId`، `wpTermId` و جدول `SeoRedirect` برای انتقال بدون افت سئو در دیتابیس طراحی شده‌اند.
                </p>
                <button
                  type="button"
                  onClick={() => toast.info('در فاز ۵ اسکریپت ایمپورت از ووکامرس متصل می‌شود')}
                  className="mt-3 cursor-pointer rounded-lg bg-stone-100 px-3 py-1.5 text-xs font-bold text-stone-700 hover:bg-brand hover:text-white"
                >
                  آماده برای فاز ۵
                </button>
              </div>
              <div className="rounded-2xl border border-stone-200 bg-white p-5">
                <h3 className="text-sm font-black text-[#1C1917]">اتصال حسابداری پارسیک</h3>
                <p className="mt-2 text-xs leading-6 text-stone-500">
                  فیلدهای `accountingCode` و `accountingSyncStatus` در جداول محصول، متغیر، کاربر و سفارش تعبیه شده‌اند.
                </p>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
