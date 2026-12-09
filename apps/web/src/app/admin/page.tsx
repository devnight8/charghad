'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import {
  ArrowRight,
  Box,
  CheckCircle2,
  ExternalLink,
  LayoutDashboard,
  MessageSquare,
  Package,
  Plus,
  Search,
  ShoppingBag,
  Tag,
  Trash2,
  TrendingUp,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import {
  FALLBACK_CATEGORIES,
  FALLBACK_PRODUCTS,
  SITE_ASSETS,
  StoreProduct,
  formatToman,
} from '@/lib/catalog';
import { LocalOrderStatus, useAuth } from '@/context/AuthContext';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

const ORDER_STATUSES: { value: LocalOrderStatus; label: string }[] = [
  { value: 'PENDING_PAYMENT', label: 'در انتظار پرداخت' },
  { value: 'PAID', label: 'پرداخت شده' },
  { value: 'PROCESSING', label: 'در حال آماده‌سازی' },
  { value: 'SHIPPED', label: 'ارسال شده' },
  { value: 'DELIVERED', label: 'تحویل داده شده' },
  { value: 'CANCELLED', label: 'لغو شده' },
];

interface AdminCustomerRow {
  id: string;
  phone: string;
  firstName?: string | null;
  lastName?: string | null;
  role: string;
  createdAt: string;
  _count?: { orders: number; addresses: number };
}

interface AdminCouponRow {
  id: string;
  code: string;
  type: 'PERCENT' | 'FIXED';
  value: number;
  usedCount: number;
  usageLimit?: number | null;
  isActive: boolean;
}

interface AdminReviewRow {
  id: string;
  rating: number;
  title?: string | null;
  body: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  storeReply?: string | null;
  product?: { title: string; slug: string };
  user?: { phone: string; firstName?: string | null; lastName?: string | null };
}

export default function AdminDashboardPage() {
  const { user, token, orders, updateOrderStatus } = useAuth();
  const [activeTab, setActiveTab] = useState<
    'overview' | 'products' | 'orders' | 'customers' | 'reviews' | 'coupons'
  >('overview');

  // Live API Data
  const [liveProducts, setLiveProducts] = useState<StoreProduct[]>(FALLBACK_PRODUCTS);
  const [customers, setCustomers] = useState<AdminCustomerRow[]>([]);
  const [coupons, setCoupons] = useState<AdminCouponRow[]>([
    { id: 'c1', code: 'CHARGHAD10', type: 'PERCENT', value: 10, usedCount: 0, isActive: true },
  ]);
  const [reviews, setReviews] = useState<AdminReviewRow[]>([]);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  // Filters & Modals
  const [productSearch, setProductSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<string>('ALL');
  const [trackingDrafts, setTrackingDrafts] = useState<Record<string, string>>({});

  // Add Product Modal
  const [showAddProduct, setShowAddProduct] = useState(false);
  const [newProdTitle, setNewProdTitle] = useState('');
  const [newProdSlug, setNewProdSlug] = useState('');
  const [newProdSku, setNewProdSku] = useState('');
  const [newProdPrice, setNewProdPrice] = useState('');
  const [newProdCompare, setNewProdCompare] = useState('');
  const [newProdStock, setNewProdStock] = useState('5');
  const [savingProduct, setSavingProduct] = useState(false);

  // Add Coupon Form
  const [couponCode, setCouponCode] = useState('');
  const [couponType, setCouponType] = useState<'PERCENT' | 'FIXED'>('PERCENT');
  const [couponValue, setCouponValue] = useState('15');

  const authHeaders = useMemo(
    () => ({
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    }),
    [token],
  );

  const loadLiveAdminData = useCallback(async () => {
    try {
      const prodRes = await fetch(`${API_URL}/products?limit=48`);
      if (prodRes.ok) {
        const data = await prodRes.json();
        if (Array.isArray(data?.items) && data.items.length > 0) {
          setLiveProducts(
            data.items.map((raw: {
              id: string;
              title: string;
              slug: string;
              sku?: string;
              basePrice: number;
              compareAtPrice?: number;
              totalStock: number;
              ratingAvg: number;
              ratingCount: number;
              images?: { url: string }[];
              categories?: { category: { name: string; slug: string } }[];
            }) => ({
              id: raw.id,
              title: raw.title,
              slug: raw.slug,
              sku: raw.sku,
              imageUrl: raw.images?.[0]?.url || '/images/products/laya-2.webp',
              basePrice: raw.basePrice,
              compareAtPrice: raw.compareAtPrice,
              totalStock: raw.totalStock,
              ratingAvg: raw.ratingAvg || 5,
              ratingCount: raw.ratingCount || 0,
              categorySlug: raw.categories?.[0]?.category?.slug || 'chador',
              categoryName: raw.categories?.[0]?.category?.name || 'چادر',
              variants: [],
            })),
          );
        }
      }
    } catch {
      // keep fallback
    }

    if (!token) return;

    try {
      const [custRes, coupRes, revRes] = await Promise.all([
        fetch(`${API_URL}/admin/customers`, { headers: authHeaders }),
        fetch(`${API_URL}/admin/coupons`, { headers: authHeaders }),
        fetch(`${API_URL}/admin/reviews`, { headers: authHeaders }),
      ]);
      if (custRes.ok) setCustomers(await custRes.json());
      if (coupRes.ok) setCoupons(await coupRes.json());
      if (revRes.ok) setReviews(await revRes.json());
    } catch {
      // ignore if token is dev-only
    }
  }, [token, authHeaders]);

  useEffect(() => {
    loadLiveAdminData();
  }, [loadLiveAdminData]);

  const totalRevenue = useMemo(
    () => orders.filter((o) => o.status !== 'CANCELLED').reduce((s, o) => s + o.totalAmount, 0),
    [orders],
  );

  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    if (!q) return liveProducts;
    return liveProducts.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        (p.sku?.toLowerCase().includes(q) ?? false) ||
        p.categoryName.toLowerCase().includes(q),
    );
  }, [liveProducts, productSearch]);

  const filteredOrders = useMemo(() => {
    if (orderStatusFilter === 'ALL') return orders;
    return orders.filter((o) => o.status === orderStatusFilter);
  }, [orders, orderStatusFilter]);

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProdTitle.trim() || !newProdPrice.trim()) {
      toast.error('لطفاً نام محصول و قیمت را وارد کنید');
      return;
    }

    const priceNum = Number(newProdPrice);
    const compareNum = newProdCompare ? Number(newProdCompare) : undefined;
    const stockNum = Number(newProdStock) || 5;
    const slug =
      newProdSlug.trim() ||
      newProdTitle
        .trim()
        .toLowerCase()
        .replace(/\s+/g, '-') +
        '-' +
        Date.now().toString().slice(-4);
    const sku = newProdSku.trim() || `CHG-${Date.now().toString().slice(-5)}`;

    setSavingProduct(true);
    try {
      const res = await fetch(`${API_URL}/products`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          title: newProdTitle.trim(),
          slug,
          sku,
          basePrice: priceNum,
          compareAtPrice: compareNum,
          variants: [{ sku: `${sku}-160`, price: priceNum, stock: stockNum }],
        }),
      });
      if (res.ok) {
        toast.success('محصول جدید در دیتابیس PostgreSQL ثبت شد!');
        setShowAddProduct(false);
        setNewProdTitle('');
        setNewProdSlug('');
        setNewProdSku('');
        setNewProdPrice('');
        setNewProdCompare('');
        loadLiveAdminData();
        setSavingProduct(false);
        return;
      }
    } catch {
      // fallback below
    }

    // Local preview fallback if not authenticated with real admin JWT
    setLiveProducts((prev) => [
      {
        id: `local-${Date.now()}`,
        title: newProdTitle.trim(),
        slug,
        sku,
        imageUrl: '/images/products/laya-2.webp',
        basePrice: priceNum,
        compareAtPrice: compareNum,
        totalStock: stockNum,
        ratingAvg: 5,
        ratingCount: 0,
        categorySlug: 'chador',
        categoryName: 'چادر',
        variants: [],
      },
      ...prev,
    ]);
    toast.success('محصول اضافه شد (برای ذخیره در PostgreSQL با شماره مدیر 09162913501 وارد شوید)');
    setShowAddProduct(false);
    setNewProdTitle('');
    setNewProdPrice('');
    setSavingProduct(false);
  };

  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponCode.trim() || !couponValue.trim()) {
      toast.error('لطفاً کد و مقدار تخفیف را وارد کنید');
      return;
    }

    try {
      const res = await fetch(`${API_URL}/admin/coupons`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          code: couponCode.trim().toUpperCase(),
          type: couponType,
          value: Number(couponValue),
        }),
      });
      if (res.ok) {
        toast.success('کد تخفیف جدید در دیتابیس ساخته شد');
        setCouponCode('');
        loadLiveAdminData();
        return;
      }
    } catch {
      // fallback
    }

    setCoupons((prev) => [
      {
        id: `c-${Date.now()}`,
        code: couponCode.trim().toUpperCase(),
        type: couponType,
        value: Number(couponValue),
        usedCount: 0,
        isActive: true,
      },
      ...prev,
    ]);
    setCouponCode('');
    toast.success('کد تخفیف جدید ایجاد شد');
  };

  const handleDeleteCoupon = async (id: string) => {
    try {
      await fetch(`${API_URL}/admin/coupons/${id}`, {
        method: 'DELETE',
        headers: authHeaders,
      });
    } catch {
      // ignore
    }
    setCoupons((prev) => prev.filter((c) => c.id !== id));
    toast.info('کد تخفیف حذف شد');
  };

  const handleModerateReview = async (id: string, status: 'APPROVED' | 'REJECTED') => {
    const storeReply = replyDrafts[id];
    try {
      await fetch(`${API_URL}/reviews/${id}/moderate`, {
        method: 'PATCH',
        headers: authHeaders,
        body: JSON.stringify({ status, ...(storeReply ? { storeReply } : {}) }),
      });
    } catch {
      // ignore
    }
    setReviews((prev) =>
      prev.map((r) => (r.id === id ? { ...r, status, storeReply: storeReply ?? r.storeReply } : r)),
    );
    toast.success(status === 'APPROVED' ? 'دیدگاه تایید و منتشر شد' : 'دیدگاه رد شد');
  };

  return (
    <div className="min-h-screen bg-[#F5F5F4] text-[#1C1917]">
      {/* Top Admin Bar */}
      <header className="sticky top-0 z-30 border-b border-stone-200 bg-white px-6 py-3.5 shadow-sm">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <img src={SITE_ASSETS.logoUrl} alt="چارقد" className="h-8 w-auto" />
            <span className="h-5 w-px bg-stone-200" />
            <div>
              <p className="text-sm font-black text-[#1C1917]">پنل مدیریت فروشگاه چارقد</p>
              <p className="text-[10px] text-stone-400">
                {user ? `وارد شده با: ${user.phone} (${user.role})` : 'حالت پیش‌نمایش مدیریت'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <a
              href="http://localhost:4000/api/docs"
              target="_blank"
              rel="noreferrer"
              className="hidden items-center gap-1.5 rounded-full border border-stone-200 bg-stone-50 px-4 py-2 text-xs font-bold text-stone-700 hover:border-brand hover:text-brand sm:inline-flex"
            >
              <span>Swagger API</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#1C1917] px-4 py-2 text-xs font-bold text-white transition hover:bg-brand"
            >
              <ArrowRight className="h-3.5 w-3.5" />
              <span>مشاهده فروشگاه</span>
            </Link>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-[1440px] grid-cols-1 gap-6 p-6 lg:grid-cols-12">
        {/* Sidebar */}
        <aside className="lg:col-span-3 xl:col-span-2">
          <nav className="space-y-1.5 rounded-2xl border border-stone-200 bg-white p-3 shadow-sm">
            {[
              { id: 'overview', label: 'داشبورد و آمار', icon: LayoutDashboard },
              { id: 'products', label: `محصولات (${liveProducts.length})`, icon: Box },
              { id: 'orders', label: `سفارش‌ها (${orders.length})`, icon: Package },
              { id: 'customers', label: `مشتریان (${customers.length || 1})`, icon: Users },
              { id: 'reviews', label: `نظرات (${reviews.length})`, icon: MessageSquare },
              { id: 'coupons', label: `کدهای تخفیف (${coupons.length})`, icon: Tag },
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
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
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
                <span>سفارش‌های ثبت‌شده</span>
                <ShoppingBag className="h-4 w-4 text-brand" />
              </div>
              <p className="mt-2 text-xl font-black text-[#1C1917]">
                {orders.length.toLocaleString('fa-IR')}
              </p>
            </div>

            <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between text-xs text-stone-500">
                <span>محصولات دیتابیس</span>
                <Box className="h-4 w-4 text-amber-600" />
              </div>
              <p className="mt-2 text-xl font-black text-[#1C1917]">
                {liveProducts.length.toLocaleString('fa-IR')}
              </p>
            </div>

            <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between text-xs text-stone-500">
                <span>دسته‌بندی‌های فعال</span>
                <Users className="h-4 w-4 text-indigo-600" />
              </div>
              <p className="mt-2 text-xl font-black text-[#1C1917]">
                {FALLBACK_CATEGORIES.length.toLocaleString('fa-IR')}
              </p>
            </div>
          </div>

          {/* PRODUCTS TAB */}
          {(activeTab === 'overview' || activeTab === 'products') && (
            <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-base font-black text-[#1C1917]">مدیریت محصولات (PostgreSQL)</h2>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative w-64">
                    <input
                      type="text"
                      value={productSearch}
                      onChange={(e) => setProductSearch(e.target.value)}
                      placeholder="جستجوی نام یا SKU..."
                      className="h-10 w-full rounded-xl border border-stone-200 bg-stone-50 pr-3.5 pl-9 text-xs focus:border-brand focus:outline-none"
                    />
                    <Search className="absolute top-3 left-3 h-4 w-4 text-stone-400" />
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowAddProduct(true)}
                    className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl bg-brand px-4 text-xs font-bold text-white shadow-sm hover:bg-brand-hover"
                  >
                    <Plus className="h-4 w-4" />
                    <span>افزودن محصول جدید</span>
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-right text-xs">
                  <thead className="border-b border-stone-200 bg-stone-50 text-stone-500">
                    <tr>
                      <th className="px-3 py-3">محصول</th>
                      <th className="px-3 py-3">کد کالا</th>
                      <th className="px-3 py-3">دسته‌بندی</th>
                      <th className="px-3 py-3">قیمت</th>
                      <th className="px-3 py-3">موجودی</th>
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
                          <span
                            className={`rounded-full px-2.5 py-1 font-bold ${
                              p.totalStock <= 3
                                ? 'bg-amber-50 text-amber-700'
                                : 'bg-emerald-50 text-emerald-700'
                            }`}
                          >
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

          {/* ORDERS TAB */}
          {(activeTab === 'overview' || activeTab === 'orders') && (
            <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-base font-black text-[#1C1917]">مدیریت سفارش‌ها</h2>
                <select
                  value={orderStatusFilter}
                  onChange={(e) => setOrderStatusFilter(e.target.value)}
                  className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs font-bold"
                >
                  <option value="ALL">همه وضعیت‌ها</option>
                  {ORDER_STATUSES.map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>

              {filteredOrders.length === 0 ? (
                <p className="rounded-xl bg-stone-50 p-6 text-center text-xs text-stone-500">
                  سفارشی در این وضعیت ثبت نشده است.
                </p>
              ) : (
                <div className="space-y-4">
                  {filteredOrders.map((order) => (
                    <div key={order.id} className="rounded-xl border border-stone-200 p-4">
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
                            onClick={() =>
                              updateOrderStatus(
                                order.id,
                                order.status,
                                trackingDrafts[order.id] ?? order.trackingCode ?? '',
                              )
                            }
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

          {/* CUSTOMERS TAB */}
          {activeTab === 'customers' && (
            <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
              <h2 className="mb-4 text-base font-black text-[#1C1917]">مشتریان ثبت‌نام‌شده</h2>
              {customers.length === 0 ? (
                <p className="rounded-xl bg-stone-50 p-6 text-center text-xs text-stone-500">
                  برای مشاهده لیست زنده مشتریان از PostgreSQL، در صفحه `/my-account` با شماره مدیر (`09162913501`) وارد شوید.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-right text-xs">
                    <thead className="border-b border-stone-200 bg-stone-50 text-stone-500">
                      <tr>
                        <th className="px-3 py-3">نام و نام خانوادگی</th>
                        <th className="px-3 py-3">موبایل</th>
                        <th className="px-3 py-3">نقش</th>
                        <th className="px-3 py-3">تعداد سفارش</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100">
                      {customers.map((c) => (
                        <tr key={c.id}>
                          <td className="px-3 py-3 font-bold">
                            {c.firstName || 'کاربر'} {c.lastName || ''}
                          </td>
                          <td dir="ltr" className="px-3 py-3 text-right font-mono">
                            {c.phone}
                          </td>
                          <td className="px-3 py-3">
                            <span className="rounded-full bg-stone-100 px-2.5 py-0.5 font-bold">
                              {c.role}
                            </span>
                          </td>
                          <td className="px-3 py-3">{c._count?.orders ?? 0}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* REVIEWS MODERATION TAB */}
          {activeTab === 'reviews' && (
            <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
              <h2 className="mb-4 text-base font-black text-[#1C1917]">مدیریت و تایید نظرات مشتریان</h2>
              {reviews.length === 0 ? (
                <p className="rounded-xl bg-stone-50 p-6 text-center text-xs text-stone-500">
                  در حال حاضر دیدگاه در انتظار تاییدی در دیتابیس ثبت نشده است.
                </p>
              ) : (
                <div className="space-y-4">
                  {reviews.map((rev) => (
                    <div key={rev.id} className="rounded-xl border border-stone-200 p-4 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-bold text-[#1C1917]">
                          {rev.product?.title} — امتیاز {rev.rating} از ۵
                        </span>
                        <span className="rounded-full bg-stone-100 px-2.5 py-0.5 font-bold">
                          {rev.status}
                        </span>
                      </div>
                      <p className="mt-2 text-stone-600">{rev.body}</p>
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <input
                          type="text"
                          value={replyDrafts[rev.id] ?? rev.storeReply ?? ''}
                          onChange={(e) =>
                            setReplyDrafts((prev) => ({ ...prev, [rev.id]: e.target.value }))
                          }
                          placeholder="نوشتن پاسخ فروشگاه..."
                          className="flex-1 rounded-lg border border-stone-300 px-3 py-2 text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => handleModerateReview(rev.id, 'APPROVED')}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-emerald-600 px-3 py-2 font-bold text-white"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>تایید و انتشار</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleModerateReview(rev.id, 'REJECTED')}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-red-600 px-3 py-2 font-bold text-white"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          <span>رد</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* COUPONS TAB */}
          {activeTab === 'coupons' && (
            <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
              <h2 className="mb-4 text-base font-black text-[#1C1917]">مدیریت کدهای تخفیف</h2>

              <form
                noValidate
                onSubmit={handleCreateCoupon}
                className="mb-6 grid grid-cols-1 gap-3 rounded-xl bg-stone-50 p-4 sm:grid-cols-4"
              >
                <input
                  type="text"
                  dir="ltr"
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value)}
                  placeholder="مثلاً EID20"
                  className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-left text-xs font-bold uppercase"
                />
                <select
                  value={couponType}
                  onChange={(e) => setCouponType(e.target.value as 'PERCENT' | 'FIXED')}
                  className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs font-bold"
                >
                  <option value="PERCENT">درصدی (٪)</option>
                  <option value="FIXED">مبلغ ثابت (تومان)</option>
                </select>
                <input
                  type="number"
                  dir="ltr"
                  value={couponValue}
                  onChange={(e) => setCouponValue(e.target.value)}
                  placeholder="مقدار"
                  className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-left text-xs font-bold"
                />
                <button
                  type="submit"
                  className="cursor-pointer rounded-lg bg-brand py-2 text-xs font-bold text-white hover:bg-brand-hover"
                >
                  ایجاد کد تخفیف
                </button>
              </form>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {coupons.map((c) => (
                  <div
                    key={c.id}
                    className="flex items-center justify-between rounded-xl border border-stone-200 p-4"
                  >
                    <div>
                      <p className="font-mono text-sm font-black text-brand">{c.code}</p>
                      <p className="mt-0.5 text-xs text-stone-600">
                        {c.type === 'PERCENT'
                          ? `${c.value}٪ تخفیف`
                          : `${formatToman(c.value)} تومان تخفیف`}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteCoupon(c.id)}
                      className="cursor-pointer rounded-lg p-2 text-stone-400 hover:bg-red-50 hover:text-red-600"
                      aria-label="حذف کد"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Add New Product Modal */}
      {showAddProduct && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
          onClick={() => setShowAddProduct(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl"
          >
            <div className="mb-4 flex items-center justify-between border-b border-stone-200 pb-3">
              <h3 className="text-base font-black text-[#1C1917]">افزودن محصول جدید</h3>
              <button
                type="button"
                onClick={() => setShowAddProduct(false)}
                aria-label="بستن"
                className="cursor-pointer rounded-full p-1 text-stone-400 hover:bg-stone-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form noValidate onSubmit={handleCreateProduct} className="space-y-3 text-xs">
              <div>
                <label className="mb-1 block font-bold">نام محصول *</label>
                <input
                  type="text"
                  value={newProdTitle}
                  onChange={(e) => setNewProdTitle(e.target.value)}
                  placeholder="مثلاً چادر عربی نگین‌دار مدل یاسمین"
                  className="w-full rounded-lg border border-stone-300 bg-stone-50 px-3 py-2.5"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-bold">نامک انگلیسی (Slug)</label>
                  <input
                    type="text"
                    dir="ltr"
                    value={newProdSlug}
                    onChange={(e) => setNewProdSlug(e.target.value)}
                    placeholder="yasmin-chador"
                    className="w-full rounded-lg border border-stone-300 bg-stone-50 px-3 py-2.5 text-left"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold">کد کالا (SKU)</label>
                  <input
                    type="text"
                    dir="ltr"
                    value={newProdSku}
                    onChange={(e) => setNewProdSku(e.target.value)}
                    placeholder="CHG-CHD-020"
                    className="w-full rounded-lg border border-stone-300 bg-stone-50 px-3 py-2.5 text-left"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="mb-1 block font-bold">قیمت (تومان) *</label>
                  <input
                    type="number"
                    dir="ltr"
                    value={newProdPrice}
                    onChange={(e) => setNewProdPrice(e.target.value)}
                    placeholder="11500000"
                    className="w-full rounded-lg border border-stone-300 bg-stone-50 px-3 py-2.5 text-left"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold">قیمت قبل تخفیف</label>
                  <input
                    type="number"
                    dir="ltr"
                    value={newProdCompare}
                    onChange={(e) => setNewProdCompare(e.target.value)}
                    placeholder="اختیاری"
                    className="w-full rounded-lg border border-stone-300 bg-stone-50 px-3 py-2.5 text-left"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold">موجودی اولیه</label>
                  <input
                    type="number"
                    dir="ltr"
                    value={newProdStock}
                    onChange={(e) => setNewProdStock(e.target.value)}
                    className="w-full rounded-lg border border-stone-300 bg-stone-50 px-3 py-2.5 text-left"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={savingProduct}
                className="mt-2 w-full cursor-pointer rounded-xl bg-brand py-3 text-xs font-bold text-white hover:bg-brand-hover disabled:opacity-60"
              >
                {savingProduct ? 'در حال ذخیره...' : 'ثبت محصول در دیتابیس'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
