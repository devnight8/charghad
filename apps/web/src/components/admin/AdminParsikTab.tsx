'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  Clock,
  Copy,
  Database,
  Eye,
  EyeOff,
  Link2,
  Package,
  Receipt,
  RefreshCw,
  Save,
  Settings2,
  ShieldCheck,
  Users,
  Wifi,
} from 'lucide-react';
import { toast } from 'sonner';
import { CustomSelect } from '@/components/admin/CustomSelect';
import { AdminParsikDataView, type ParsikSubTab } from '@/components/admin/AdminParsikSections';
import { AdminParsikExcelWizard } from '@/components/admin/AdminParsikExcelWizard';
import { useAdminSubTab } from '@/components/admin/AdminSubTabs';
import { formatToman as formatPrice } from '@/lib/catalog';

const PARSIK_TAB_IDS = ['settings', 'order-monitor', 'variants', 'customers', 'groups', 'products', 'excel-import', 'invoices'] as const;
type ParsikTabId = (typeof PARSIK_TAB_IDS)[number];

interface ParsikMonitorOrder {
  id: string;
  orderNumber: string;
  totalAmount: number;
  walletUsed?: number;
  grossAmount?: number;
  discountAmount?: number;
  subtotal?: number;
  shippingCost?: number;
  accountingSyncStatus?: string;
}

interface ParsikSyncSummary {
  status?: boolean;
  batchSize?: number;
  pagesFetched?: number;
  totalFetched?: number;
  matchedProducts?: number;
  matchedVariants?: number;
  matchedByFallback?: number;
  updatedPrices?: number;
  updatedStocks?: number;
  unmatched?: number;
  missingCount?: number;
  missingSkus?: string[];
  partial?: boolean;
  lastSyncAt?: string;
}

function formatSyncTime(value?: string): { exact: string; relative: string } {
  if (!value) return { exact: 'نامشخص', relative: '' };
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return { exact: value, relative: '' };
  const exact = d.toLocaleString('fa-IR', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Tehran',
  });
  const diffMin = Math.floor((Date.now() - d.getTime()) / 60000);
  const relative =
    diffMin < 1
      ? 'لحظاتی پیش'
      : diffMin < 60
        ? `${diffMin.toLocaleString('fa-IR')} دقیقه پیش`
        : diffMin < 1440
          ? `${Math.floor(diffMin / 60).toLocaleString('fa-IR')} ساعت پیش`
          : `${Math.floor(diffMin / 1440).toLocaleString('fa-IR')} روز پیش`;
  return { exact, relative };
}

interface ParsikSettingsValue {
  // 1. Connection
  enabled: boolean;
  baseUrl: string;
  token: string;
  variantRequestTimeout: number;
  // 2. Products
  priceSymbolSite: 'toman' | 'rial';
  priceUnit: 'rial' | 'toman';
  syncStock: boolean;
  updateBoxQuantity: boolean;
  backorders: 'no' | 'manual';
  syncPrice: boolean;
  salePriceMode: 'manual' | 'after_discount' | 'by_percent';
  updateSinglePage: boolean;
  globalVariantAttributes: boolean;
  skipVariantCategory: boolean;
  defaultPostStatus: 'DRAFT' | 'PUBLISHED';
  // 3. Invoice
  invoiceEnabled: boolean;
  autoPushOrder: boolean;
  bankAccount: string;
  settlementType: number;
  shippingProductId: string;
  orderCustomerType: 'default' | 'per_customer';
  defaultCustomerCode: string;
  // 4. Customer Billing
  showCustomerBilling: boolean;
  billingMenuTitle: string;
  // 5. Auto Sync / Batch
  productRefreshInterval: string;
  productBatchSize: number;
  customerRefreshInterval: string;
  customerBatchSize: number;
  // 6. Developer
  developerMode: boolean;
  // Meta
  lastSyncAt?: string;
  lastSyncSummary?: ParsikSyncSummary;
}

const REFRESH_OPTIONS = [
  { value: 'no', label: 'به‌روزرسانی خودکار غیرفعال' },
  { value: '30', label: 'بدون وقفه (۳۰ ثانیه)' },
  { value: '3600', label: 'هر ۱ ساعت' },
  { value: '7200', label: 'هر ۲ ساعت' },
  { value: '10800', label: 'هر ۳ ساعت' },
  { value: '21600', label: 'هر ۶ ساعت' },
  { value: '43200', label: 'هر ۱۲ ساعت' },
  { value: '86400', label: 'هر ۱ روز' },
  { value: '259200', label: 'هر ۳ روز' },
  { value: '604800', label: 'هر ۷ روز' },
];

function buildParsikForm(initial: Partial<ParsikSettingsValue>): ParsikSettingsValue {
  return {
    enabled: Boolean(initial.enabled),
    baseUrl: String(initial.baseUrl ?? '').trim() || 'http://shop.zomorodonline.ir/api/',
    token: typeof initial.token === 'string' ? initial.token : String(initial.token ?? ''),
    variantRequestTimeout: Number(initial.variantRequestTimeout) || 15,
    priceSymbolSite: initial.priceSymbolSite === 'rial' ? 'rial' : 'toman',
    priceUnit: initial.priceUnit === 'toman' ? 'toman' : 'rial',
    syncStock: initial.syncStock !== false,
    updateBoxQuantity: initial.updateBoxQuantity !== false,
    backorders: initial.backorders === 'manual' ? 'manual' : 'no',
    syncPrice: initial.syncPrice !== false,
    salePriceMode:
      initial.salePriceMode === 'after_discount' || initial.salePriceMode === 'by_percent'
        ? initial.salePriceMode
        : 'manual',
    updateSinglePage: Boolean(initial.updateSinglePage),
    globalVariantAttributes: Boolean(initial.globalVariantAttributes),
    skipVariantCategory: Boolean(initial.skipVariantCategory),
    defaultPostStatus: initial.defaultPostStatus === 'PUBLISHED' ? 'PUBLISHED' : 'DRAFT',
    invoiceEnabled: Boolean(initial.invoiceEnabled),
    autoPushOrder: initial.autoPushOrder !== false,
    bankAccount: typeof initial.bankAccount === 'string' ? initial.bankAccount : String(initial.bankAccount ?? ''),
    settlementType: typeof initial.settlementType === 'number' ? initial.settlementType : 0,
    shippingProductId: typeof initial.shippingProductId === 'string' ? initial.shippingProductId : String(initial.shippingProductId ?? ''),
    orderCustomerType: initial.orderCustomerType === 'per_customer' ? 'per_customer' : 'default',
    defaultCustomerCode: typeof initial.defaultCustomerCode === 'string' ? initial.defaultCustomerCode : String(initial.defaultCustomerCode ?? ''),
    showCustomerBilling: initial.showCustomerBilling !== false,
    billingMenuTitle: typeof initial.billingMenuTitle === 'string' && initial.billingMenuTitle.trim() ? initial.billingMenuTitle : 'صورتحساب نرم‌افزار',
    productRefreshInterval:
      initial.productRefreshInterval != null && String(initial.productRefreshInterval) !== ''
        ? String(initial.productRefreshInterval)
        : '86400',
    productBatchSize: Number(initial.productBatchSize) || 100,
    customerRefreshInterval:
      initial.customerRefreshInterval != null && String(initial.customerRefreshInterval) !== ''
        ? String(initial.customerRefreshInterval)
        : '259200',
    customerBatchSize: Number(initial.customerBatchSize) || 100,
    developerMode: Boolean(initial.developerMode),
    lastSyncAt: initial.lastSyncAt,
    lastSyncSummary: initial.lastSyncSummary,
  };
}

export function AdminParsikTab({
  settings,
  settingsStatus = 'ready',
  orders = [],
  apiBase,
  token,
  isAdmin,
  onRefresh,
}: {
  settings: Record<string, unknown>;
  settingsStatus?: 'loading' | 'ready' | 'error';
  orders?: ParsikMonitorOrder[];
  apiBase: string;
  token: string;
  isAdmin: boolean;
  onRefresh: () => Promise<void> | void;
}) {
  const initial = (settings.parsik ?? {}) as Partial<ParsikSettingsValue>;
  const [form, setForm] = useState<ParsikSettingsValue>(() => buildParsikForm(initial));
  const lastRemoteSig = useRef<string>(JSON.stringify(initial));

  // Sync form when settings.parsik finishes loading from API (e.g. on direct reload of ?tab=parsik-settings)
  useEffect(() => {
    const next = (settings.parsik ?? {}) as Partial<ParsikSettingsValue>;
    const sig = JSON.stringify(next);
    if (sig !== lastRemoteSig.current) {
      lastRemoteSig.current = sig;
      if (Object.keys(next).length > 0) {
        setForm(buildParsikForm(next));
      }
    }
  }, [settings.parsik]);

  const { activeTab: subTab, setActiveTab: setSubTab } = useAdminSubTab<ParsikTabId>(
    'parsikTab',
    PARSIK_TAB_IDS,
    'settings',
  );
  const [retryingOrderId, setRetryingOrderId] = useState<string | null>(null);
  const [showToken, setShowToken] = useState(false);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [recalculating, setRecalculating] = useState(false);
  const [showMissingSkus, setShowMissingSkus] = useState(false);
  const [selectedGroupFilter, setSelectedGroupFilter] = useState<{ code: string; name: string; seq: number } | null>(null);

  const handleOpenGroupProducts = (code: string, name: string) => {
    setSelectedGroupFilter({ code, name, seq: Date.now() });
    setSubTab('products');
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!isAdmin) return;
    if (settingsStatus !== 'ready') {
      toast.error('تنظیمات پارسیک هنوز از سرور بارگذاری نشده است؛ برای جلوگیری از پاک شدن توکن صبر کنید.');
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(`${apiBase}/admin/settings`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          key: 'parsik',
          value: {
            ...form,
            baseUrl: String(form.baseUrl ?? '').trim(),
            token: String(form.token ?? '').trim(),
            defaultCustomerCode: String(form.defaultCustomerCode ?? '').trim(),
            bankAccount: String(form.bankAccount ?? '').trim(),
            shippingProductId: String(form.shippingProductId ?? '').trim(),
            billingMenuTitle: String(form.billingMenuTitle ?? '').trim() || 'صورتحساب نرم‌افزار',
            variantRequestTimeout: Math.min(120, Math.max(10, Number(form.variantRequestTimeout) || 15)),
          },
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(typeof data.message === 'string' ? data.message : 'ذخیره تنظیمات پارسیک انجام نشد.');
        return;
      }
      toast.success('همه تنظیمات افزونه پارسیک با موفقیت ذخیره شد.');
      await onRefresh();
    } catch {
      toast.error('ارتباط با سرور برای ذخیره تنظیمات برقرار نشد.');
    } finally {
      setSaving(false);
    }
  };

  const handleTest = async () => {
    setTesting(true);
    try {
      const res = await fetch(`${apiBase}/admin/parsik/test`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.status) {
        toast.success(data.message || 'اتصال به وب‌سرویس پارسیک برقرار است.');
      } else {
        toast.error(data.message || 'اتصال به وب‌سرویس پارسیک برقرار نشد.');
      }
    } catch {
      toast.error('خطا در تست اتصال پارسیک.');
    } finally {
      setTesting(false);
    }
  };

  const handleSync = async () => {
    setSyncing(true);
    try {
      const res = await fetch(`${apiBase}/admin/parsik/sync`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.status) {
        toast.success(
          `همگام‌سازی کامل شد: ${data.updatedPrices ?? 0} قیمت و ${data.updatedStocks ?? 0} موجودی به‌روز شد.`,
        );
        await onRefresh();
      } else {
        toast.error(data.message || 'همگام‌سازی با پارسیک ناموفق بود.');
      }
    } catch {
      toast.error('خطا در اجرای همگام‌سازی پارسیک.');
    } finally {
      setSyncing(false);
    }
  };

  const handleRecalculateStocks = async () => {
    setRecalculating(true);
    try {
      const res = await fetch(`${apiBase}/admin/parsik/recalculate-stocks`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.status) {
        const updated = Number(data.updated ?? 0);
        const checked = Number(data.checked ?? 0);
        toast.success(
          updated > 0
            ? `موجودی واقعی ${updated.toLocaleString('fa-IR')} محصول از ${checked.toLocaleString('fa-IR')} اصلاح شد.`
            : `موجودی کل هر ${checked.toLocaleString('fa-IR')} محصول با انبار هماهنگ است.`,
        );
        await onRefresh();
      } else {
        toast.error(data.message || 'بازمحاسبه موجودی انجام نشد.');
      }
    } catch {
      toast.error('خطا در ارتباط با سرور هنگام بازمحاسبه موجودی.');
    } finally {
      setRecalculating(false);
    }
  };

  const handleRetryOrder = async (orderId: string) => {
    setRetryingOrderId(orderId);
    try {
      const res = await fetch(`${apiBase}/admin/parsik-sync/${orderId}/retry`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        toast.error(typeof err?.message === 'string' ? err.message : 'ارسال مجدد به پارسیک ناموفق بود.');
        return;
      }
      toast.success('سفارش در صف ارسال مجدد به پارسیک حساب قرار گرفت.');
      await onRefresh();
    } catch {
      toast.error('خطا در ارتباط با سرور هنگام ارسال مجدد به پارسیک.');
    } finally {
      setRetryingOrderId(null);
    }
  };

  if (!isAdmin) {
    return (
      <div className="rounded-3xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-800">
        مدیریت اتصال نرم‌افزار حسابداری پارسیک فقط برای حساب مدیر اصلی (<b>ADMIN</b>) مجاز است.
      </div>
    );
  }

  const alertOrdersCount = orders.filter((o) => {
    const s = String(o.accountingSyncStatus || '').trim();
    return s === 'PENDING' || s === 'SENDING' || s === 'REVIEW_REQUIRED';
  }).length;

  return (
    <div className="space-y-6">
      {/* Parsik Navigation Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-stone-200 bg-white p-2 shadow-sm">
        <div className="flex items-center gap-1.5 overflow-x-auto">
          {([
            ['settings', 'تنظیمات'],
            ['order-monitor', 'مانیتورینگ فاکتورها'],
            ['variants', 'تنوع کالا'],
            ['customers', 'مشتریان'],
            ['groups', 'گروه محصول'],
            ['products', 'محصولات'],
            ['excel-import', 'ورود هوشمند اکسل'],
            ['invoices', 'فاکتور فروش'],
          ] as Array<[ParsikTabId, string]>).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setSubTab(id)}
              className={`inline-flex min-h-10 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-2xl px-4 py-2 text-xs font-bold transition ${
                subTab === id
                  ? 'bg-[var(--brand-primary)] text-white shadow-sm shadow-pink-500/20'
                  : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900'
              }`}
            >
              <span>{label}</span>
              {id === 'order-monitor' && alertOrdersCount > 0 && (
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-black tabular-nums leading-none ${
                    subTab === id ? 'bg-amber-300 text-amber-950' : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {alertOrdersCount.toLocaleString('fa-IR')}
                </span>
              )}
            </button>
          ))}
        </div>
        <a
          href="https://shop.zomorodonline.ir/swagger/index.html"
          target="_blank"
          rel="noopener noreferrer"
          className="px-3 py-1.5 text-[11px] font-bold text-[var(--brand-primary)] hover:underline"
        >
          مستندات Swagger ↗
        </a>
      </div>

      {subTab === 'order-monitor' ? (
        <div className="rounded-3xl border border-stone-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="flex items-center gap-2 text-sm font-black text-stone-900">
                <Database className="h-4 w-4 text-[var(--brand-primary)]" />
                مانیتورینگ ارسال فاکتور سفارش‌ها به پارسیک
              </h3>
              <p className="mt-0.5 text-xs text-stone-500">
                وضعیت ثبت آخرین سفارش‌های سایت در نرم‌افزار حسابداری پارسیک و امکان ارسال دستی یا مجدد.
              </p>
            </div>
            <button
              type="button"
              onClick={() => void onRefresh()}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-stone-200 bg-stone-50 px-3 text-xs font-bold text-stone-700 hover:bg-stone-100"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              بروزرسانی
            </button>
          </div>
          {orders.length === 0 ? (
            <p className="rounded-2xl bg-stone-50 py-8 text-center text-xs font-semibold text-stone-400">
              هنوز سفارشی برای نمایش وجود ندارد.
            </p>
          ) : (
            <div className="max-h-[520px] space-y-2 overflow-y-auto">
              {orders.slice(0, 30).map((o) => {
                const rawStatus = String(o.accountingSyncStatus || '').trim();
                const isSent = rawStatus.startsWith('SENT:');
                const invoiceNo = isSent ? rawStatus.slice(5) : '';
                const isPending = rawStatus === 'PENDING' || rawStatus === 'SENDING';
                const isReview = rawStatus === 'REVIEW_REQUIRED';
                const isFailed = rawStatus === 'FAILED';
                const displayAmount =
      o.grossAmount ?? (o.subtotal != null
        ? Math.max(0, o.subtotal + (o.shippingCost ?? 0) - (o.discountAmount ?? 0))
        : o.totalAmount + (o.walletUsed ?? 0));
                const statusLabel = isSent
                  ? `ثبت‌شده · فاکتور ${invoiceNo}`
                  : isReview
                    ? 'نیازمند بررسی فاکتور'
                    : isFailed
                      ? 'ارسال ناموفق'
                      : rawStatus === 'SENDING'
                        ? 'در حال ارسال…'
                        : rawStatus === 'PENDING'
                          ? 'در انتظار ارسال'
                          : 'خارج از صف ارسال';
                const statusCls = isSent
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                  : isReview || isFailed
                    ? 'border-rose-200 bg-rose-50 text-rose-700'
                    : isPending
                      ? 'border-amber-200 bg-amber-50 text-amber-800'
                      : 'border-stone-200 bg-stone-100 text-stone-600';

                return (
                  <div
                    key={o.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-stone-200/80 bg-stone-50/40 px-3.5 py-2.5 text-xs transition hover:bg-white"
                  >
                    <div className="flex flex-wrap items-center gap-3">
                      <bdi
                        dir="ltr"
                        className="rounded-lg border border-stone-200/70 bg-white px-2.5 py-1 font-mono text-[11px] font-bold text-stone-800"
                      >
                        {o.orderNumber}
                      </bdi>
                      <span className="font-bold tabular-nums text-stone-600">
                        {formatPrice(displayAmount)} تومان
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-bold ${statusCls}`}
                      >
                        {statusLabel}
                      </span>
                      {!isSent && (
                        <button
                          type="button"
                          disabled={retryingOrderId === o.id}
                          onClick={() => void handleRetryOrder(o.id)}
                          title={
                            isReview
                              ? 'پیش از ارسال مجدد، ثبت‌نشدن فاکتور در پارسیک را چک کنید'
                              : 'ارسال فاکتور این سفارش به پارسیک'
                          }
                          className={`flex cursor-pointer items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-bold transition disabled:opacity-50 ${
                            isPending
                              ? 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
                              : isReview
                                ? 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
                                : 'border-stone-200 bg-white text-stone-600 hover:border-amber-300 hover:text-amber-800'
                          }`}
                        >
                          <RefreshCw className={`h-3 w-3 ${retryingOrderId === o.id ? 'animate-spin' : ''}`} />
                          {isPending || isReview ? 'ارسال مجدد' : 'ارسال دستی'}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : subTab === 'excel-import' ? (
        <AdminParsikExcelWizard apiBase={apiBase} token={token} />
      ) : subTab !== 'settings' ? (
        <AdminParsikDataView
          tab={subTab as Exclude<ParsikSubTab, 'settings'>}
          apiBase={apiBase}
          token={token}
          initialGroupFilter={subTab === 'products' ? selectedGroupFilter : null}
          onOpenGroupProducts={handleOpenGroupProducts}
        />
      ) : (
    <form onSubmit={handleSave} className="space-y-6">
      {/* Header & Quick Actions */}
      <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-pink-50 text-[var(--brand-primary)]">
              <Link2 className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-black text-stone-900">تنظیمات کامل حسابداری پارسیک</h2>
              <p className="text-xs text-stone-500">
                تمام تنظیمات افزونه رسمی <code>wp-parsik-1.0.7</code> منتقل‌شده به لاراول ۱۳ و پنل ادمین.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-bold text-emerald-700">
              <ShieldCheck className="h-3.5 w-3.5" />
              ADMIN
            </span>
            <button
              type="button"
              disabled={testing}
              onClick={handleTest}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-xs font-bold text-stone-800 transition hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)] disabled:opacity-60"
            >
              <Wifi className="h-3.5 w-3.5" />
              {testing ? 'در حال تست…' : 'تست اتصال'}
            </button>
            <button
              type="button"
              disabled={syncing}
              onClick={handleSync}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-700 transition hover:bg-emerald-100 disabled:opacity-60"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`} />
              {syncing ? 'در حال سینک…' : 'همگام‌سازی فوری'}
            </button>
            <button
              type="button"
              disabled={recalculating}
              onClick={() => void handleRecalculateStocks()}
              title="حذف دوبارشماری کدهای مشترک پارسیک و اصلاح totalStock همه محصولات"
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 px-3.5 py-2 text-xs font-bold text-sky-700 transition hover:bg-sky-100 disabled:opacity-60"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${recalculating ? 'animate-spin' : ''}`} />
              {recalculating ? 'در حال اصلاح…' : 'بازمحاسبه موجودی واقعی'}
            </button>
          </div>
        </div>

        {form.lastSyncSummary && (() => {
          const sum = form.lastSyncSummary;
          const isOk = sum.status !== false && !sum.partial;
          const isPartial = Boolean(sum.partial);
          const syncTime = formatSyncTime(sum.lastSyncAt || form.lastSyncAt);
          const missingList = Array.isArray(sum.missingSkus) ? sum.missingSkus.filter(Boolean) : [];
          const missingCount = Number(sum.missingCount ?? missingList.length) || 0;
          const fallbackCount = Number(sum.matchedByFallback ?? 0) || 0;
          const pagesFetched = Number(sum.pagesFetched ?? 0) || 0;
          const totalFetched = Number(sum.totalFetched ?? 0) || 0;
          const kpis = [
            {
              label: 'دریافت‌شده از پارسیک',
              value: totalFetched,
              hint: 'کل ردیف‌های خوانده‌شده از انبار',
              tone: 'text-stone-900',
            },
            {
              label: 'تنوع‌های متصل',
              value: Number(sum.matchedVariants ?? 0) || 0,
              hint: 'سایز/قد/رنگ‌های متصل به سایت',
              tone: 'text-indigo-700',
            },
            {
              label: 'محصولات ساده متصل',
              value: Number(sum.matchedProducts ?? 0) || 0,
              hint: 'کالاهای بدون تنوع قدبندی',
              tone: 'text-stone-700',
            },
            {
              label: 'قیمت آپدیت‌شده',
              value: Number(sum.updatedPrices ?? 0) || 0,
              hint: 'تغییر قیمت در آخرین اجرا',
              tone: (Number(sum.updatedPrices ?? 0) || 0) > 0 ? 'text-emerald-700' : 'text-stone-700',
            },
            {
              label: 'موجودی آپدیت‌شده',
              value: Number(sum.updatedStocks ?? 0) || 0,
              hint: 'تغییر موجودی در آخرین اجرا',
              tone: (Number(sum.updatedStocks ?? 0) || 0) > 0 ? 'text-emerald-700' : 'text-stone-700',
            },
          ];

          return (
            <div
              className={`mt-5 space-y-3 rounded-2xl border p-4 ${
                isPartial
                  ? 'border-amber-200 bg-amber-50/50'
                  : isOk
                    ? 'border-emerald-200/80 bg-emerald-50/40'
                    : 'border-rose-200 bg-rose-50/50'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  {isPartial ? (
                    <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
                  ) : isOk ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                  ) : (
                    <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600" />
                  )}
                  <span className="text-xs font-black text-stone-900">
                    آخرین همگام‌سازی:{' '}
                    <span className={isPartial ? 'text-amber-800' : isOk ? 'text-emerald-800' : 'text-rose-800'}>
                      {isPartial ? 'ناقص (محدودیت زمان)' : isOk ? 'موفق و کامل' : 'همراه با خطا'}
                    </span>
                  </span>
                  {pagesFetched > 0 && (
                    <span className="rounded-full border border-stone-200/80 bg-white px-2.5 py-0.5 text-[10px] font-bold text-stone-600">
                      {pagesFetched.toLocaleString('fa-IR')} صفحه بررسی شد
                    </span>
                  )}
                </div>
                {(sum.lastSyncAt || form.lastSyncAt) && (
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-stone-600">
                    <Clock className="h-3.5 w-3.5 text-stone-400" />
                    <span>{syncTime.exact}</span>
                    {syncTime.relative && (
                      <span className="rounded-full bg-white px-2 py-0.5 text-[10px] text-stone-500 border border-stone-200/70">
                        {syncTime.relative}
                      </span>
                    )}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
                {kpis.map((item) => (
                  <div key={item.label} className="rounded-xl border border-stone-200/70 bg-white p-3">
                    <div className="text-[11px] font-bold text-stone-500">{item.label}</div>
                    <div className={`mt-1 text-xl font-black tabular-nums ${item.tone}`}>
                      {item.value.toLocaleString('fa-IR')}
                    </div>
                    <div className="mt-0.5 text-[10px] text-stone-400">{item.hint}</div>
                  </div>
                ))}
              </div>

              {fallbackCount > 0 && (
                <p className="text-[11px] font-semibold text-stone-600">
                  {fallbackCount.toLocaleString('fa-IR')} مورد با تطبیق جایگزین (fallback) پیدا و همگام‌سازی شدند.
                </p>
              )}

              {missingCount > 0 ? (
                <div className="rounded-xl border border-amber-200 bg-white/90 p-3">
                  <button
                    type="button"
                    onClick={() => setShowMissingSkus((v) => !v)}
                    className="flex w-full cursor-pointer items-center justify-between gap-2 text-right text-xs font-bold text-amber-900"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-600" />
                      {missingCount.toLocaleString('fa-IR')} کد کالای سایت در پاسخ پارسیک پیدا نشد
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-amber-600 transition-transform ${showMissingSkus ? 'rotate-180' : ''}`}
                    />
                  </button>
                  {showMissingSkus && missingList.length > 0 && (
                    <div className="mt-2.5 space-y-2 border-t border-amber-100 pt-2.5">
                      <div className="flex flex-wrap gap-1.5" dir="ltr">
                        {missingList.map((sku) => (
                          <span
                            key={sku}
                            className="rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 font-mono text-[10.5px] font-bold text-amber-900"
                          >
                            {sku}
                          </span>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          void navigator.clipboard
                            .writeText(missingList.join(', '))
                            .then(() => toast.success('کدهای پیدانشده کپی شدند.'))
                            .catch(() => toast.error('کپی انجام نشد.'));
                        }}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-800 hover:bg-amber-100"
                      >
                        <Copy className="h-3 w-3" />
                        کپی لیست کدها
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                totalFetched > 0 &&
                !isPartial && (
                  <div className="inline-flex items-center gap-1.5 rounded-xl bg-white/80 px-3 py-1.5 text-[11px] font-bold text-emerald-700 border border-emerald-200/70">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    همه کدهای فعال سایت با پارسیک تطابق داشتند.
                  </div>
                )
              )}
            </div>
          );
        })()}
      </div>

      {/* Section 1: Web Service Connection */}
      <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm">
        <h3 className="mb-4 flex items-center gap-2 text-sm font-black text-stone-900">
          <Settings2 className="h-4 w-4 text-[var(--brand-primary)]" />
          ۱. تنظیمات اتصال به وب‌سرویس
        </h3>
        <div className="grid gap-4 md:grid-cols-2">
          <label className="flex cursor-pointer items-center justify-between gap-2 rounded-2xl border border-stone-200 bg-stone-50/70 px-4 py-3 text-xs font-bold text-stone-800 md:col-span-2">
            <span>فعالسازی سرویس اتصال پارسیک</span>
            <input
              type="checkbox"
              checked={form.enabled}
              onChange={(e) => setForm((p) => ({ ...p, enabled: e.target.checked }))}
              className="h-4 w-4 accent-[var(--brand-primary)]"
            />
          </label>
          <div>
            <label className="mb-1.5 block text-xs font-bold text-stone-700">آدرس Base URL وب‌سرویس</label>
            <input
              type="url"
              dir="ltr"
              value={form.baseUrl}
              onChange={(e) => setForm((p) => ({ ...p, baseUrl: e.target.value }))}
              className="w-full rounded-2xl border border-stone-200 bg-stone-50 px-4 py-3 font-mono text-base outline-none focus:border-[var(--brand-primary)] focus:bg-white sm:text-xs"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-bold text-stone-700">توکن اتصال به نرم‌افزار (Token)</label>
            <div className="relative">
              <input
                type={showToken ? 'text' : 'password'}
                dir="ltr"
                value={form.token}
                onChange={(e) => setForm((p) => ({ ...p, token: e.target.value }))}
                placeholder="توکن وب‌سرویس پارسیک"
                className="w-full rounded-2xl border border-stone-200 bg-stone-50 px-4 py-3 pl-12 font-mono text-base outline-none focus:border-[var(--brand-primary)] focus:bg-white sm:text-xs"
              />
              <button
                type="button"
                onClick={() => setShowToken((v) => !v)}
                aria-label={showToken ? 'مخفی کردن توکن' : 'نمایش توکن'}
                className="absolute left-1 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-xl text-stone-400 hover:text-stone-700"
              >
                {showToken ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-bold text-stone-700">
              مهلت پاسخ تنوع کالا (ثانیه — ۱۰ تا ۱۲۰)
            </label>
            <input
              type="number"
              dir="ltr"
              min={10}
              max={120}
              value={form.variantRequestTimeout}
              onChange={(e) =>
                setForm((p) => ({ ...p, variantRequestTimeout: Number(e.target.value) || 15 }))
              }
              className="w-full rounded-2xl border border-stone-200 bg-stone-50 px-4 py-3 font-mono text-base outline-none focus:border-[var(--brand-primary)] focus:bg-white sm:text-xs"
            />
          </div>
          <label className="flex cursor-pointer items-center justify-between gap-2 rounded-2xl border border-stone-200 bg-stone-50/70 px-4 py-3 text-xs font-bold text-stone-800">
            <span>حالت توسعه‌دهنده / ثبت لاگ کامل درخواست‌ها</span>
            <input
              type="checkbox"
              checked={form.developerMode}
              onChange={(e) => setForm((p) => ({ ...p, developerMode: e.target.checked }))}
              className="h-4 w-4 accent-[var(--brand-primary)]"
            />
          </label>
        </div>
      </div>

      {/* Section 2: Products & Variants */}
      <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm">
        <h3 className="mb-4 flex items-center gap-2 text-sm font-black text-stone-900">
          <Package className="h-4 w-4 text-[var(--brand-primary)]" />
          ۲. تنظیمات بخش کالاها و تنوع‌ها در پارسیک
        </h3>
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-bold text-stone-700">واحد قیمت در سایت</label>
            <CustomSelect
              value={form.priceSymbolSite}
              onChange={(val) => setForm((p) => ({ ...p, priceSymbolSite: val as 'toman' | 'rial' }))}
              options={[
                { value: 'toman', label: 'تومان' },
                { value: 'rial', label: 'ریال' },
              ]}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-bold text-stone-700">واحد قیمت در پارسیک</label>
            <CustomSelect
              value={form.priceUnit}
              onChange={(val) => setForm((p) => ({ ...p, priceUnit: val as 'rial' | 'toman' }))}
              options={[
                { value: 'rial', label: 'ریال (تبدیل ÷ ۱۰ به تومان)' },
                { value: 'toman', label: 'تومان' },
              ]}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-bold text-stone-700">به‌روزرسانی قیمت فروش ویژه</label>
            <CustomSelect
              value={form.salePriceMode}
              onChange={(val) =>
                setForm((p) => ({ ...p, salePriceMode: val as ParsikSettingsValue['salePriceMode'] }))
              }
              options={[
                { value: 'manual', label: 'خودم در سایت تنظیم می‌کنم' },
                { value: 'after_discount', label: 'قیمت بعد از تخفیف در نرم‌افزار' },
                { value: 'by_percent', label: 'محاسبه بر اساس درصد تخفیف کالا' },
              ]}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-bold text-stone-700">پیش‌فروش محصولات ناموجود</label>
            <CustomSelect
              value={form.backorders}
              onChange={(val) => setForm((p) => ({ ...p, backorders: val as 'no' | 'manual' }))}
              options={[
                { value: 'no', label: 'خیر (غیرفعال)' },
                { value: 'manual', label: 'خودم در سایت تنظیم می‌کنم' },
              ]}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-bold text-stone-700">حالت انتشار پیش‌فرض محصول جدید</label>
            <CustomSelect
              value={form.defaultPostStatus}
              onChange={(val) => setForm((p) => ({ ...p, defaultPostStatus: val as 'DRAFT' | 'PUBLISHED' }))}
              options={[
                { value: 'DRAFT', label: 'پیش‌نویس (DRAFT)' },
                { value: 'PUBLISHED', label: 'منتشرشده (PUBLISHED)' },
              ]}
            />
          </div>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[
            ['syncStock', 'به‌روزرسانی موجودی کالاها'],
            ['syncPrice', 'به‌روزرسانی قیمت کالاها'],
            ['updateBoxQuantity', 'همگام‌سازی تعداد در جعبه'],
            ['updateSinglePage', 'به‌روزرسانی آنی در صفحه محصول'],
            ['globalVariantAttributes', 'استفاده از ویژگی‌های سراسری'],
            ['skipVariantCategory', 'حفظ دسته‌بندی فعلی در همگام‌سازی تنوع'],
          ].map(([key, label]) => (
            <label
              key={key}
              className="flex cursor-pointer items-center justify-between gap-2 rounded-2xl border border-stone-200 bg-stone-50/70 px-3.5 py-3 text-xs font-bold text-stone-800"
            >
              <span>{label}</span>
              <input
                type="checkbox"
                checked={Boolean(form[key as keyof ParsikSettingsValue])}
                onChange={(e) => setForm((p) => ({ ...p, [key]: e.target.checked }))}
                className="h-4 w-4 accent-[var(--brand-primary)]"
              />
            </label>
          ))}
        </div>
      </div>

      {/* Section 3: Invoices */}
      <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm">
        <h3 className="mb-4 flex items-center gap-2 text-sm font-black text-stone-900">
          <Receipt className="h-4 w-4 text-[var(--brand-primary)]" />
          ۳. تنظیمات فاکتور پارسیک
        </h3>
        <div className="mb-4 grid gap-3 sm:grid-cols-2">
          <label className="flex cursor-pointer items-center justify-between gap-2 rounded-2xl border border-stone-200 bg-stone-50/70 px-4 py-3 text-xs font-bold text-stone-800">
            <span>فعالسازی بخش فاکتورها</span>
            <input
              type="checkbox"
              checked={form.invoiceEnabled}
              onChange={(e) => setForm((p) => ({ ...p, invoiceEnabled: e.target.checked }))}
              className="h-4 w-4 accent-[var(--brand-primary)]"
            />
          </label>
          <label className="flex cursor-pointer items-center justify-between gap-2 rounded-2xl border border-stone-200 bg-stone-50/70 px-4 py-3 text-xs font-bold text-stone-800">
            <span>ارسال اتوماتیک فاکتور سفارش پرداخت‌شده</span>
            <input
              type="checkbox"
              checked={form.autoPushOrder}
              onChange={(e) => setForm((p) => ({ ...p, autoPushOrder: e.target.checked }))}
              className="h-4 w-4 accent-[var(--brand-primary)]"
            />
          </label>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-bold text-stone-700">شماره حساب بانک در نرم‌افزار (fldShomareHesab)</label>
            <input
              type="text"
              dir="ltr"
              value={form.bankAccount}
              onChange={(e) => setForm((p) => ({ ...p, bankAccount: e.target.value }))}
              className="w-full rounded-2xl border border-stone-200 bg-stone-50 px-4 py-3 font-mono text-xs outline-none focus:border-[var(--brand-primary)] focus:bg-white"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-bold text-stone-700">شناسه محصول هزینه پست</label>
            <input
              type="text"
              dir="ltr"
              value={form.shippingProductId}
              onChange={(e) => setForm((p) => ({ ...p, shippingProductId: e.target.value }))}
              placeholder="مثال: 9999"
              className="w-full rounded-2xl border border-stone-200 bg-stone-50 px-4 py-3 font-mono text-xs outline-none focus:border-[var(--brand-primary)] focus:bg-white"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-bold text-stone-700">تخصیص فاکتورها به مشتریان</label>
            <CustomSelect
              value={form.orderCustomerType}
              onChange={(val) =>
                setForm((p) => ({ ...p, orderCustomerType: val as 'default' | 'per_customer' }))
              }
              options={[
                { value: 'default', label: 'مشتری پیش‌فرض' },
                { value: 'per_customer', label: 'اختصاص به هر مشتری جداگانه' },
              ]}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-bold text-stone-700">کد مشتری پیش‌فرض (fldCodeTafsili)</label>
            <input
              type="text"
              dir="ltr"
              value={form.defaultCustomerCode}
              onChange={(e) => setForm((p) => ({ ...p, defaultCustomerCode: e.target.value }))}
              placeholder="مثال: 1001"
              className="w-full rounded-2xl border border-stone-200 bg-stone-50 px-4 py-3 font-mono text-xs outline-none focus:border-[var(--brand-primary)] focus:bg-white"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-bold text-stone-700">نحوه تسویه فاکتور (fldNahveTasvie)</label>
            <CustomSelect
              value={String(form.settlementType)}
              onChange={(val) => setForm((p) => ({ ...p, settlementType: Number(val) }))}
              options={[
                { value: '0', label: 'پیش‌فرض سیستم (0)' },
                { value: '1', label: 'نقدی / پرداخت آنلاین (1)' },
                { value: '2', label: 'نسیه / اعتباری (2)' },
              ]}
            />
          </div>
        </div>
      </div>

      {/* Section 4: Customer Billing & Auto Sync */}
      <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm">
        <h3 className="mb-4 flex items-center gap-2 text-sm font-black text-stone-900">
          <Users className="h-4 w-4 text-[var(--brand-primary)]" />
          ۴. صورتحساب مشتریان و زمان‌بندی به‌روزرسانی خودکار
        </h3>
        <div className="grid gap-4 md:grid-cols-2">
          <label className="flex cursor-pointer items-center justify-between gap-2 rounded-2xl border border-stone-200 bg-stone-50/70 px-4 py-3 text-xs font-bold text-stone-800">
            <span>نمایش صورتحساب مشتریان در پروفایل</span>
            <input
              type="checkbox"
              checked={form.showCustomerBilling}
              onChange={(e) => setForm((p) => ({ ...p, showCustomerBilling: e.target.checked }))}
              className="h-4 w-4 accent-[var(--brand-primary)]"
            />
          </label>
          <div>
            <label className="mb-1.5 block text-xs font-bold text-stone-700">عنوان منو در پروفایل</label>
            <input
              type="text"
              value={form.billingMenuTitle}
              onChange={(e) => setForm((p) => ({ ...p, billingMenuTitle: e.target.value }))}
              className="w-full rounded-2xl border border-stone-200 bg-stone-50 px-4 py-3 text-xs font-bold outline-none focus:border-[var(--brand-primary)] focus:bg-white"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-bold text-stone-700">به‌روزرسانی دوره‌ای محصولات</label>
            <CustomSelect
              value={form.productRefreshInterval}
              onChange={(val) => setForm((p) => ({ ...p, productRefreshInterval: val }))}
              options={REFRESH_OPTIONS}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-bold text-stone-700">تعداد دریافت همزمان محصولات از API</label>
            <CustomSelect
              value={String(form.productBatchSize)}
              onChange={(val) => setForm((p) => ({ ...p, productBatchSize: Number(val) }))}
              options={[50, 100, 200, 300, 500, 1000].map((n) => ({
                value: String(n),
                label: `${n.toLocaleString('fa-IR')} کالا`,
              }))}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-bold text-stone-700">به‌روزرسانی دوره‌ای مشتریان</label>
            <CustomSelect
              value={form.customerRefreshInterval}
              onChange={(val) => setForm((p) => ({ ...p, customerRefreshInterval: val }))}
              options={REFRESH_OPTIONS}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-bold text-stone-700">تعداد دریافت همزمان مشتریان از API</label>
            <CustomSelect
              value={String(form.customerBatchSize)}
              onChange={(val) => setForm((p) => ({ ...p, customerBatchSize: Number(val) }))}
              options={[100, 150, 200, 250, 300, 500].map((n) => ({
                value: String(n),
                label: `${n.toLocaleString('fa-IR')} مشتری`,
              }))}
            />
          </div>
        </div>

        <div className="mt-5 rounded-2xl border border-stone-200 bg-stone-50 p-4 text-xs leading-7 text-stone-600">
          <div className="mb-1 font-black text-stone-900">دستور Cron Job همگام‌سازی خودکار در cPanel:</div>
          <code className="block overflow-x-auto rounded-xl bg-stone-900 p-3 font-mono text-[11px] text-emerald-300" dir="ltr">
            /opt/alt/php83/usr/bin/php /home/charghad/api-v2.charghadhejab.com/artisan charghad:parsik-sync &gt;&gt; /home/charghad/api-v2.charghadhejab.com/storage/logs/parsik.log 2&gt;&amp;1
          </code>
        </div>

        <div className="mt-5 flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-gradient-to-l from-[var(--brand-primary)] to-[var(--brand-primary-hover)] px-7 py-3.5 text-sm font-bold text-white shadow-lg shadow-pink-500/20 transition hover:brightness-110 disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            {saving ? 'در حال ذخیره…' : 'ذخیره همه تنظیمات پارسیک'}
          </button>
        </div>
      </div>
    </form>
      )}
    </div>
  );
}
