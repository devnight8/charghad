'use client';

import { useEffect, useState } from 'react';
import {
  Activity,
  Database,
  Download,
  Gift,
  MessageSquareWarning,
  RefreshCw,
  RotateCw,
  Save,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { toast } from 'sonner';

type SubTab = 'loyalty' | 'sms-logs' | 'health';

interface LoyaltyConfig {
  cashbackEnabled: boolean;
  cashbackPercent: number;
  cashbackMaxToman: number;
  birthdayDiscountPercent: number;
  birthdayCouponCode: string;
  birthdayMessage: string;
  reorderMessage: string;
}

const DEFAULT_LOYALTY: LoyaltyConfig = {
  cashbackEnabled: false,
  cashbackPercent: 2,
  cashbackMaxToman: 200000,
  birthdayDiscountPercent: 10,
  birthdayCouponCode: 'TAVALOD',
  birthdayMessage: 'تولدتون مبارک %name% عزیز! هدیه حجاب‌سرای چارقد برای شما: %percent%٪ تخفیف با کد %code%',
  reorderMessage: 'سلام %name% عزیز، دلتنگ حضور شما در حجاب‌سرای چارقد هستیم! مدل‌های جدید فصل را ببینید: https://v2.charghadhejab.com/shop',
};

interface SmsLogItem {
  id: string;
  phone: string;
  type: string;
  provider: string;
  status: 'sent' | 'failed';
  message: string;
  error?: string | null;
  createdAt: string;
}

interface SystemHealth {
  version: string;
  phpVersion: string;
  laravelVersion: string;
  dbOk: boolean;
  dbLatencyMs: number;
  tableCount: number;
  diskFreeMb: number | null;
  diskTotalMb: number | null;
  counts: {
    products: number;
    orders: number;
    users: number;
    reviews: number;
  };
  smsFailedRecent: number;
  timestamp: string;
}

export function AdminGrowthSystemTab({
  settings,
  apiBase,
  token,
  isAdmin,
  onRefresh,
}: {
  settings: Record<string, unknown>;
  apiBase: string;
  token: string;
  isAdmin: boolean;
  onRefresh: () => Promise<void> | void;
}) {
  const [subTab, setSubTab] = useState<SubTab>('loyalty');
  const [loyalty, setLoyalty] = useState<LoyaltyConfig>(() => ({
    ...DEFAULT_LOYALTY,
    ...((settings?.loyalty as Partial<LoyaltyConfig>) || {}),
  }));
  const [savingLoyalty, setSavingLoyalty] = useState(false);

  const [bdayPhone, setBdayPhone] = useState('');
  const [bdayName, setBdayName] = useState('');
  const [sendingBday, setSendingBday] = useState(false);

  const [reorderPhone, setReorderPhone] = useState('');
  const [reorderName, setReorderName] = useState('');
  const [sendingReorder, setSendingReorder] = useState(false);

  const [smsLogs, setSmsLogs] = useState<SmsLogItem[]>([]);
  const [smsStats, setSmsStats] = useState({ total: 0, sent: 0, failed: 0 });
  const [loadingLogs, setLoadingLogs] = useState(false);
  const [retryingId, setRetryingId] = useState<string | null>(null);

  const [health, setHealth] = useState<SystemHealth | null>(null);
  const [loadingHealth, setLoadingHealth] = useState(false);
  const [downloadingBackup, setDownloadingBackup] = useState(false);

  const loyaltyJson = JSON.stringify(settings?.loyalty ?? null);
  useEffect(() => {
    const raw = settings?.loyalty;
    if (raw && typeof raw === 'object') {
      setLoyalty({ ...DEFAULT_LOYALTY, ...(raw as Partial<LoyaltyConfig>) });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loyaltyJson]);

  const fetchSmsLogs = async () => {
    setLoadingLogs(true);
    try {
      const res = await fetch(`${apiBase}/admin/sms-logs`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setSmsLogs(Array.isArray(data.logs) ? data.logs : []);
        setSmsStats(data.stats || { total: 0, sent: 0, failed: 0 });
      }
    } finally {
      setLoadingLogs(false);
    }
  };

  const fetchHealth = async () => {
    if (!isAdmin) return;
    setLoadingHealth(true);
    try {
      const res = await fetch(`${apiBase}/admin/system-health`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setHealth(data as SystemHealth);
      }
    } finally {
      setLoadingHealth(false);
    }
  };

  useEffect(() => {
    if (subTab === 'sms-logs') fetchSmsLogs();
    if (subTab === 'health') fetchHealth();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subTab]);

  const handleSaveLoyalty = async () => {
    setSavingLoyalty(true);
    try {
      const res = await fetch(`${apiBase}/admin/settings`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ key: 'loyalty', value: loyalty }),
      });
      if (!res.ok) {
        toast.error('ذخیره تنظیمات باشگاه مشتریان انجام نشد.');
        return;
      }
      toast.success('تنظیمات کش‌بک و باشگاه مشتریان ذخیره شد.');
      await onRefresh();
    } finally {
      setSavingLoyalty(false);
    }
  };

  const handleSendManual = async (kind: 'birthday' | 'reorder') => {
    const phone = (kind === 'birthday' ? bdayPhone : reorderPhone).trim();
    const name = (kind === 'birthday' ? bdayName : reorderName).trim() || 'مشتری';
    if (!phone) {
      toast.error('شماره موبایل مشتری را وارد کنید.');
      return;
    }
    if (kind === 'birthday') setSendingBday(true);
    else setSendingReorder(true);
    try {
      const endpoint = kind === 'birthday' ? '/admin/loyalty/send-birthday' : '/admin/loyalty/send-reorder';
      const res = await fetch(`${apiBase}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ phone, name, couponCode: loyalty.birthdayCouponCode }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.sent) {
        toast.success(`پیامک ${kind === 'birthday' ? 'تولد' : 'یادآوری خرید'} ارسال شد.`);
      } else {
        toast.error(String(data?.error || data?.message || 'ارسال پیامک ناموفق بود.'));
      }
    } finally {
      if (kind === 'birthday') setSendingBday(false);
      else setSendingReorder(false);
    }
  };

  const handleRetrySms = async (id: string) => {
    setRetryingId(id);
    try {
      const res = await fetch(`${apiBase}/admin/sms-logs/${encodeURIComponent(id)}/retry`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.sent) {
        toast.success('پیامک با موفقیت دوباره ارسال شد.');
      } else {
        toast.error(String(data?.error || data?.message || 'ارسال مجدد ناموفق بود.'));
      }
      await fetchSmsLogs();
    } finally {
      setRetryingId(null);
    }
  };

  const handleDownloadBackup = async () => {
    setDownloadingBackup(true);
    try {
      const res = await fetch(`${apiBase}/admin/system/backup`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        toast.error('دریافت بکاپ دیتابیس ناموفق بود.');
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `charghad-backup-${new Date().toISOString().slice(0, 10)}.sql`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success('فایل بکاپ SQL با موفقیت دانلود شد.');
    } finally {
      setDownloadingBackup(false);
    }
  };

  if (!isAdmin) {
    return (
      <div className="rounded-3xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-800">
        مدیریت باشگاه مشتریان، لاگ پیامک و بکاپ دیتابیس فقط برای مدیر کل (<b>ADMIN</b>) مجاز است.
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Sub-tabs */}
      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-stone-200 bg-white p-2 shadow-2xs">
        <button
          type="button"
          onClick={() => setSubTab('loyalty')}
          className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold transition ${
            subTab === 'loyalty' ? 'bg-[var(--brand-primary)] text-white shadow-sm' : 'text-stone-600 hover:bg-stone-100'
          }`}
        >
          <Gift className="h-4 w-4" />
          <span>باشگاه و کش‌بک</span>
          <span
            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
              loyalty.cashbackEnabled
                ? subTab === 'loyalty'
                  ? 'bg-emerald-400/30 text-white'
                  : 'bg-emerald-50 text-emerald-700'
                : subTab === 'loyalty'
                  ? 'bg-white/20 text-white'
                  : 'bg-stone-100 text-stone-500'
            }`}
          >
            {loyalty.cashbackEnabled ? `${loyalty.cashbackPercent}٪ فعال` : 'غیرفعال'}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('sms-logs')}
          className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold transition ${
            subTab === 'sms-logs' ? 'bg-[var(--brand-primary)] text-white shadow-sm' : 'text-stone-600 hover:bg-stone-100'
          }`}
        >
          <MessageSquareWarning className="h-4 w-4" />
          <span>لاگ و Retry پیامک</span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('health')}
          className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold transition ${
            subTab === 'health' ? 'bg-[var(--brand-primary)] text-white shadow-sm' : 'text-stone-600 hover:bg-stone-100'
          }`}
        >
          <Activity className="h-4 w-4" />
          <span>سلامت سرور و بکاپ SQL</span>
        </button>
      </div>

      {/* LOYALTY & CASHBACK */}
      {subTab === 'loyalty' && (
        <div className="space-y-5">
          <section className="space-y-4 rounded-3xl border border-stone-200 bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-black text-stone-900">کش‌بک خودکار به کیف پول (پس از تحویل سفارش)</h3>
                <p className="mt-0.5 text-xs text-stone-500">
                  هنگام تغییر وضعیت سفارش به «تحویل شده»، درصد مشخصی از مبلغ خرید خودکار به کیف پول مشتری برمی‌گردد + پیامک اطلاع‌رسانی.
                </p>
              </div>
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-stone-200 bg-stone-50 px-3 py-1.5 text-xs font-bold">
                <input
                  type="checkbox"
                  checked={loyalty.cashbackEnabled}
                  onChange={(e) => setLoyalty((p) => ({ ...p, cashbackEnabled: e.target.checked }))}
                  className="h-4 w-4 accent-[var(--brand-primary)]"
                />
                <span>کش‌بک فعال باشد</span>
              </label>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold text-stone-700">درصد بازگشت اعتبار (٪)</label>
                <input
                  type="number"
                  min={0}
                  max={50}
                  step={0.5}
                  value={loyalty.cashbackPercent}
                  onChange={(e) => setLoyalty((p) => ({ ...p, cashbackPercent: Number(e.target.value) || 0 }))}
                  className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs font-bold outline-none focus:border-[var(--brand-primary)] focus:bg-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-stone-700">سقف کش‌بک هر سفارش (تومان)</label>
                <input
                  type="number"
                  min={0}
                  value={loyalty.cashbackMaxToman}
                  onChange={(e) => setLoyalty((p) => ({ ...p, cashbackMaxToman: Number(e.target.value) || 0 }))}
                  className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs font-bold outline-none focus:border-[var(--brand-primary)] focus:bg-white"
                />
              </div>
            </div>

            <div className="grid gap-3 border-t border-stone-100 pt-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold text-stone-700">درصد تخفیف تولد (٪)</label>
                <input
                  type="number"
                  min={1}
                  max={90}
                  value={loyalty.birthdayDiscountPercent}
                  onChange={(e) => setLoyalty((p) => ({ ...p, birthdayDiscountPercent: Number(e.target.value) || 10 }))}
                  className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs font-bold outline-none focus:border-[var(--brand-primary)] focus:bg-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-stone-700">کد تخفیف تولد پیش‌فرض</label>
                <input
                  type="text"
                  dir="ltr"
                  value={loyalty.birthdayCouponCode}
                  onChange={(e) => setLoyalty((p) => ({ ...p, birthdayCouponCode: e.target.value }))}
                  className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 font-mono text-xs outline-none focus:border-[var(--brand-primary)] focus:bg-white"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-bold text-stone-700">متن پیامک تولد (%name%, %percent%, %code%)</label>
                <textarea
                  rows={2}
                  value={loyalty.birthdayMessage}
                  onChange={(e) => setLoyalty((p) => ({ ...p, birthdayMessage: e.target.value }))}
                  className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs leading-6 outline-none focus:border-[var(--brand-primary)] focus:bg-white"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-bold text-stone-700">متن پیامک یادآوری خرید مجدد (%name%)</label>
                <textarea
                  rows={2}
                  value={loyalty.reorderMessage}
                  onChange={(e) => setLoyalty((p) => ({ ...p, reorderMessage: e.target.value }))}
                  className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs leading-6 outline-none focus:border-[var(--brand-primary)] focus:bg-white"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                disabled={savingLoyalty}
                onClick={handleSaveLoyalty}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[var(--brand-primary)] px-5 py-2.5 text-xs font-bold text-white hover:bg-[var(--brand-primary-hover)] disabled:opacity-60"
              >
                <Save className="h-4 w-4" />
                <span>{savingLoyalty ? 'در حال ذخیره...' : 'ذخیره تنظیمات باشگاه مشتریان'}</span>
              </button>
            </div>
          </section>

          <section className="grid gap-4 md:grid-cols-2">
            <div className="space-y-3 rounded-3xl border border-stone-200 bg-white p-5 shadow-sm">
              <h4 className="text-sm font-black text-stone-900">ارسال سریع پیامک تبریک تولد</h4>
              <div className="flex flex-wrap gap-2">
                <input
                  type="text"
                  value={bdayName}
                  onChange={(e) => setBdayName(e.target.value)}
                  placeholder="نام مشتری"
                  className="flex-1 rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs outline-none focus:border-[var(--brand-primary)] focus:bg-white"
                />
                <input
                  type="tel"
                  dir="ltr"
                  value={bdayPhone}
                  onChange={(e) => setBdayPhone(e.target.value)}
                  placeholder="0916..."
                  className="w-36 rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 font-mono text-xs outline-none focus:border-[var(--brand-primary)] focus:bg-white"
                />
                <button
                  type="button"
                  disabled={sendingBday}
                  onClick={() => handleSendManual('birthday')}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-stone-900 px-4 py-2 text-xs font-bold text-white hover:bg-[var(--brand-primary)] disabled:opacity-60"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>{sendingBday ? '...' : 'ارسال'}</span>
                </button>
              </div>
            </div>

            <div className="space-y-3 rounded-3xl border border-stone-200 bg-white p-5 shadow-sm">
              <h4 className="text-sm font-black text-stone-900">ارسال سریع یادآوری خرید مجدد</h4>
              <div className="flex flex-wrap gap-2">
                <input
                  type="text"
                  value={reorderName}
                  onChange={(e) => setReorderName(e.target.value)}
                  placeholder="نام مشتری"
                  className="flex-1 rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs outline-none focus:border-[var(--brand-primary)] focus:bg-white"
                />
                <input
                  type="tel"
                  dir="ltr"
                  value={reorderPhone}
                  onChange={(e) => setReorderPhone(e.target.value)}
                  placeholder="0916..."
                  className="w-36 rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 font-mono text-xs outline-none focus:border-[var(--brand-primary)] focus:bg-white"
                />
                <button
                  type="button"
                  disabled={sendingReorder}
                  onClick={() => handleSendManual('reorder')}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-stone-900 px-4 py-2 text-xs font-bold text-white hover:bg-[var(--brand-primary)] disabled:opacity-60"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>{sendingReorder ? '...' : 'ارسال'}</span>
                </button>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* SMS LOGS & RETRY */}
      {subTab === 'sms-logs' && (
        <section className="space-y-4 rounded-3xl border border-stone-200 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-black text-stone-900">گزارش ارسال پیامک‌ها و تلاش مجدد (Retry)</h3>
              <p className="text-xs text-stone-500">۱۲۰ پیامک اخیر با امکان ارسال مجدد تک‌کلیکی برای موارد ناموفق.</p>
            </div>
            <button
              type="button"
              onClick={fetchSmsLogs}
              disabled={loadingLogs}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs font-bold text-stone-700 hover:bg-stone-100"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loadingLogs ? 'animate-spin' : ''}`} /> بروزرسانی
            </button>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-2xl bg-stone-50 p-3 text-center">
              <p className="text-[11px] font-bold text-stone-500">کل پیامک‌ها</p>
              <p className="mt-1 text-xl font-black text-stone-900">{smsStats.total.toLocaleString('fa-IR')}</p>
            </div>
            <div className="rounded-2xl bg-emerald-50 p-3 text-center">
              <p className="text-[11px] font-bold text-emerald-700">موفق</p>
              <p className="mt-1 text-xl font-black text-emerald-700">{smsStats.sent.toLocaleString('fa-IR')}</p>
            </div>
            <div className="rounded-2xl bg-rose-50 p-3 text-center">
              <p className="text-[11px] font-bold text-rose-700">ناموفق</p>
              <p className="mt-1 text-xl font-black text-rose-700">{smsStats.failed.toLocaleString('fa-IR')}</p>
            </div>
          </div>

          {smsLogs.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-stone-200 p-8 text-center text-xs text-stone-500">
              هنوز هیچ پیامکی در لاگ ثبت نشده است.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-right text-xs">
                <thead>
                  <tr className="border-b border-stone-200 text-[11px] text-stone-500">
                    <th className="py-2 pr-2 font-bold">شماره</th>
                    <th className="py-2 font-bold">رویداد</th>
                    <th className="py-2 font-bold">وضعیت</th>
                    <th className="py-2 font-bold">متن / خطا</th>
                    <th className="py-2 font-bold">زمان</th>
                    <th className="py-2 pl-2 font-bold">اقدام</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {smsLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-stone-50/70">
                      <td className="py-2.5 pr-2 font-mono" dir="ltr">{log.phone}</td>
                      <td className="py-2.5 font-bold text-stone-700">{log.type}</td>
                      <td className="py-2.5">
                        <span
                          className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            log.status === 'sent' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                          }`}
                        >
                          {log.status === 'sent' ? 'موفق' : 'ناموفق'}
                        </span>
                      </td>
                      <td className="max-w-xs py-2.5">
                        <p className="truncate text-stone-700">{log.message}</p>
                        {log.error && <p className="truncate text-[10px] text-rose-600">{log.error}</p>}
                      </td>
                      <td className="py-2.5 text-[11px] text-stone-500">
                        {new Date(log.createdAt).toLocaleString('fa-IR')}
                      </td>
                      <td className="py-2.5 pl-2">
                        {log.status === 'failed' && (
                          <button
                            type="button"
                            disabled={retryingId === log.id}
                            onClick={() => handleRetrySms(log.id)}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-pink-50 px-2.5 py-1 text-[10px] font-bold text-[var(--brand-primary)] hover:bg-[var(--brand-primary)] hover:text-white disabled:opacity-60"
                          >
                            <RotateCw className={`h-3 w-3 ${retryingId === log.id ? 'animate-spin' : ''}`} />
                            <span>تلاش مجدد</span>
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* SYSTEM HEALTH & SQL BACKUP */}
      {subTab === 'health' && (
        <section className="space-y-5 rounded-3xl border border-stone-200 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-stone-900">سلامت سرور و بکاپ امن دیتابیس</h3>
                <p className="text-xs text-stone-500">مانیتورینگ لحظه‌ای API لاراول و دانلود مستقیم فایل SQL (بدون نیاز به SSH).</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={fetchHealth}
                disabled={loadingHealth}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs font-bold text-stone-700 hover:bg-stone-100"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loadingHealth ? 'animate-spin' : ''}`} /> بررسی مجدد
              </button>
              <button
                type="button"
                onClick={handleDownloadBackup}
                disabled={downloadingBackup}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[var(--brand-primary)] px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-[var(--brand-primary-hover)] disabled:opacity-60"
              >
                <Download className="h-4 w-4" />
                <span>{downloadingBackup ? 'در حال تهیه بکاپ...' : 'دانلود بکاپ کامل SQL'}</span>
              </button>
            </div>
          </div>

          {health ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-2xl border border-stone-100 bg-stone-50 p-4">
                <p className="text-[11px] font-bold text-stone-500">نسخه API</p>
                <p className="mt-1 font-mono text-lg font-black text-stone-900" dir="ltr">v{health.version}</p>
              </div>
              <div className="rounded-2xl border border-stone-100 bg-stone-50 p-4">
                <p className="text-[11px] font-bold text-stone-500">وضعیت دیتابیس</p>
                <p className={`mt-1 text-base font-black ${health.dbOk ? 'text-emerald-700' : 'text-rose-700'}`}>
                  {health.dbOk ? `سالم (${health.dbLatencyMs} ms)` : 'خطا!'}
                </p>
              </div>
              <div className="rounded-2xl border border-stone-100 bg-stone-50 p-4">
                <p className="text-[11px] font-bold text-stone-500">نسخه PHP / Laravel</p>
                <p className="mt-1 font-mono text-xs font-black text-stone-900" dir="ltr">
                  {health.phpVersion} / {health.laravelVersion}
                </p>
              </div>
              <div className="rounded-2xl border border-stone-100 bg-stone-50 p-4">
                <p className="text-[11px] font-bold text-stone-500">فضای آزاد دیسک</p>
                <p className="mt-1 font-mono text-sm font-black text-stone-900" dir="ltr">
                  {health.diskFreeMb !== null ? `${Math.round(health.diskFreeMb / 1024 * 10) / 10} GB` : '—'}
                </p>
              </div>
              <div className="rounded-2xl border border-stone-100 bg-white p-4">
                <p className="text-[11px] font-bold text-stone-500">محصولات</p>
                <p className="mt-1 text-lg font-black text-stone-900">{health.counts.products.toLocaleString('fa-IR')}</p>
              </div>
              <div className="rounded-2xl border border-stone-100 bg-white p-4">
                <p className="text-[11px] font-bold text-stone-500">سفارش‌ها</p>
                <p className="mt-1 text-lg font-black text-stone-900">{health.counts.orders.toLocaleString('fa-IR')}</p>
              </div>
              <div className="rounded-2xl border border-stone-100 bg-white p-4">
                <p className="text-[11px] font-bold text-stone-500">کاربران</p>
                <p className="mt-1 text-lg font-black text-stone-900">{health.counts.users.toLocaleString('fa-IR')}</p>
              </div>
              <div className="rounded-2xl border border-stone-100 bg-white p-4">
                <p className="text-[11px] font-bold text-stone-500">جداول دیتابیس</p>
                <p className="mt-1 flex items-center gap-1.5 text-lg font-black text-stone-900">
                  <Database className="h-4 w-4 text-[var(--brand-primary)]" />
                  {health.tableCount.toLocaleString('fa-IR')}
                </p>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-stone-200 p-8 text-center text-xs text-stone-500">
              {loadingHealth ? 'در حال دریافت وضعیت سلامت سرور...' : 'برای دریافت اطلاعات روی «بررسی مجدد» کلیک کنید.'}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
