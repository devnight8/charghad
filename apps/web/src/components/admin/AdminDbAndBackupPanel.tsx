'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  CloudUpload,
  Copy,
  Database,
  Eye,
  EyeOff,
  Loader2,
  RefreshCw,
  Save,
  Send,
  XCircle,
} from 'lucide-react';
import { toast } from 'sonner';

interface MigrationTableInfo {
  name: string;
  label: string;
  exists: boolean;
  rows: number;
  legacyJsonCount: number;
}

interface MigrationsStatus {
  pendingCount: number;
  pendingFiles: string[];
  bigIntReady: boolean;
  allTablesReady: boolean;
  tables: MigrationTableInfo[];
}

interface BackupSettingsResponse {
  keepLocal: number;
  telegramEnabled: boolean;
  hasTelegramToken: boolean;
  telegramTokenMasked: string;
  telegramChatId: string;
  telegramApiBase: string;
  telegramIncludeStats: boolean;
  s3Enabled: boolean;
  s3Endpoint: string;
  s3Bucket: string;
  s3Key: string;
  hasS3Secret: boolean;
  s3SecretMasked: string;
  s3Region: string;
  s3Prefix: string;
  s3PathStyle: boolean;
  localBackupCount: number;
  localBackupTotalKb: number;
  lastBackupAt: string | null;
  lastBackupFile: string | null;
  lastBackupSizeBytes: number | null;
  lastBackupTargets: string[];
  lastBackupErrors: string[];
  cronCommand: string;
}

const WORKER_SNIPPET = `export default {
  async fetch(request) {
    const url = new URL(request.url);
    const target = 'https://api.telegram.org' + url.pathname + url.search;
    return fetch(target, {
      method: request.method,
      headers: request.headers,
      body: request.method === 'GET' || request.method === 'HEAD' ? undefined : request.body,
    });
  },
};`;

export function AdminDbAndBackupPanel({
  apiBase,
  token,
  isAdmin,
  onAfterChange,
}: {
  apiBase: string;
  token: string;
  isAdmin: boolean;
  onAfterChange?: () => void;
}) {
  const [migStatus, setMigStatus] = useState<MigrationsStatus | null>(null);
  const [loadingMig, setLoadingMig] = useState(false);
  const [runningMig, setRunningMig] = useState(false);
  const [migOutput, setMigOutput] = useState('');

  const [backupMeta, setBackupMeta] = useState<BackupSettingsResponse | null>(null);
  const [backupLoaded, setBackupLoaded] = useState(false);
  const [loadingBackup, setLoadingBackup] = useState(false);
  const [savingBackup, setSavingBackup] = useState(false);
  const [testingTg, setTestingTg] = useState(false);
  const [runningBackup, setRunningBackup] = useState(false);

  const [keepLocal, setKeepLocal] = useState(14);
  const [telegramEnabled, setTelegramEnabled] = useState(false);
  const [telegramBotToken, setTelegramBotToken] = useState('');
  const [showTgToken, setShowTgToken] = useState(false);
  const [telegramChatId, setTelegramChatId] = useState('');
  const [telegramApiBase, setTelegramApiBase] = useState('https://api.telegram.org');
  const [telegramIncludeStats, setTelegramIncludeStats] = useState(true);

  const [showS3, setShowS3] = useState(false);
  const [s3Enabled, setS3Enabled] = useState(false);
  const [s3Endpoint, setS3Endpoint] = useState('');
  const [s3Bucket, setS3Bucket] = useState('');
  const [s3Key, setS3Key] = useState('');
  const [s3Secret, setS3Secret] = useState('');
  const [s3Region, setS3Region] = useState('us-east-1');
  const [s3Prefix, setS3Prefix] = useState('charghad-db');
  const [s3PathStyle, setS3PathStyle] = useState(true);
  const [showWorkerHint, setShowWorkerHint] = useState(false);

  const applyBackupMeta = useCallback((d: BackupSettingsResponse) => {
    setBackupMeta(d);
    setKeepLocal(Number(d.keepLocal) || 14);
    setTelegramEnabled(Boolean(d.telegramEnabled));
    setTelegramChatId(String(d.telegramChatId || ''));
    setTelegramApiBase(String(d.telegramApiBase || 'https://api.telegram.org'));
    setTelegramIncludeStats(d.telegramIncludeStats !== false);
    setS3Enabled(Boolean(d.s3Enabled));
    setS3Endpoint(String(d.s3Endpoint || ''));
    setS3Bucket(String(d.s3Bucket || ''));
    setS3Key(String(d.s3Key || ''));
    setS3Region(String(d.s3Region || 'us-east-1'));
    setS3Prefix(String(d.s3Prefix || 'charghad-db'));
    setS3PathStyle(d.s3PathStyle !== false);
    setBackupLoaded(true);
  }, []);

  const fetchAll = useCallback(async () => {
    if (!isAdmin || !token) return;
    setLoadingMig(true);
    setLoadingBackup(true);
    try {
      const [mRes, bRes] = await Promise.all([
        fetch(`${apiBase}/admin/system/migrations-status`, {
          headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
          cache: 'no-store',
        }),
        fetch(`${apiBase}/admin/system/backup-settings`, {
          headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
          cache: 'no-store',
        }),
      ]);
      if (mRes.ok) {
        const md = (await mRes.json().catch(() => null)) as MigrationsStatus | null;
        if (md && Array.isArray(md.tables)) setMigStatus(md);
      }
      if (bRes.ok) {
        const bd = (await bRes.json().catch(() => null)) as BackupSettingsResponse | null;
        if (bd && typeof bd === 'object') applyBackupMeta(bd);
      }
    } catch {
      toast.error('دریافت وضعیت دیتابیس و تنظیمات بکاپ انجام نشد.');
    } finally {
      setLoadingMig(false);
      setLoadingBackup(false);
    }
  }, [apiBase, token, isAdmin, applyBackupMeta]);

  useEffect(() => {
    void fetchAll();
  }, [fetchAll]);

  const handleRunMigrations = async () => {
    if (!isAdmin || runningMig) return;
    if (
      !window.confirm(
        'ارتقای دیتابیس (تبدیل ستون‌های مبلغ/موجودی به BIGINT، ساخت ۵ جدول مجزا و انتقال داده‌های قبلی) اجرا شود؟ داده‌های قبلی JSON برای اطمینان دست‌نخورده باقی می‌مانند.',
      )
    ) {
      return;
    }
    setRunningMig(true);
    setMigOutput('');
    try {
      const res = await fetch(`${apiBase}/admin/system/run-migrations`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        toast.error(typeof data.message === 'string' ? data.message : 'اجرای ارتقای دیتابیس ناموفق بود.');
        return;
      }
      toast.success(data.message || 'ارتقای دیتابیس با موفقیت انجام شد.');
      if (typeof data.output === 'string') setMigOutput(data.output);
      if (data.status && Array.isArray(data.status.tables)) setMigStatus(data.status as MigrationsStatus);
      onAfterChange?.();
    } catch {
      toast.error('خطا در ارتباط با سرور هنگام ارتقای دیتابیس.');
    } finally {
      setRunningMig(false);
    }
  };

  const handleSaveBackupSettings = async (clearTelegramToken = false, clearS3Secret = false) => {
    if (!isAdmin || !backupLoaded || savingBackup) return;
    setSavingBackup(true);
    try {
      const res = await fetch(`${apiBase}/admin/system/backup-settings`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          keepLocal: Math.min(60, Math.max(1, Number(keepLocal) || 14)),
          telegramEnabled,
          telegramBotToken: telegramBotToken.trim(),
          clearTelegramToken,
          telegramChatId: telegramChatId.trim(),
          telegramApiBase: telegramApiBase.trim() || 'https://api.telegram.org',
          telegramIncludeStats,
          s3Enabled,
          s3Endpoint: s3Endpoint.trim(),
          s3Bucket: s3Bucket.trim(),
          s3Key: s3Key.trim(),
          s3Secret: s3Secret.trim(),
          clearS3Secret,
          s3Region: s3Region.trim() || 'us-east-1',
          s3Prefix: s3Prefix.trim() || 'charghad-db',
          s3PathStyle,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(typeof data.message === 'string' ? data.message : 'ذخیره تنظیمات بکاپ انجام نشد.');
        return;
      }
      applyBackupMeta(data as BackupSettingsResponse);
      setTelegramBotToken('');
      setS3Secret('');
      toast.success('تنظیمات بکاپ خودکار ذخیره شد.');
    } catch {
      toast.error('خطا در ارتباط با سرور هنگام ذخیره تنظیمات بکاپ.');
    } finally {
      setSavingBackup(false);
    }
  };

  const handleTestTelegram = async () => {
    if (!isAdmin || testingTg) return;
    setTestingTg(true);
    try {
      const res = await fetch(`${apiBase}/admin/system/backup-test-telegram`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          telegramBotToken: telegramBotToken.trim(),
          telegramChatId: telegramChatId.trim(),
          telegramApiBase: telegramApiBase.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        toast.success(data.message || 'پیام تست در تلگرام ارسال شد.');
      } else {
        toast.error(typeof data.message === 'string' ? data.message : 'تست اتصال تلگرام ناموفق بود.');
      }
    } catch (err) {
      const detail = err instanceof Error && err.message ? ` (${err.message})` : '';
      toast.error(
        `اتصال به سرور تست تلگرام قطع شد یا زمان آن تمام شد${detail}. اگر api.telegram.org روی هاست ایران فیلتر است، از Cloudflare Worker استفاده کنید.`,
      );
    } finally {
      setTestingTg(false);
    }
  };

  const handleRunBackupNow = async () => {
    if (!isAdmin || runningBackup) return;
    setRunningBackup(true);
    try {
      const res = await fetch(`${apiBase}/admin/system/backup-now`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ noOffsite: false }),
      });
      const data = await res.json().catch(() => ({}));
      if (data?.settings && typeof data.settings === 'object') {
        applyBackupMeta(data.settings as BackupSettingsResponse);
      }
      if (!res.ok && res.status !== 207) {
        toast.error(typeof data.message === 'string' ? data.message : 'تهیه بکاپ ناموفق بود.');
        return;
      }
      const targets = Array.isArray(data.targets) ? data.targets.join(' + ') : 'local';
      if (Array.isArray(data.errors) && data.errors.length > 0) {
        toast.warning(`بکاپ محلی ساخته شد (${data.sizeKb ?? 0} KB)، اما ارسال خارج از هاست خطا داد: ${data.errors[0]}`);
      } else {
        toast.success(`بکاپ (${data.sizeKb ?? 0} KB) با موفقیت ساخته و ارسال شد: ${targets}`);
      }
      onAfterChange?.();
    } catch {
      toast.error('خطا در ارتباط با سرور هنگام تهیه بکاپ.');
    } finally {
      setRunningBackup(false);
    }
  };

  const copyText = (text: string, label: string) => {
    if (!navigator.clipboard?.writeText) {
      toast.error('کپی خودکار در این مرورگر در دسترس نیست.');
      return;
    }
    navigator.clipboard
      .writeText(text)
      .then(() => toast.success(`${label} کپی شد.`))
      .catch(() => toast.error(`کپی ${label} انجام نشد؛ لطفاً دستی کپی کنید.`));
  };

  if (!isAdmin) return null;

  const fullyUpgraded = Boolean(migStatus && migStatus.pendingCount === 0 && migStatus.allTablesReady && migStatus.bigIntReady);

  return (
    <div className="space-y-5 pt-2">
      {/* 1. One-Click DB Migration Card */}
      <div className="rounded-2xl border border-stone-200 bg-stone-50/40 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                fullyUpgraded ? 'bg-emerald-100 text-emerald-700' : 'bg-indigo-100 text-indigo-700'
              }`}
            >
              <Database className="h-5 w-5" />
            </div>
            <div>
              <h4 className="flex flex-wrap items-center gap-2 text-sm font-black text-stone-900">
                <span>ارتقای ساختار دیتابیس (بدون ترمینال / SSH)</span>
                {migStatus && (
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                      fullyUpgraded ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {fullyUpgraded ? 'به‌روز و آماده ✓' : `${migStatus.pendingCount.toLocaleString('fa-IR')} ارتقای آماده اجرا`}
                  </span>
                )}
              </h4>
              <p className="mt-0.5 text-[11px] text-stone-500">
                تبدیل ستون‌های مبلغ/موجودی به BIGINT و انتقال ۵ لیست لاگ/مرجوعی/خبرم‌کن/باشگاه/پیامک از JSON به جداول مجزای سریع.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={loadingMig || runningMig}
              onClick={() => void fetchAll()}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-bold text-stone-700 hover:bg-stone-50 disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loadingMig ? 'animate-spin' : ''}`} />
              <span>بررسی</span>
            </button>
            <button
              type="button"
              disabled={runningMig || loadingMig}
              onClick={() => void handleRunMigrations()}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-50"
            >
              {runningMig ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Database className="h-3.5 w-3.5" />}
              <span>{runningMig ? 'در حال ارتقا…' : fullyUpgraded ? 'اجرای مجدد بررسی و انتقال' : 'ارتقای یک‌کلیکی دیتابیس'}</span>
            </button>
          </div>
        </div>

        {migStatus && (
          <div className="mt-4 space-y-3">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
              <div className="flex items-center justify-between rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-xs">
                <span className="font-bold text-stone-700">سقف مبالغ (BIGINT)</span>
                {migStatus.bigIntReady ? (
                  <span className="inline-flex items-center gap-1 font-bold text-emerald-700">
                    <CheckCircle2 className="h-3.5 w-3.5" /> فعال
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 font-bold text-amber-700">
                    <AlertTriangle className="h-3.5 w-3.5" /> INT قدیمی
                  </span>
                )}
              </div>
              {migStatus.tables.map((t) => (
                <div
                  key={t.name}
                  className="flex items-center justify-between gap-2 rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-xs"
                >
                  <div className="min-w-0">
                    <div className="truncate font-bold text-stone-800">{t.label}</div>
                    <div className="font-mono text-[10px] text-stone-400" dir="ltr">
                      {t.name}
                    </div>
                  </div>
                  {t.exists ? (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                      <CheckCircle2 className="h-3 w-3" /> {t.rows.toLocaleString('fa-IR')} ردیف
                    </span>
                  ) : (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                      <XCircle className="h-3 w-3" /> در انتظار ({t.legacyJsonCount.toLocaleString('fa-IR')})
                    </span>
                  )}
                </div>
              ))}
            </div>
            {migOutput && (
              <pre
                dir="ltr"
                className="max-h-36 overflow-auto rounded-xl bg-[#1C1917] p-3 font-mono text-[11px] leading-5 text-emerald-300"
              >
                {migOutput}
              </pre>
            )}
          </div>
        )}
      </div>

      {/* 2. Telegram & S3 Automated Off-Site Backup Card */}
      <div className="space-y-4 rounded-2xl border border-sky-200/80 bg-sky-50/30 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-100 text-sky-700">
              <CloudUpload className="h-5 w-5" />
            </div>
            <div>
              <h4 className="flex flex-wrap items-center gap-2 text-sm font-black text-stone-900">
                <span>بکاپ خودکار خارج از هاست (تلگرام + S3)</span>
                {backupMeta?.telegramEnabled && backupMeta?.hasTelegramToken && backupMeta?.telegramChatId ? (
                  <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800">
                    تلگرام فعال ✓
                  </span>
                ) : null}
              </h4>
              <p className="mt-0.5 text-[11px] text-stone-500">
                نسخه فشرده دیتابیس (<code dir="ltr" className="font-mono">.sql.gz</code>) مستقیم به ربات تلگرام خصوصی شما یا فضای ابری S3 ارسال می‌شود.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={!backupLoaded || testingTg}
              onClick={() => void handleTestTelegram()}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-sky-200 bg-white px-3 py-2 text-xs font-bold text-sky-800 hover:bg-sky-50 disabled:opacity-50"
            >
              {testingTg ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
              <span>تست تلگرام</span>
            </button>
            <button
              type="button"
              disabled={!backupLoaded || runningBackup}
              onClick={() => void handleRunBackupNow()}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-sky-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:bg-sky-700 disabled:opacity-50"
            >
              {runningBackup ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CloudUpload className="h-3.5 w-3.5" />}
              <span>{runningBackup ? 'در حال بکاپ و ارسال…' : 'بکاپ همین الان و ارسال'}</span>
            </button>
          </div>
        </div>

        {/* Last Backup Summary */}
        {backupMeta && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-[11px] text-stone-600">
            <span>
              بکاپ‌های محلی روی هاست:{' '}
              <b className="text-stone-900">
                {backupMeta.localBackupCount.toLocaleString('fa-IR')} فایل ({backupMeta.localBackupTotalKb.toLocaleString('fa-IR')} KB)
              </b>
            </span>
            {backupMeta.lastBackupTargets.length > 0 && (
              <span>
                آخرین مقصد:{' '}
                <b className="font-mono text-emerald-700" dir="ltr">
                  {backupMeta.lastBackupTargets.join(' + ')}
                </b>
              </span>
            )}
            {backupMeta.lastBackupErrors.length > 0 && (
              <span className="font-bold text-rose-600">آخرین خطا: {backupMeta.lastBackupErrors[0]}</span>
            )}
          </div>
        )}

        {/* Telegram Settings Form */}
        <div className="space-y-3 rounded-xl border border-stone-200 bg-white p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="flex cursor-pointer items-center gap-2 text-xs font-black text-stone-900">
              <input
                type="checkbox"
                checked={telegramEnabled}
                onChange={(e) => setTelegramEnabled(e.target.checked)}
                className="h-4 w-4 accent-sky-600"
              />
              <span>فعال‌سازی ارسال بکاپ به تلگرام</span>
            </label>
            <label className="flex cursor-pointer items-center gap-2 text-[11px] font-bold text-stone-600">
              <input
                type="checkbox"
                checked={telegramIncludeStats}
                onChange={(e) => setTelegramIncludeStats(e.target.checked)}
                className="h-3.5 w-3.5 accent-sky-600"
              />
              <span>درج آمار محصولات/سفارش‌ها در کپشن</span>
            </label>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div>
              <label className="mb-1 flex flex-wrap items-center justify-between gap-1 text-[11px] font-bold text-stone-700">
                <span>توکن ربات تلگرام (Bot Token)</span>
                {backupMeta?.hasTelegramToken && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700">
                    <span>ذخیره‌شده:</span>
                    <span className="font-mono [unicode-bidi:isolate]" dir="ltr">
                      {backupMeta.telegramTokenMasked}
                    </span>
                  </span>
                )}
              </label>
              <div className="relative">
                <input
                  type={showTgToken ? 'text' : 'password'}
                  dir="ltr"
                  value={telegramBotToken}
                  onChange={(e) => setTelegramBotToken(e.target.value)}
                  placeholder={backupMeta?.hasTelegramToken ? 'برای حفظ توکن قبلی خالی بگذارید' : '123456789:AAH...'}
                  className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 pl-12 font-mono text-base outline-none focus:border-sky-500 focus:bg-white sm:text-xs"
                />
                <button
                  type="button"
                  onClick={() => setShowTgToken((v) => !v)}
                  className="absolute top-1/2 left-1 flex h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-stone-400 hover:text-stone-700"
                  aria-label="نمایش توکن"
                >
                  {showTgToken ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {backupMeta?.hasTelegramToken && (
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm('توکن ربات تلگرام پاک شود؟')) {
                      void handleSaveBackupSettings(true, false);
                    }
                  }}
                  className="mt-1 cursor-pointer text-[10px] font-bold text-rose-600 hover:underline"
                >
                  حذف توکن ذخیره‌شده
                </button>
              )}
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-bold text-stone-700">
                شناسه چت یا کانال خصوصی (Chat ID)
              </label>
              <input
                type="text"
                dir="ltr"
                value={telegramChatId}
                onChange={(e) => setTelegramChatId(e.target.value)}
                placeholder="-1001234567890 یا 123456789"
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 font-mono text-xs outline-none focus:border-sky-500 focus:bg-white"
              />
              <p className="mt-1 text-[10px] text-stone-500">
                ابتدا ربات را در کانال/چت خصوصی ادمین کنید (یا یک پیام <code dir="ltr" className="font-mono">/start</code> به ربات بفرستید).
              </p>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-bold text-stone-700">
                آدرس API تلگرام (اختیاری — برای عبور از فیلترینگ هاست ایران)
              </label>
              <input
                type="url"
                dir="ltr"
                value={telegramApiBase}
                onChange={(e) => setTelegramApiBase(e.target.value)}
                placeholder="https://api.telegram.org"
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 font-mono text-xs outline-none focus:border-sky-500 focus:bg-white"
              />
              <button
                type="button"
                onClick={() => setShowWorkerHint((v) => !v)}
                className="mt-1 inline-flex cursor-pointer items-center gap-1 text-[10px] font-bold text-sky-700 hover:underline"
              >
                {showWorkerHint ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                <span>راهنمای Cloudflare Worker رایگان (در صورت فیلتر بودن api.telegram.org)</span>
              </button>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-bold text-stone-700">
                تعداد نگهداری بکاپ‌های محلی روی هاست
              </label>
              <input
                type="number"
                min={1}
                max={60}
                value={keepLocal}
                onChange={(e) => setKeepLocal(Math.min(60, Math.max(1, Number(e.target.value) || 14)))}
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs font-bold outline-none focus:border-sky-500 focus:bg-white"
              />
            </div>
          </div>

          {showWorkerHint && (
            <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-3 text-[11px]">
              <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                <span className="min-w-0 font-bold text-sky-900">کد Cloudflare Worker (رایگان — آدرس Worker را در فیلد بالا قرار دهید):</span>
                <button
                  type="button"
                  onClick={() => copyText(WORKER_SNIPPET, 'کد Worker')}
                  className="inline-flex min-h-8 shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-sky-200 bg-white px-2.5 py-1 text-[10px] font-bold text-sky-800"
                >
                  <Copy className="h-3 w-3" /> کپی کد
                </button>
              </div>
              <pre dir="ltr" className="overflow-auto rounded-lg bg-[#1C1917] p-2.5 font-mono text-[10px] leading-4 text-stone-200">
                {WORKER_SNIPPET}
              </pre>
            </div>
          )}
        </div>

        {/* Optional S3 Accordion */}
        <div className="rounded-xl border border-stone-200 bg-white">
          <button
            type="button"
            onClick={() => setShowS3((v) => !v)}
            className="flex min-h-11 w-full cursor-pointer items-center justify-between gap-2 px-4 py-3 text-right text-xs font-bold text-stone-700 hover:bg-stone-50"
          >
            <span>تنظیمات فضای ابری S3 (اختیاری — لیارا / ابرآروان / R2)</span>
            {showS3 ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>
          {showS3 && (
            <div className="space-y-3 border-t border-stone-100 p-4">
              <div className="flex flex-wrap items-center gap-4">
                <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-stone-800">
                  <input
                    type="checkbox"
                    checked={s3Enabled}
                    onChange={(e) => setS3Enabled(e.target.checked)}
                    className="h-4 w-4 accent-sky-600"
                  />
                  <span>فعال‌سازی آپلود S3</span>
                </label>
                <label className="flex cursor-pointer items-center gap-2 text-[11px] font-bold text-stone-600">
                  <input
                    type="checkbox"
                    checked={s3PathStyle}
                    onChange={(e) => setS3PathStyle(e.target.checked)}
                    className="h-3.5 w-3.5 accent-sky-600"
                  />
                  <span>Path-Style URL (پیشنهادی برای سرویس‌های ایرانی)</span>
                </label>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  type="url"
                  dir="ltr"
                  value={s3Endpoint}
                  onChange={(e) => setS3Endpoint(e.target.value)}
                  placeholder="https://storage.iran.liara.space"
                  className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 font-mono text-xs outline-none focus:border-sky-500 focus:bg-white"
                />
                <input
                  type="text"
                  dir="ltr"
                  value={s3Bucket}
                  onChange={(e) => setS3Bucket(e.target.value)}
                  placeholder="Bucket Name"
                  className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 font-mono text-xs outline-none focus:border-sky-500 focus:bg-white"
                />
                <input
                  type="text"
                  dir="ltr"
                  value={s3Key}
                  onChange={(e) => setS3Key(e.target.value)}
                  placeholder="Access Key"
                  className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 font-mono text-xs outline-none focus:border-sky-500 focus:bg-white"
                />
                <input
                  type="password"
                  dir="ltr"
                  value={s3Secret}
                  onChange={(e) => setS3Secret(e.target.value)}
                  placeholder={backupMeta?.hasS3Secret ? `ذخیره‌شده (${backupMeta.s3SecretMasked})` : 'Secret Key'}
                  className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 font-mono text-xs outline-none focus:border-sky-500 focus:bg-white"
                />
                <input
                  type="text"
                  dir="ltr"
                  value={s3Region}
                  onChange={(e) => setS3Region(e.target.value)}
                  placeholder="us-east-1"
                  className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 font-mono text-xs outline-none focus:border-sky-500 focus:bg-white"
                />
                <input
                  type="text"
                  dir="ltr"
                  value={s3Prefix}
                  onChange={(e) => setS3Prefix(e.target.value)}
                  placeholder="charghad-db"
                  className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 font-mono text-xs outline-none focus:border-sky-500 focus:bg-white"
                />
              </div>
            </div>
          )}
        </div>

        {/* Save Bar & Cron Command */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          {backupMeta?.cronCommand && (
            <div className="flex min-w-0 max-w-full flex-wrap items-center gap-2 rounded-xl border border-stone-200 bg-white px-3 py-2 text-[10px] sm:flex-1 sm:flex-nowrap">
              <span className="shrink-0 font-bold text-stone-600">کران روزانه cPanel:</span>
              <code dir="ltr" className="min-w-0 flex-1 break-all font-mono text-stone-700 sm:truncate">
                {backupMeta.cronCommand}
              </code>
              <button
                type="button"
                onClick={() => copyText(backupMeta.cronCommand, 'دستور کران‌جاب')}
                className="inline-flex min-h-8 shrink-0 cursor-pointer items-center gap-1 rounded-lg bg-stone-100 px-2.5 py-1 text-[10px] font-bold text-stone-800 hover:bg-stone-200"
              >
                <Copy className="h-3 w-3" /> کپی
              </button>
            </div>
          )}

          <button
            type="button"
            disabled={!backupLoaded || loadingBackup || savingBackup}
            onClick={() => void handleSaveBackupSettings(false, false)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[var(--brand-primary)] px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[var(--brand-primary-hover)] disabled:opacity-50"
          >
            {savingBackup ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            <span>{savingBackup ? 'در حال ذخیره…' : 'ذخیره تنظیمات بکاپ'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
