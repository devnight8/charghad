'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Code2,
  Copy,
  ExternalLink,
  KeyRound,
  RefreshCw,
  Save,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';

interface ApiDocsSettingsState {
  enabled: boolean;
  allowAdminAuth: boolean;
  allowKeyAuth: boolean;
  hasAccessKey: boolean;
  hasEnvKey: boolean;
  accessKeyPreview: string;
  updatedAt: string | null;
  docsUrl: string;
  specUrl: string;
  endpointCount: number;
}

const DEFAULT_STATE: ApiDocsSettingsState = {
  enabled: true,
  allowAdminAuth: true,
  allowKeyAuth: true,
  hasAccessKey: false,
  hasEnvKey: false,
  accessKeyPreview: '',
  updatedAt: null,
  docsUrl: 'https://api-v2.charghadhejab.com/api/docs',
  specUrl: 'https://api-v2.charghadhejab.com/api/docs/openapi.json',
  endpointCount: 0,
};

function formatTehran(iso?: string | null): string {
  if (!iso) return '—';
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return '—';
  return new Intl.DateTimeFormat('fa-IR', {
    timeZone: 'Asia/Tehran',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(dt);
}

export function AdminApiDocsPanel({
  apiBase,
  token,
  isAdmin,
}: {
  apiBase: string;
  token: string;
  isAdmin: boolean;
}) {
  const [data, setData] = useState<ApiDocsSettingsState>(DEFAULT_STATE);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [rotating, setRotating] = useState(false);
  const [revoking, setRevoking] = useState(false);
  const [newRawKey, setNewRawKey] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const fetchSettings = useCallback(async () => {
    if (!isAdmin || !token) return;
    setLoading(true);
    setLoadError(null);
    try {
      const res = await fetch(`${apiBase}/admin/system/api-docs`, {
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setLoadError(
          res.status === 404
            ? 'اندپوینت مستندات API روی سرور هنوز فعال نشده است (پچ v2.9.0 را بررسی کنید).'
            : (json?.message as string) || 'خطا در دریافت تنظیمات مستندات API.',
        );
        return;
      }
      setData({
        enabled: Boolean(json.enabled),
        allowAdminAuth: Boolean(json.allowAdminAuth),
        allowKeyAuth: Boolean(json.allowKeyAuth),
        hasAccessKey: Boolean(json.hasAccessKey),
        hasEnvKey: Boolean(json.hasEnvKey),
        accessKeyPreview: String(json.accessKeyPreview || ''),
        updatedAt: json.updatedAt ? String(json.updatedAt) : null,
        docsUrl: String(json.docsUrl || DEFAULT_STATE.docsUrl),
        specUrl: String(json.specUrl || DEFAULT_STATE.specUrl),
        endpointCount: Number(json.endpointCount || 0),
      });
    } catch {
      setLoadError('ارتباط با سرور برای دریافت تنظیمات مستندات API برقرار نشد.');
    } finally {
      setLoading(false);
    }
  }, [apiBase, token, isAdmin]);

  useEffect(() => {
    void fetchSettings();
  }, [fetchSettings]);

  const handleSave = async () => {
    if (!isAdmin) return;
    if (!data.allowAdminAuth && !data.allowKeyAuth && data.enabled) {
      toast.error('حداقل یکی از روش‌های احراز هویت باید فعال باشد.');
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(`${apiBase}/admin/system/api-docs`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          enabled: data.enabled,
          allowAdminAuth: data.allowAdminAuth,
          allowKeyAuth: data.allowKeyAuth,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error((json?.message as string) || 'ذخیره تنظیمات مستندات API انجام نشد.');
        return;
      }
      setData((prev) => ({
        ...prev,
        enabled: Boolean(json.enabled),
        allowAdminAuth: Boolean(json.allowAdminAuth),
        allowKeyAuth: Boolean(json.allowKeyAuth),
        hasAccessKey: Boolean(json.hasAccessKey),
        hasEnvKey: Boolean(json.hasEnvKey),
        accessKeyPreview: String(json.accessKeyPreview || ''),
        updatedAt: json.updatedAt ? String(json.updatedAt) : prev.updatedAt,
        docsUrl: String(json.docsUrl || prev.docsUrl),
        specUrl: String(json.specUrl || prev.specUrl),
        endpointCount: Number(json.endpointCount || prev.endpointCount),
      }));
      toast.success('تنظیمات امنیتی مستندات API ذخیره شد.');
    } catch {
      toast.error('خطای شبکه هنگام ذخیره تنظیمات.');
    } finally {
      setSaving(false);
    }
  };

  const handleRotateKey = async () => {
    if (!isAdmin) return;
    if (
      data.hasAccessKey &&
      !window.confirm('با تولید کلید جدید، کلید قبلی بلافاصله باطل می‌شود. ادامه می‌دهید؟')
    ) {
      return;
    }
    setRotating(true);
    try {
      const res = await fetch(`${apiBase}/admin/system/api-docs/rotate-key`, {
        method: 'POST',
        headers: { Accept: 'application/json', Authorization: `Bearer ${token}` },
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json?.accessKey) {
        toast.error((json?.message as string) || 'تولید کلید جدید انجام نشد.');
        return;
      }
      setNewRawKey(String(json.accessKey));
      setData((prev) => ({
        ...prev,
        allowKeyAuth: true,
        hasAccessKey: true,
        accessKeyPreview: String(json.accessKeyPreview || prev.accessKeyPreview),
        updatedAt: json.updatedAt ? String(json.updatedAt) : prev.updatedAt,
      }));
      toast.success('کلید دسترسی جدید ساخته شد. همین حالا آن را کپی کنید.');
    } catch {
      toast.error('خطای شبکه در تولید کلید دسترسی.');
    } finally {
      setRotating(false);
    }
  };

  const handleRevokeKey = async () => {
    if (!isAdmin) return;
    if (!window.confirm('آیا از لغو کامل کلید دسترسی ذخیره شده در دیتابیس مطمئن هستید؟')) return;
    setRevoking(true);
    try {
      const res = await fetch(`${apiBase}/admin/system/api-docs/revoke-key`, {
        method: 'POST',
        headers: { Accept: 'application/json', Authorization: `Bearer ${token}` },
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error((json?.message as string) || 'لغو کلید انجام نشد.');
        return;
      }
      setNewRawKey(null);
      setData((prev) => ({
        ...prev,
        hasAccessKey: prev.hasEnvKey,
        accessKeyPreview: prev.hasEnvKey ? 'ENV DOCS_ACCESS_KEY' : '',
        updatedAt: json.updatedAt ? String(json.updatedAt) : prev.updatedAt,
      }));
      toast.success('کلید دسترسی ذخیره شده لغو شد.');
    } catch {
      toast.error('خطای شبکه در لغو کلید.');
    } finally {
      setRevoking(false);
    }
  };

  const copyText = (text: string, label: string) => {
    void navigator.clipboard.writeText(text).then(
      () => toast.success(`${label} کپی شد.`),
      () => toast.error('کپی انجام نشد.'),
    );
  };

  if (!isAdmin) {
    return (
      <div className="rounded-3xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-800">
        مدیریت مستندات Swagger و کلید دسترسی API فقط برای مدیر کل (<b>ADMIN</b>) مجاز است.
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <section className="space-y-4 rounded-3xl border border-stone-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <Code2 className="h-5 w-5 text-[var(--brand-primary)]" />
              <h3 className="text-base font-black text-stone-900">مستندات جامع API (Swagger / OpenAPI 3.1)</h3>
              {data.endpointCount > 0 && (
                <span className="rounded-full bg-pink-50 px-2.5 py-0.5 text-[11px] font-black text-[var(--brand-primary-hover)]">
                  {data.endpointCount.toLocaleString('fa-IR')} اندپوینت
                </span>
              )}
            </div>
            <p className="mt-1 text-xs leading-6 text-stone-500">
              تمام مسیرهای زنده <code>/api/v1/*</code> لاراول را به‌صورت خودکار پوشش می‌دهد و با احراز هویت دوگانه
              (کلید دسترسی اختصاصی و توکن مدیر کل ADMIN) محافظت می‌شود.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void fetchSettings()}
              disabled={loading}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs font-bold text-stone-700 hover:bg-stone-100 disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              تازه‌سازی
            </button>
            <a
              href={data.docsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-[var(--brand-primary)]"
            >
              <span>بازکردن Swagger</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>

        {loadError && (
          <div className="flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-xs font-bold text-amber-900">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{loadError}</span>
          </div>
        )}

        {/* Copyable URLs */}
        <div className="grid gap-3 md:grid-cols-2">
          <div className="flex items-center justify-between gap-2 rounded-2xl border border-stone-200 bg-stone-50 px-3.5 py-3">
            <div className="min-w-0">
              <p className="text-[11px] font-bold text-stone-500">آدرس صفحه Swagger UI</p>
              <p className="truncate font-mono text-xs font-bold text-stone-900" dir="ltr">
                {data.docsUrl}
              </p>
            </div>
            <button
              type="button"
              onClick={() => copyText(data.docsUrl, 'آدرس Swagger')}
              className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-stone-700 hover:bg-stone-100"
            >
              <Copy className="h-3 w-3" /> کپی
            </button>
          </div>
          <div className="flex items-center justify-between gap-2 rounded-2xl border border-stone-200 bg-stone-50 px-3.5 py-3">
            <div className="min-w-0">
              <p className="text-[11px] font-bold text-stone-500">آدرس فایل OpenAPI 3.1 JSON</p>
              <p className="truncate font-mono text-xs font-bold text-stone-900" dir="ltr">
                {data.specUrl}
              </p>
            </div>
            <button
              type="button"
              onClick={() => copyText(data.specUrl, 'آدرس OpenAPI JSON')}
              className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-stone-700 hover:bg-stone-100"
            >
              <Copy className="h-3 w-3" /> کپی
            </button>
          </div>
        </div>

        {/* Auth toggles */}
        <div className="space-y-2.5 border-t border-stone-100 pt-4">
          <div className="flex items-center gap-2 text-xs font-black text-stone-800">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            <span>سیاست دسترسی و احراز هویت</span>
          </div>
          <div className="grid gap-2.5 sm:grid-cols-3">
            <label className="flex cursor-pointer items-start gap-2.5 rounded-2xl border border-stone-200 bg-stone-50/70 p-3.5 text-xs">
              <input
                type="checkbox"
                checked={data.enabled}
                onChange={(e) => setData((p) => ({ ...p, enabled: e.target.checked }))}
                className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--brand-primary)]"
              />
              <div>
                <p className="font-black text-stone-900">فعال بودن مستندات</p>
                <p className="mt-0.5 text-[11px] text-stone-500">در صورت خاموشی، صفحه ۴۰۳ نمایش داده می‌شود.</p>
              </div>
            </label>
            <label className="flex cursor-pointer items-start gap-2.5 rounded-2xl border border-stone-200 bg-stone-50/70 p-3.5 text-xs">
              <input
                type="checkbox"
                checked={data.allowAdminAuth}
                onChange={(e) => setData((p) => ({ ...p, allowAdminAuth: e.target.checked }))}
                className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--brand-primary)]"
              />
              <div>
                <p className="font-black text-stone-900">ورود با توکن ADMIN</p>
                <p className="mt-0.5 text-[11px] text-stone-500">احراز هویت با Sanctum Bearer مدیر کل.</p>
              </div>
            </label>
            <label className="flex cursor-pointer items-start gap-2.5 rounded-2xl border border-stone-200 bg-stone-50/70 p-3.5 text-xs">
              <input
                type="checkbox"
                checked={data.allowKeyAuth}
                onChange={(e) => setData((p) => ({ ...p, allowKeyAuth: e.target.checked }))}
                className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--brand-primary)]"
              />
              <div>
                <p className="font-black text-stone-900">ورود با کلید اختصاصی</p>
                <p className="mt-0.5 text-[11px] text-stone-500">فرم ورود وب یا هدر <code>X-Docs-Key</code>.</p>
              </div>
            </label>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <span className="text-[11px] text-stone-500">
              آخرین بروزرسانی: <b className="text-stone-700">{formatTehran(data.updatedAt)}</b>
            </span>
            <button
              type="button"
              onClick={() => void handleSave()}
              disabled={saving || loading}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[var(--brand-primary)] px-4 py-2 text-xs font-bold text-white hover:bg-[var(--brand-primary-hover)] disabled:opacity-50"
            >
              <Save className="h-3.5 w-3.5" />
              {saving ? 'در حال ذخیره...' : 'ذخیره تنظیمات دسترسی'}
            </button>
          </div>
        </div>
      </section>

      {/* Key rotation card */}
      <section className="space-y-4 rounded-3xl border border-stone-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <KeyRound className="h-5 w-5 text-amber-600" />
            <div>
              <h4 className="text-sm font-black text-stone-900">کلید دسترسی اختصاصی (DOCS_ACCESS_KEY)</h4>
              <p className="text-[11px] text-stone-500">
                کلید به‌صورت هش SHA-256 ذخیره می‌شود و در فایل‌های عمومی یا لاگ‌ها قابل بازیابی نیست.
              </p>
            </div>
          </div>
          {data.hasAccessKey ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-bold text-emerald-700">
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span dir="ltr" className="font-mono">
                {data.accessKeyPreview || 'فعال'}
              </span>
            </span>
          ) : (
            <span className="rounded-full bg-stone-100 px-3 py-1 text-[11px] font-bold text-stone-600">
              کلیدی تعریف نشده
            </span>
          )}
        </div>

        {newRawKey && (
          <div className="space-y-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
            <p className="text-xs font-black text-emerald-900">
              کلید جدید ساخته شد (فقط همین یک‌بار نمایش داده می‌شود!):
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <code
                dir="ltr"
                className="min-w-0 flex-1 break-all rounded-xl border border-emerald-200 bg-white px-3 py-2 font-mono text-xs font-bold text-stone-900"
              >
                {newRawKey}
              </code>
              <button
                type="button"
                onClick={() => copyText(newRawKey, 'کلید دسترسی Swagger')}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-800"
              >
                <Copy className="h-3.5 w-3.5" /> کپی کلید
              </button>
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={rotating}
            onClick={() => void handleRotateKey()}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-stone-900 px-4 py-2 text-xs font-bold text-white hover:bg-[var(--brand-primary)] disabled:opacity-50"
          >
            <KeyRound className="h-3.5 w-3.5" />
            {rotating ? 'در حال تولید...' : data.hasAccessKey ? 'تعویض و تولید کلید جدید' : 'تولید کلید جدید'}
          </button>
          {data.hasAccessKey && data.accessKeyPreview && data.accessKeyPreview !== 'ENV DOCS_ACCESS_KEY' && (
            <button
              type="button"
              disabled={revoking}
              onClick={() => void handleRevokeKey()}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
              {revoking ? 'در حال لغو...' : 'لغو کلید'}
            </button>
          )}
          {data.hasEnvKey && (
            <span className="text-[11px] font-bold text-stone-500">
              یک کلید هم از طریق متغیر محیطی <code>DOCS_ACCESS_KEY</code> روی سرور فعال است.
            </span>
          )}
        </div>

        <div className="rounded-2xl border border-stone-100 bg-stone-50 p-3.5 text-[11px] leading-6 text-stone-600">
          <b>نکته امنیتی و استفاده با Postman / curl:</b> برای دریافت مستقیم فایل JSON می‌توانید هدر{' '}
          <code dir="ltr" className="rounded bg-white px-1.5 py-0.5 font-mono text-stone-800">
            X-Docs-Key: chgd_...
          </code>{' '}
          یا{' '}
          <code dir="ltr" className="rounded bg-white px-1.5 py-0.5 font-mono text-stone-800">
            Authorization: Bearer &lt;ADMIN_TOKEN&gt;
          </code>{' '}
          را ارسال کنید. این صفحه با <code>noindex, nofollow</code> و <code>X-Frame-Options: DENY</code> محافظت شده است.
        </div>
      </section>
    </div>
  );
}
