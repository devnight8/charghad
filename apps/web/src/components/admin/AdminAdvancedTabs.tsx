'use client';

import React, { useEffect, useRef, useState } from 'react';
import { AdminStickySaveBar } from '@/components/admin/AdminStickySaveBar';
import {
  AlertTriangle,
  ArrowRightLeft,
  CheckCircle2,
  Copy,
  Database,
  Eye,
  History,
  Image as ImageIcon,
  Layers,
  Link2,
  MessageSquare,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Send,
  Trash2,
  XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import { CustomSelect } from '@/components/admin/CustomSelect';
import { formatToman as formatPrice } from '@/lib/catalog';
import { AdminImageField } from './AdminImageField';

export interface AdminVariantRow {
  id: string;
  productId: string;
  productTitle: string;
  productSlug: string;
  sku: string;
  price: number;
  compareAtPrice?: number | null;
  stock: number;
  variantLabel: string;
}

export interface AdminReturnRow {
  id: string;
  type: 'EXCHANGE_SIZE' | 'RETURN_REFUND';
  reason: string;
  requestedSize?: string | null;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'COMPLETED';
  adminNote?: string | null;
  createdAt: string;
  user: { id: string; phone: string; firstName?: string | null; lastName?: string | null };
  order: { id: string; orderNumber: string; totalAmount: number };
}

export interface AdminTicketRow {
  id: string;
  subject: string;
  category: string;
  status: 'OPEN' | 'ANSWERED' | 'CLOSED';
  updatedAt: string;
  user: { phone: string; firstName?: string | null; lastName?: string | null } | null;
  contactPhone?: string | null;
  order?: { orderNumber: string } | null;
  messages: Array<{ id: string; senderRole: string; senderName: string; body: string; createdAt: string }>;
}

export interface AdminBannerRow {
  id: string;
  placement: 'HERO_SLIDER' | 'PROMO_2COL' | 'PROMO_3COL';
  title?: string | null;
  subtitle?: string | null;
  ctaText?: string | null;
  ctaUrl?: string | null;
  imageUrl: string;
  mobileImageUrl?: string | null;
  sortOrder: number;
  isActive: boolean;
}

const BANNER_PLACEMENT_LABELS: Record<AdminBannerRow['placement'], string> = {
  HERO_SLIDER: 'اسلایدر اصلی',
  PROMO_2COL: 'بنرهای دو ستونه',
  PROMO_3COL: 'بنرهای سه ستونه',
};

export interface AdminRedirectRow {
  id: string;
  fromPath?: string;
  toPath?: string;
  statusCode?: number;
  from_path?: string;
  to_path?: string;
  status_code?: number;
}

export interface AdminAuditRow {
  id: string;
  actorId?: string | null;
  actorName?: string | null;
  actorPhone?: string;
  actorRole?: string;
  action?: string;
  entity?: string;
  entityType?: string;
  entityId?: string | null;
  details?: string | null;
  ip?: string | null;
  createdAt: string;
}

interface BulkStockProps {
  variants: AdminVariantRow[];
  apiBase: string;
  token: string;
  onSaved: () => void | Promise<unknown>;
  isAdmin?: boolean;
  lastParsikSyncAt?: string | null;
  onOpenStockAlerts?: () => void;
  soldBySku?: Record<string, number>;
  soldByProductId?: Record<string, number>;
}

function parseNumericDigits(raw: string): number {
  const normalized = raw
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 1776))
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 1632))
    .replace(/[^\d]/g, '');
  return normalized ? Number(normalized) : 0;
}

function formatLastSyncFa(iso?: string | null): string {
  if (!iso) return '';
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return '';
  return new Intl.DateTimeFormat('fa-IR', {
    timeZone: 'Asia/Tehran',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(dt);
}

export function BulkStockTab({
  variants,
  apiBase,
  token,
  onSaved,
  isAdmin = false,
  lastParsikSyncAt = null,
  onOpenStockAlerts,
  soldBySku = {},
  soldByProductId = {},
}: BulkStockProps) {
  const [search, setSearch] = useState('');
  const [onlyLowStock, setOnlyLowStock] = useState(false);
  const [onlyOutOfStock, setOnlyOutOfStock] = useState(false);
  const [onlyUrgentBestsellers, setOnlyUrgentBestsellers] = useState(false);
  const [edits, setEdits] = useState<Record<string, { price: number; stock: number }>>({});
  const [saving, setSaving] = useState(false);
  const [syncingAll, setSyncingAll] = useState(false);
  const [syncingVariantId, setSyncingVariantId] = useState<string | null>(null);
  const [syncingProductId, setSyncingProductId] = useState<string | null>(null);
  const [lastSyncAt, setLastSyncAt] = useState<string | null>(lastParsikSyncAt);
  const [restockedCount, setRestockedCount] = useState(0);
  const prevOutOfStockRef = useRef<Set<string> | null>(null);

  useEffect(() => {
    if (lastParsikSyncAt) setLastSyncAt(lastParsikSyncAt);
  }, [lastParsikSyncAt]);

  useEffect(() => {
    const prevZero = prevOutOfStockRef.current;
    if (!prevZero || syncingAll || syncingProductId) return;
    prevOutOfStockRef.current = null;
    let newlyInStock = 0;
    for (const v of variants) {
      if (prevZero.has(v.id) && v.stock > 0) newlyInStock++;
    }
    if (newlyInStock > 0) {
      setRestockedCount(newlyInStock);
      toast.success(
        `${newlyInStock.toLocaleString('fa-IR')} تنوع از حالت ناموجود شارژ شد! می‌توانید به منتظران «خبرم کن» پیامک بزنید.`,
      );
    }
  }, [variants, syncingAll, syncingProductId]);

  const getVariantSalesMeta = (v: AdminVariantRow) => {
    const skuSold = v.sku ? soldBySku[v.sku.trim()] || 0 : 0;
    const productSold = soldByProductId[v.productId] || 0;
    const score = skuSold > 0 ? skuSold : productSold;
    const currentStock = edits[v.id]?.stock ?? v.stock;
    const isUrgent = currentStock <= 1 && score > 0;
    return { skuSold, productSold, score, isUrgent, currentStock };
  };

  const outOfStockTotal = variants.filter((v) => (edits[v.id]?.stock ?? v.stock) === 0).length;
  const urgentBestsellersTotal = variants.filter((v) => getVariantSalesMeta(v).isUrgent).length;

  const filtered = variants
    .filter((v) => {
      const q = search.trim().toLowerCase();
      const matchText =
        !q ||
        (v.productTitle || '').toLowerCase().includes(q) ||
        (v.sku || '').toLowerCase().includes(q) ||
        (v.variantLabel || '').toLowerCase().includes(q);
      const { currentStock, isUrgent } = getVariantSalesMeta(v);
      if (onlyUrgentBestsellers && !isUrgent) return false;
      if (onlyOutOfStock && currentStock !== 0) return false;
      if (onlyLowStock && currentStock > 3) return false;
      return matchText;
    })
    .sort((a, b) => {
      const metaA = getVariantSalesMeta(a);
      const metaB = getVariantSalesMeta(b);
      if (metaA.isUrgent !== metaB.isUrgent) return metaA.isUrgent ? -1 : 1;
      if (metaA.isUrgent && metaB.isUrgent) {
        if (metaB.skuSold !== metaA.skuSold) return metaB.skuSold - metaA.skuSold;
        if (metaB.score !== metaA.score) return metaB.score - metaA.score;
        return metaA.currentStock - metaB.currentStock;
      }
      return 0;
    });

  const dirtyIds = Object.keys(edits);

  const handleSaveBulk = async () => {
    if (dirtyIds.length === 0) {
      toast.info('تغییری برای ذخیره وجود ندارد.');
      return;
    }
    setSaving(true);
    try {
      const items = dirtyIds.map((id) => {
        const orig = variants.find((v) => v.id === id);
        return {
          id,
          price: edits[id].price,
          compareAtPrice: orig?.compareAtPrice ?? null,
          stock: edits[id].stock,
        };
      });
      const res = await fetch(`${apiBase}/admin/variants/bulk`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ items }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.message || 'خطا در ذخیره گروهی');
      if (Array.isArray(data?.clamped) && data.clamped.length > 0) {
        toast.warning(`موجودی ${data.clamped.length.toLocaleString('fa-IR')} تنوع به‌خاطر رزرو فعال کاهش بیشتری نیافت.`);
      } else {
        toast.success(`${items.length.toLocaleString('fa-IR')} تنوع با موفقیت بروزرسانی شد.`);
      }
      setEdits({});
      await onSaved();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'خطا در ذخیره تغییرات گروهی.');
    } finally {
      setSaving(false);
    }
  };

  const handleSyncAllFromParsik = async () => {
    if (dirtyIds.length > 0) {
      const confirmed = window.confirm(
        `${dirtyIds.length.toLocaleString('fa-IR')} تغییر دستی ذخیره‌نشده دارید. با همگام‌سازی از پارسیک، تغییرات ذخیره‌نشده پاک می‌شوند. ادامه می‌دهید؟`,
      );
      if (!confirmed) return;
    }
    setSyncingAll(true);
    setRestockedCount(0);
    prevOutOfStockRef.current = new Set(variants.filter((v) => v.stock === 0).map((v) => v.id));
    try {
      const res = await fetch(`${apiBase}/admin/parsik/sync`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.status) {
        prevOutOfStockRef.current = null;
        throw new Error(data?.message || 'همگام‌سازی کل انبار از پارسیک انجام نشد.');
      }
      if (data.lastSyncAt) setLastSyncAt(String(data.lastSyncAt));
      setEdits({});
      const updatedStocks = Number(data.updatedStocks || 0);
      const updatedPrices = Number(data.updatedPrices || 0);
      toast.success(
        `همگام‌سازی انجام شد: ${updatedStocks.toLocaleString('fa-IR')} موجودی و ${updatedPrices.toLocaleString('fa-IR')} قیمت به‌روزرسانی شد.${
          data.partial ? ' (برای سرعت بیشتر، استعلام تکی باقی‌مانده‌ها به کران‌جاب سپرده شد.)' : ''
        }`,
      );
      await onSaved();
    } catch (err) {
      prevOutOfStockRef.current = null;
      const rawMsg = err instanceof Error ? err.message : '';
      const isNetworkOrTimeout = /failed to fetch|networkerror|load failed|abort/i.test(rawMsg);
      toast.error(
        isNetworkOrTimeout
          ? 'زمان پاسخ سرور پارسیک/هاست طولانی شد. برای جلوگیری از انتظار، از دکمه «شارژ از پارسیک» کنار همان محصول استفاده کنید یا پس از آپلود پچ بک‌اند دوباره بزنید.'
          : rawMsg || 'ارتباط با وب‌سرویس پارسیک برقرار نشد.',
      );
    } finally {
      setSyncingAll(false);
    }
  };

  const handleSyncProductFromParsik = async (variantId: string, productId: string, productTitle: string) => {
    if (syncingAll || syncingProductId) return;
    setSyncingVariantId(variantId);
    setSyncingProductId(productId);
    setRestockedCount(0);
    prevOutOfStockRef.current = new Set(
      variants.filter((v) => v.productId === productId && v.stock === 0).map((v) => v.id),
    );
    try {
      const res = await fetch(`${apiBase}/admin/products/${productId}/parsik-sync`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.ok) {
        prevOutOfStockRef.current = null;
        throw new Error(data?.message || `همگام‌سازی «${productTitle}» از پارسیک انجام نشد.`);
      }
      // Drop local unsaved edits for this product so server values show immediately
      setEdits((prev) => {
        const next = { ...prev };
        for (const v of variants) {
          if (v.productId === productId) delete next[v.id];
        }
        return next;
      });
      toast.success(data.message || `موجودی و قیمت «${productTitle}» از پارسیک به‌روزرسانی شد.`);
      await onSaved();
    } catch (err) {
      prevOutOfStockRef.current = null;
      toast.error(err instanceof Error ? err.message : 'خطا در استعلام زنده از پارسیک.');
    } finally {
      setSyncingVariantId(null);
      setSyncingProductId(null);
    }
  };

  const formattedLastSync = formatLastSyncFa(lastSyncAt);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2.5 rounded-2xl border border-gray-200 bg-white p-3 xl:flex-row xl:flex-nowrap xl:items-center xl:justify-between">
        <div className="flex min-w-0 flex-wrap items-center gap-2 xl:flex-nowrap">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="جستجوی نام، سایز یا SKU..."
            className="h-10 w-full rounded-xl border border-gray-200 px-3 py-1.5 text-base outline-none focus:border-[var(--brand-primary)] sm:h-9 sm:w-52 sm:text-xs xl:w-48 2xl:w-64"
          />
          <label className="flex min-h-9 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[11px] font-bold text-amber-800 2xl:px-3 2xl:text-xs">
            <input
              type="checkbox"
              checked={onlyLowStock}
              onChange={(e) => setOnlyLowStock(e.target.checked)}
            />
            <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
            کم‌موجودی <span className="hidden 2xl:inline">(۳ و کمتر)</span>
          </label>
          <label className="flex min-h-9 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-[11px] font-bold text-rose-700 2xl:px-3 2xl:text-xs">
            <input
              type="checkbox"
              checked={onlyOutOfStock}
              onChange={(e) => setOnlyOutOfStock(e.target.checked)}
            />
            ناموجود ({outOfStockTotal.toLocaleString('fa-IR')})
          </label>
        </div>

        <div className="flex min-w-0 max-w-full flex-wrap items-center gap-2 xl:shrink-0 xl:flex-nowrap">
          {formattedLastSync && (
            <span
              title="زمان آخرین همگام‌سازی کامل با پارسیک"
              className="whitespace-nowrap rounded-xl bg-gray-100 px-2.5 py-1.5 text-[11px] font-medium text-gray-600"
            >
              <span className="hidden 2xl:inline">آخرین سینک: </span>
              <span dir="ltr" className="inline-block tabular-nums">{formattedLastSync}</span>
            </span>
          )}
          {isAdmin && (
            <button
              type="button"
              onClick={() => void handleSyncAllFromParsik()}
              disabled={syncingAll || Boolean(syncingProductId)}
              title="دریافت و بروزرسانی خودکار قیمت و موجودی کل کالاها از پارسیک"
              className="flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border border-sky-200 bg-sky-50 px-3 py-1.5 text-[11px] font-bold text-sky-800 transition hover:bg-sky-100 disabled:cursor-not-allowed disabled:opacity-50 2xl:px-3.5 2xl:text-xs"
            >
              <RefreshCw className={`h-3.5 w-3.5 shrink-0 ${syncingAll ? 'animate-spin' : ''}`} />
              {syncingAll ? 'در حال سینک…' : 'سینک از پارسیک'}
            </button>
          )}
          <button
            type="button"
            onClick={handleSaveBulk}
            disabled={saving || syncingAll || dirtyIds.length === 0}
            className="flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl bg-[var(--brand-primary)] px-3 py-1.5 text-[11px] font-bold text-white hover:bg-[var(--brand-primary-hover)] disabled:cursor-not-allowed disabled:opacity-40 2xl:px-4 2xl:text-xs"
          >
            <Save className="h-3.5 w-3.5 shrink-0" />
            ذخیره تغییرات {dirtyIds.length > 0 ? `(${dirtyIds.length.toLocaleString('fa-IR')})` : ''}
          </button>
        </div>
      </div>

      {urgentBestsellersTotal > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-gradient-to-l from-rose-50 via-amber-50/70 to-white px-4 py-3 text-xs font-bold text-rose-900">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600" />
            <span>
              هشدار پرفروش‌ها: <b>{urgentBestsellersTotal.toLocaleString('fa-IR')}</b> سایز پرفروش در آستانه اتمام هستند (موجودی ۰ یا ۱) و در بالای جدول اولویت‌بندی شده‌اند.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setOnlyUrgentBestsellers((prev) => !prev)}
            className={`cursor-pointer whitespace-nowrap rounded-xl px-3 py-1.5 text-[11px] font-bold transition ${
              onlyUrgentBestsellers
                ? 'bg-stone-800 text-white hover:bg-stone-900'
                : 'bg-rose-600 text-white hover:bg-rose-700'
            }`}
          >
            {onlyUrgentBestsellers ? 'نمایش همه تنوع‌ها' : `فقط فوری‌ها (${urgentBestsellersTotal.toLocaleString('fa-IR')})`}
          </button>
        </div>
      )}

      {restockedCount > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/80 px-4 py-3 text-xs font-bold text-emerald-900">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            <span>
              {restockedCount.toLocaleString('fa-IR')} تنوع از حالت ناموجود به موجود تغییر کرد. می‌توانید به مشتریان منتظر پیامک اطلاع‌رسانی ارسال کنید.
            </span>
          </div>
          {onOpenStockAlerts && (
            <button
              type="button"
              onClick={onOpenStockAlerts}
              className="cursor-pointer whitespace-nowrap rounded-xl bg-emerald-600 px-3 py-1.5 text-[11px] font-bold text-white transition hover:bg-emerald-700"
            >
              رفتن به «خبرم کن (موجودی)»
            </button>
          )}
        </div>
      )}

      <div className="overflow-x-auto rounded-2xl border border-gray-200 bg-white">
        <table className="w-full min-w-[740px] text-right text-xs">
          <thead className="border-b border-gray-100 bg-gray-50 text-gray-500">
            <tr>
              <th className="px-4 py-3">محصول</th>
              <th className="px-4 py-3">تنوع (قد / رنگ)</th>
              <th className="px-4 py-3">SKU</th>
              <th className="px-4 py-3">قیمت (تومان)</th>
              <th className="px-4 py-3">موجودی انبار</th>
              <th className="px-4 py-3 text-center">پارسیک</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-xs font-bold text-gray-400">
                  تنوعی مطابق با فیلتر انتخاب‌شده یافت نشد.
                </td>
              </tr>
            ) : filtered.map((v) => {
              const priceVal = edits[v.id]?.price ?? v.price;
              const stockVal = edits[v.id]?.stock ?? v.stock;
              const isDirty = Boolean(edits[v.id]);
              const isClickedSyncing = syncingVariantId === v.id;
              const isSameProductSyncing = syncingProductId === v.productId;
              const { skuSold, productSold, isUrgent } = getVariantSalesMeta(v);
              return (
                <tr key={v.id} className={isDirty ? 'bg-pink-50/40' : isSameProductSyncing ? 'bg-sky-50/40' : isUrgent ? 'bg-rose-50/35 hover:bg-rose-50/60' : 'hover:bg-gray-50/60'}>
                  <td className="px-4 py-2.5 font-bold text-gray-900">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span>{v.productTitle}</span>
                      {isUrgent && (
                        <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-extrabold text-rose-700">
                          پرفروش در خطر
                          {skuSold > 0
                            ? ` · ${skuSold.toLocaleString('fa-IR')} فروش`
                            : productSold > 0
                              ? ` · ${productSold.toLocaleString('fa-IR')} فروش مدل`
                              : ''}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-2.5">
                    <span className="whitespace-nowrap rounded-lg bg-gray-100 px-2 py-0.5 font-bold text-gray-700">
                      {v.variantLabel}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 font-mono text-[11px] text-gray-500">{v.sku}</td>
                  <td className="px-4 py-2.5">
                    <input
                      type="text"
                      inputMode="numeric"
                      dir="ltr"
                      value={priceVal > 0 ? priceVal.toLocaleString('en-US') : '0'}
                      onChange={(e) =>
                        setEdits((prev) => ({
                          ...prev,
                          [v.id]: { price: parseNumericDigits(e.target.value), stock: stockVal },
                        }))
                      }
                      className="w-32 rounded-lg border border-gray-200 px-2.5 py-1.5 text-left font-bold tabular-nums outline-none focus:border-[var(--brand-primary)]"
                    />
                  </td>
                  <td className="px-4 py-2.5">
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min={0}
                        value={stockVal}
                        onChange={(e) =>
                          setEdits((prev) => ({
                            ...prev,
                            [v.id]: { price: priceVal, stock: Math.max(0, Number(e.target.value) || 0) },
                          }))
                        }
                        className={`w-20 rounded-lg border px-2.5 py-1.5 text-center font-bold tabular-nums outline-none focus:border-[var(--brand-primary)] ${
                          stockVal <= 3 ? 'border-rose-300 bg-rose-50 text-rose-700' : 'border-gray-200'
                        }`}
                      />
                      {stockVal === 0 && (
                        <span className="whitespace-nowrap text-[10px] font-bold text-rose-600">ناموجود</span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-2.5 text-center">
                    <button
                      type="button"
                      disabled={syncingAll || Boolean(syncingProductId)}
                      onClick={() => void handleSyncProductFromParsik(v.id, v.productId, v.productTitle)}
                      title={`دریافت زنده قیمت و موجودی کل قدبندی‌های «${v.productTitle}» از پارسیک`}
                      className="inline-flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1 text-[11px] font-bold text-sky-700 transition hover:bg-sky-100 disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      <RefreshCw className={`h-3 w-3 ${isClickedSyncing ? 'animate-spin' : ''}`} />
                      <span>{isClickedSyncing ? 'در حال سینک…' : 'شارژ از پارسیک'}</span>
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <AdminStickySaveBar
        hideWhenClean
        isDirty={dirtyIds.length > 0}
        saving={saving}
        disabled={syncingAll}
        label={`ذخیره موجودی (${dirtyIds.length.toLocaleString('fa-IR')})`}
        dirtyLabel={`${dirtyIds.length.toLocaleString('fa-IR')} تغییر قیمت/موجودی ذخیره‌نشده دارید`}
        onSave={() => void handleSaveBulk()}
      />
    </div>
  );
}

interface ReturnsTabProps {
  returns: AdminReturnRow[];
  apiBase: string;
  token: string;
  onRefresh: () => void;
}

export function AdminReturnsTab({ returns, apiBase, token, onRefresh }: ReturnsTabProps) {
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [refunds, setRefunds] = useState<Record<string, string>>({});
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [busyReturnIds, setBusyReturnIds] = useState<Record<string, boolean>>({});

  const RETURN_STATUS_LABEL: Record<string, string> = {
    PENDING: 'در انتظار بررسی',
    APPROVED: 'تأیید شده',
    COMPLETED: 'تکمیل شده',
    REJECTED: 'رد شده',
  };

  const deleteReturn = async (id: string) => {
    if (!window.confirm('آیا از حذف این درخواست مرجوعی/تعویض مطمئن هستید؟')) return;
    setDeletingId(id);
    try {
      const res = await fetch(`${apiBase}/admin/returns/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        toast.success('درخواست مرجوعی/تعویض حذف شد.');
        onRefresh();
      } else {
        toast.error('خطا در حذف درخواست.');
      }
    } catch {
      toast.error('خطا در ارتباط با سرور.');
    } finally {
      setDeletingId(null);
    }
  };

  const updateReturn = async (id: string, status: AdminReturnRow['status']) => {
    if (busyReturnIds[id]) return;
    const refundAmount = Number(refunds[id] || 0);
    if (status === 'COMPLETED' && refundAmount > 0) {
      const ok = window.confirm(
        `آیا از تکمیل درخواست و واریز ${refundAmount.toLocaleString('fa-IR')} تومان به کیف پول مشتری مطمئن هستید؟`,
      );
      if (!ok) return;
    }
    setBusyReturnIds((prev) => ({ ...prev, [id]: true }));
    try {
      const res = await fetch(`${apiBase}/admin/returns/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          status,
          adminNote: notes[id] || undefined,
          refundToWalletAmount: status === 'COMPLETED' && refundAmount > 0 ? refundAmount : undefined,
        }),
      });
      if (res.ok) {
        toast.success('وضعیت درخواست مرجوعی/تعویض بروزرسانی شد.');
        onRefresh();
      } else {
        toast.error('خطا در بروزرسانی درخواست.');
      }
    } catch {
      toast.error('خطا در ارتباط با سرور.');
    } finally {
      setBusyReturnIds((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
    }
  };

  return (
    <div className="space-y-3">
      {returns.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-200 bg-white p-10 text-center text-sm text-gray-500">
          هنوز درخواست مرجوعی یا تعویض سایزی ثبت نشده است.
        </div>
      ) : (
        returns.map((r) => (
          <div key={r.id} className="rounded-2xl border border-gray-200 bg-white p-4 sm:p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex min-w-0 flex-wrap items-center gap-2">
                <ArrowRightLeft className="h-4 w-4 text-[var(--brand-primary)]" />
                <span className="text-sm font-extrabold text-gray-900">
                  {r.type === 'EXCHANGE_SIZE' ? 'درخواست تعویض سایز' : 'درخواست مرجوعی و بازگشت وجه'}
                </span>
                <span className="rounded-lg bg-gray-100 px-2 py-0.5 font-mono text-xs font-bold">
                  {r.order?.orderNumber || (r as unknown as { orderNumber?: string }).orderNumber || '—'}
                </span>
                {r.requestedSize && (
                  <span className="rounded-lg bg-pink-50 px-2 py-0.5 text-xs font-bold text-[var(--brand-primary)]">
                    سایز درخواستی: {r.requestedSize}
                  </span>
                )}
              </div>
              <span className={`rounded-full px-3 py-1 text-xs font-bold ${
                r.status === 'APPROVED' ? 'bg-emerald-50 text-emerald-700'
                  : r.status === 'COMPLETED' ? 'bg-gray-900 text-white'
                  : r.status === 'REJECTED' ? 'bg-rose-50 text-rose-700'
                  : 'bg-amber-50 text-amber-800'
              }`}>
                {RETURN_STATUS_LABEL[r.status] || r.status}
              </span>
            </div>

            <p className="mb-3 text-xs text-gray-600">
              مشتری: <b>{[r.user?.firstName, r.user?.lastName].filter(Boolean).join(' ') || (r as unknown as { userName?: string }).userName || r.user?.phone || (r as unknown as { userPhone?: string }).userPhone || '—'}</b> ({r.user?.phone || (r as unknown as { userPhone?: string }).userPhone || '—'}) — علت: {r.reason}
            </p>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <input
                type="text"
                placeholder="یادداشت مدیر برای مشتری..."
                value={notes[r.id] ?? r.adminNote ?? ''}
                onChange={(e) => setNotes((p) => ({ ...p, [r.id]: e.target.value }))}
                className="rounded-xl border border-gray-200 px-3 py-2 text-xs outline-none focus:border-[var(--brand-primary)]"
              />
              <input
                type="number"
                placeholder="مبلغ بازگشت به کیف پول (تومان - اختیاری)"
                value={refunds[r.id] ?? ''}
                onChange={(e) => setRefunds((p) => ({ ...p, [r.id]: e.target.value }))}
                className="rounded-xl border border-gray-200 px-3 py-2 text-xs outline-none focus:border-[var(--brand-primary)]"
              />
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  disabled={Boolean(busyReturnIds[r.id])}
                  onClick={() => updateReturn(r.id, 'APPROVED')}
                  className="flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" /> تایید
                </button>
                <button
                  type="button"
                  disabled={Boolean(busyReturnIds[r.id])}
                  onClick={() => updateReturn(r.id, 'COMPLETED')}
                  className="rounded-xl bg-gray-900 px-3 py-2 text-xs font-bold text-white hover:bg-gray-800 disabled:opacity-50"
                >
                  تکمیل + واریز
                </button>
                <button
                  type="button"
                  disabled={Boolean(busyReturnIds[r.id])}
                  onClick={() => updateReturn(r.id, 'REJECTED')}
                  className="flex items-center gap-1 rounded-xl bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                >
                  <XCircle className="h-3.5 w-3.5" /> رد
                </button>
                <button
                  type="button"
                  disabled={deletingId === r.id}
                  onClick={() => void deleteReturn(r.id)}
                  className="flex items-center gap-1 rounded-xl border border-rose-200 bg-white px-2.5 py-2 text-xs font-bold text-rose-600 hover:bg-rose-50 disabled:opacity-50"
                  title="حذف درخواست"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        ))
      )}
    </div>
  );
}

interface TicketsTabProps {
  tickets: AdminTicketRow[];
  apiBase: string;
  token: string;
  onRefresh: () => void;
}

export function AdminTicketsTab({ tickets, apiBase, token, onRefresh }: TicketsTabProps) {
  const [replyText, setReplyText] = useState<Record<string, string>>({});

  const sendReply = async (id: string) => {
    const body = (replyText[id] || '').trim();
    if (!body) {
      toast.error('متن پاسخ را وارد کنید.');
      return;
    }
    const res = await fetch(`${apiBase}/admin/tickets/${id}/reply`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ body }),
    });
    if (res.ok) {
      toast.success('پاسخ پشتیبانی ارسال شد.');
      setReplyText((p) => ({ ...p, [id]: '' }));
      onRefresh();
    }
  };

  const closeTicket = async (id: string) => {
    const res = await fetch(`${apiBase}/admin/tickets/${id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ status: 'CLOSED' }),
    });
    if (res.ok) {
      toast.success('تیکت بسته شد.');
      onRefresh();
    } else {
      toast.error('تغییر وضعیت تیکت انجام نشد.');
    }
  };

  const deleteTicket = async (id: string, subject: string) => {
    if (!window.confirm(`تیکت «${subject}» حذف شود؟`)) return;
    const res = await fetch(`${apiBase}/admin/tickets/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      toast.success('تیکت حذف شد.');
      onRefresh();
    } else {
      toast.error('حذف تیکت انجام نشد.');
    }
  };

  return (
    <div className="space-y-4">
      {tickets.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-200 bg-white p-10 text-center text-sm text-gray-500">
          تیکت پشتیبانی ثبت نشده است.
        </div>
      ) : (
        tickets.map((t) => (
          <div key={t.id} className="rounded-2xl border border-gray-200 bg-white p-4 sm:p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 pb-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-sm font-extrabold text-gray-900">
                  <MessageSquare className="h-4 w-4 shrink-0 text-[var(--brand-primary)]" />
                  <span className="break-words">{t.subject}</span>
                  <span className="shrink-0 rounded-lg bg-gray-100 px-2 py-0.5 text-[11px] font-bold text-gray-600">
                    {t.category}
                  </span>
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-gray-500">
                  {t.user ? `مشتری: ${t.user.phone}` : 'پیام مهمان'}
                  {t.contactPhone && <a className="font-semibold text-pink-700" dir="ltr" href={`tel:${t.contactPhone}`}>{t.contactPhone}</a>}
                  {t.order ? ` | سفارش ${t.order.orderNumber}` : ''}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-pink-50 px-3 py-1 text-xs font-bold text-[var(--brand-primary)]">
                  {t.status}
                </span>
                {t.status !== 'CLOSED' && (
                  <button
                    type="button"
                    onClick={() => void closeTicket(t.id)}
                    className="cursor-pointer rounded-lg border border-gray-200 px-2.5 py-1 text-xs font-bold text-gray-600 hover:bg-gray-50"
                  >
                    بستن تیکت
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => void deleteTicket(t.id, t.subject)}
                  className="cursor-pointer rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-bold text-rose-700 hover:bg-rose-100"
                >
                  حذف
                </button>
              </div>
            </div>

            <div className="mb-3 max-h-48 space-y-2 overflow-y-auto rounded-xl bg-gray-50 p-3">
              {(Array.isArray(t.messages) ? t.messages : []).map((m) => (
                <div
                  key={m.id}
                  className={`rounded-xl p-2.5 text-xs ${
                    m.senderRole === 'ADMIN'
                      ? 'mr-8 bg-[#1C1917] text-white'
                      : 'ml-8 border border-gray-200 bg-white text-gray-800'
                  }`}
                >
                  <div className="mb-1 text-[10px] opacity-70">{m.senderName}</div>
                  {m.body}
                </div>
              ))}
            </div>

            {t.status !== 'CLOSED' && (
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  type="text"
                  value={replyText[t.id] || ''}
                  onChange={(e) => setReplyText((p) => ({ ...p, [t.id]: e.target.value }))}
                  placeholder="پاسخ پشتیبانی را بنویسید..."
                  className="min-h-10 min-w-0 flex-1 rounded-xl border border-gray-200 px-3 py-2 text-base outline-none focus:border-[var(--brand-primary)] sm:text-xs"
                />
                <button
                  type="button"
                  onClick={() => sendReply(t.id)}
                  className="flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[var(--brand-primary)] px-4 py-2 text-xs font-bold text-white hover:bg-[var(--brand-primary-hover)]"
                >
                  <Send className="h-3.5 w-3.5" /> ارسال پاسخ
                </button>
              </div>
            )}
          </div>
        ))
      )}
    </div>
  );
}

interface CmsAndSystemProps {
  banners: AdminBannerRow[];
  redirects: AdminRedirectRow[];
  auditLogs: AdminAuditRow[];
  orders: Array<{ id: string; orderNumber: string; totalAmount: number; subtotal?: number; shippingCost?: number; accountingSyncStatus?: string }>;
  apiBase: string;
  token: string;
  onRefresh: () => void;
  view?: 'all' | 'banners' | 'system';
  canDelete?: boolean;
}

export function AdminSystemTab({
  banners,
  redirects,
  auditLogs,
  orders,
  apiBase,
  token,
  onRefresh,
  view = 'all',
  canDelete = true,
}: CmsAndSystemProps) {
  const [bannerTitle, setBannerTitle] = useState('');
  const [bannerImage, setBannerImage] = useState('');
  const [bannerUrl, setBannerUrl] = useState('/shop');
  const [bannerSubtitle, setBannerSubtitle] = useState('');
  const [bannerCtaText, setBannerCtaText] = useState('');
  const [bannerMobileImage, setBannerMobileImage] = useState('');
  const [bannerPlacement, setBannerPlacement] = useState<AdminBannerRow['placement']>('HERO_SLIDER');
  const [bannerSortOrder, setBannerSortOrder] = useState('');
  const [bannerIsActive, setBannerIsActive] = useState(true);
  const [editingBannerId, setEditingBannerId] = useState<string | null>(null);
  const [previewBanner, setPreviewBanner] = useState<AdminBannerRow | null>(null);
  const [savingBanner, setSavingBanner] = useState(false);
  const [uploadingDesktop, setUploadingDesktop] = useState(false);
  const [uploadingMobile, setUploadingMobile] = useState(false);
  const [copyingBannerId, setCopyingBannerId] = useState<string | null>(null);
  const [fromPath, setFromPath] = useState('');
  const [toPath, setToPath] = useState('');
  const [redirectStatus, setRedirectStatus] = useState('301');

  const addBanner = async (e: React.FormEvent) => {
    e.preventDefault();
    if (uploadingDesktop || uploadingMobile) return;
    if (!bannerImage.trim()) {
      toast.error('تصویر دسکتاپ بنر را انتخاب کنید.');
      return;
    }
    setSavingBanner(true);
    try {
    const res = await fetch(
      editingBannerId ? `${apiBase}/admin/banners/${editingBannerId}` : `${apiBase}/admin/banners`,
      {
      method: editingBannerId ? 'PATCH' : 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        placement: bannerPlacement,
        title: bannerTitle.trim() || null,
        subtitle: bannerSubtitle.trim() || null,
        ctaText: bannerCtaText.trim() || null,
        imageUrl: bannerImage.trim(),
        mobileImageUrl: bannerMobileImage.trim() || null,
        ctaUrl: bannerUrl.trim() || null,
        sortOrder: bannerSortOrder.trim() ? Number(bannerSortOrder) : undefined,
        isActive: bannerIsActive,
      }),
      },
    );
    if (res.ok) {
      toast.success(editingBannerId ? 'تغییرات بنر ذخیره شد.' : 'بنر به صفحه اصلی اضافه شد.');
      setBannerTitle('');
      setBannerImage('');
      onRefresh();
      window.dispatchEvent(new Event('site-config:refresh'));
      setBannerUrl('/shop');
      setBannerSubtitle('');
      setBannerCtaText('');
      setBannerMobileImage('');
      setBannerPlacement('HERO_SLIDER');
      setBannerSortOrder('');
      setBannerIsActive(true);
      setEditingBannerId(null);
    } else {
      toast.error(`ذخیره بنر انجام نشد (کد ${res.status}).`);
    }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'ارتباط با سرور برقرار نشد.');
    } finally {
      setSavingBanner(false);
    }
  };

  const deleteBanner = async (id: string) => {
    if (!window.confirm('این بنر برای همیشه حذف شود؟')) return;
    const res = await fetch(`${apiBase}/admin/banners/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) {
      toast.error(`حذف بنر انجام نشد (کد ${res.status}).`);
      return;
    }
    toast.success('بنر حذف شد.');
    onRefresh();
    window.dispatchEvent(new Event('site-config:refresh'));
  };

  const editBanner = (banner: AdminBannerRow) => {
    setEditingBannerId(banner.id);
    setBannerPlacement(banner.placement);
    setBannerTitle(banner.title || '');
    setBannerSubtitle(banner.subtitle || '');
    setBannerCtaText(banner.ctaText || '');
    setBannerUrl(banner.ctaUrl || '');
    setBannerImage(banner.imageUrl);
    setBannerMobileImage(banner.mobileImageUrl || '');
    setBannerSortOrder(String(banner.sortOrder ?? 0));
    setBannerIsActive(banner.isActive);
  };

  const copyBanner = async (banner: AdminBannerRow) => {
    setCopyingBannerId(banner.id);
    try {
      const res = await fetch(`${apiBase}/admin/banners`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          placement: banner.placement,
          title: `${banner.title?.trim() || 'بنر بدون عنوان'} (کپی)`,
          subtitle: banner.subtitle,
          ctaText: banner.ctaText,
          ctaUrl: banner.ctaUrl,
          imageUrl: banner.imageUrl,
          mobileImageUrl: banner.mobileImageUrl,
          isActive: false,
        }),
      });
      if (!res.ok) {
        toast.error(`کپی بنر انجام نشد (کد ${res.status}).`);
        return;
      }

      toast.success('کپی بنر به‌صورت غیرفعال ساخته شد.');
      onRefresh();
    } catch {
      toast.error('ارتباط با سرور برقرار نشد.');
    } finally {
      setCopyingBannerId(null);
    }
  };

  const toggleBanner = async (banner: AdminBannerRow) => {
    try {
      const res = await fetch(`${apiBase}/admin/banners/${banner.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
        body: JSON.stringify({ isActive: !banner.isActive }),
      });
      if (!res.ok) {
        toast.error(`وضعیت بنر تغییر نکرد (کد ${res.status}).`);
        return;
      }
      toast.success(banner.isActive ? 'بنر از سایت غیرفعال شد.' : 'بنر در سایت فعال شد.');
      onRefresh();
      window.dispatchEvent(new Event('site-config:refresh'));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'ارتباط با سرور برقرار نشد.');
    }
  };

  const addRedirect = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = Number(redirectStatus) || 301;
    if (!fromPath.trim() || (code !== 410 && !toPath.trim())) {
      toast.error(code === 410 ? 'مسیر مبدأ را وارد کنید.' : 'مسیر مبدأ و مقصد را وارد کنید.');
      return;
    }
    const res = await fetch(`${apiBase}/admin/redirects`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        fromPath: fromPath.trim(),
        toPath: code === 410 ? '' : toPath.trim(),
        statusCode: code,
      }),
    });
    if (res.ok) {
      toast.success(code === 410 ? 'وضعیت ۴۱۰ (حذف دائمی) ثبت شد.' : `ریدایرکت ${code} ثبت شد.`);
      setFromPath('');
      setToPath('');
      onRefresh();
    } else {
      const err = await res.json().catch(() => null);
      toast.error(typeof err?.message === 'string' ? err.message : 'مسیر مبدأ تکراری است یا ثبت انجام نشد.');
    }
  };

  const deleteRedirect = async (id: string) => {
    try {
      const res = await fetch(`${apiBase}/admin/redirects/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        toast.error(typeof err?.message === 'string' ? err.message : 'حذف ریدایرکت انجام نشد.');
        return;
      }
      toast.success('ریدایرکت حذف شد.');
      onRefresh();
    } catch {
      toast.error('خطا در ارتباط با سرور هنگام حذف ریدایرکت.');
    }
  };

  const retryParsik = async (orderId: string) => {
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
      onRefresh();
    } catch {
      toast.error('خطا در ارتباط با سرور هنگام ارسال مجدد به پارسیک.');
    }
  };

  return (
    <div className={`grid grid-cols-1 gap-6 ${view === 'banners' ? '' : 'lg:grid-cols-2'}`}>
      {/* CMS Banners */}
      {view !== 'system' && (
      <div className="rounded-2xl border border-gray-200 bg-white p-5">
        <h3 className="mb-3 flex items-center gap-2 text-sm font-extrabold text-gray-900">
          <ImageIcon className="h-4 w-4 text-[var(--brand-primary)]" />
          مدیریت بنرهای صفحه اول (CMS)
        </h3>
        <form noValidate onSubmit={addBanner} className="mb-5 space-y-3 rounded-xl bg-gray-50 p-3">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <CustomSelect
              value={bannerPlacement}
              onChange={(val) => setBannerPlacement(val as AdminBannerRow['placement'])}
              buttonClassName="rounded-xl bg-white py-2 text-xs"
              options={Object.entries(BANNER_PLACEMENT_LABELS).map(([value, label]) => ({
                value,
                label,
              }))}
            />
            <input
              type="text"
              value={bannerTitle}
              onChange={(e) => setBannerTitle(e.target.value)}
              placeholder="عنوان بنر"
              className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs"
            />
            <input
              type="text"
              value={bannerSubtitle}
              onChange={(e) => setBannerSubtitle(e.target.value)}
              placeholder="توضیحات کوتاه"
              className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs sm:col-span-2"
            />
            <AdminImageField key={`desktop:${editingBannerId}`} label="تصویر دسکتاپ بنر" value={bannerImage} onChange={setBannerImage}
              apiBase={apiBase} token={token} onBusyChange={setUploadingDesktop} />
            <AdminImageField key={`mobile:${editingBannerId}`} label="تصویر موبایل بنر (اختیاری)" value={bannerMobileImage} onChange={setBannerMobileImage}
              apiBase={apiBase} token={token} onBusyChange={setUploadingMobile} removable />
            <input
              type="text"
              value={bannerCtaText}
              onChange={(e) => setBannerCtaText(e.target.value)}
              placeholder="متن دکمه"
              className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs"
            />
            <input
              type="text"
              value={bannerUrl}
              onChange={(e) => setBannerUrl(e.target.value)}
              placeholder="لینک مقصد (مثلاً /shop)"
              dir="ltr"
              className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs"
            />
            <input
              type="number"
              min={0}
              value={bannerSortOrder}
              onChange={(e) => setBannerSortOrder(e.target.value)}
              placeholder="ترتیب (خالی = انتهای فهرست)"
              className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs"
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="flex items-center gap-2 text-xs text-gray-700">
              <input
                type="checkbox"
                checked={bannerIsActive}
                onChange={(e) => setBannerIsActive(e.target.checked)}
                className="h-4 w-4 accent-[var(--brand-primary)]"
              />
              نمایش در سایت
            </label>
            <div className="flex flex-wrap gap-2">
              {editingBannerId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingBannerId(null);
                    setBannerTitle('');
                    setBannerSubtitle('');
                    setBannerCtaText('');
                    setBannerUrl('/shop');
                    setBannerImage('');
                    setBannerMobileImage('');
                    setBannerPlacement('HERO_SLIDER');
                    setBannerSortOrder('');
                    setBannerIsActive(true);
                  }}
                  className="rounded-lg border border-gray-200 px-3 py-2 text-xs font-bold text-gray-600"
                >
                  انصراف از ویرایش
                </button>
              )}
              <button
                type="submit"
                disabled={savingBanner || uploadingDesktop || uploadingMobile}
                className="flex items-center justify-center gap-1 rounded-lg bg-gray-900 px-4 py-2 text-xs font-bold text-white hover:bg-gray-800 disabled:opacity-50"
              >
                {editingBannerId ? <Pencil className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                {savingBanner ? 'در حال ذخیره...' : editingBannerId ? 'ذخیره تغییرات' : 'افزودن بنر'}
              </button>
            </div>
          </div>
          {bannerImage && (
            <img src={bannerMobileImage || bannerImage} alt="پیش‌نمایش بنر" className="h-28 w-full rounded-lg object-cover" />
          )}
        </form>
        <div className="space-y-2">
          {banners.length === 0 ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-stone-300 bg-stone-50 p-4 text-xs">
              <p className="font-bold text-stone-600">
                هنوز بنری در دیتابیس ثبت نشده؛ صفحه اصلی الان ۳ بنر پیش‌فرض را نمایش می‌دهد.
              </p>
              <button
                type="button"
                onClick={async () => {
                  const defaults = [
                    {
                      placement: 'HERO_SLIDER',
                      title: 'عباهای جده مجلسی با دوخت مزونی چارقد',
                      subtitle: 'پارچه کرپ ژرژت و ندا اصل، مشکی پرکلاغی و کار دست ظریف مچ برای وقار درخشنده شما.',
                      ctaText: 'مشاهده عباهای جده',
                      ctaUrl: '/abaya-manteau',
                      imageUrl: '/images/mag/jeddah-abaya-styling.webp',
                      sortOrder: 0,
                      isActive: true,
                    },
                    {
                      placement: 'HERO_SLIDER',
                      title: 'چادرهای مشکی کرپ مات بدون چروک و پرز',
                      subtitle: 'قدبندی دقیق ۱۵۰ تا ۱۷۰ سانتی‌متر با ضمانت اصالت پارچه، دوخت مزونی و ارسال سریع سراسری.',
                      ctaText: 'خرید چادر مشکی',
                      ctaUrl: '/chador',
                      imageUrl: '/images/mag/chador-size-guide.webp',
                      sortOrder: 1,
                      isActive: true,
                    },
                    {
                      placement: 'HERO_SLIDER',
                      title: 'چادرهای سفید نباتی و دانتل فرانسوی',
                      subtitle: 'ترکیب لطافت ابریشمی و مرواریددوزی دست‌دوز؛ انتخاب اول عروس‌خانم‌های خوش‌سلیقه.',
                      ctaText: 'دیدن کالکشن عقد',
                      ctaUrl: '/wedding',
                      imageUrl: '/images/mag/wedding-hijab-trends.jpg',
                      sortOrder: 2,
                      isActive: true,
                    },
                  ];
                  let okCount = 0;
                  for (const item of defaults) {
                    const res = await fetch(`${apiBase}/admin/banners`, {
                      method: 'POST',
                      headers: {
                        'Content-Type': 'application/json',
                        Accept: 'application/json',
                        Authorization: `Bearer ${token}`,
                      },
                      body: JSON.stringify(item),
                    });
                    if (res.ok) okCount += 1;
                  }
                  if (okCount > 0) {
                    toast.success(`${okCount} بنر پیش‌فرض به لیست اضافه شد و الان قابل ویرایش است.`);
                    window.dispatchEvent(new Event('site-config:refresh'));
                    onRefresh();
                  } else {
                    toast.error('وارد کردن بنرهای پیش‌فرض انجام نشد.');
                  }
                }}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[var(--brand-primary)] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[var(--brand-primary-hover)]"
              >
                وارد کردن ۳ بنر پیش‌فرض سایت
              </button>
            </div>
          ) : (
            banners.map((b) => (
              <div key={b.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-100 p-2.5 text-xs">
                <div className="flex min-w-0 items-center gap-3">
                  <img src={b.imageUrl} alt={b.title || ''} className="h-14 w-20 rounded-lg object-cover" />
                  <div className="min-w-0">
                    <div className="font-bold text-gray-900">{b.title || 'بنر بدون عنوان'}</div>
                    <div className="mt-1 text-[10px] text-gray-500">
                      {BANNER_PLACEMENT_LABELS[b.placement]} · ترتیب {b.sortOrder}
                    </div>
                    <div className={`mt-1 text-[10px] font-bold ${b.isActive ? 'text-emerald-600' : 'text-gray-400'}`}>
                      {b.isActive ? 'فعال در سایت' : 'غیرفعال'}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <button type="button" onClick={() => setPreviewBanner(b)} title="پیش‌نمایش" className="rounded-lg p-2 text-gray-500 hover:bg-gray-100">
                    <Eye className="h-4 w-4" />
                  </button>
                  <button type="button" onClick={() => editBanner(b)} title="ویرایش" className="rounded-lg p-2 text-gray-500 hover:bg-gray-100">
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void copyBanner(b)}
                    disabled={copyingBannerId !== null}
                    title="کپی بنر"
                    aria-label={`کپی بنر ${b.title || 'بدون عنوان'}`}
                    aria-busy={copyingBannerId === b.id}
                    className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 disabled:opacity-50"
                  >
                    {copyingBannerId === b.id
                      ? <RefreshCw aria-hidden="true" className="h-4 w-4 animate-spin" />
                      : <Copy aria-hidden="true" className="h-4 w-4" />}
                  </button>
                  <label className="flex items-center gap-1 text-[10px] text-gray-600">
                    <input type="checkbox" checked={b.isActive} onChange={() => toggleBanner(b)} className="h-4 w-4 accent-[var(--brand-primary)]" />
                    فعال
                  </label>
                  {canDelete && <button type="button" onClick={() => deleteBanner(b.id)} title="حذف بنر" className="rounded-lg p-2 text-rose-500 hover:bg-rose-50">
                    <Trash2 className="h-4 w-4" />
                  </button>}
                </div>
              </div>
            ))
          )}
        </div>
        {previewBanner && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3 sm:p-4" onClick={() => setPreviewBanner(null)}>
            <div className="flex max-h-[90dvh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl" onClick={(event) => event.stopPropagation()}>
              <img src={previewBanner.imageUrl} alt={previewBanner.title || 'پیش‌نمایش بنر'} className="max-h-[65dvh] w-full bg-gray-950 object-contain" />
              <div className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div className="min-w-0 flex-1">
                  <div className="break-words font-bold text-gray-900">{previewBanner.title || 'بنر بدون عنوان'}</div>
                  <div className="mt-1 break-words text-xs text-gray-500">{previewBanner.subtitle}</div>
                </div>
                <span className="shrink-0 rounded-full bg-gray-100 px-3 py-1 text-[11px]">{BANNER_PLACEMENT_LABELS[previewBanner.placement]}</span>
              </div>
            </div>
          </div>
        )}
      </div>
      )}

      {/* SEO Redirects (301 / 302 / 307 / 308 / 410) */}
      {view !== 'banners' && (
      <div className="rounded-2xl border border-gray-200 bg-white p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 text-sm font-extrabold text-gray-900">
            <Link2 className="h-4 w-4 text-[var(--brand-primary)]" />
            مدیریت ریدایرکت‌های سئو (۳۰۱ تا ۴۱۰)
          </h3>
          <a
            href="/admin?tab=seo-studio&seoTab=audit"
            className="text-[11px] font-bold text-[var(--brand-primary)] hover:underline"
          >
            گزارش ۴۰۴ در سئو ←
          </a>
        </div>
        <form noValidate onSubmit={addRedirect} className="mb-4 grid grid-cols-1 gap-2 sm:grid-cols-12">
          <input
            type="text"
            value={fromPath}
            onChange={(e) => setFromPath(e.target.value)}
            placeholder="مسیر قدیم (/product/old)"
            dir="ltr"
            className={`h-10 rounded-xl border border-gray-200 px-3 font-mono text-base outline-none focus:border-[var(--brand-primary)] sm:text-xs ${
              redirectStatus === '410' ? 'sm:col-span-7' : 'sm:col-span-4'
            }`}
          />
          {redirectStatus !== '410' && (
            <input
              type="text"
              value={toPath}
              onChange={(e) => setToPath(e.target.value)}
              placeholder="مسیر جدید (/product/new)"
              dir="ltr"
              className="h-10 rounded-xl border border-gray-200 px-3 font-mono text-base outline-none focus:border-[var(--brand-primary)] sm:col-span-4 sm:text-xs"
            />
          )}
          <div className="sm:col-span-2">
            <CustomSelect
              value={redirectStatus}
              onChange={(val) => setRedirectStatus(val)}
              buttonClassName="h-10 rounded-xl text-xs font-bold"
              options={[
                { value: '301', label: '301 دائمی' },
                { value: '302', label: '302 موقت' },
                { value: '307', label: '307 موقت' },
                { value: '308', label: '308 دائمی' },
                { value: '410', label: '410 حذف‌شده' },
              ]}
            />
          </div>
          <button
            type="submit"
            className="flex h-10 cursor-pointer items-center justify-center gap-1 whitespace-nowrap rounded-xl bg-[var(--brand-primary)] px-3 text-xs font-bold text-white hover:bg-[var(--brand-primary-hover)] sm:col-span-2"
          >
            <Plus className="h-3.5 w-3.5 shrink-0" /> ثبت {redirectStatus}
          </button>
        </form>
        <div className="space-y-2">
          {redirects.length === 0 ? (
            <p className="text-xs text-gray-400">هنوز ریدایرکتی ثبت نشده است.</p>
          ) : (
            redirects.map((r) => {
              const rawFrom = String(r.fromPath ?? r.from_path ?? '');
              const rawTo = String(r.toPath ?? r.to_path ?? '');
              let decodedFrom = rawFrom;
              let decodedTo = rawTo;
              try { decodedFrom = decodeURIComponent(rawFrom); } catch {}
              try { decodedTo = decodeURIComponent(rawTo); } catch {}
              const code = Number(r.statusCode ?? r.status_code ?? 301) || 301;
              const badgeCls =
                code === 410
                  ? 'bg-rose-100 text-rose-800'
                  : code === 302 || code === 307
                    ? 'bg-sky-100 text-sky-800'
                    : code === 308
                      ? 'bg-indigo-100 text-indigo-800'
                      : 'bg-emerald-100 text-emerald-800';
              return (
                <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-stone-100 bg-stone-50/70 px-3 py-2.5 text-xs sm:flex-nowrap">
                  <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
                    <span className={`shrink-0 rounded-md px-2 py-0.5 font-mono text-[10px] font-black ${badgeCls}`}>
                      {code}
                    </span>
                    <div className="min-w-0 break-all font-mono text-[11px]" dir="ltr" title={rawFrom}>
                      <span className="text-stone-600">{decodedFrom || '—'}</span>
                      {code === 410 ? (
                        <span className="mr-2 font-sans text-[10px] font-bold text-rose-600"> (حذف دائمی)</span>
                      ) : (
                        <>
                          {' '}→ <b className="text-emerald-700">{decodedTo || '—'}</b>
                        </>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-label="حذف ریدایرکت"
                    onClick={() => deleteRedirect(r.id)}
                    className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg text-rose-500 hover:bg-rose-50 hover:text-rose-700"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>
      )}

      {/* Parsik Accounting Sync Monitor */}
      {view !== 'banners' && (
      <div className="rounded-2xl border border-gray-200 bg-white p-5">
        <h3 className="mb-3 flex items-center gap-2 text-sm font-extrabold text-gray-900">
          <Database className="h-4 w-4 text-[var(--brand-primary)]" />
          مانیتورینگ همگام‌سازی پارسیک حساب
        </h3>
        <div className="max-h-80 space-y-2 overflow-y-auto">
          {orders.slice(0, 15).map((o) => {
            const rawStatus = String(o.accountingSyncStatus || '').trim();
            const isSent = rawStatus.startsWith('SENT:');
            const invoiceNo = isSent ? rawStatus.slice(5) : '';
            const isPending = rawStatus === 'PENDING' || rawStatus === 'SENDING';
            const isReview = rawStatus === 'REVIEW_REQUIRED';
            const isFailed = rawStatus === 'FAILED';
            const displayAmount = o.totalAmount > 0 ? o.totalAmount : Math.max(0, (o.subtotal ?? 0) + (o.shippingCost ?? 0));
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
                  <bdi dir="ltr" className="rounded-lg bg-white px-2.5 py-1 font-mono text-[11px] font-bold text-stone-800 border border-stone-200/70">
                    {o.orderNumber}
                  </bdi>
                  <span className="font-bold text-stone-600">
                    {formatPrice(displayAmount)} تومان
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-bold ${statusCls}`}>
                    {statusLabel}
                  </span>
                  {!isSent && (
                    <button
                      type="button"
                      onClick={() => retryParsik(o.id)}
                      title={isReview ? 'پیش از ارسال مجدد، ثبت‌نشدن فاکتور در پارسیک را چک کنید' : 'ارسال فاکتور این سفارش به پارسیک'}
                      className={`flex cursor-pointer items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-bold transition ${
                        isPending
                          ? 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
                          : isReview
                            ? 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
                            : 'border-stone-200 bg-white text-stone-600 hover:border-amber-300 hover:text-amber-800'
                      }`}
                    >
                      <RefreshCw className="h-3 w-3" /> {isPending || isReview ? 'ارسال مجدد' : 'ارسال دستی'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
      )}

    </div>
  );
}
