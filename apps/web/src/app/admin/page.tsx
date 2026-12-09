'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRightLeft,
  BarChart3,
  CheckCircle2,
  Edit3,
  FileText,
  Layers,
  LayoutDashboard,
  MessageSquare,
  Package,
  Plus,
  Printer,
  RefreshCw,
  Settings,
  ShieldAlert,
  ShoppingBag,
  Star,
  Tag,
  Trash2,
  Truck,
  Users,
  Wallet,
  X,
  XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/context/AuthContext';
import { formatToman as formatPrice } from '@/lib/catalog';
import { PrintOrderModal, PrintableOrder } from '@/components/admin/PrintOrderModal';
import {
  AdminAuditRow,
  AdminBannerRow,
  AdminRedirectRow,
  AdminReturnRow,
  AdminReturnsTab,
  AdminSystemTab,
  AdminTicketRow,
  AdminTicketsTab,
  AdminVariantRow,
  BulkStockTab,
} from '@/components/admin/AdminAdvancedTabs';

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

type AdminTab =
  | 'overview'
  | 'products'
  | 'bulk-stock'
  | 'orders'
  | 'returns'
  | 'tickets'
  | 'customers'
  | 'reviews'
  | 'coupons'
  | 'system';

interface StatsData {
  totalRevenue: number;
  avgOrderValue: number;
  totalProducts: number;
  lowStockProducts: number;
  totalCustomers: number;
  totalOrders: number;
  pendingOrders: number;
  pendingReviews: number;
  openReturns: number;
  openTickets: number;
}

interface AnalyticsData {
  dailySales: Array<{ date: string; revenue: number; orders: number }>;
  lowStockVariants: Array<{
    id: string;
    sku: string;
    stock: number;
    price: number;
    productTitle: string;
    productSlug: string;
    variantLabel: string;
  }>;
  topProducts: Array<{
    id: string;
    title: string;
    slug: string;
    basePrice: number;
    soldCount: number;
    totalStock: number;
  }>;
  topSizes: Array<{ label: string; count: number }>;
}

interface AdminOrder extends PrintableOrder {
  status: string;
  accountingSyncStatus?: string;
}

interface AdminCustomer {
  id: string;
  phone: string;
  firstName?: string | null;
  lastName?: string | null;
  email?: string | null;
  role: 'CUSTOMER' | 'STAFF' | 'ADMIN';
  walletBalance: number;
  loyaltyPoints: number;
  recommendedSize?: string | null;
  createdAt: string;
  _count: { orders: number; addresses: number };
}

interface AdminReview {
  id: string;
  rating: number;
  title?: string | null;
  body: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  storeReply?: string | null;
  createdAt: string;
  product: { id: string; title: string; slug: string };
  user: { phone: string; firstName?: string | null; lastName?: string | null };
}

interface AdminCoupon {
  id: string;
  code: string;
  type: 'PERCENT' | 'FIXED';
  value: number;
  minOrderAmount?: number | null;
  maxDiscount?: number | null;
  usageLimit?: number | null;
  usedCount: number;
  isActive: boolean;
}

interface AdminProduct {
  id: string;
  title: string;
  slug: string;
  basePrice: number;
  compareAtPrice?: number | null;
  totalStock: number;
  status: string;
  isSpecialOffer?: boolean;
  seoTitle?: string | null;
  seoDescription?: string | null;
  images?: Array<{ url: string }>;
}

const ORDER_STATUS_LABELS: Record<string, { label: string; color: string }> = {
  PENDING_PAYMENT: { label: 'در انتظار پرداخت', color: 'bg-amber-50 text-amber-800' },
  PAID: { label: 'پرداخت شده', color: 'bg-blue-50 text-blue-700' },
  PROCESSING: { label: 'در حال آماده‌سازی', color: 'bg-indigo-50 text-indigo-700' },
  SHIPPED: { label: 'تحویل به پست', color: 'bg-purple-50 text-purple-700' },
  DELIVERED: { label: 'تحویل شده', color: 'bg-emerald-50 text-emerald-700' },
  CANCELLED: { label: 'لغو شده', color: 'bg-rose-50 text-rose-700' },
  REFUNDED: { label: 'مرجوع شده', color: 'bg-gray-100 text-gray-700' },
};

export default function AdminDashboardPage() {
  const { user, token, isAuthenticated, isLoading } = useAuth();
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [refreshing, setRefreshing] = useState(false);

  // Core Data
  const [stats, setStats] = useState<StatsData | null>(null);
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [variants, setVariants] = useState<AdminVariantRow[]>([]);
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [returns, setReturns] = useState<AdminReturnRow[]>([]);
  const [tickets, setTickets] = useState<AdminTicketRow[]>([]);
  const [customers, setCustomers] = useState<AdminCustomer[]>([]);
  const [reviews, setReviews] = useState<AdminReview[]>([]);
  const [coupons, setCoupons] = useState<AdminCoupon[]>([]);
  const [banners, setBanners] = useState<AdminBannerRow[]>([]);
  const [redirects, setRedirects] = useState<AdminRedirectRow[]>([]);
  const [auditLogs, setAuditLogs] = useState<AdminAuditRow[]>([]);

  // Filters & Modals
  const [orderFilter, setOrderFilter] = useState('ALL');
  const [trackingInputs, setTrackingInputs] = useState<Record<string, string>>({});
  const [replyInputs, setReplyInputs] = useState<Record<string, string>>({});
  const [printState, setPrintState] = useState<{ order: PrintableOrder; mode: 'invoice' | 'label' } | null>(null);

  // New Product Modal
  const [showAddProduct, setShowAddProduct] = useState(false);
  const [newProd, setNewProd] = useState({
    title: '',
    slug: '',
    basePrice: '12500000',
    compareAtPrice: '',
    totalStock: '10',
    imageUrl: '/images/products/laya-2.webp',
  });

  // Edit SEO Modal
  const [editingProd, setEditingProd] = useState<AdminProduct | null>(null);
  const [seoForm, setSeoForm] = useState({
    title: '',
    basePrice: '',
    seoTitle: '',
    seoDescription: '',
    isSpecialOffer: false,
  });

  // New Coupon
  const [couponCode, setCouponCode] = useState('');
  const [couponType, setCouponType] = useState<'PERCENT' | 'FIXED'>('PERCENT');
  const [couponValue, setCouponValue] = useState('15');

  // Manual Wallet Credit
  const [walletAmounts, setWalletAmounts] = useState<Record<string, string>>({});

  const fetchAll = useCallback(async () => {
    if (!token) return;
    setRefreshing(true);
    const headers = { Authorization: `Bearer ${token}` };
    try {
      const [
        statsRes,
        analyticsRes,
        prodsRes,
        varsRes,
        ordersRes,
        returnsRes,
        ticketsRes,
        custsRes,
        revsRes,
        coupsRes,
        bannersRes,
        redirectsRes,
        auditRes,
      ] = await Promise.all([
        fetch(`${API_BASE}/admin/stats`, { headers }),
        fetch(`${API_BASE}/admin/analytics`, { headers }),
        fetch(`${API_BASE}/products?limit=100`),
        fetch(`${API_BASE}/admin/variants`, { headers }),
        fetch(`${API_BASE}/admin/orders`, { headers }),
        fetch(`${API_BASE}/admin/returns`, { headers }),
        fetch(`${API_BASE}/admin/tickets`, { headers }),
        fetch(`${API_BASE}/admin/customers`, { headers }),
        fetch(`${API_BASE}/admin/reviews`, { headers }),
        fetch(`${API_BASE}/admin/coupons`, { headers }),
        fetch(`${API_BASE}/admin/banners`, { headers }),
        fetch(`${API_BASE}/admin/redirects`, { headers }),
        fetch(`${API_BASE}/admin/audit-logs`, { headers }),
      ]);

      if (statsRes.ok) setStats(await statsRes.json());
      if (analyticsRes.ok) setAnalytics(await analyticsRes.json());
      if (prodsRes.ok) {
        const d = await prodsRes.json();
        setProducts(Array.isArray(d) ? d : d.items || []);
      }
      if (varsRes.ok) setVariants(await varsRes.json());
      if (ordersRes.ok) setOrders(await ordersRes.json());
      if (returnsRes.ok) setReturns(await returnsRes.json());
      if (ticketsRes.ok) setTickets(await ticketsRes.json());
      if (custsRes.ok) setCustomers(await custsRes.json());
      if (revsRes.ok) setReviews(await revsRes.json());
      if (coupsRes.ok) setCoupons(await coupsRes.json());
      if (bannersRes.ok) setBanners(await bannersRes.json());
      if (redirectsRes.ok) setRedirects(await redirectsRes.json());
      if (auditRes.ok) setAuditLogs(await auditRes.json());
    } catch {
      toast.error('خطا در دریافت اطلاعات پنل مدیریت.');
    } finally {
      setRefreshing(false);
    }
  }, [token]);

  useEffect(() => {
    if (isAuthenticated && (user?.role === 'ADMIN' || user?.role === 'STAFF')) {
      fetchAll();
    }
  }, [isAuthenticated, user?.role, fetchAll]);

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-20 text-center text-sm text-gray-500">
        در حال بارگذاری پنل مدیریت چارقد...
      </div>
    );
  }

  if (!isAuthenticated || (user?.role !== 'ADMIN' && user?.role !== 'STAFF')) {
    return (
      <div className="container mx-auto max-w-md px-4 py-20 text-center">
        <div className="rounded-3xl border border-gray-200 bg-white p-8 shadow-sm">
          <ShieldAlert className="mx-auto mb-3 h-12 w-12 text-[#e4097f]" />
          <h1 className="mb-2 text-lg font-extrabold text-gray-900">دسترسی ویژه مدیران چارقد</h1>
          <p className="mb-6 text-xs leading-6 text-gray-500">
            برای ورود به پنل مدیریت با شماره موبایل مدیر (۰۹۱۶۲۹۱۳۵۰۱) وارد حساب کاربری شوید.
          </p>
          <Link
            href="/my-account"
            className="inline-block rounded-xl bg-[#e4097f] px-6 py-2.5 text-xs font-bold text-white hover:bg-[#c5076d]"
          >
            ورود به حساب کاربری
          </Link>
        </div>
      </div>
    );
  }

  const updateOrderStatus = async (orderId: string, status: string) => {
    if (!token) return;
    const res = await fetch(`${API_BASE}/orders/admin/${orderId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ status, trackingCode: trackingInputs[orderId] || undefined }),
    });
    if (res.ok) {
      toast.success('وضعیت سفارش بروزرسانی شد.');
      fetchAll();
    }
  };

  const moderateReview = async (reviewId: string, status: 'APPROVED' | 'REJECTED') => {
    if (!token) return;
    const res = await fetch(`${API_BASE}/reviews/admin/${reviewId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ status, storeReply: replyInputs[reviewId] || undefined }),
    });
    if (res.ok) {
      toast.success('وضعیت نظر بروزرسانی شد.');
      fetchAll();
    }
  };

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !newProd.title.trim()) {
      toast.error('عنوان محصول را وارد کنید.');
      return;
    }
    const slug =
      newProd.slug.trim() ||
      `product-${Date.now()}`;
    const res = await fetch(`${API_BASE}/products`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        title: newProd.title.trim(),
        slug,
        basePrice: Number(newProd.basePrice) || 1000000,
        compareAtPrice: newProd.compareAtPrice ? Number(newProd.compareAtPrice) : undefined,
        totalStock: Number(newProd.totalStock) || 5,
        status: 'PUBLISHED',
        images: [{ url: newProd.imageUrl || '/images/products/laya-2.webp', isPrimary: true }],
      }),
    });
    if (res.ok) {
      toast.success('محصول جدید با موفقیت ثبت شد.');
      setShowAddProduct(false);
      setNewProd({ title: '', slug: '', basePrice: '12500000', compareAtPrice: '', totalStock: '10', imageUrl: '/images/products/laya-2.webp' });
      fetchAll();
    } else {
      toast.error('خطا در ثبت محصول (ممکن است نامک تکراری باشد).');
    }
  };

  const handleSaveSeo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !editingProd) return;
    const res = await fetch(`${API_BASE}/admin/products/${editingProd.id}/seo`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        title: seoForm.title,
        basePrice: Number(seoForm.basePrice) || editingProd.basePrice,
        seoTitle: seoForm.seoTitle,
        seoDescription: seoForm.seoDescription,
        isSpecialOffer: seoForm.isSpecialOffer,
      }),
    });
    if (res.ok) {
      toast.success('اطلاعات و سئو محصول ذخیره شد.');
      setEditingProd(null);
      fetchAll();
    }
  };

  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !couponCode.trim()) {
      toast.error('کد تخفیف را وارد کنید.');
      return;
    }
    const res = await fetch(`${API_BASE}/admin/coupons`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        code: couponCode.trim().toUpperCase(),
        type: couponType,
        value: Number(couponValue) || 10,
      }),
    });
    if (res.ok) {
      toast.success('کد تخفیف جدید ساخته شد.');
      setCouponCode('');
      fetchAll();
    } else {
      toast.error('کد تخفیف تکراری یا نامعتبر است.');
    }
  };

  const handleDeleteCoupon = async (id: string) => {
    if (!token) return;
    await fetch(`${API_BASE}/admin/coupons/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    toast.success('کد تخفیف حذف شد.');
    fetchAll();
  };

  const handleRoleChange = async (userId: string, role: AdminCustomer['role']) => {
    if (!token) return;
    const res = await fetch(`${API_BASE}/admin/users/${userId}/role`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ role }),
    });
    if (res.ok) {
      toast.success('نقش دسترسی کاربر بروزرسانی شد.');
      fetchAll();
    }
  };

  const handleCreditWallet = async (userId: string) => {
    if (!token) return;
    const amount = Number(walletAmounts[userId] || 0);
    if (!amount) {
      toast.error('مبلغ معتبر وارد کنید.');
      return;
    }
    const res = await fetch(`${API_BASE}/admin/users/${userId}/wallet`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ amount, description: 'شارژ هدیه / تعدیل توسط مدیریت' }),
    });
    if (res.ok) {
      toast.success('موجودی کیف پول مشتری بروزرسانی شد.');
      setWalletAmounts((p) => ({ ...p, [userId]: '' }));
      fetchAll();
    }
  };

  const filteredOrders =
    orderFilter === 'ALL' ? orders : orders.filter((o) => o.status === orderFilter);

  const maxDailyRev = Math.max(
    ...(analytics?.dailySales.map((d) => d.revenue) || [1]),
    1,
  );

  const navItems: Array<{ id: AdminTab; label: string; icon: React.ReactNode; badge?: number }> = [
    { id: 'overview', label: 'داشبورد و آنالیتیکس', icon: <LayoutDashboard className="h-4 w-4" /> },
    { id: 'products', label: 'محصولات و سئو', icon: <Package className="h-4 w-4" />, badge: stats?.totalProducts },
    { id: 'bulk-stock', label: 'ویرایش گروهی موجودی', icon: <Layers className="h-4 w-4" />, badge: stats?.lowStockProducts },
    { id: 'orders', label: 'سفارش‌ها و چاپ', icon: <ShoppingBag className="h-4 w-4" />, badge: stats?.pendingOrders },
    { id: 'returns', label: 'مرجوعی و تعویض سایز', icon: <ArrowRightLeft className="h-4 w-4" />, badge: stats?.openReturns },
    { id: 'tickets', label: 'تیکت‌های پشتیبانی', icon: <MessageSquare className="h-4 w-4" />, badge: stats?.openTickets },
    { id: 'customers', label: 'مشتریان و دسترسی‌ها', icon: <Users className="h-4 w-4" /> },
    { id: 'reviews', label: 'نظرات', icon: <Star className="h-4 w-4" />, badge: stats?.pendingReviews },
    { id: 'coupons', label: 'کدهای تخفیف', icon: <Tag className="h-4 w-4" /> },
    { id: 'system', label: 'بنرها، ۳۰۱، پارسیک و لاگ', icon: <Settings className="h-4 w-4" /> },
  ];

  return (
    <div className="min-h-screen bg-[#f8f9fb] pb-16">
      <div className="container mx-auto max-w-7xl px-4 pt-6">
        {/* Top Admin Header */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-gray-200 bg-white p-5 shadow-xs">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-lg bg-[#e4097f] px-2.5 py-1 text-[11px] font-black text-white">
                پنل مدیریت چارقد
              </span>
              <span className="text-xs text-gray-500">
                متصل به PostgreSQL زنده | نقش: <b>{user?.role}</b>
              </span>
            </div>
            <h1 className="mt-1.5 text-xl font-black text-gray-900">
              مرکز فرماندهی فروشگاه حجاب‌سرای چارقد
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={fetchAll}
              disabled={refreshing}
              className="flex items-center gap-1.5 rounded-xl border border-gray-200 px-3.5 py-2 text-xs font-bold text-gray-700 hover:bg-gray-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              بروزرسانی زنده
            </button>
            <button
              type="button"
              onClick={() => setShowAddProduct(true)}
              className="flex items-center gap-1.5 rounded-xl bg-[#e4097f] px-4 py-2 text-xs font-bold text-white hover:bg-[#c5076d]"
            >
              <Plus className="h-4 w-4" />
              افزودن محصول
            </button>
          </div>
        </div>

        {/* Tab Bar */}
        <div className="mb-6 flex gap-2 overflow-x-auto pb-2">
          {navItems.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
                activeTab === tab.id
                  ? 'bg-[#1C1917] text-white shadow-sm'
                  : 'border border-gray-200 bg-white text-gray-700 hover:border-gray-300'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
              {tab.badge ? (
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-black ${
                    activeTab === tab.id ? 'bg-[#e4097f] text-white' : 'bg-pink-50 text-[#e4097f]'
                  }`}
                >
                  {tab.badge}
                </span>
              ) : null}
            </button>
          ))}
        </div>

        {/* 1. OVERVIEW & ANALYTICS */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <div className="rounded-2xl border border-gray-200 bg-white p-5">
                <div className="text-xs text-gray-500">کل فروش ثبت‌شده</div>
                <div className="mt-2 text-xl font-black text-gray-900">
                  {formatPrice(stats?.totalRevenue ?? 0)}{' '}
                  <span className="text-xs font-normal text-gray-500">تومان</span>
                </div>
                <div className="mt-1 text-[11px] text-emerald-600">
                  میانگین هر سفارش (AOV): {formatPrice(stats?.avgOrderValue ?? 0)} تومان
                </div>
              </div>
              <div className="rounded-2xl border border-gray-200 bg-white p-5">
                <div className="text-xs text-gray-500">سفارش‌های باز / کل</div>
                <div className="mt-2 text-xl font-black text-[#e4097f]">
                  {stats?.pendingOrders ?? 0}{' '}
                  <span className="text-xs font-normal text-gray-400">از {stats?.totalOrders ?? 0}</span>
                </div>
                <div className="mt-1 text-[11px] text-gray-500">
                  {stats?.openReturns ?? 0} مرجوعی باز | {stats?.openTickets ?? 0} تیکت باز
                </div>
              </div>
              <div className="rounded-2xl border border-gray-200 bg-white p-5">
                <div className="text-xs text-gray-500">محصولات فعال / کم‌موجودی</div>
                <div className="mt-2 text-xl font-black text-gray-900">
                  {stats?.totalProducts ?? 0}
                </div>
                <div className="mt-1 text-[11px] text-amber-600">
                  {stats?.lowStockProducts ?? 0} محصول در آستانه اتمام موجودی
                </div>
              </div>
              <div className="rounded-2xl border border-gray-200 bg-white p-5">
                <div className="text-xs text-gray-500">مشتریان / نظرات منتظر</div>
                <div className="mt-2 text-xl font-black text-gray-900">
                  {stats?.totalCustomers ?? 0}
                </div>
                <div className="mt-1 text-[11px] text-indigo-600">
                  {stats?.pendingReviews ?? 0} نظر در انتظار تایید
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
              {/* 7-Day Sales Chart */}
              <div className="rounded-2xl border border-gray-200 bg-white p-5 lg:col-span-2">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="flex items-center gap-2 text-sm font-extrabold text-gray-900">
                    <BarChart3 className="h-4 w-4 text-[#e4097f]" />
                    نمودار فروش ۷ روز اخیر
                  </h2>
                  <span className="text-[11px] text-gray-400">مبالغ به تومان</span>
                </div>
                <div className="flex h-48 items-end gap-3 pt-4">
                  {(analytics?.dailySales || []).map((d, idx) => {
                    const pct = Math.max(8, Math.round((d.revenue / maxDailyRev) * 100));
                    return (
                      <div key={idx} className="group flex flex-1 flex-col items-center gap-2">
                        <div className="text-[10px] font-bold text-gray-500 opacity-0 transition group-hover:opacity-100">
                          {d.orders} سفارش
                        </div>
                        <div className="relative flex h-36 w-full items-end justify-center rounded-xl bg-gray-50 p-1">
                          <div
                            style={{ height: `${pct}%` }}
                            className="w-full rounded-lg bg-gradient-to-t from-[#e4097f] to-pink-400 transition-all"
                            title={`${formatPrice(d.revenue)} تومان`}
                          />
                        </div>
                        <div className="text-[11px] font-bold text-gray-600">{d.date}</div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Top Demanded Sizes + Low Stock Alerts */}
              <div className="space-y-4">
                <div className="rounded-2xl border border-gray-200 bg-white p-5">
                  <h3 className="mb-3 text-sm font-extrabold text-gray-900">پرفروش‌ترین قد و سایزها</h3>
                  {analytics?.topSizes?.length ? (
                    <div className="space-y-2">
                      {analytics.topSizes.map((s) => (
                        <div key={s.label} className="flex items-center justify-between text-xs">
                          <span className="font-bold text-gray-700">{s.label}</span>
                          <span className="rounded-full bg-pink-50 px-2.5 py-0.5 font-black text-[#e4097f]">
                            {s.count} عدد
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-gray-400">با ثبت اولین سفارش‌ها، آمار سایزها نمایش داده می‌شود.</p>
                  )}
                </div>

                <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-5">
                  <h3 className="mb-3 flex items-center gap-1.5 text-sm font-extrabold text-amber-900">
                    <AlertTriangle className="h-4 w-4 text-amber-600" />
                    هشدار اتمام موجودی تنوع‌ها
                  </h3>
                  <div className="max-h-40 space-y-2 overflow-y-auto">
                    {(analytics?.lowStockVariants || []).slice(0, 6).map((v) => (
                      <div key={v.id} className="flex items-center justify-between rounded-xl bg-white px-3 py-2 text-xs">
                        <div>
                          <div className="font-bold text-gray-900">{v.productTitle}</div>
                          <div className="text-[10px] text-gray-500">{v.variantLabel}</div>
                        </div>
                        <span className="rounded-full bg-rose-100 px-2 py-0.5 font-black text-rose-700">
                          {v.stock} عدد
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 2. PRODUCTS & SEO */}
        {activeTab === 'products' && (
          <div className="overflow-x-auto rounded-2xl border border-gray-200 bg-white">
            <table className="w-full text-right text-xs">
              <thead className="border-b border-gray-100 bg-gray-50 text-gray-500">
                <tr>
                  <th className="px-4 py-3">محصول</th>
                  <th className="px-4 py-3">قیمت پایه</th>
                  <th className="px-4 py-3">موجودی کل</th>
                  <th className="px-4 py-3">وضعیت سئو</th>
                  <th className="px-4 py-3">عملیات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {products.map((p) => (
                  <tr key={p.id} className="hover:bg-gray-50/60">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <img
                          src={p.images?.[0]?.url || '/images/products/laya-2.webp'}
                          alt={p.title}
                          className="h-12 w-9 rounded-lg object-cover"
                        />
                        <div>
                          <div className="font-bold text-gray-900">{p.title}</div>
                          <div className="font-mono text-[10px] text-gray-400">/{p.slug}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-bold">{formatPrice(p.basePrice)} تومان</td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 font-bold ${
                          p.totalStock <= 3 ? 'bg-rose-50 text-rose-700' : 'bg-emerald-50 text-emerald-700'
                        }`}
                      >
                        {p.totalStock} عدد
                      </span>
                    </td>
                    <td className="px-4 py-3 text-[11px] text-gray-500">
                      {p.seoTitle ? 'سئو تنظیم شده ✓' : 'پیش‌فرض'}
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingProd(p);
                          setSeoForm({
                            title: p.title,
                            basePrice: String(p.basePrice),
                            seoTitle: p.seoTitle || '',
                            seoDescription: p.seoDescription || '',
                            isSpecialOffer: Boolean(p.isSpecialOffer),
                          });
                        }}
                        className="flex items-center gap-1 rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs font-bold text-gray-700 hover:bg-gray-100"
                      >
                        <Edit3 className="h-3.5 w-3.5" /> ویرایش / سئو
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* 3. BULK STOCK & PRICE EDITOR */}
        {activeTab === 'bulk-stock' && token && (
          <BulkStockTab variants={variants} apiBase={API_BASE} token={token} onSaved={fetchAll} />
        )}

        {/* 4. ORDERS & PRINTING */}
        {activeTab === 'orders' && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {['ALL', ...Object.keys(ORDER_STATUS_LABELS)].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setOrderFilter(st)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-bold ${
                    orderFilter === st ? 'bg-[#e4097f] text-white' : 'border border-gray-200 bg-white text-gray-600'
                  }`}
                >
                  {st === 'ALL' ? 'همه سفارش‌ها' : ORDER_STATUS_LABELS[st].label}
                </button>
              ))}
            </div>

            {filteredOrders.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-gray-200 bg-white p-10 text-center text-sm text-gray-500">
                سفارشی با این وضعیت وجود ندارد.
              </div>
            ) : (
              filteredOrders.map((order) => (
                <div key={order.id} className="rounded-2xl border border-gray-200 bg-white p-5">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm font-black text-gray-900">{order.orderNumber}</span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          ORDER_STATUS_LABELS[order.status]?.color || 'bg-gray-100 text-gray-700'
                        }`}
                      >
                        {ORDER_STATUS_LABELS[order.status]?.label || order.status}
                      </span>
                      <span className="text-xs text-gray-500">
                        {new Date(order.createdAt).toLocaleDateString('fa-IR')}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setPrintState({ order, mode: 'label' })}
                        className="flex items-center gap-1 rounded-xl border border-gray-200 bg-gray-50 px-3 py-1.5 text-xs font-bold text-gray-800 hover:bg-gray-100"
                      >
                        <Printer className="h-3.5 w-3.5 text-[#e4097f]" />
                        برچسب پستی
                      </button>
                      <button
                        type="button"
                        onClick={() => setPrintState({ order, mode: 'invoice' })}
                        className="flex items-center gap-1 rounded-xl border border-gray-200 bg-gray-50 px-3 py-1.5 text-xs font-bold text-gray-800 hover:bg-gray-100"
                      >
                        <FileText className="h-3.5 w-3.5 text-emerald-600" />
                        فاکتور رسمی
                      </button>
                      <span className="text-sm font-black text-[#e4097f]">
                        {formatPrice(order.totalAmount)} تومان
                      </span>
                    </div>
                  </div>

                  <div className="mb-3 flex flex-wrap gap-2 text-xs text-gray-600">
                    {order.items.map((item) => (
                      <span key={item.id} className="rounded-lg bg-gray-50 px-2.5 py-1">
                        {item.titleSnapshot} {item.variantLabelSnapshot ? `(${item.variantLabelSnapshot})` : ''} × {item.quantity}
                      </span>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      placeholder="کد رهگیری پستی..."
                      value={trackingInputs[order.id] ?? order.trackingCode ?? ''}
                      onChange={(e) => setTrackingInputs((p) => ({ ...p, [order.id]: e.target.value }))}
                      className="w-56 rounded-xl border border-gray-200 px-3 py-1.5 text-xs outline-none focus:border-[#e4097f]"
                    />
                    <select
                      value={order.status}
                      onChange={(e) => updateOrderStatus(order.id, e.target.value)}
                      className="rounded-xl border border-gray-200 px-3 py-1.5 text-xs font-bold outline-none focus:border-[#e4097f]"
                    >
                      {Object.entries(ORDER_STATUS_LABELS).map(([k, v]) => (
                        <option key={k} value={k}>
                          {v.label}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => updateOrderStatus(order.id, 'SHIPPED')}
                      className="flex items-center gap-1 rounded-xl bg-gray-900 px-3 py-1.5 text-xs font-bold text-white hover:bg-gray-800"
                    >
                      <Truck className="h-3.5 w-3.5" /> ثبت ارسال پستی
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* 5. RETURNS / RMA */}
        {activeTab === 'returns' && token && (
          <AdminReturnsTab returns={returns} apiBase={API_BASE} token={token} onRefresh={fetchAll} />
        )}

        {/* 6. SUPPORT TICKETS */}
        {activeTab === 'tickets' && token && (
          <AdminTicketsTab tickets={tickets} apiBase={API_BASE} token={token} onRefresh={fetchAll} />
        )}

        {/* 7. CUSTOMERS, WALLET & RBAC */}
        {activeTab === 'customers' && (
          <div className="overflow-x-auto rounded-2xl border border-gray-200 bg-white">
            <table className="w-full text-right text-xs">
              <thead className="border-b border-gray-100 bg-gray-50 text-gray-500">
                <tr>
                  <th className="px-4 py-3">کاربر</th>
                  <th className="px-4 py-3">سایز پیشنهادی</th>
                  <th className="px-4 py-3">کیف پول / امتیاز</th>
                  <th className="px-4 py-3">نقش (RBAC)</th>
                  <th className="px-4 py-3">شارژ کیف پول (تومان)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {customers.map((c) => (
                  <tr key={c.id} className="hover:bg-gray-50/60">
                    <td className="px-4 py-3">
                      <div className="font-bold text-gray-900">
                        {[c.firstName, c.lastName].filter(Boolean).join(' ') || 'کاربر چارقد'}
                      </div>
                      <div className="font-mono text-[11px] text-gray-500">
                        {c.phone} | {c._count.orders} سفارش
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      {c.recommendedSize ? (
                        <span className="rounded-lg bg-pink-50 px-2 py-0.5 font-bold text-[#e4097f]">
                          قد {c.recommendedSize}
                        </span>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-bold text-emerald-700">{formatPrice(c.walletBalance)} تومان</div>
                      <div className="text-[10px] text-gray-400">{c.loyaltyPoints} امتیاز</div>
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={c.role}
                        onChange={(e) => handleRoleChange(c.id, e.target.value as AdminCustomer['role'])}
                        className="rounded-lg border border-gray-200 px-2 py-1 text-xs font-bold"
                      >
                        <option value="CUSTOMER">مشتری (CUSTOMER)</option>
                        <option value="STAFF">اپراتور/انبار (STAFF)</option>
                        <option value="ADMIN">مدیر کل (ADMIN)</option>
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          placeholder="مثلاً 100000"
                          value={walletAmounts[c.id] || ''}
                          onChange={(e) => setWalletAmounts((p) => ({ ...p, [c.id]: e.target.value }))}
                          className="w-28 rounded-lg border border-gray-200 px-2 py-1 text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => handleCreditWallet(c.id)}
                          className="flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-700"
                        >
                          <Wallet className="h-3 w-3" /> اعمال
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* 8. REVIEWS */}
        {activeTab === 'reviews' && (
          <div className="space-y-3">
            {reviews.map((r) => (
              <div key={r.id} className="rounded-2xl border border-gray-200 bg-white p-5">
                <div className="mb-2 flex items-center justify-between">
                  <div className="text-sm font-bold text-gray-900">
                    {r.product.title} — <span className="text-amber-500">★ {r.rating}</span>
                  </div>
                  <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-[11px] font-bold">
                    {r.status}
                  </span>
                </div>
                <p className="mb-3 text-xs text-gray-600">{r.body}</p>
                <div className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    placeholder="پاسخ رسمی فروشگاه..."
                    value={replyInputs[r.id] ?? r.storeReply ?? ''}
                    onChange={(e) => setReplyInputs((p) => ({ ...p, [r.id]: e.target.value }))}
                    className="flex-1 rounded-xl border border-gray-200 px-3 py-1.5 text-xs outline-none focus:border-[#e4097f]"
                  />
                  <button
                    type="button"
                    onClick={() => moderateReview(r.id, 'APPROVED')}
                    className="flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" /> تایید
                  </button>
                  <button
                    type="button"
                    onClick={() => moderateReview(r.id, 'REJECTED')}
                    className="flex items-center gap-1 rounded-xl bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700"
                  >
                    <XCircle className="h-3.5 w-3.5" /> رد
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* 9. COUPONS */}
        {activeTab === 'coupons' && (
          <div className="space-y-4">
            <form
              noValidate
              onSubmit={handleCreateCoupon}
              className="flex flex-wrap items-center gap-2 rounded-2xl border border-gray-200 bg-white p-4"
            >
              <input
                type="text"
                value={couponCode}
                onChange={(e) => setCouponCode(e.target.value)}
                placeholder="کد تخفیف (مثلاً EID1405)"
                className="rounded-xl border border-gray-200 px-3 py-2 text-xs uppercase outline-none focus:border-[#e4097f]"
              />
              <select
                value={couponType}
                onChange={(e) => setCouponType(e.target.value as 'PERCENT' | 'FIXED')}
                className="rounded-xl border border-gray-200 px-3 py-2 text-xs font-bold"
              >
                <option value="PERCENT">درصدی (%)</option>
                <option value="FIXED">مبلغ ثابت (تومان)</option>
              </select>
              <input
                type="number"
                value={couponValue}
                onChange={(e) => setCouponValue(e.target.value)}
                placeholder="مقدار"
                className="w-28 rounded-xl border border-gray-200 px-3 py-2 text-xs"
              />
              <button
                type="submit"
                className="rounded-xl bg-[#e4097f] px-4 py-2 text-xs font-bold text-white hover:bg-[#c5076d]"
              >
                ساخت کد تخفیف
              </button>
            </form>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {coupons.map((c) => (
                <div key={c.id} className="flex items-center justify-between rounded-2xl border border-gray-200 bg-white p-4">
                  <div>
                    <div className="font-mono text-sm font-black text-[#e4097f]">{c.code}</div>
                    <div className="text-xs text-gray-500">
                      {c.type === 'PERCENT' ? `${c.value}% تخفیف` : `${formatPrice(c.value)} تومان`} | {c.usedCount} استفاده
                    </div>
                  </div>
                  <button type="button" onClick={() => handleDeleteCoupon(c.id)} className="text-rose-500 hover:text-rose-700">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 10. SYSTEM: CMS BANNERS, 301 REDIRECTS, PARSIK & AUDIT LOGS */}
        {activeTab === 'system' && token && (
          <AdminSystemTab
            banners={banners}
            redirects={redirects}
            auditLogs={auditLogs}
            orders={orders}
            apiBase={API_BASE}
            token={token}
            onRefresh={fetchAll}
          />
        )}
      </div>

      {/* Add Product Modal */}
      {showAddProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <form
            noValidate
            onSubmit={handleAddProduct}
            className="w-full max-w-md space-y-3 rounded-2xl bg-white p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-gray-900">افزودن محصول جدید</h3>
              <button type="button" onClick={() => setShowAddProduct(false)}>
                <X className="h-5 w-5 text-gray-500" />
              </button>
            </div>
            <input
              type="text"
              placeholder="عنوان محصول (مثلاً عبا مدل سحر)"
              value={newProd.title}
              onChange={(e) => setNewProd({ ...newProd, title: e.target.value })}
              className="w-full rounded-xl border border-gray-200 px-3 py-2 text-xs"
            />
            <input
              type="text"
              placeholder="نامک انگلیسی (مثلاً sahar-abaya)"
              dir="ltr"
              value={newProd.slug}
              onChange={(e) => setNewProd({ ...newProd, slug: e.target.value })}
              className="w-full rounded-xl border border-gray-200 px-3 py-2 text-xs"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                placeholder="قیمت (تومان)"
                value={newProd.basePrice}
                onChange={(e) => setNewProd({ ...newProd, basePrice: e.target.value })}
                className="rounded-xl border border-gray-200 px-3 py-2 text-xs"
              />
              <input
                type="number"
                placeholder="موجودی"
                value={newProd.totalStock}
                onChange={(e) => setNewProd({ ...newProd, totalStock: e.target.value })}
                className="rounded-xl border border-gray-200 px-3 py-2 text-xs"
              />
            </div>
            <input
              type="text"
              placeholder="مسیر تصویر (/images/products/...)"
              dir="ltr"
              value={newProd.imageUrl}
              onChange={(e) => setNewProd({ ...newProd, imageUrl: e.target.value })}
              className="w-full rounded-xl border border-gray-200 px-3 py-2 text-xs"
            />
            <button
              type="submit"
              className="w-full rounded-xl bg-[#e4097f] py-2.5 text-xs font-bold text-white hover:bg-[#c5076d]"
            >
              ذخیره محصول در دیتابیس
            </button>
          </form>
        </div>
      )}

      {/* Edit Product SEO Modal */}
      {editingProd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <form
            noValidate
            onSubmit={handleSaveSeo}
            className="w-full max-w-md space-y-3 rounded-2xl bg-white p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-gray-900">ویرایش سریع و سئو محصول</h3>
              <button type="button" onClick={() => setEditingProd(null)}>
                <X className="h-5 w-5 text-gray-500" />
              </button>
            </div>
            <input
              type="text"
              value={seoForm.title}
              onChange={(e) => setSeoForm({ ...seoForm, title: e.target.value })}
              placeholder="عنوان محصول"
              className="w-full rounded-xl border border-gray-200 px-3 py-2 text-xs"
            />
            <input
              type="number"
              value={seoForm.basePrice}
              onChange={(e) => setSeoForm({ ...seoForm, basePrice: e.target.value })}
              placeholder="قیمت پایه (تومان)"
              className="w-full rounded-xl border border-gray-200 px-3 py-2 text-xs"
            />
            <input
              type="text"
              value={seoForm.seoTitle}
              onChange={(e) => setSeoForm({ ...seoForm, seoTitle: e.target.value })}
              placeholder="عنوان سئو (Meta Title)"
              className="w-full rounded-xl border border-gray-200 px-3 py-2 text-xs"
            />
            <textarea
              rows={3}
              value={seoForm.seoDescription}
              onChange={(e) => setSeoForm({ ...seoForm, seoDescription: e.target.value })}
              placeholder="توضیحات متا (Meta Description)"
              className="w-full rounded-xl border border-gray-200 px-3 py-2 text-xs"
            />
            <label className="flex items-center gap-2 text-xs font-bold text-gray-700">
              <input
                type="checkbox"
                checked={seoForm.isSpecialOffer}
                onChange={(e) => setSeoForm({ ...seoForm, isSpecialOffer: e.target.checked })}
              />
              نمایش در پیشنهاد شگفت‌انگیز صفحه اول
            </label>
            <button
              type="submit"
              className="w-full rounded-xl bg-[#1C1917] py-2.5 text-xs font-bold text-white hover:bg-gray-800"
            >
              ذخیره تغییرات سئو
            </button>
          </form>
        </div>
      )}

      {/* Printable Invoice / Postal Label Modal */}
      {printState && (
        <PrintOrderModal
          order={printState.order}
          mode={printState.mode}
          onClose={() => setPrintState(null)}
        />
      )}
    </div>
  );
}
