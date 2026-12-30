'use client';

import { useMemo, useState } from 'react';
import {
  ChevronDown,
  Download,
  History,
  RefreshCw,
  Search,
  ShieldAlert,
  UserCheck,
  Users,
  Wallet,
} from 'lucide-react';
import { CustomSelect } from './CustomSelect';

export interface AuditLogEntry {
  id: string;
  actorId?: string | null;
  actorName?: string | null;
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
  SECURITY_ACTION: { label: 'عملیات امنیتی', badge: 'bg-indigo-50 text-indigo-700 border-indigo-200', category: 'security' },
  USER_UPDATE: { label: 'ویرایش کاربر', badge: 'bg-sky-50 text-sky-700 border-sky-200', category: 'user' },
  USER_DELETE: { label: 'حذف کاربر', badge: 'bg-rose-50 text-rose-700 border-rose-200', category: 'danger' },
  USER_BULK_DELETE: { label: 'حذف گروهی کاربران', badge: 'bg-rose-50 text-rose-700 border-rose-200', category: 'danger' },
  USER_BULK_DELETE_ALL: { label: 'حذف همه مشتریان', badge: 'bg-rose-100 text-rose-800 border-rose-300', category: 'danger' },
  ORDER_UPDATE: { label: 'ویرایش سفارش', badge: 'bg-amber-50 text-amber-800 border-amber-200', category: 'order' },
  ORDER_STATUS: { label: 'تغییر وضعیت سفارش', badge: 'bg-amber-50 text-amber-800 border-amber-200', category: 'order' },
  ORDER_SMS: { label: 'ارسال پیامک سفارش', badge: 'bg-cyan-50 text-cyan-700 border-cyan-200', category: 'order' },
  ORDER_COST_UPDATE: { label: 'بهای تمام‌شده سفارش', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200', category: 'finance' },
  ORDER_DELETE: { label: 'حذف سفارش', badge: 'bg-rose-50 text-rose-700 border-rose-200', category: 'danger' },
  PAYMENT_REVIEW: { label: 'تایید/رد رسید پرداخت', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200', category: 'finance' },
  PRODUCT_CREATE: { label: 'افزودن محصول', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200', category: 'catalog' },
  PRODUCT_UPDATE: { label: 'ویرایش محصول', badge: 'bg-sky-50 text-sky-700 border-sky-200', category: 'catalog' },
  PRODUCT_SEO_UPDATE: { label: 'سئو محصول', badge: 'bg-violet-50 text-violet-700 border-violet-200', category: 'seo' },
  PRODUCT_DELETE: { label: 'حذف محصول', badge: 'bg-rose-50 text-rose-700 border-rose-200', category: 'danger' },
  BULK_UPDATE: { label: 'ویرایش گروهی موجودی/قیمت', badge: 'bg-sky-50 text-sky-700 border-sky-200', category: 'catalog' },
  CATEGORY_CREATE: { label: 'ایجاد دسته‌بندی', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200', category: 'catalog' },
  CATEGORY_UPDATE: { label: 'ویرایش دسته‌بندی', badge: 'bg-sky-50 text-sky-700 border-sky-200', category: 'catalog' },
  CATEGORY_DELETE: { label: 'حذف دسته‌بندی', badge: 'bg-rose-50 text-rose-700 border-rose-200', category: 'danger' },
  POST_CREATE: { label: 'انتشار مقاله', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200', category: 'content' },
  POST_UPDATE: { label: 'ویرایش مقاله', badge: 'bg-sky-50 text-sky-700 border-sky-200', category: 'content' },
  POST_DELETE: { label: 'حذف مقاله', badge: 'bg-rose-50 text-rose-700 border-rose-200', category: 'danger' },
  TAG_CREATE: { label: 'ایجاد برچسب سئو', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200', category: 'seo' },
  TAG_UPDATE: { label: 'ویرایش برچسب سئو', badge: 'bg-sky-50 text-sky-700 border-sky-200', category: 'seo' },
  TAG_DELETE: { label: 'حذف برچسب سئو', badge: 'bg-rose-50 text-rose-700 border-rose-200', category: 'danger' },
  SETTINGS_UPDATE: { label: 'تغییر تنظیمات سایت', badge: 'bg-violet-50 text-violet-700 border-violet-200', category: 'settings' },
  SEO_BULK_UPDATE: { label: 'ویرایش گروهی سئو', badge: 'bg-violet-50 text-violet-700 border-violet-200', category: 'seo' },
  REDIRECT_CREATE: { label: 'ثبت ریدایرکت', badge: 'bg-violet-50 text-violet-700 border-violet-200', category: 'seo' },
  REDIRECT_DELETE: { label: 'حذف ریدایرکت', badge: 'bg-rose-50 text-rose-700 border-rose-200', category: 'danger' },
  COUPON_CREATE: { label: 'ایجاد کد تخفیف', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200', category: 'finance' },
  COUPON_DELETE: { label: 'حذف کد تخفیف', badge: 'bg-rose-50 text-rose-700 border-rose-200', category: 'danger' },
  BANNER_CREATE: { label: 'افزودن بنر', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200', category: 'content' },
  BANNER_UPDATE: { label: 'ویرایش بنر', badge: 'bg-sky-50 text-sky-700 border-sky-200', category: 'content' },
  BANNER_DELETE: { label: 'حذف بنر', badge: 'bg-rose-50 text-rose-700 border-rose-200', category: 'danger' },
  VIDEO_CREATE: { label: 'افزودن ویدئو', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200', category: 'content' },
  VIDEO_UPDATE: { label: 'ویرایش ویدئو', badge: 'bg-sky-50 text-sky-700 border-sky-200', category: 'content' },
  VIDEO_DELETE: { label: 'حذف ویدئو', badge: 'bg-rose-50 text-rose-700 border-rose-200', category: 'danger' },
  REVIEW_MODERATE: { label: 'بررسی دیدگاه', badge: 'bg-purple-50 text-purple-700 border-purple-200', category: 'content' },
  REVIEW_DELETE: { label: 'حذف دیدگاه', badge: 'bg-rose-50 text-rose-700 border-rose-200', category: 'danger' },
  TICKET_REPLY: { label: 'پاسخ به تیکت', badge: 'bg-cyan-50 text-cyan-700 border-cyan-200', category: 'support' },
  TICKET_UPDATE: { label: 'بروزرسانی تیکت', badge: 'bg-cyan-50 text-cyan-700 border-cyan-200', category: 'support' },
  TICKET_DELETE: { label: 'حذف تیکت', badge: 'bg-rose-50 text-rose-700 border-rose-200', category: 'danger' },
  RETURN_UPDATE: { label: 'بروزرسانی مرجوعی', badge: 'bg-amber-50 text-amber-800 border-amber-200', category: 'order' },
  MEDIA_UPLOAD: { label: 'آپلود رسانه', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200', category: 'content' },
  MEDIA_UPDATE: { label: 'ویرایش رسانه', badge: 'bg-sky-50 text-sky-700 border-sky-200', category: 'content' },
  MEDIA_DELETE: { label: 'حذف رسانه', badge: 'bg-rose-50 text-rose-700 border-rose-200', category: 'danger' },
  ATTRIBUTE_UPDATE: { label: 'ویرایش ویژگی محصول', badge: 'bg-sky-50 text-sky-700 border-sky-200', category: 'catalog' },
  ATTRIBUTE_DELETE: { label: 'حذف ویژگی محصول', badge: 'bg-rose-50 text-rose-700 border-rose-200', category: 'danger' },
  PARSIK_ACTION: { label: 'همگام‌سازی پارسیک', badge: 'bg-teal-50 text-teal-700 border-teal-200', category: 'system' },
  PARSIK_SYNC: { label: 'همگام‌سازی پارسیک', badge: 'bg-teal-50 text-teal-700 border-teal-200', category: 'system' },
  DATABASE_MIGRATE: { label: 'ارتقای دیتابیس', badge: 'bg-indigo-50 text-indigo-700 border-indigo-200', category: 'system' },
  BACKUP_SETTINGS_UPDATE: { label: 'تنظیمات بکاپ', badge: 'bg-sky-50 text-sky-700 border-sky-200', category: 'system' },
  BACKUP_RUN: { label: 'اجرای بکاپ دیتابیس', badge: 'bg-indigo-50 text-indigo-700 border-indigo-200', category: 'system' },
  BACKUP_TEST: { label: 'تست ارسال بکاپ', badge: 'bg-cyan-50 text-cyan-700 border-cyan-200', category: 'system' },
  BACKUP: { label: 'بکاپ دیتابیس', badge: 'bg-indigo-50 text-indigo-700 border-indigo-200', category: 'system' },
  CLEAR_CACHE: { label: 'پاک‌سازی کش', badge: 'bg-stone-100 text-stone-700 border-stone-200', category: 'system' },
  CLEAR_LOGS: { label: 'پاک‌سازی لاگ خطا', badge: 'bg-stone-100 text-stone-700 border-stone-200', category: 'system' },
  UPDATE: { label: 'ویرایش', badge: 'bg-sky-50 text-sky-700 border-sky-200', category: 'other' },
  DELETE: { label: 'حذف', badge: 'bg-rose-50 text-rose-700 border-rose-200', category: 'danger' },
};

const ENTITY_LABEL: Record<string, string> = {
  User: 'کاربر',
  Order: 'سفارش',
  Product: 'محصول',
  ProductVariant: 'تنوع کالا',
  Review: 'دیدگاه',
  Ticket: 'تیکت',
  Category: 'دسته‌بندی',
  Post: 'مقاله',
  Tag: 'برچسب سئو',
  Banner: 'بنر',
  Video: 'ویدئو',
  Coupon: 'کد تخفیف',
  Redirect: 'ریدایرکت',
  Seo: 'سئو',
  Setting: 'تنظیمات',
  Media: 'رسانه',
  Payment: 'پرداخت',
  Return: 'مرجوعی',
  Attribute: 'ویژگی',
  Security: 'امنیت',
  Parsik: 'پارسیک',
  StockAlert: 'خبرم کن',
  Database: 'دیتابیس',
  System: 'سیستم',
};

function getActionMeta(action?: string) {
  const key = (action || '').toUpperCase();
  if (ACTION_META[key]) return ACTION_META[key];
  if (key.includes('DELETE')) {
    return { label: action || 'حذف', badge: 'bg-rose-50 text-rose-700 border-rose-200', category: 'danger' };
  }
  if (key.includes('CREATE')) {
    return { label: action || 'ایجاد', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200', category: 'other' };
  }
  if (key.includes('UPDATE')) {
    return { label: action || 'ویرایش', badge: 'bg-sky-50 text-sky-700 border-sky-200', category: 'other' };
  }
  return {
    label: action || 'عملیات سیستم',
    badge: 'bg-stone-100 text-stone-700 border-stone-200',
    category: 'other',
  };
}

function getRoleMeta(role?: string): { label: string; cls: string } {
  const r = (role || '').toUpperCase();
  if (r === 'ADMIN') {
    return { label: 'مدیر کل', cls: 'bg-pink-50 text-[var(--brand-primary)] border-pink-200' };
  }
  if (r === 'STAFF') {
    return { label: 'ادمین / همکار', cls: 'bg-amber-50 text-amber-800 border-amber-200' };
  }
  return { label: role || 'سیستم', cls: 'bg-stone-100 text-stone-600 border-stone-200' };
}

function actorKeyOf(log: AuditLogEntry): string {
  return (log.actorPhone || log.actorName || 'system').trim();
}

const TABLE_LABELS: Record<string, string> = {
  admin_audit_logs: 'لاگ مدیران',
  return_requests: 'مرجوعی‌ها',
  stock_alerts: 'خبرم کن',
  club_members: 'اعضای باشگاه',
  sms_logs: 'لاگ پیامک',
};

interface ParsedAuditDetails {
  summary: string;
  chips: Array<{ label: string; cls: string }>;
  raw?: string;
}

function parseAuditDetails(rawInput?: string | null, action?: string): ParsedAuditDetails {
  const raw = (rawInput || '').trim();
  if (!raw) return { summary: '—', chips: [] };

  const act = (action || '').toUpperCase();

  // Database migration + backfill JSON summary
  const migrateMatch = raw.match(/Ran migrate\s+--force\s*&\s*backfill:\s*(\{[\s\S]*\})/i);
  if (migrateMatch) {
    try {
      const parsed = JSON.parse(migrateMatch[1]) as Record<string, unknown>;
      const entries = Object.entries(parsed);
      const chips = entries.map(([k, v]) => ({
        label: `${TABLE_LABELS[k] || k}: ${Number(v || 0).toLocaleString('fa-IR')}`,
        cls: Number(v || 0) > 0
          ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
          : 'border-stone-200 bg-stone-50 text-stone-600',
      }));
      const totalMoved = entries.reduce((sum, [, v]) => sum + (Number(v) || 0), 0);
      return {
        summary:
          totalMoved > 0
            ? `ارتقای ساختار دیتابیس انجام شد و ${totalMoved.toLocaleString('fa-IR')} رکورد به جداول جدید منتقل شد.`
            : 'ساختار دیتابیس بررسی و ارتقا یافت؛ رکورد جدیدی برای انتقال وجود نداشت.',
        chips,
        raw,
      };
    } catch {
      return { summary: 'ارتقای ساختار دیتابیس و انتقال جداول انجام شد.', chips: [], raw };
    }
  }

  // Backup settings string: "Telegram=off | S3=off | keep=14"
  const backupMatch = raw.match(/Telegram=(on|off)\s*\|\s*S3=(on|off)\s*\|\s*keep=([0-9۰-۹]+)/i);
  if (backupMatch || act === 'BACKUP_SETTINGS_UPDATE') {
    if (backupMatch) {
      const tgOn = backupMatch[1].toLowerCase() === 'on';
      const s3On = backupMatch[2].toLowerCase() === 'on';
      const keepDigits = backupMatch[3].replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)));
      const keepNum = Number(keepDigits) || 0;
      return {
        summary: 'تنظیمات بکاپ خودکار دیتابیس ذخیره شد.',
        chips: [
          {
            label: tgOn ? 'تلگرام: روشن' : 'تلگرام: خاموش',
            cls: tgOn ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-stone-200 bg-stone-100 text-stone-600',
          },
          {
            label: s3On ? 'فضای ابری S3: روشن' : 'فضای ابری S3: خاموش',
            cls: s3On ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-stone-200 bg-stone-100 text-stone-600',
          },
          {
            label: `نگهداری: ${keepNum.toLocaleString('fa-IR')} نسخه محلی`,
            cls: 'border-sky-200 bg-sky-50 text-sky-800',
          },
        ],
        raw,
      };
    }
  }

  if (/^Executed optimize:clear$/i.test(raw)) {
    return { summary: 'کش داخلی سرور (لاراول) به‌صورت کامل پاک‌سازی شد.', chips: [], raw };
  }
  if (/^Full SQL backup download$/i.test(raw)) {
    return { summary: 'دانلود نسخه پشتیبان کامل دیتابیس (SQL).', chips: [], raw };
  }

  return { summary: raw, chips: [] };
}

function formatAuditDate(value?: string | null): string {
  if (!value) return '—';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleString('fa-IR');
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
  const [actorFilter, setActorFilter] = useState('ALL');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [actionFilter, setActionFilter] = useState('ALL');
  const [entityFilter, setEntityFilter] = useState('ALL');
  const [expandedRawIds, setExpandedRawIds] = useState<Record<string, boolean>>({});
  const [page, setPage] = useState(1);
  const pageSize = 25;

  const safeLogs = useMemo(() => (Array.isArray(logs) ? logs : []), [logs]);

  const uniqueActors = useMemo(() => {
    const map = new Map<string, { key: string; name: string; phone: string; role: string; count: number }>();
    for (const l of safeLogs) {
      const key = actorKeyOf(l);
      const existing = map.get(key);
      if (existing) {
        existing.count += 1;
        if (!existing.name && l.actorName) existing.name = l.actorName;
      } else {
        map.set(key, {
          key,
          name: (l.actorName || '').trim(),
          phone: (l.actorPhone || '').trim(),
          role: (l.actorRole || '').toUpperCase(),
          count: 1,
        });
      }
    }
    return Array.from(map.values()).sort((a, b) => b.count - a.count);
  }, [safeLogs]);

  const stats = useMemo(() => {
    let finance = 0;
    let danger = 0;
    let staffOps = 0;
    for (const l of safeLogs) {
      const cat = getActionMeta(l.action).category;
      if (cat === 'finance') finance++;
      if (cat === 'danger' || cat === 'security') danger++;
      if ((l.actorRole || '').toUpperCase() === 'STAFF') staffOps++;
    }
    const latest = formatAuditDate(safeLogs[0]?.createdAt);
    return {
      total: safeLogs.length,
      actors: uniqueActors.length,
      staffOps,
      finance,
      danger,
      latest,
    };
  }, [safeLogs, uniqueActors.length]);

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
      if (actorFilter !== 'ALL' && actorKeyOf(l) !== actorFilter) return false;
      if (roleFilter !== 'ALL' && (l.actorRole || 'SYSTEM').toUpperCase() !== roleFilter) return false;
      if (entityFilter !== 'ALL' && l.entity !== entityFilter) return false;
      const meta = getActionMeta(l.action);
      if (actionFilter === 'DANGER' && meta.category !== 'danger') return false;
      if (actionFilter === 'FINANCE' && meta.category !== 'finance') return false;
      if (actionFilter === 'SECURITY' && meta.category !== 'security') return false;
      if (actionFilter === 'SETTINGS' && meta.category !== 'settings' && meta.category !== 'seo') return false;
      if (actionFilter === 'CATALOG' && meta.category !== 'catalog' && meta.category !== 'content') return false;
      if (actionFilter === 'ORDER' && meta.category !== 'order') return false;
      if (actionFilter === 'SYSTEM' && meta.category !== 'system') return false;
      if (
        actionFilter !== 'ALL' &&
        !['DANGER', 'FINANCE', 'SECURITY', 'SETTINGS', 'CATALOG', 'ORDER', 'SYSTEM'].includes(actionFilter)
      ) {
        if ((l.action || '') !== actionFilter) return false;
      }
      if (!q) return true;
      const hay = [
        l.actorName,
        l.actorPhone,
        l.actorRole,
        l.ip,
        l.action,
        meta.label,
        l.entity,
        l.entity && ENTITY_LABEL[l.entity],
        l.entityId,
        l.details,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [safeLogs, search, actorFilter, roleFilter, actionFilter, entityFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const pageRows = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const exportCsv = () => {
    const header = ['تاریخ و ساعت', 'نام انجام‌دهنده', 'شماره موبایل', 'نقش', 'IP', 'نوع عملیات', 'بخش', 'شناسه', 'جزئیات'];
    const rows = filtered.map((l) => [
      formatAuditDate(l.createdAt),
      l.actorName || '—',
      l.actorPhone || 'سیستم',
      getRoleMeta(l.actorRole).label,
      l.ip || '—',
      getActionMeta(l.action).label,
      (l.entity && ENTITY_LABEL[l.entity]) || l.entity || '',
      l.entityId || '',
      parseAuditDetails(l.details, l.action).summary,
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
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <div className="rounded-2xl border border-stone-200/80 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between text-xs font-bold text-stone-500">
            <span>کل رویدادها</span>
            <History className="h-4 w-4 text-[var(--brand-primary)]" />
          </div>
          <div className="mt-2 text-2xl font-black text-stone-900">{stats.total.toLocaleString('fa-IR')}</div>
        </div>
        <div className="rounded-2xl border border-stone-200/80 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between text-xs font-bold text-stone-500">
            <span>مدیران و ادمین‌ها</span>
            <Users className="h-4 w-4 text-amber-600" />
          </div>
          <div className="mt-2 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <span className="text-2xl font-black text-stone-900">{stats.actors.toLocaleString('fa-IR')}</span>
            <span className="text-[11px] font-bold text-amber-700">
              ({stats.staffOps.toLocaleString('fa-IR')} عملیات همکار)
            </span>
          </div>
        </div>
        <div className="rounded-2xl border border-stone-200/80 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between text-xs font-bold text-stone-500">
            <span>عملیات مالی و کیف پول</span>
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
        <div className="col-span-2 rounded-2xl border border-stone-200/80 bg-white p-4 shadow-2xs lg:col-span-1">
          <div className="flex items-center justify-between text-xs font-bold text-stone-500">
            <span>آخرین فعالیت</span>
            <UserCheck className="h-4 w-4 text-indigo-600" />
          </div>
          <div className="mt-2 text-xs font-black leading-6 text-stone-800">{stats.latest}</div>
        </div>
      </div>

      {/* Filters & Actions */}
      <div className="flex flex-wrap items-center gap-2 rounded-3xl border border-stone-200/80 bg-white p-3.5 shadow-2xs sm:p-4">
        <div className="relative w-full min-w-0 flex-1 sm:min-w-[180px]">
          <Search className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-stone-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="جستجو در نام، موبایل، IP یا عملیات..."
            className="h-10 w-full rounded-xl border border-stone-200 bg-stone-50 pr-9 pl-3 text-base outline-none focus:border-[var(--brand-primary)] focus:bg-white sm:text-xs"
          />
        </div>

        {/* Filter by specific Manager / Admin / Staff */}
        <div className="w-full sm:w-44">
          <CustomSelect
            value={actorFilter}
            onChange={(val) => {
              setActorFilter(val);
              setPage(1);
            }}
            buttonClassName="rounded-xl py-2 text-xs"
            options={[
              { value: 'ALL', label: 'همه مدیران و ادمین‌ها' },
              ...uniqueActors.map((a) => ({
                value: a.key,
                label: `${a.name ? `${a.name} (${a.phone})` : a.phone || 'سیستم'} • ${a.count.toLocaleString('fa-IR')}`,
              })),
            ]}
          />
        </div>

        {/* Filter by Role */}
        <div className="w-full sm:w-32">
          <CustomSelect
            value={roleFilter}
            onChange={(val) => {
              setRoleFilter(val);
              setPage(1);
            }}
            buttonClassName="rounded-xl py-2 text-xs"
            options={[
              { value: 'ALL', label: 'همه نقش‌ها' },
              { value: 'ADMIN', label: 'مدیر کل (ADMIN)' },
              { value: 'STAFF', label: 'ادمین / همکار (STAFF)' },
              { value: 'SYSTEM', label: 'سیستم' },
            ]}
          />
        </div>

        {/* Filter by Operation Category */}
        <div className="w-full sm:w-40">
          <CustomSelect
            value={actionFilter}
            onChange={(val) => {
              setActionFilter(val);
              setPage(1);
            }}
            buttonClassName="rounded-xl py-2 text-xs"
            options={[
              { value: 'ALL', label: 'همه عملیات‌ها' },
              { value: 'CATALOG', label: 'محصولات، دسته و محتوا' },
              { value: 'ORDER', label: 'سفارش‌ها و مرجوعی' },
              { value: 'SETTINGS', label: 'تنظیمات و سئو' },
              { value: 'SYSTEM', label: 'سیستم، دیتابیس و بکاپ' },
              { value: 'FINANCE', label: 'مالی، کیف پول و پرداخت' },
              { value: 'SECURITY', label: 'تغییر نقش و امنیت' },
              { value: 'DANGER', label: 'حذف‌ها (حساس)' },
            ]}
          />
        </div>

        {/* Filter by Entity */}
        <div className="w-full sm:w-32">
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

        <div className="flex w-full items-center gap-2 sm:w-auto">
          <button
            type="button"
            onClick={onRefresh}
            disabled={refreshing}
            className="inline-flex h-10 flex-1 shrink-0 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-stone-200 bg-white px-3 text-xs font-bold text-stone-700 transition hover:bg-stone-50 sm:flex-none"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin text-[var(--brand-primary)]' : ''}`} />
            بروزرسانی
          </button>
          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex h-10 flex-1 shrink-0 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-stone-900 px-3 text-xs font-bold text-white transition hover:bg-[var(--brand-primary)] sm:flex-none"
          >
            <Download className="h-3.5 w-3.5" />
            خروجی CSV
          </button>
        </div>
      </div>

      {/* Full Data Table */}
      <div className="overflow-hidden rounded-3xl border border-stone-200/80 bg-white shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-right text-xs">
            <thead className="border-b border-stone-100 bg-stone-50/80 text-stone-500">
              <tr>
                <th className="px-4 py-3.5">زمان</th>
                <th className="px-4 py-3.5">انجام‌دهنده (مدیر / ادمین)</th>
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
                  const roleMeta = getRoleMeta(log.actorRole);
                  const entityTitle = (log.entity && ENTITY_LABEL[log.entity]) || log.entity || '—';
                  const displayName = (log.actorName || '').trim();
                  const displayPhone = (log.actorPhone || '').trim();
                  return (
                    <tr key={log.id} className="transition hover:bg-stone-50/70">
                      <td className="whitespace-nowrap px-4 py-3 text-[11px] font-semibold text-stone-500">
                        {formatAuditDate(log.createdAt)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-col gap-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-black text-stone-900">
                              {displayName || displayPhone || 'سیستم'}
                            </span>
                            {log.actorRole && (
                              <span className={`rounded-md border px-1.5 py-0.5 text-[10px] font-black ${roleMeta.cls}`}>
                                {roleMeta.label}
                              </span>
                            )}
                          </div>
                          {(displayName && displayPhone) || log.ip ? (
                            <div className="flex flex-wrap items-center gap-2 text-[10.5px] text-stone-400" dir="ltr">
                              {displayName && displayPhone && <span className="font-mono">{displayPhone}</span>}
                              {log.ip && <span className="font-mono">IP: {log.ip}</span>}
                            </div>
                          ) : null}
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
                        {log.entityId ? String(log.entityId).slice(0, 20) : '—'}
                      </td>
                      <td className="min-w-[230px] max-w-md px-4 py-3 text-[11px] leading-6 text-stone-700">
                        {(() => {
                          const parsed = parseAuditDetails(log.details, log.action);
                          const isRawOpen = Boolean(expandedRawIds[log.id]);
                          return (
                            <div className="space-y-1.5">
                              <p className="break-words">{parsed.summary}</p>
                              {parsed.chips.length > 0 && (
                                <div className="flex flex-wrap gap-1">
                                  {parsed.chips.map((chip) => (
                                    <span
                                      key={chip.label}
                                      className={`inline-flex rounded-md border px-2 py-0.5 text-[10px] font-bold ${chip.cls}`}
                                    >
                                      {chip.label}
                                    </span>
                                  ))}
                                </div>
                              )}
                              {parsed.raw && (
                                <div>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setExpandedRawIds((prev) => ({
                                        ...prev,
                                        [log.id]: !prev[log.id],
                                      }))
                                    }
                                    className="inline-flex cursor-pointer items-center gap-0.5 text-[10px] font-bold text-stone-400 transition hover:text-stone-700"
                                  >
                                    <span>{isRawOpen ? 'بستن جزئیات فنی' : 'جزئیات فنی'}</span>
                                    <ChevronDown
                                      className={`h-3 w-3 transition-transform ${isRawOpen ? 'rotate-180' : ''}`}
                                    />
                                  </button>
                                  {isRawOpen && (
                                    <pre
                                      dir="ltr"
                                      className="mt-1 max-w-full overflow-x-auto whitespace-pre-wrap break-all rounded-lg border border-stone-200 bg-stone-50 p-2 font-mono text-[10px] leading-4 text-stone-600"
                                    >
                                      {parsed.raw}
                                    </pre>
                                  )}
                                </div>
                              )}
                            </div>
                          );
                        })()}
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
