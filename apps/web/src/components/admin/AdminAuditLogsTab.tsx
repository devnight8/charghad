'use client';

import { useMemo, useState } from 'react';
import {
  Download,
  History,
  RefreshCw,
  Search,
  ShieldAlert,
  UserCheck,
  Wallet,
} from 'lucide-react';
import { CustomSelect } from './CustomSelect';

export interface AuditLogEntry {
  id: string;
  actorName?: string;
  actorPhone?: string;
  actorRole?: string;
  action?: string;
  entity?: string;
  entityId?: string | null;
  details?: string | null;
  ip?: string | null;
  createdAt: string;
}

const ACTION_META: Record<string, { label: string; badge: string; category: string }> = {
  WALLET: { label: 'تغییر کیف پول', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200', category: 'finance' },
  ROLE_CHANGE: { label: 'تغییر نقش کاربری', badge: 'bg-indigo-50 text-indigo-700 border-indigo-200', category: 'security' },
  USER_UPDATE: { label: 'ویرایش کاربر', badge: 'bg-sky-50 text-sky-700 border-sky-200', category: 'user' },
  USER_DELETE: { label: 'حذف کاربر', badge: 'bg-rose-50 text-rose-700 border-rose-200', category: 'danger' },
  USER_BULK_DELETE: { label: 'حذف گروهی کاربران', badge: 'bg-rose-50 text-rose-700 border-rose-200', category: 'danger' },
  USER_BULK_DELETE_ALL: { label: 'حذف همه مشتریان', badge: 'bg-rose-100 text-rose-800 border-rose-300', category: 'danger' },
  ORDER_UPDATE: { label: 'ویرایش سفارش', badge: 'bg-amber-50 text-amber-800 border-amber-200', category: 'order' },
  ORDER_DELETE: { label: 'حذف سفارش', badge: 'bg-rose-50 text-rose-700 border-rose-200', category: 'danger' },
  PRODUCT_DELETE: { label: 'حذف محصول', badge: 'bg-rose-50 text-rose-700 border-rose-200', category: 'danger' },
  PRODUCT_UPDATE: { label: 'ویرایش محصول', badge: 'bg-sky-50 text-sky-700 border-sky-200', category: 'catalog' },
  REVIEW_MODERATE: { label: 'بررسی دیدگاه', badge: 'bg-purple-50 text-purple-700 border-purple-200', category: 'content' },
  TICKET_UPDATE: { label: 'بروزرسانی تیکت', badge: 'bg-cyan-50 text-cyan-700 border-cyan-200', category: 'support' },
};

const ENTITY_LABEL: Record<string, string> = {
  User: 'کاربر',
  Order: 'سفارش',
  Product: 'محصول',
  Review: 'دیدگاه',
  Ticket: 'تیکت',
  Category: 'دسته‌بندی',
  Banner: 'بنر',
  Video: 'ویدئو',
  Setting: 'تنظیمات',
};

function getActionMeta(action?: string) {
  const key = (action || '').toUpperCase();
  if (ACTION_META[key]) return ACTION_META[key];
  if (key.includes('DELETE')) {
    return { label: action || 'حذف', badge: 'bg-rose-50 text-rose-700 border-rose-200', category: 'danger' };
  }
  return {
    label: action || 'عملیات سیستم',
    badge: 'bg-stone-100 text-stone-700 border-stone-200',
    category: 'other',
  };
}

function getRoleBadge(role?: string) {
  const r = (role || '').toUpperCase();
  if (r === 'ADMIN') return 'bg-pink-50 text-[var(--brand-primary)] border-pink-200';
  if (r === 'STAFF') return 'bg-amber-50 text-amber-800 border-amber-200';
  return 'bg-stone-100 text-stone-600 border-stone-200';
}

export function AdminAuditLogsTab({
  logs,
  onRefresh,
  refreshing,
}: {
  logs: AuditLogEntry[];
  onRefresh: () => void;
  refreshing?: boolean;
}) {
  const [search, setSearch] = useState('');
  const [actionFilter, setActionFilter] = useState('ALL');
  const [entityFilter, setEntityFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const pageSize = 20;

  const safeLogs = useMemo(() => (Array.isArray(logs) ? logs : []), [logs]);

  const stats = useMemo(() => {
    let finance = 0;
    let danger = 0;
    for (const l of safeLogs) {
      const cat = getActionMeta(l.action).category;
      if (cat === 'finance') finance++;
      if (cat === 'danger' || cat === 'security') danger++;
    }
    const latest = safeLogs[0]?.createdAt ? new Date(safeLogs[0].createdAt).toLocaleString('fa-IR') : '—';
    return { total: safeLogs.length, finance, danger, latest };
  }, [safeLogs]);

  const uniqueEntities = useMemo(() => {
    const s = new Set<string>();
    for (const l of safeLogs) {
      if (l.entity) s.add(l.entity);
    }
    return Array.from(s);
  }, [safeLogs]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return safeLogs.filter((l) => {
      if (entityFilter !== 'ALL' && l.entity !== entityFilter) return false;
      const meta = getActionMeta(l.action);
      if (actionFilter === 'DANGER' && meta.category !== 'danger') return false;
      if (actionFilter === 'FINANCE' && meta.category !== 'finance') return false;
      if (actionFilter === 'SECURITY' && meta.category !== 'security') return false;
      if (actionFilter !== 'ALL' && !['DANGER', 'FINANCE', 'SECURITY'].includes(actionFilter)) {
        if ((l.action || '') !== actionFilter) return false;
      }
      if (!q) return true;
      const hay = [l.actorName, l.actorPhone, l.actorRole, l.action, meta.label, l.entity, l.entityId, l.details]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [safeLogs, search, actionFilter, entityFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const pageRows = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const exportCsv = () => {
    const header = ['تاریخ و ساعت', 'انجام‌دهنده', 'نقش', 'نوع عملیات', 'بخش', 'شناسه', 'جزئیات'];
    const rows = filtered.map((l) => [
      new Date(l.createdAt).toLocaleString('fa-IR'),
      l.actorName || l.actorPhone || 'سیستم',
      l.actorRole || '',
      getActionMeta(l.action).label,
      (l.entity && ENTITY_LABEL[l.entity]) || l.entity || '',
      l.entityId || '',
      (l.details || '').replace(/\n/g, ' '),
    ]);
    const csv = '\uFEFF' + [header, ...rows].map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `charghad-audit-logs-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5" dir="rtl">
      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-2xl border border-stone-200/80 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between text-xs font-bold text-stone-500">
            <span>کل رویدادها</span>
            <History className="h-4 w-4 text-[var(--brand-primary)]" />
          </div>
          <div className="mt-2 text-2xl font-black text-stone-900">{stats.total.toLocaleString('fa-IR')}</div>
        </div>
        <div className="rounded-2xl border border-stone-200/80 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between text-xs font-bold text-stone-500">
            <span>تغییرات کیف پول</span>
            <Wallet className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-2 text-2xl font-black text-emerald-700">{stats.finance.toLocaleString('fa-IR')}</div>
        </div>
        <div className="rounded-2xl border border-stone-200/80 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between text-xs font-bold text-stone-500">
            <span>حذف و تغییر نقش</span>
            <ShieldAlert className="h-4 w-4 text-rose-600" />
          </div>
          <div className="mt-2 text-2xl font-black text-rose-700">{stats.danger.toLocaleString('fa-IR')}</div>
        </div>
        <div className="rounded-2xl border border-stone-200/80 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between text-xs font-bold text-stone-500">
            <span>آخرین فعالیت</span>
            <UserCheck className="h-4 w-4 text-indigo-600" />
          </div>
          <div className="mt-2 text-xs font-black leading-6 text-stone-800">{stats.latest}</div>
        </div>
      </div>

      {/* Filters & Actions */}
      <div className="flex flex-wrap items-center gap-2.5 rounded-3xl border border-stone-200/80 bg-white p-4 shadow-2xs">
        <div className="relative min-w-[210px] flex-1">
          <Search className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-stone-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="جستجو بر اساس موبایل، شناسه، عملیات یا جزئیات..."
            className="h-10 w-full rounded-xl border border-stone-200 bg-stone-50 pr-9 pl-3 text-xs outline-none focus:border-[var(--brand-primary)] focus:bg-white"
          />
        </div>
        <div className="w-44">
          <CustomSelect
            value={actionFilter}
            onChange={(val) => {
              setActionFilter(val);
              setPage(1);
            }}
            buttonClassName="rounded-xl py-2 text-xs"
            options={[
              { value: 'ALL', label: 'همه عملیات‌ها' },
              { value: 'FINANCE', label: 'تغییرات کیف پول' },
              { value: 'SECURITY', label: 'تغییر نقش کاربری' },
              { value: 'DANGER', label: 'حذف‌ها (حساس)' },
              { value: 'ORDER_UPDATE', label: 'ویرایش سفارش' },
              { value: 'USER_UPDATE', label: 'ویرایش کاربر' },
            ]}
          />
        </div>
        <div className="w-36">
          <CustomSelect
            value={entityFilter}
            onChange={(val) => {
              setEntityFilter(val);
              setPage(1);
            }}
            buttonClassName="rounded-xl py-2 text-xs"
            options={[
              { value: 'ALL', label: 'همه بخش‌ها' },
              ...uniqueEntities.map((ent) => ({ value: ent, label: ENTITY_LABEL[ent] || ent })),
            ]}
          />
        </div>
        <button
          type="button"
          onClick={onRefresh}
          disabled={refreshing}
          className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3.5 text-xs font-bold text-stone-700 transition hover:bg-stone-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin text-[var(--brand-primary)]' : ''}`} />
          بروزرسانی
        </button>
        <button
          type="button"
          onClick={exportCsv}
          className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl bg-stone-900 px-3.5 text-xs font-bold text-white transition hover:bg-[var(--brand-primary)]"
        >
          <Download className="h-3.5 w-3.5" />
          خروجی CSV
        </button>
      </div>

      {/* Full Data Table */}
      <div className="overflow-hidden rounded-3xl border border-stone-200/80 bg-white shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-right text-xs">
            <thead className="border-b border-stone-100 bg-stone-50/80 text-stone-500">
              <tr>
                <th className="px-4 py-3.5">زمان</th>
                <th className="px-4 py-3.5">انجام‌دهنده</th>
                <th className="px-4 py-3.5">عملیات</th>
                <th className="px-4 py-3.5">بخش</th>
                <th className="px-4 py-3.5">شناسه</th>
                <th className="px-4 py-3.5">جزئیات کامل</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {pageRows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-xs font-bold text-stone-400">
                    رویدادی با این فیلتر یافت نشد.
                  </td>
                </tr>
              ) : (
                pageRows.map((log) => {
                  const meta = getActionMeta(log.action);
                  const entityTitle = (log.entity && ENTITY_LABEL[log.entity]) || log.entity || '—';
                  const actor = log.actorName || log.actorPhone || 'سیستم';
                  return (
                    <tr key={log.id} className="transition hover:bg-stone-50/70">
                      <td className="whitespace-nowrap px-4 py-3 text-[11px] font-semibold text-stone-500">
                        {new Date(log.createdAt).toLocaleString('fa-IR')}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-stone-900" dir="ltr">{actor}</span>
                          {log.actorRole && (
                            <span className={`rounded-md border px-1.5 py-0.5 text-[10px] font-black ${getRoleBadge(log.actorRole)}`}>
                              {log.actorRole}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <span className={`inline-flex rounded-lg border px-2.5 py-1 text-[11px] font-bold ${meta.badge}`}>
                          {meta.label}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 font-bold text-stone-700">
                        {entityTitle}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-[11px] text-stone-500" dir="ltr">
                        {log.entityId ? String(log.entityId).slice(0, 18) : '—'}
                      </td>
                      <td className="max-w-xs px-4 py-3 text-[11px] leading-6 text-stone-700">
                        {log.details || '—'}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {filtered.length > pageSize && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-stone-100 bg-stone-50/60 px-4 py-3 text-xs">
            <span className="font-bold text-stone-500">
              نمایش {(((currentPage - 1) * pageSize) + 1).toLocaleString('fa-IR')} تا{' '}
              {Math.min(currentPage * pageSize, filtered.length).toLocaleString('fa-IR')} از{' '}
              {filtered.length.toLocaleString('fa-IR')} رویداد
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="cursor-pointer rounded-xl border border-stone-200 bg-white px-3 py-1.5 font-bold text-stone-700 disabled:opacity-40"
              >
                قبلی
              </button>
              <span className="px-2 font-bold text-stone-600">
                صفحه {currentPage.toLocaleString('fa-IR')} از {totalPages.toLocaleString('fa-IR')}
              </span>
              <button
                type="button"
                disabled={currentPage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="cursor-pointer rounded-xl border border-stone-200 bg-white px-3 py-1.5 font-bold text-stone-700 disabled:opacity-40"
              >
                بعدی
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
