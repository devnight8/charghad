'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Ban,
  CheckCircle2,
  KeyRound,
  Loader2,
  Lock,
  LogOut,
  Plus,
  RefreshCw,
  Save,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Unlock,
} from 'lucide-react';
import { toast } from 'sonner';
import { AdminSubTabs, useAdminSubTab } from '@/components/admin/AdminSubTabs';

interface SecuritySettings {
  otpSendMaxPerIp: number;
  otpSendMaxPerPhone: number;
  otpVerifyMaxPerIp: number;
  otpVerifyMaxPerPhone: number;
  otpCodeMaxAttempts: number;
  pwdLoginMaxPerIp: number;
  pwdLoginMaxPerPhone: number;
  pwdRegisterMaxPerIp: number;
  windowMinutes: number;
  tokenExpiryDays: number;
  ipAllowlist: string[];
  ipBlocklist: string[];
}

interface ActiveLock {
  id: number;
  ip: string | null;
  phone: string | null;
  reason: string | null;
  attempts: number;
  createdAt: string | null;
  expiresAt: string | null;
}

interface SecurityEvent {
  id: number;
  eventType: string;
  ip: string | null;
  phone: string | null;
  reason: string | null;
  attempts: number;
  actor: string | null;
  createdAt: string | null;
  resolvedAt: string | null;
}

interface SecurityChecks {
  appDebugDisabled: boolean;
  footerAdminOnly: boolean;
  mediaMimeAndSvgGuard: boolean;
  jsonAuthHandler: boolean;
  exposePhpHidden: boolean;
  otpPepperCustom: boolean;
}

interface Props {
  apiBase: string;
  token: string;
  isAdmin?: boolean;
}

const DEFAULT_SETTINGS: SecuritySettings = {
  otpSendMaxPerIp: 20,
  otpSendMaxPerPhone: 5,
  otpVerifyMaxPerIp: 30,
  otpVerifyMaxPerPhone: 8,
  otpCodeMaxAttempts: 5,
  pwdLoginMaxPerIp: 30,
  pwdLoginMaxPerPhone: 8,
  pwdRegisterMaxPerIp: 15,
  windowMinutes: 10,
  tokenExpiryDays: 30,
  ipAllowlist: [],
  ipBlocklist: [],
};

function formatDateFa(value: string | null): string {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString('fa-IR', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function eventBadge(type: string): { label: string; cls: string } {
  switch (type) {
    case 'LOCKOUT':
      return { label: 'قفل موقت', cls: 'bg-amber-100 text-amber-800' };
    case 'BLOCKED':
      return { label: 'مسدودشده', cls: 'bg-rose-100 text-rose-800' };
    case 'UNLOCK':
      return { label: 'رفع قفل', cls: 'bg-emerald-100 text-emerald-800' };
    case 'REVOKE_TOKENS':
      return { label: 'لغو نشست‌ها', cls: 'bg-purple-100 text-purple-800' };
    case 'SETTINGS':
      return { label: 'تغییر تنظیمات', cls: 'bg-sky-100 text-sky-800' };
    default:
      return { label: type, cls: 'bg-stone-100 text-stone-700' };
  }
}

export function AdminSecurityTab({ apiBase, token, isAdmin = true }: Props) {
  const SEC_SUB_TABS = ['overview', 'ips', 'ratelimit', 'events'] as const;
  type SecSubTab = (typeof SEC_SUB_TABS)[number];
  const { activeTab: secSubTab, setActiveTab: setSecSubTab } = useAdminSubTab<SecSubTab>(
    'secTab',
    SEC_SUB_TABS,
    'overview',
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [settings, setSettings] = useState<SecuritySettings>(DEFAULT_SETTINGS);
  const [currentIp, setCurrentIp] = useState<string | null>(null);
  const [activeLocks, setActiveLocks] = useState<ActiveLock[]>([]);
  const [recentEvents, setRecentEvents] = useState<SecurityEvent[]>([]);
  const [stats, setStats] = useState({ lockouts24h: 0, blocked24h: 0, unlocks24h: 0, activeLockCount: 0 });
  const [checks, setChecks] = useState<SecurityChecks | null>(null);

  const [unlockIp, setUnlockIp] = useState('');
  const [unlockPhone, setUnlockPhone] = useState('');
  const [unlocking, setUnlocking] = useState(false);

  const [newAllowIp, setNewAllowIp] = useState('');
  const [newBlockIp, setNewBlockIp] = useState('');
  const [revokePhone, setRevokePhone] = useState('');
  const [revoking, setRevoking] = useState(false);
  const [saving, setSaving] = useState(false);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${apiBase}/admin/security`, {
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${token}`,
        },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(
          res.status === 404
            ? 'پچ بک‌اند v2.3.3 هنوز روی هاست آپلود نشده است. فایل charghad-api-v2.3.3-security-center.zip را روی cPanel اکسترکت کنید.'
            : data.message || 'بارگذاری مرکز امنیت انجام نشد.',
        );
        return;
      }
      if (data.settings) setSettings({ ...DEFAULT_SETTINGS, ...data.settings });
      setCurrentIp(data.currentIp || null);
      setActiveLocks(Array.isArray(data.activeLocks) ? data.activeLocks : []);
      setRecentEvents(Array.isArray(data.recentEvents) ? data.recentEvents : []);
      if (data.stats) setStats(data.stats);
      if (data.checks) setChecks(data.checks);
    } catch {
      setError('خطا در ارتباط با سرور. اتصال اینترنت یا هاست را بررسی کنید.');
    } finally {
      setLoading(false);
    }
  }, [apiBase, token]);

  useEffect(() => {
    if (!isAdmin) return;
    void loadDashboard();
  }, [isAdmin, loadDashboard]);

  if (!isAdmin) {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-center text-sm font-bold text-amber-800">
        این بخش فقط برای مدیر اصلی (ADMIN) قابل دسترس است.
      </div>
    );
  }

  const handleSaveSettings = async (override?: Partial<SecuritySettings>) => {
    if (loading || error) {
      toast.error('تنظیمات امنیتی هنوز از سرور بارگذاری نشده است؛ لطفاً ابتدا دوباره تلاش کنید.');
      return;
    }
    const payload = { ...settings, ...(override || {}) };
    setSaving(true);
    try {
      const res = await fetch(`${apiBase}/admin/security/settings`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.message || 'ذخیره تنظیمات امنیتی انجام نشد.');
        return;
      }
      if (data.settings) setSettings({ ...DEFAULT_SETTINGS, ...data.settings });
      toast.success(data.message || 'تنظیمات امنیتی ذخیره شد.');
      void loadDashboard();
    } catch {
      toast.error('خطا در ارتباط با سرور.');
    } finally {
      setSaving(false);
    }
  };

  const handleUnlock = async (ip?: string | null, phone?: string | null) => {
    const cleanIp = (ip ?? unlockIp).trim();
    const cleanPhone = (phone ?? unlockPhone).trim();
    if (!cleanIp && !cleanPhone) {
      toast.error('لطفاً یک IP یا شماره موبایل وارد کنید.');
      return;
    }
    setUnlocking(true);
    try {
      const res = await fetch(`${apiBase}/admin/security/unlock`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ ip: cleanIp || undefined, phone: cleanPhone || undefined }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.message || 'رفع قفل انجام نشد.');
        return;
      }
      toast.success(data.message || 'قفل با موفقیت رفع شد.');
      if (!ip && !phone) {
        setUnlockIp('');
        setUnlockPhone('');
      }
      void loadDashboard();
    } catch {
      toast.error('خطا در ارتباط با سرور.');
    } finally {
      setUnlocking(false);
    }
  };

  const handleAddAllowIp = async (ipValue?: string) => {
    const ip = (ipValue ?? newAllowIp).trim();
    if (!ip) return;
    if (settings.ipAllowlist.includes(ip)) {
      toast.error('این IP قبلاً در لیست سفید است.');
      return;
    }
    const nextList = [...settings.ipAllowlist, ip];
    setNewAllowIp('');
    await handleSaveSettings({ ipAllowlist: nextList });
  };

  const handleRemoveAllowIp = async (ip: string) => {
    await handleSaveSettings({ ipAllowlist: settings.ipAllowlist.filter((i) => i !== ip) });
  };

  const handleBlockIp = async () => {
    const ip = newBlockIp.trim();
    if (!ip) return;
    try {
      const res = await fetch(`${apiBase}/admin/security/block-ip`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ ip }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.message || 'مسدودسازی IP انجام نشد.');
        return;
      }
      toast.success(data.message || 'IP مسدود شد.');
      setNewBlockIp('');
      void loadDashboard();
    } catch {
      toast.error('خطا در ارتباط با سرور.');
    }
  };

  const handleUnblockIp = async (ip: string) => {
    try {
      const res = await fetch(`${apiBase}/admin/security/block-ip`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ ip }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.message || 'خروج از لیست سیاه انجام نشد.');
        return;
      }
      toast.success(data.message || 'IP از لیست سیاه خارج شد.');
      void loadDashboard();
    } catch {
      toast.error('خطا در ارتباط با سرور.');
    }
  };

  const handleRevokeTokens = async () => {
    const phone = revokePhone.trim();
    if (!phone) {
      toast.error('شماره موبایل کاربر را وارد کنید.');
      return;
    }
    setRevoking(true);
    try {
      const res = await fetch(`${apiBase}/admin/security/revoke-tokens`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ phone }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.message || 'لغو نشست‌ها انجام نشد.');
        return;
      }
      toast.success(data.message || 'نشست‌های فعال باطل شدند.');
      setRevokePhone('');
      void loadDashboard();
    } catch {
      toast.error('خطا در ارتباط با سرور.');
    } finally {
      setRevoking(false);
    }
  };

  const numInput = (
    key: keyof SecuritySettings,
    label: string,
    min: number,
    max: number,
    opts: { desc: string; unit: string; defaultValue: number },
  ) => (
    <div className="flex flex-col justify-between gap-2 rounded-2xl border border-stone-200/80 bg-stone-50/70 p-3.5">
      <div>
        <div className="flex items-start justify-between gap-2">
          <label className="text-xs font-extrabold leading-5 text-stone-800">{label}</label>
          <span className="shrink-0 rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-stone-500 border border-stone-200/70">
            پیش‌فرض: {opts.defaultValue.toLocaleString('fa-IR')}
          </span>
        </div>
        <p className="mt-1 text-[11px] leading-5 text-stone-500">{opts.desc}</p>
      </div>
      <div className="flex items-center gap-2 pt-1">
        <input
          type="number"
          inputMode="numeric"
          min={min}
          max={max}
          value={settings[key] as number}
          onChange={(e) =>
            setSettings((prev) => ({
              ...prev,
              [key]: Math.min(max, Math.max(min, Number(e.target.value) || min)),
            }))
          }
          className="h-10 w-24 shrink-0 rounded-xl border border-stone-200 bg-white px-3 text-center text-base font-black tabular-nums text-stone-900 outline-none focus:border-[var(--brand-primary)] sm:text-sm"
        />
        <span className="text-[11px] font-bold text-stone-600">{opts.unit}</span>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-base font-black text-stone-900">مرکز امنیت، قفل‌ها و Rate Limit</h2>
            <p className="text-xs text-stone-500">
              رفع قفل IP/شماره، لیست سفید و سیاه، لغو اضطراری نشست‌ها و تنظیم محدودیت‌های ورود.
              {currentIp && (
                <span className="mr-2 inline-flex items-center gap-1 rounded-md bg-stone-100 px-2 py-0.5 text-[10px] font-bold text-stone-700">
                  IP فعلی شما: <bdi dir="ltr">{currentIp}</bdi>
                </span>
              )}
            </p>
          </div>
        </div>
        <button
          type="button"
          disabled={loading}
          onClick={() => void loadDashboard()}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2 text-xs font-bold text-stone-700 transition hover:bg-stone-100"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>به‌روزرسانی</span>
        </button>
      </div>

      {error && (
        <div className="flex items-center gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-bold text-rose-700">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* 4-Tab Navigation for Security Center */}
      <AdminSubTabs<SecSubTab>
        ariaLabel="بخش‌های مرکز امنیت"
        activeTab={secSubTab}
        onChange={setSecSubTab}
        tabs={[
          {
            id: 'overview',
            label: 'نمای کلی و رفع قفل فوری',
            icon: ShieldCheck,
            badge: stats.activeLockCount > 0 ? stats.activeLockCount : undefined,
            badgeTone: 'amber',
          },
          {
            id: 'ips',
            label: 'لیست سفید و سیاه IP',
            icon: Ban,
            badge:
              settings.ipAllowlist.length + settings.ipBlocklist.length > 0
                ? settings.ipAllowlist.length + settings.ipBlocklist.length
                : undefined,
          },
          { id: 'ratelimit', label: 'محدودیت تلاش (Rate Limit)', icon: KeyRound },
          {
            id: 'events',
            label: 'تاریخچه رویدادها',
            icon: ShieldAlert,
            badge: recentEvents.length > 0 ? recentEvents.length : undefined,
          },
        ]}
      />

      {/* TAB 1: Overview, Checklist, Quick Unlock & Active Locks */}
      <div className={secSubTab === 'overview' ? 'space-y-6' : 'hidden'}>
      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: 'قفل‌های فعال اکنون', value: stats.activeLockCount, cls: stats.activeLockCount > 0 ? 'text-amber-700' : 'text-emerald-700' },
          { label: 'قفل ۲۴ ساعت اخیر', value: stats.lockouts24h, cls: 'text-stone-900' },
          { label: 'مسدودشده ۲۴ ساعت اخیر', value: stats.blocked24h, cls: 'text-rose-700' },
          { label: 'رفع قفل دستی (۲۴س)', value: stats.unlocks24h, cls: 'text-emerald-700' },
        ].map((kpi) => (
          <div key={kpi.label} className="rounded-2xl border border-stone-200 bg-white p-4">
            <div className="text-[11px] font-semibold text-stone-500">{kpi.label}</div>
            <div className={`mt-1 text-2xl font-black tabular-nums ${kpi.cls}`}>{kpi.value.toLocaleString('fa-IR')}</div>
          </div>
        ))}
      </div>

      {/* Live Security Checklist */}
      {checks && (
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {[
            { ok: checks.appDebugDisabled, label: 'APP_DEBUG غیرفعال در محیط تولید' },
            { ok: checks.footerAdminOnly, label: 'ویرایش HTML فوتر محدود به ADMIN' },
            { ok: checks.mediaMimeAndSvgGuard, label: 'فیلتر MIME و محافظ SVG در آپلود' },
            { ok: checks.jsonAuthHandler, label: 'پاسخ استاندارد 401 JSON بدون 500' },
            { ok: checks.exposePhpHidden, label: 'مخفی‌سازی نسخه PHP در هدر سرور' },
            { ok: checks.otpPepperCustom, label: 'OTP_PEPPER اختصاصی تنظیم شده' },
          ].map((c) => (
            <div
              key={c.label}
              className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-[11px] font-bold ${
                c.ok
                  ? 'border-emerald-200/80 bg-emerald-50/60 text-emerald-800'
                  : 'border-amber-200/80 bg-amber-50/60 text-amber-800'
              }`}
            >
              {c.ok ? <CheckCircle2 className="h-4 w-4 shrink-0" /> : <AlertTriangle className="h-4 w-4 shrink-0" />}
              <span>{c.label}</span>
            </div>
          ))}
        </div>
      )}

      {/* Quick Unlock + Emergency Token Revoke */}
      <div className="grid gap-5 lg:grid-cols-2">
        <section className="space-y-3 rounded-2xl border border-stone-200 bg-white p-5">
          <div className="flex items-center gap-2">
            <Unlock className="h-4 w-4 text-emerald-600" />
            <h3 className="text-sm font-black text-stone-900">رفع قفل فوری (IP یا شماره موبایل)</h3>
          </div>
          <p className="text-[11px] text-stone-500">
            تمام محدودیت‌های ارسال/تایید OTP، ورود با رمز، ثبت‌نام و شمارنده تلاش ناموفق روی کد OTP بلافاصله پاک می‌شوند.
          </p>
          <div className="grid gap-2.5 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] font-bold text-stone-700">آدرس IP</label>
              <input
                type="text"
                dir="ltr"
                placeholder="185.x.x.x"
                value={unlockIp}
                onChange={(e) => setUnlockIp(e.target.value)}
                className="h-10 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 text-center text-xs font-bold text-stone-900 outline-none focus:border-emerald-500 focus:bg-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-bold text-stone-700">شماره موبایل</label>
              <input
                type="tel"
                dir="ltr"
                placeholder="09123456789"
                value={unlockPhone}
                onChange={(e) => setUnlockPhone(e.target.value)}
                className="h-10 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 text-center text-xs font-bold text-stone-900 outline-none focus:border-emerald-500 focus:bg-white"
              />
            </div>
          </div>
          <button
            type="button"
            disabled={unlocking || (!unlockIp.trim() && !unlockPhone.trim())}
            onClick={() => void handleUnlock()}
            className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl bg-emerald-600 px-4 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {unlocking ? <Loader2 className="h-4 w-4 animate-spin" /> : <Unlock className="h-4 w-4" />}
            <span>رفع قفل فوری</span>
          </button>
        </section>

        <section className="space-y-3 rounded-2xl border border-stone-200 bg-white p-5">
          <div className="flex items-center gap-2">
            <LogOut className="h-4 w-4 text-rose-600" />
            <h3 className="text-sm font-black text-stone-900">خروج اضطراری / لغو نشست‌های یک کاربر</h3>
          </div>
          <p className="text-[11px] text-stone-500">
            در صورت گم‌شدن گوشی یا مشکوک بودن ورود، تمام توکن‌های فعال آن شماره موبایل فوراً باطل می‌شوند (نشست فعلی خودتان حفظ می‌شود).
          </p>
          <div>
            <label className="mb-1 block text-[11px] font-bold text-stone-700">شماره موبایل کاربر</label>
            <input
              type="tel"
              dir="ltr"
              placeholder="09123456789"
              value={revokePhone}
              onChange={(e) => setRevokePhone(e.target.value)}
              className="h-10 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 text-center text-xs font-bold text-stone-900 outline-none focus:border-rose-500 focus:bg-white"
            />
          </div>
          <button
            type="button"
            disabled={revoking || !revokePhone.trim()}
            onClick={() => void handleRevokeTokens()}
            className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl bg-rose-600 px-4 text-xs font-bold text-white shadow-xs transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {revoking ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogOut className="h-4 w-4" />}
            <span>باطل‌کردن تمام نشست‌های فعال</span>
          </button>
        </section>
      </div>

      {/* Active Locks Table */}
      <section className="rounded-2xl border border-stone-200 bg-white p-5">
        <div className="mb-3 flex items-center gap-2">
          <Lock className="h-4 w-4 text-amber-600" />
          <h3 className="text-sm font-black text-stone-900">قفل‌ها و محدودیت‌های فعال</h3>
        </div>
        {activeLocks.length === 0 ? (
          <p className="rounded-xl bg-stone-50 py-6 text-center text-xs font-semibold text-stone-500">
            هیچ IP یا شماره‌ای در حال حاضر قفل نیست.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] text-right text-xs">
              <thead>
                <tr className="border-b border-stone-100 text-[11px] text-stone-500">
                  <th className="py-2 pl-3 font-bold">IP</th>
                  <th className="py-2 pl-3 font-bold">شماره موبایل</th>
                  <th className="py-2 pl-3 font-bold">دلیل</th>
                  <th className="py-2 pl-3 font-bold">تلاش</th>
                  <th className="py-2 pl-3 font-bold">آزادشدن خودکار</th>
                  <th className="py-2 font-bold">عملیات</th>
                </tr>
              </thead>
              <tbody>
                {activeLocks.map((lock) => (
                  <tr key={lock.id} className="border-b border-stone-50 last:border-0">
                    <td className="py-2.5 pl-3 font-mono text-[11px] text-stone-800" dir="ltr">{lock.ip || '—'}</td>
                    <td className="py-2.5 pl-3 font-mono text-[11px] text-stone-800" dir="ltr">{lock.phone || '—'}</td>
                    <td className="py-2.5 pl-3 text-stone-600">{lock.reason || '—'}</td>
                    <td className="py-2.5 pl-3 font-bold tabular-nums">{lock.attempts.toLocaleString('fa-IR')}</td>
                    <td className="py-2.5 pl-3 text-stone-500">{formatDateFa(lock.expiresAt)}</td>
                    <td className="py-2.5">
                      <button
                        type="button"
                        onClick={() => void handleUnlock(lock.ip, lock.phone)}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700 hover:bg-emerald-100"
                      >
                        <Unlock className="h-3 w-3" />
                        <span>آزاد کردن</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      </div>

      {/* TAB 2: Allowlist & Blocklist */}
      <div className={secSubTab === 'ips' ? 'grid gap-5 lg:grid-cols-2' : 'hidden'}>
        <section className="space-y-3 rounded-2xl border border-stone-200 bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              <h3 className="text-sm font-black text-stone-900">لیست سفید IP (هرگز قفل نمی‌شوند)</h3>
            </div>
            {currentIp && !settings.ipAllowlist.includes(currentIp) && (
              <button
                type="button"
                onClick={() => void handleAddAllowIp(currentIp)}
                className="cursor-pointer rounded-lg bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-700 hover:bg-emerald-100"
              >
                + افزودن IP فعلی من
              </button>
            )}
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              type="text"
              dir="ltr"
              placeholder="185.x.x.x"
              value={newAllowIp}
              onChange={(e) => setNewAllowIp(e.target.value)}
              className="h-10 min-w-0 flex-1 rounded-xl border border-stone-200 bg-stone-50 px-3 font-mono text-base text-stone-900 outline-none focus:border-emerald-500 focus:bg-white sm:text-xs"
            />
            <button
              type="button"
              onClick={() => void handleAddAllowIp()}
              className="inline-flex h-10 shrink-0 cursor-pointer items-center justify-center gap-1 rounded-xl bg-stone-900 px-3.5 text-xs font-bold text-white hover:bg-emerald-600"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>افزودن</span>
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {settings.ipAllowlist.length === 0 ? (
              <span className="text-[11px] text-stone-400">هنوز IPی اضافه نشده است.</span>
            ) : (
              settings.ipAllowlist.map((ip) => (
                <span key={ip} className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 font-mono text-[11px] font-bold text-emerald-800">
                  <bdi dir="ltr">{ip}</bdi>
                  <button type="button" aria-label={`حذف ${ip}`} onClick={() => void handleRemoveAllowIp(ip)} className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-emerald-600 hover:bg-emerald-100 hover:text-rose-600">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </span>
              ))
            )}
          </div>
        </section>

        <section className="space-y-3 rounded-2xl border border-stone-200 bg-white p-5">
          <div className="flex items-center gap-2">
            <Ban className="h-4 w-4 text-rose-600" />
            <h3 className="text-sm font-black text-stone-900">لیست سیاه IP (مسدودسازی دستی)</h3>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              type="text"
              dir="ltr"
              placeholder="IP مزاحم را وارد کنید"
              value={newBlockIp}
              onChange={(e) => setNewBlockIp(e.target.value)}
              className="h-10 min-w-0 flex-1 rounded-xl border border-stone-200 bg-stone-50 px-3 font-mono text-base text-stone-900 outline-none focus:border-rose-500 focus:bg-white sm:text-xs"
            />
            <button
              type="button"
              onClick={() => void handleBlockIp()}
              className="inline-flex h-10 shrink-0 cursor-pointer items-center justify-center gap-1 rounded-xl bg-rose-600 px-3.5 text-xs font-bold text-white hover:bg-rose-700"
            >
              <Ban className="h-3.5 w-3.5" />
              <span>مسدود</span>
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {settings.ipBlocklist.length === 0 ? (
              <span className="text-[11px] text-stone-400">هیچ IPی مسدود نشده است.</span>
            ) : (
              settings.ipBlocklist.map((ip) => (
                <span key={ip} className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-3 py-1 font-mono text-[11px] font-bold text-rose-800">
                  <bdi dir="ltr">{ip}</bdi>
                  <button type="button" aria-label={`رفع مسدودیت ${ip}`} onClick={() => void handleUnblockIp(ip)} className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-rose-600 hover:bg-rose-100 hover:text-emerald-700">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </span>
              ))
            )}
          </div>
        </section>
      </div>

      {/* Rate-Limit & Token Settings */}
      <section className={secSubTab === 'ratelimit' ? 'space-y-5 rounded-2xl border border-stone-200 bg-white p-4 sm:p-5' : 'hidden'}>
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-stone-100 pb-4">
          <div className="flex items-start gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-pink-50 text-[var(--brand-primary)]">
              <KeyRound className="h-4 w-4" />
            </span>
            <div>
              <h3 className="text-sm font-black text-stone-900">محدودیت تلاش‌های ورود و مدت ماندگاری نشست</h3>
              <p className="mt-0.5 text-xs leading-5 text-stone-500">
                این اعداد برای جلوگیری از سوءاستفاده، پیامک‌باران و حدس‌زدن رمز تنظیم شده‌اند. هر تغییر پس از ذخیره بلافاصله روی سرور اعمال می‌شود.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setSettings((prev) => ({
                  ...prev,
                  otpSendMaxPerIp: DEFAULT_SETTINGS.otpSendMaxPerIp,
                  otpSendMaxPerPhone: DEFAULT_SETTINGS.otpSendMaxPerPhone,
                  otpVerifyMaxPerIp: DEFAULT_SETTINGS.otpVerifyMaxPerIp,
                  otpVerifyMaxPerPhone: DEFAULT_SETTINGS.otpVerifyMaxPerPhone,
                  otpCodeMaxAttempts: DEFAULT_SETTINGS.otpCodeMaxAttempts,
                  pwdLoginMaxPerIp: DEFAULT_SETTINGS.pwdLoginMaxPerIp,
                  pwdLoginMaxPerPhone: DEFAULT_SETTINGS.pwdLoginMaxPerPhone,
                  pwdRegisterMaxPerIp: DEFAULT_SETTINGS.pwdRegisterMaxPerIp,
                  windowMinutes: DEFAULT_SETTINGS.windowMinutes,
                  tokenExpiryDays: DEFAULT_SETTINGS.tokenExpiryDays,
                }));
                toast.info('مقادیر پیشنهادی اعمال شد؛ برای ثبت نهایی «ذخیره محدودیت‌ها» را بزنید.');
              }}
              className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl border border-stone-200 bg-stone-50 px-3.5 text-xs font-bold text-stone-700 transition hover:bg-stone-100"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>پیش‌فرض پیشنهادی</span>
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSaveSettings()}
              className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-l from-[var(--brand-primary)] to-[var(--brand-primary-hover)] px-4 text-xs font-bold text-white shadow-xs hover:brightness-110 disabled:opacity-60"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              <span>ذخیره محدودیت‌ها</span>
            </button>
          </div>
        </div>

        {/* Group 1: OTP / SMS */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-xs font-black text-stone-900">۱. پیامک و کد تایید ورود (OTP)</h4>
            <span className="text-[11px] font-semibold text-stone-400">
              بازه محاسبه فعلی: هر {settings.windowMinutes.toLocaleString('fa-IR')} دقیقه
            </span>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {numInput('otpSendMaxPerPhone', 'درخواست پیامک برای هر شماره موبایل', 2, 50, {
              desc: 'یک شماره مشتری حداکثر چند بار می‌تواند پیامک کد ورود دریافت کند (جلوگیری از مصرف بی‌رویه پنل پیامک).',
              unit: `پیامک در هر ${settings.windowMinutes.toLocaleString('fa-IR')} دقیقه`,
              defaultValue: DEFAULT_SETTINGS.otpSendMaxPerPhone,
            })}
            {numInput('otpSendMaxPerIp', 'درخواست پیامک برای هر اینترنت (IP)', 5, 200, {
              desc: 'سقف ارسال پیامک از یک شبکه اینترنتی؛ اگر چند نفر روی یک وای‌فای هستند عدد بزرگ‌تر بگذارید.',
              unit: `پیامک در هر ${settings.windowMinutes.toLocaleString('fa-IR')} دقیقه`,
              defaultValue: DEFAULT_SETTINGS.otpSendMaxPerIp,
            })}
            {numInput('otpCodeMaxAttempts', 'تعداد مجاز اشتباه روی یک کد پیامکی', 3, 15, {
              desc: 'اگر کاربر این تعداد بار کد را اشتباه وارد کند، همان کد باطل می‌شود و باید کد جدید بگیرد.',
              unit: 'بار تلاش اشتباه',
              defaultValue: DEFAULT_SETTINGS.otpCodeMaxAttempts,
            })}
            {numInput('otpVerifyMaxPerPhone', 'تلاش برای واردکردن کد (هر شماره)', 3, 50, {
              desc: 'حداکثر چند بار یک شماره موبایل می‌تواند دکمه تایید کد را امتحان کند.',
              unit: `تلاش در هر ${settings.windowMinutes.toLocaleString('fa-IR')} دقیقه`,
              defaultValue: DEFAULT_SETTINGS.otpVerifyMaxPerPhone,
            })}
            {numInput('otpVerifyMaxPerIp', 'تلاش برای واردکردن کد (هر اینترنت)', 5, 300, {
              desc: 'جلوگیری از حدس‌زدن خودکار کدهای پیامکی توسط ربات‌ها از یک IP.',
              unit: `تلاش در هر ${settings.windowMinutes.toLocaleString('fa-IR')} دقیقه`,
              defaultValue: DEFAULT_SETTINGS.otpVerifyMaxPerIp,
            })}
          </div>
        </div>

        {/* Group 2: Password & Registration */}
        <div className="space-y-3 border-t border-stone-100 pt-4">
          <h4 className="text-xs font-black text-stone-900">۲. ورود با رمز عبور و ثبت‌نام جدید</h4>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {numInput('pwdLoginMaxPerPhone', 'تلاش ورود با رمز (هر شماره موبایل)', 3, 50, {
              desc: 'اگر کسی رمز یک حساب را اشتباه بزند، پس از این تعداد تلاش موقتاً متوقف می‌شود.',
              unit: `تلاش در هر ${settings.windowMinutes.toLocaleString('fa-IR')} دقیقه`,
              defaultValue: DEFAULT_SETTINGS.pwdLoginMaxPerPhone,
            })}
            {numInput('pwdLoginMaxPerIp', 'تلاش ورود با رمز (هر اینترنت)', 5, 300, {
              desc: 'جلوگیری از امتحان کردن پشت‌سرهم رمز حساب‌های مختلف از یک IP.',
              unit: `تلاش در هر ${settings.windowMinutes.toLocaleString('fa-IR')} دقیقه`,
              defaultValue: DEFAULT_SETTINGS.pwdLoginMaxPerIp,
            })}
            {numInput('pwdRegisterMaxPerIp', 'ساخت حساب جدید با رمز (هر اینترنت)', 3, 100, {
              desc: 'حداکثر تعداد ثبت‌نام جدید مجاز از یک اینترنت برای جلوگیری از حساب‌های جعلی و رباتی.',
              unit: `ثبت‌نام در هر ${settings.windowMinutes.toLocaleString('fa-IR')} دقیقه`,
              defaultValue: DEFAULT_SETTINGS.pwdRegisterMaxPerIp,
            })}
          </div>
        </div>

        {/* Group 3: Lock Duration & Session Expiry */}
        <div className="space-y-3 border-t border-stone-100 pt-4">
          <h4 className="text-xs font-black text-stone-900">۳. مدت قفل موقت و ماندگاری ورود کاربران</h4>
          <div className="grid gap-3 sm:grid-cols-2">
            {numInput('windowMinutes', 'مدت انتظار / پنجره قفل موقت', 1, 120, {
              desc: 'وقتی کاربری از سقف‌های بالا رد شود، باید این تعداد دقیقه صبر کند تا شمارنده‌ها صفر شوند و دوباره امتحان کند.',
              unit: 'دقیقه',
              defaultValue: DEFAULT_SETTINGS.windowMinutes,
            })}
            {numInput('tokenExpiryDays', 'مدت ماندگاری ورود در حساب کاربری', 1, 365, {
              desc: 'مشتری یا مدیر پس از یک‌بار ورود، تا این تعداد روز بدون نیاز به لاگین مجدد وارد حسابش می‌ماند.',
              unit: 'روز',
              defaultValue: DEFAULT_SETTINGS.tokenExpiryDays,
            })}
          </div>
        </div>
      </section>

      {/* Recent Events */}
      <section className={secSubTab === 'events' ? 'rounded-2xl border border-stone-200 bg-white p-5' : 'hidden'}>
        <div className="mb-3 flex items-center gap-2">
          <ShieldAlert className="h-4 w-4 text-stone-600" />
          <h3 className="text-sm font-black text-stone-900">تاریخچه رویدادهای امنیتی اخیر</h3>
        </div>
        {recentEvents.length === 0 ? (
          <p className="rounded-xl bg-stone-50 py-6 text-center text-xs font-semibold text-stone-500">
            هنوز رویداد امنیتی ثبت نشده است.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-right text-xs">
              <thead>
                <tr className="border-b border-stone-100 text-[11px] text-stone-500">
                  <th className="py-2 pl-3 font-bold">نوع</th>
                  <th className="py-2 pl-3 font-bold">IP</th>
                  <th className="py-2 pl-3 font-bold">شماره</th>
                  <th className="py-2 pl-3 font-bold">شرح</th>
                  <th className="py-2 pl-3 font-bold">زمان</th>
                  <th className="py-2 font-bold">توسط</th>
                </tr>
              </thead>
              <tbody>
                {recentEvents.map((ev) => {
                  const badge = eventBadge(ev.eventType);
                  return (
                    <tr key={ev.id} className="border-b border-stone-50 last:border-0">
                      <td className="py-2 pl-3">
                        <span className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold ${badge.cls}`}>
                          {badge.label}
                        </span>
                      </td>
                      <td className="py-2 pl-3 font-mono text-[11px] text-stone-700" dir="ltr">{ev.ip || '—'}</td>
                      <td className="py-2 pl-3 font-mono text-[11px] text-stone-700" dir="ltr">{ev.phone || '—'}</td>
                      <td className="py-2 pl-3 text-stone-600">{ev.reason || '—'}</td>
                      <td className="py-2 pl-3 text-stone-500">{formatDateFa(ev.createdAt)}</td>
                      <td className="py-2 font-mono text-[10px] text-stone-500" dir="ltr">{ev.actor || 'سیستم'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
