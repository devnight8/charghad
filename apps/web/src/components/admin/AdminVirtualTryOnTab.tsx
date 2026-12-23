'use client';

import React, { useEffect, useState, type FormEvent } from 'react';
import { Eye, EyeOff, Save, ShieldCheck, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { CustomSelect } from '@/components/admin/CustomSelect';

type TryOnMode = 'overlay' | 'ai';
type TryOnProvider = 'fal' | 'fashn' | 'replicate' | 'mage';

interface VirtualTryOnAdminValue {
  enabled: boolean;
  mode: TryOnMode;
  provider: TryOnProvider;
  apiKey: string;
  mageModel: string;
  magePrompt: string;
  dailyLimit: number;
  requireLogin: boolean;
  buttonLabel: string;
  privacyNote: string;
  allowedCategorySlugs: string[];
}

function buildForm(raw?: Partial<VirtualTryOnAdminValue> | null): VirtualTryOnAdminValue {
  const provider: TryOnProvider =
    raw?.provider === 'fashn' || raw?.provider === 'replicate' || raw?.provider === 'mage'
      ? raw.provider
      : 'fal';
  return {
    enabled: raw?.enabled === true,
    mode: raw?.mode === 'ai' ? 'ai' : 'overlay',
    provider,
    apiKey: raw?.apiKey ?? '',
    mageModel: raw?.mageModel?.trim() || 'flux2-dev',
    magePrompt:
      raw?.magePrompt?.trim() ||
      'Keep the exact person, face, pose, and background from the first image. Dress the person realistically in the exact modest garment (chador/abaya/hijab) from the second image with natural fabric drape, lighting, and folds.',
    dailyLimit: typeof raw?.dailyLimit === 'number' && Number.isFinite(raw.dailyLimit) ? raw.dailyLimit : 5,
    requireLogin: raw?.requireLogin !== false,
    buttonLabel: raw?.buttonLabel?.trim() || 'پرو مجازی',
    privacyNote:
      raw?.privacyNote?.trim() ||
      'تصویر شما کاملاً محفوظ است، روی سرور ذخیره نمی‌شود و بلافاصله بعد از پرو حذف می‌گردد.',
    allowedCategorySlugs: Array.isArray(raw?.allowedCategorySlugs)
      ? raw.allowedCategorySlugs.filter((s): s is string => typeof s === 'string')
      : [],
  };
}

interface AdminVirtualTryOnTabProps {
  settings: Record<string, unknown>;
  categories: Array<{ id: string; name: string; slug: string }>;
  apiBase: string;
  token: string;
  isAdmin: boolean;
  onRefresh: () => Promise<void> | void;
}

export function AdminVirtualTryOnTab({
  settings,
  categories,
  apiBase,
  token,
  isAdmin,
  onRefresh,
}: AdminVirtualTryOnTabProps) {
  const rawJson = JSON.stringify(settings.virtualTryOn ?? null);
  const [form, setForm] = useState<VirtualTryOnAdminValue>(() =>
    buildForm(settings.virtualTryOn as Partial<VirtualTryOnAdminValue> | undefined),
  );
  const [showKey, setShowKey] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const raw = settings.virtualTryOn as Partial<VirtualTryOnAdminValue> | undefined;
    if (raw && typeof raw === 'object') {
      setForm(buildForm(raw));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rawJson]);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!isAdmin) {
      toast.error('فقط مدیر اصلی (ADMIN) مجاز به ویرایش تنظیمات پرو مجازی است.');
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
          key: 'virtualTryOn',
          value: {
            ...form,
            apiKey: form.apiKey.trim(),
            dailyLimit: Math.max(0, Number(form.dailyLimit) || 0),
          },
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        toast.error(typeof data.message === 'string' ? data.message : 'ذخیره تنظیمات انجام نشد.');
        return;
      }
      window.dispatchEvent(new Event('site-config:refresh'));
      toast.success('تنظیمات پرو مجازی ذخیره و بلافاصله فعال شد.');
      await onRefresh();
    } catch {
      toast.error('ارتباط با سرور برقرار نشد.');
    } finally {
      setSaving(false);
    }
  };

  if (!isAdmin) {
    return (
      <div className="rounded-3xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-800">
        مشاهده و ویرایش تنظیمات پرو مجازی (و کلید API هوش مصنوعی) فقط برای مدیر اصلی (<b>ADMIN</b>) مجاز است.
      </div>
    );
  }

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-pink-50 text-[var(--brand-primary)]">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-black text-stone-900">تنظیمات پرو مجازی محصول</h2>
              <p className="text-xs text-stone-500">
                بین حالت **لایه‌ای تعاملی رایگان** و **هوش مصنوعی واقعی (AI)** جابه‌جا شوید.
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-bold text-emerald-700">
            <ShieldCheck className="h-3.5 w-3.5" /> محفوظ برای ADMIN
          </span>
        </div>

        {/* Enable toggle */}
        <label className="mb-5 flex cursor-pointer items-center justify-between rounded-2xl border border-stone-200 bg-stone-50/70 p-4">
          <div>
            <div className="text-sm font-extrabold text-stone-900">فعال‌سازی دکمه پرو مجازی در صفحه محصول</div>
            <p className="mt-0.5 text-[11px] text-stone-500">
              در صورت غیرفعال‌بودن، دکمه پرو مجازی برای مشتریان نمایش داده نمی‌شود.
            </p>
          </div>
          <input
            type="checkbox"
            checked={form.enabled}
            onChange={(e) => setForm((p) => ({ ...p, enabled: e.target.checked }))}
            className="h-5 w-5 accent-[var(--brand-primary)]"
          />
        </label>

        {/* Mode selection */}
        <div className="mb-5">
          <div className="mb-2 text-xs font-extrabold text-stone-800">حالت اجرای پرو مجازی</div>
          <div className="grid gap-3 sm:grid-cols-2">
            {[
              {
                id: 'overlay' as const,
                title: 'حالت ۱: لایه‌ای تعاملی (رایگان)',
                desc: 'روی مرورگر کاربر اجرا می‌شود، بدون نیاز به API و بدون آپلود عکس روی سرور.',
              },
              {
                id: 'ai' as const,
                title: 'حالت ۲: هوش مصنوعی واقعی (AI API)',
                desc: 'لباس را به‌صورت طبیعی روی عکس مشتری می‌پوشاند (نیازمند API Key خارجی).',
              },
            ].map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setForm((p) => ({ ...p, mode: m.id }))}
                className={`cursor-pointer rounded-2xl border p-4 text-right transition ${
                  form.mode === m.id
                    ? 'border-[var(--brand-primary)] bg-pink-50/50 ring-2 ring-[var(--brand-primary)]/15'
                    : 'border-stone-200 bg-white hover:bg-stone-50'
                }`}
              >
                <div className="text-xs font-black text-stone-900">{m.title}</div>
                <p className="mt-1 text-[11px] leading-5 text-stone-500">{m.desc}</p>
              </button>
            ))}
          </div>
        </div>

        {/* AI Settings */}
        {form.mode === 'ai' && (
          <div className="mb-5 grid gap-4 rounded-2xl border border-pink-100 bg-pink-50/40 p-4 md:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-bold text-stone-700">سرویس‌دهنده هوش مصنوعی</label>
              <CustomSelect
                value={form.provider}
                onChange={(val) => setForm((p) => ({ ...p, provider: val as TryOnProvider }))}
                options={[
                  { value: 'fal', label: 'fal.ai (IDM-VTON) — سریع و اقتصادی' },
                  { value: 'fashn', label: 'FASHN AI — تخصصی پوشاک' },
                  { value: 'replicate', label: 'Replicate (IDM-VTON)' },
                  { value: 'mage', label: 'Mage.space API — قابل تنظیم (مدل و پرامپت)' },
                ]}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-bold text-stone-700">کلید API سرویس</label>
              <div className="relative">
                <input
                  type={showKey ? 'text' : 'password'}
                  dir="ltr"
                  placeholder="API Key را وارد کنید"
                  value={form.apiKey}
                  onChange={(e) => setForm((p) => ({ ...p, apiKey: e.target.value }))}
                  className="w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 pl-10 font-mono text-xs outline-none focus:border-[var(--brand-primary)]"
                />
                <button
                  type="button"
                  onClick={() => setShowKey((v) => !v)}
                  className="absolute top-1/2 left-3 -translate-y-1/2 text-stone-400 hover:text-stone-700"
                >
                  {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
            {form.provider === 'mage' && (
              <>
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-stone-700">نام مدل Mage.space</label>
                  <input
                    type="text"
                    dir="ltr"
                    placeholder="flux2-dev"
                    value={form.mageModel}
                    onChange={(e) => setForm((p) => ({ ...p, mageModel: e.target.value }))}
                    className="w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 font-mono text-xs outline-none focus:border-[var(--brand-primary)]"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="mb-1.5 block text-xs font-bold text-stone-700">پرامپت پرو مجازی (انگلیسی برای دقت بهتر)</label>
                  <textarea
                    rows={2}
                    dir="ltr"
                    value={form.magePrompt}
                    onChange={(e) => setForm((p) => ({ ...p, magePrompt: e.target.value }))}
                    className="w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2 font-mono text-xs outline-none focus:border-[var(--brand-primary)]"
                  />
                </div>
              </>
            )}
            <div>
              <label className="mb-1.5 block text-xs font-bold text-stone-700">سقف مجاز روزانه هر کاربر (۰ = نامحدود)</label>
              <input
                type="number"
                min={0}
                value={form.dailyLimit}
                onChange={(e) => setForm((p) => ({ ...p, dailyLimit: Number(e.target.value) }))}
                className="w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-xs font-bold outline-none focus:border-[var(--brand-primary)]"
              />
            </div>
            <label className="flex cursor-pointer items-center gap-2.5 self-end rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-xs font-bold text-stone-700">
              <input
                type="checkbox"
                checked={form.requireLogin}
                onChange={(e) => setForm((p) => ({ ...p, requireLogin: e.target.checked }))}
                className="h-4 w-4 accent-[var(--brand-primary)]"
              />
              فقط کاربران واردشده مجاز به استفاده باشند
            </label>
          </div>
        )}

        {/* Texts */}
        <div className="mb-5 grid gap-4 md:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-bold text-stone-700">متن دکمه در صفحه محصول</label>
            <input
              type="text"
              value={form.buttonLabel}
              onChange={(e) => setForm((p) => ({ ...p, buttonLabel: e.target.value }))}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-xs font-bold outline-none focus:border-[var(--brand-primary)] focus:bg-white"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-bold text-stone-700">پیام حریم خصوصی داخل مودال</label>
            <input
              type="text"
              value={form.privacyNote}
              onChange={(e) => setForm((p) => ({ ...p, privacyNote: e.target.value }))}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-xs outline-none focus:border-[var(--brand-primary)] focus:bg-white"
            />
          </div>
        </div>

        {/* Category Restrictions */}
        <div className="mb-6 rounded-2xl border border-stone-200 bg-stone-50/50 p-4">
          <div className="mb-1 text-xs font-extrabold text-stone-800">دسته‌بندی‌های مجاز (اختیاری)</div>
          <p className="mb-3 text-[11px] text-stone-500">
            اگر هیچ موردی تیک نخورد، پرو مجازی روی <b>همه محصولات</b> فعال است.
          </p>
          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => {
              const checked = form.allowedCategorySlugs.includes(cat.slug);
              return (
                <label
                  key={cat.id}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-bold transition ${
                    checked
                      ? 'border-[var(--brand-primary)] bg-pink-50 text-[var(--brand-primary)]'
                      : 'border-stone-200 bg-white text-stone-600'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        allowedCategorySlugs: e.target.checked
                          ? [...new Set([...p.allowedCategorySlugs, cat.slug])]
                          : p.allowedCategorySlugs.filter((s) => s !== cat.slug),
                      }))
                    }
                    className="h-3.5 w-3.5 accent-[var(--brand-primary)]"
                  />
                  {cat.name}
                </label>
              );
            })}
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-[var(--brand-primary)] px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[var(--brand-primary-hover)] disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            {saving ? 'در حال ذخیره...' : 'ذخیره تنظیمات پرو مجازی'}
          </button>
        </div>
      </div>
    </form>
  );
}
