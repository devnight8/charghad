'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Bell, CheckCircle2, ExternalLink, RefreshCw, Search, Send, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/admin/ConfirmDialog';
import { CustomSelect } from '@/components/admin/CustomSelect';
import { readAdminCacheSection, writeAdminCacheSection } from '@/lib/admin-cache';
import type { SmsPatternItem } from '@/components/admin/AdminSmsSettingsTab';

interface StockAlertRow {
  id: string;
  userId: string;
  userName?: string | null;
  phone: string;
  productId: string;
  productTitle: string;
  productSlug?: string | null;
  productImage?: string | null;
  productStock: number;
  variantId?: string | null;
  variantLabel?: string | null;
  variantStock?: number | null;
  notified: boolean;
  notifiedAt?: string | null;
  createdAt?: string | null;
}

interface AdminStockAlertsTabProps {
  apiBase: string;
  token: string;
  smsPatterns?: SmsPatternItem[];
}

export function AdminStockAlertsTab({ apiBase, token, smsPatterns = [] }: AdminStockAlertsTabProps) {
  const usablePatterns = useMemo(
    () => smsPatterns.filter((p) => p.active !== false && p.code?.trim()),
    [smsPatterns],
  );
  const [selectedPatternCode, setSelectedPatternCode] = useState<string>(() => {
    const stockMatch = smsPatterns.find(
      (p) => p.active !== false && p.key === 'stock_alert' && p.code?.trim(),
    );
    return stockMatch?.code?.trim() || '';
  });
  const [rows, setRows] = useState<StockAlertRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyIds, setBusyIds] = useState<Record<string, boolean>>({});
  const [bulkSending, setBulkSending] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'notified'>('all');
  const [confirmDelete, setConfirmDelete] = useState<StockAlertRow | null>(null);

  const load = useCallback(async (force = false) => {
    if (!force) {
      const cached = await readAdminCacheSection<StockAlertRow[]>('stock_alerts');
      if (cached !== null) {
        setRows(cached);
        setLoading(false);
        return;
      }
    }
    setLoading(true);
    try {
      const res = await fetch(`${apiBase}/admin/stock-alerts`, {
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        toast.error(data.message || `دریافت لیست درخواست‌ها ناموفق بود (کد ${res.status}).`);
        return;
      }
      const data = await res.json();
      const list = Array.isArray(data) ? data : [];
      setRows(list);
      void writeAdminCacheSection('stock_alerts', list);
      setSelectedIds([]);
    } catch {
      toast.error('ارتباط با سرور برای دریافت درخواست‌های موجودی برقرار نشد.');
    } finally {
      setLoading(false);
    }
  }, [apiBase, token]);

  useEffect(() => {
    void load(false);
  }, [load]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      if (statusFilter === 'pending' && r.notified) return false;
      if (statusFilter === 'notified' && !r.notified) return false;
      if (!q) return true;
      return (
        (r.productTitle || '').toLowerCase().includes(q) ||
        (r.variantLabel || '').toLowerCase().includes(q) ||
        (r.userName || '').toLowerCase().includes(q) ||
        (r.phone || '').toLowerCase().includes(q)
      );
    });
  }, [rows, search, statusFilter]);

  const stats = useMemo(() => {
    const total = rows.length;
    const notified = rows.filter((r) => r.notified).length;
    const pending = total - notified;
    return { total, pending, notified };
  }, [rows]);

  const notifyIds = async (ids: string[]) => {
    if (!ids.length) return;
    if (ids.length === 1) {
      setBusyIds((prev) => ({ ...prev, [ids[0]]: true }));
    } else {
      setBulkSending(true);
    }
    try {
      const res = await fetch(`${apiBase}/admin/stock-alerts/notify`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          ids,
          ...(selectedPatternCode ? { patternCode: selectedPatternCode } : {}),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.message || 'ارسال پیامک اطلاع‌رسانی انجام نشد.');
        return;
      }
      if (data.sent > 0) {
        toast.success(`پیامک موجودشدن برای ${Number(data.sent).toLocaleString('fa-IR')} نفر ارسال شد.`);
      }
      if (data.failed > 0) {
        const firstReason = Array.isArray(data.results)
          ? data.results.find((r: { sent?: boolean; reason?: string }) => !r?.sent && r?.reason)?.reason
          : undefined;
        let parsedReason = '';
        if (typeof firstReason === 'string' && firstReason.trim()) {
          const raw = firstReason.trim();
          try {
            const obj = JSON.parse(raw);
            parsedReason = String(
              obj?.meta?.message || obj?.message || obj?.error || raw,
            );
          } catch {
            parsedReason = raw;
          }
        }
        const shortReason = parsedReason ? ` — ${parsedReason.slice(0, 140)}` : '';
        toast.error(`ارسال برای ${Number(data.failed).toLocaleString('fa-IR')} مورد ناموفق بود${shortReason}`);
      }
      await load(true);
    } catch {
      toast.error('خطا در ارتباط با سرور هنگام ارسال پیامک.');
    } finally {
      if (ids.length === 1) {
        setBusyIds((prev) => ({ ...prev, [ids[0]]: false }));
      } else {
        setBulkSending(false);
      }
    }
  };

  const handleDelete = async (row: StockAlertRow) => {
    setBusyIds((prev) => ({ ...prev, [row.id]: true }));
    try {
      const res = await fetch(`${apiBase}/admin/stock-alerts/${encodeURIComponent(row.id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
      });
      if (!res.ok) {
        toast.error('حذف درخواست انجام نشد.');
        return;
      }
      toast.success('درخواست اطلاع‌رسانی حذف شد.');
      setRows((prev) => prev.filter((item) => item.id !== row.id));
      setSelectedIds((prev) => prev.filter((id) => id !== row.id));
    } catch {
      toast.error('ارتباط با سرور برقرار نشد.');
    } finally {
      setBusyIds((prev) => ({ ...prev, [row.id]: false }));
      setConfirmDelete(null);
    }
  };

  const allVisibleSelected =
    filtered.length > 0 && filtered.every((r) => selectedIds.includes(r.id));

  return (
    <div className="space-y-5">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-stone-200 bg-white p-4">
          <div className="text-xs font-bold text-stone-500">کل درخواست‌ها</div>
          <div className="mt-1.5 text-2xl font-black text-stone-900">
            {stats.total.toLocaleString('fa-IR')}
          </div>
        </div>
        <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4">
          <div className="text-xs font-bold text-amber-800">در انتظار پیامک</div>
          <div className="mt-1.5 text-2xl font-black text-amber-900">
            {stats.pending.toLocaleString('fa-IR')}
          </div>
        </div>
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
          <div className="text-xs font-bold text-emerald-800">اطلاع‌رسانی‌شده</div>
          <div className="mt-1.5 text-2xl font-black text-emerald-900">
            {stats.notified.toLocaleString('fa-IR')}
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="rounded-2xl border border-stone-200 bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex w-full min-w-0 flex-1 flex-wrap items-center gap-2">
            <div className="relative w-full min-w-0 flex-1 sm:min-w-[220px] sm:max-w-xs">
              <Search className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-stone-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="جستجوی محصول، نام یا موبایل..."
                className="h-10 w-full rounded-xl border border-stone-200 bg-stone-50 py-2 pr-9 pl-3 text-base font-semibold text-stone-800 outline-none focus:border-[var(--brand-primary)] focus:bg-white sm:h-9 sm:text-xs"
              />
            </div>
            <div className="inline-flex rounded-xl border border-stone-200 bg-stone-50 p-1">
              {[
                { id: 'all', label: 'همه' },
                { id: 'pending', label: 'در انتظار' },
                { id: 'notified', label: 'ارسال‌شده' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setStatusFilter(opt.id as typeof statusFilter)}
                  className={`min-h-8 cursor-pointer rounded-lg px-3 py-1 text-[11px] font-bold transition ${
                    statusFilter === opt.id
                      ? 'bg-white text-[var(--brand-primary)] shadow-2xs'
                      : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {usablePatterns.length > 0 && (
              <CustomSelect
                value={selectedPatternCode}
                onChange={setSelectedPatternCode}
                aria-label="انتخاب پترن پیامک برای ارسال"
                className="w-full sm:!w-52"
                options={[
                  { value: '', label: 'پترن پیش‌فرض (خبرم کن)' },
                  ...usablePatterns.map((p) => ({
                    value: p.code.trim(),
                    label: `${p.title} (${p.code.trim()})`,
                  })),
                ]}
                buttonClassName="!rounded-xl !bg-stone-50 !px-3 !py-2 !text-xs !font-bold"
              />
            )}
            {selectedIds.length > 0 && (
              <button
                type="button"
                disabled={bulkSending}
                onClick={() => void notifyIds(selectedIds)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[var(--brand-primary)] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[var(--brand-primary-hover)] disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" />
                {bulkSending
                  ? 'در حال ارسال...'
                  : `ارسال پیامک به ${selectedIds.length.toLocaleString('fa-IR')} مورد`}
              </button>
            )}
            <button
              type="button"
              onClick={() => void load(true)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-bold text-stone-700 transition hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)]"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} /> بروزرسانی
            </button>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white">
        {loading ? (
          <div className="p-10 text-center text-sm font-semibold text-stone-400">
            در حال دریافت درخواست‌های اطلاع‌رسانی...
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 p-12 text-center">
            <Bell className="h-9 w-9 text-stone-300" />
            <div className="text-sm font-extrabold text-stone-700">درخواستی یافت نشد</div>
            <p className="text-xs text-stone-400">
              هر زمان مشتریان روی محصولات ناموجود دکمه «موجود شد خبرم کن» را بزنند، اینجا نمایش داده می‌شوند.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-right text-xs">
              <thead className="border-b border-stone-100 bg-stone-50/80 text-[11px] font-bold text-stone-500">
                <tr>
                  <th className="w-10 px-4 py-3">
                    <input
                      type="checkbox"
                      checked={allVisibleSelected}
                      onChange={(e) =>
                        setSelectedIds(e.target.checked ? filtered.map((r) => r.id) : [])
                      }
                      className="h-4 w-4 cursor-pointer accent-[var(--brand-primary)]"
                      aria-label="انتخاب همه"
                    />
                  </th>
                  <th className="px-4 py-3">محصول و سایز</th>
                  <th className="px-4 py-3">مشتری / موبایل</th>
                  <th className="px-4 py-3">موجودی فعلی</th>
                  <th className="px-4 py-3">وضعیت پیامک</th>
                  <th className="px-4 py-3">تاریخ ثبت</th>
                  <th className="px-4 py-3 text-left">عملیات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {filtered.map((row) => {
                  const stockNow = row.variantStock ?? row.productStock;
                  const isBusy = Boolean(busyIds[row.id]);
                  return (
                    <tr key={row.id} className="transition hover:bg-pink-50/20">
                      <td className="px-4 py-3">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(row.id)}
                          onChange={(e) =>
                            setSelectedIds((prev) =>
                              e.target.checked
                                ? [...prev, row.id]
                                : prev.filter((id) => id !== row.id),
                            )
                          }
                          className="h-4 w-4 cursor-pointer accent-[var(--brand-primary)]"
                          aria-label={`انتخاب ${row.productTitle}`}
                        />
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <img
                            src={row.productImage || '/images/products/laya-2.webp'}
                            alt={row.productTitle}
                            className="h-12 w-9 shrink-0 rounded-lg border border-stone-100 object-cover"
                          />
                          <div>
                            <div className="font-extrabold text-stone-900">{row.productTitle}</div>
                            {row.variantLabel && (
                              <span className="mt-0.5 inline-block rounded-md bg-stone-100 px-2 py-0.5 text-[10px] font-bold text-stone-600">
                                {row.variantLabel}
                              </span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-bold text-stone-800">{row.userName || 'کاربر'}</div>
                        <div className="mt-0.5 text-[11px] font-semibold text-stone-500">
                          <bdi dir="ltr">{row.phone || '—'}</bdi>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                            stockNow > 0
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-rose-50 text-rose-700'
                          }`}
                        >
                          {stockNow > 0 ? `${stockNow.toLocaleString('fa-IR')} عدد` : 'ناموجود'}
                        </span>
                      </td>
                      <td className="px-4 py-3 align-middle">
                        {row.notified ? (
                          <div className="inline-flex flex-col items-center gap-1">
                            <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
                              <CheckCircle2 className="h-3.5 w-3.5" /> ارسال شده
                            </span>
                            {row.notifiedAt && (() => {
                              const d = new Date(row.notifiedAt);
                              return Number.isNaN(d.getTime()) ? null : (
                                <span className="text-[10px] font-medium text-stone-400">
                                  {d.toLocaleDateString('fa-IR')}
                                </span>
                              );
                            })()}
                          </div>
                        ) : (
                          <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-800">
                            در انتظار ارسال
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-[11px] font-semibold text-stone-500">
                        {(() => {
                          if (!row.createdAt) return '—';
                          const d = new Date(row.createdAt);
                          return Number.isNaN(d.getTime())
                            ? '—'
                            : d.toLocaleDateString('fa-IR', {
                                year: 'numeric',
                                month: '2-digit',
                                day: '2-digit',
                              });
                        })()}
                      </td>
                      <td className="px-4 py-3 text-left">
                        <div className="inline-flex items-center gap-1.5">
                          {row.productSlug && (
                            <a
                              href={`/product/${row.productSlug}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-stone-200 bg-white text-stone-600 transition hover:border-sky-300 hover:bg-sky-50 hover:text-sky-700"
                              title="مشاهده محصول"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                          )}
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void notifyIds([row.id])}
                            className="inline-flex min-h-9 cursor-pointer items-center gap-1 rounded-xl border border-pink-200 bg-pink-50 px-2.5 py-1.5 text-[11px] font-bold text-[var(--brand-primary-hover)] transition hover:bg-[var(--brand-primary)] hover:text-white disabled:opacity-50"
                            title="ارسال پیامک موجود شدن"
                          >
                            <Send className="h-3.5 w-3.5" />
                            {row.notified ? 'ارسال مجدد' : 'ارسال پیامک'}
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => setConfirmDelete(row)}
                            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-rose-200 bg-rose-50 text-rose-700 transition hover:bg-rose-100 disabled:opacity-50"
                            title="حذف درخواست"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(confirmDelete)}
        title="حذف درخواست اطلاع‌رسانی"
        description={`آیا از حذف درخواست «${confirmDelete?.productTitle || ''}» برای شماره ${confirmDelete?.phone || ''} مطمئن هستید؟`}
        confirmLabel="حذف درخواست"
        danger
        onConfirm={() => {
          if (confirmDelete) void handleDelete(confirmDelete);
        }}
        onCancel={() => setConfirmDelete(null)}
      />
    </div>
  );
}
