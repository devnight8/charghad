'use client';

import { useState, type FormEvent } from 'react';
import { Eye, EyeOff, MessageSquare, Save, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';

type SmsProvider = 'ippanel' | 'melipayamak' | 'kavenegar' | 'smsir' | 'console';

interface SmsSettingsValue {
  provider: SmsProvider;
  apiKey: string;
  templateOtp: string;
  sender: string;
  patternVar: string;
}

const PROVIDERS: { id: SmsProvider; label: string; hint: string }[] = [
  {
    id: 'ippanel',
    label: 'IPPanel / فراز اس‌ام‌اس (Edge)',
    hint: 'ارسال الگویی از طریق edge.ippanel.com — مناسب کد الگوی حروفی مانند v2cy2lrnbkvqndy',
  },
  {
    id: 'melipayamak',
    label: 'ملی‌پیامک (Melipayamak)',
    hint: 'وب‌سرویس الگوی اشتراکی (shared) — کد الگو (bodyId) باید عددی باشد',
  },
  {
    id: 'kavenegar',
    label: 'کاوه‌نگار (Kavenegar)',
    hint: 'ارسال اعتبارسنجی (verify/lookup) با نام قالب تاییدشده',
  },
  {
    id: 'smsir',
    label: 'SMS.ir',
    hint: 'ارسال اعتبارسنجی نسخه ۱ (v1/send/verify) با شناسه عددی قالب',
  },
  {
    id: 'console',
    label: 'حالت تست (Console / Log)',
    hint: 'پیامک واقعی ارسال نمی‌شود و کد ۶ رقمی فقط در فایل storage/logs/laravel.log ثبت می‌گردد',
  },
];

export function AdminSmsSettingsTab({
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
  const initial = (settings.sms ?? {}) as Partial<SmsSettingsValue>;
  const [form, setForm] = useState<SmsSettingsValue>({
    provider: (initial.provider as SmsProvider) || 'ippanel',
    apiKey: initial.apiKey ?? '',
    templateOtp: initial.templateOtp ?? '',
    sender: initial.sender ?? '+983000505',
    patternVar: initial.patternVar ?? 'code',
  });
  const [showKey, setShowKey] = useState(false);
  const [saving, setSaving] = useState(false);

  const selectedProvider = PROVIDERS.find((p) => p.id === form.provider) ?? PROVIDERS[0];

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!isAdmin) {
      toast.error('فقط مدیر اصلی (ADMIN) مجاز به ویرایش تنظیمات پیامک است.');
      return;
    }

    setSaving(true);
    try {
      const res = await fetch(`${apiBase}/admin/settings`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          key: 'sms',
          value: {
            provider: form.provider,
            apiKey: form.apiKey.trim(),
            templateOtp: form.templateOtp.trim(),
            sender: form.sender.trim(),
            patternVar: form.patternVar.trim() || 'code',
          },
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(typeof data.message === 'string' ? data.message : 'ذخیره تنظیمات پیامک انجام نشد.');
        return;
      }
      toast.success('تنظیمات پنل پیامک ذخیره و بلافاصله فعال شد.');
      await onRefresh();
    } catch {
      toast.error('ارتباط با سرور برای ذخیره تنظیمات پیامک برقرار نشد.');
    } finally {
      setSaving(false);
    }
  };

  if (!isAdmin) {
    return (
      <div className="rounded-3xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-800">
        مشاهده و ویرایش تنظیمات پنل پیامک (API Key) فقط برای حساب مدیر اصلی (<b>ADMIN</b>) مجاز است.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-pink-50 text-[#e4097f]">
              <MessageSquare className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-black text-stone-900">تنظیمات پنل پیامک (OTP)</h2>
              <p className="text-xs text-stone-500">
                تغییرات بلافاصله روی API ورود پیامکی اعمال می‌شوند و اولویت بالاتر از فایل <code>.env</code> دارند.
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-bold text-emerald-700">
            <ShieldCheck className="h-3.5 w-3.5" />
            محفوظ برای ADMIN
          </span>
        </div>

        <form onSubmit={handleSave} className="space-y-5">
          <div>
            <label htmlFor="sms-provider" className="mb-1.5 block text-xs font-bold text-stone-700">
              ارائه‌دهنده پیامک
            </label>
            <select
              id="sms-provider"
              value={form.provider}
              onChange={(e) => setForm((prev) => ({ ...prev, provider: e.target.value as SmsProvider }))}
              className="w-full rounded-2xl border border-stone-200 bg-stone-50 px-4 py-3 text-sm font-bold text-stone-900 outline-none transition focus:border-[#e4097f] focus:bg-white focus:ring-4 focus:ring-pink-500/10"
            >
              {PROVIDERS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
            <p className="mt-1.5 text-[11px] text-stone-500">{selectedProvider.hint}</p>
          </div>

          {form.provider !== 'console' && (
            <div className="grid gap-4 md:grid-cols-2">
              <div className="md:col-span-2">
                <label htmlFor="sms-apikey" className="mb-1.5 block text-xs font-bold text-stone-700">
                  کلید API (API Key)
                </label>
                <div className="relative">
                  <input
                    id="sms-apikey"
                    type={showKey ? 'text' : 'password'}
                    dir="ltr"
                    placeholder="کلید API را یک‌خطی وارد کنید"
                    value={form.apiKey}
                    onChange={(e) => setForm((prev) => ({ ...prev, apiKey: e.target.value }))}
                    className="w-full rounded-2xl border border-stone-200 bg-stone-50 px-4 py-3 pl-11 font-mono text-xs outline-none transition focus:border-[#e4097f] focus:bg-white focus:ring-4 focus:ring-pink-500/10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowKey((v) => !v)}
                    aria-label={showKey ? 'مخفی کردن کلید' : 'نمایش کلید'}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700"
                  >
                    {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="sms-template" className="mb-1.5 block text-xs font-bold text-stone-700">
                  {form.provider === 'melipayamak'
                    ? 'شناسه عددی الگو (bodyId)'
                    : form.provider === 'smsir'
                      ? 'شناسه عددی قالب (Template ID)'
                      : 'کد یا نام الگوی تاییدشده (Pattern Code)'}
                </label>
                <input
                  id="sms-template"
                  type="text"
                  dir="ltr"
                  placeholder={form.provider === 'ippanel' ? 'v2cy2lrnbkvqndy' : form.provider === 'melipayamak' ? '123456' : 'verify'}
                  value={form.templateOtp}
                  onChange={(e) => setForm((prev) => ({ ...prev, templateOtp: e.target.value }))}
                  className="w-full rounded-2xl border border-stone-200 bg-stone-50 px-4 py-3 font-mono text-xs outline-none transition focus:border-[#e4097f] focus:bg-white focus:ring-4 focus:ring-pink-500/10"
                />
              </div>

              {(form.provider === 'ippanel' || form.provider === 'kavenegar') && (
                <div>
                  <label htmlFor="sms-sender" className="mb-1.5 block text-xs font-bold text-stone-700">
                    شماره خط ارسال‌کننده (Sender)
                  </label>
                  <input
                    id="sms-sender"
                    type="text"
                    dir="ltr"
                    placeholder="+983000505"
                    value={form.sender}
                    onChange={(e) => setForm((prev) => ({ ...prev, sender: e.target.value }))}
                    className="w-full rounded-2xl border border-stone-200 bg-stone-50 px-4 py-3 font-mono text-xs outline-none transition focus:border-[#e4097f] focus:bg-white focus:ring-4 focus:ring-pink-500/10"
                  />
                </div>
              )}

              {form.provider === 'ippanel' && (
                <div className="md:col-span-2">
                  <label htmlFor="sms-pattern-var" className="mb-1.5 block text-xs font-bold text-stone-700">
                    نام متغیر کد در الگوی IPPanel (مثلاً code یا verification-code)
                  </label>
                  <input
                    id="sms-pattern-var"
                    type="text"
                    dir="ltr"
                    placeholder="code"
                    value={form.patternVar}
                    onChange={(e) => setForm((prev) => ({ ...prev, patternVar: e.target.value }))}
                    className="w-full rounded-2xl border border-stone-200 bg-stone-50 px-4 py-3 font-mono text-xs outline-none transition focus:border-[#e4097f] focus:bg-white focus:ring-4 focus:ring-pink-500/10"
                  />
                </div>
              )}
            </div>
          )}

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-l from-[#e4097f] to-[#c5076d] px-6 py-3 text-sm font-bold text-white shadow-lg shadow-pink-500/20 transition hover:brightness-110 disabled:opacity-60"
            >
              <Save className="h-4 w-4" />
              {saving ? 'در حال ذخیره…' : 'ذخیره تنظیمات پیامک'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
