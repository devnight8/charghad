'use client';

import { useState, type FormEvent } from 'react';
import { Copy, CreditCard, Eye, EyeOff, Save, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { CustomSelect } from '@/components/admin/CustomSelect';

interface SepehrSettingsValue {
  enabled: boolean;
  title: string;
  description: string;
  terminalId: string;
  unit: 'toman' | 'rial';
  host: 'sepehr.shaparak.ir' | 'mabna.shaparak.ir';
}

export function AdminSepehrPayTab({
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
  const initial = (settings.sepehrpay ?? {}) as Partial<SepehrSettingsValue>;
  const [form, setForm] = useState<SepehrSettingsValue>({
    enabled: Boolean(initial.enabled),
    title: initial.title || 'پرداخت آنلاین سپهر پی (بانک صادرات)',
    description: initial.description || 'پرداخت امن با تمامی کارت‌های عضو شبکه شتاب',
    terminalId: initial.terminalId || '',
    unit: initial.unit === 'rial' ? 'rial' : 'toman',
    host: initial.host === 'mabna.shaparak.ir' ? 'mabna.shaparak.ir' : 'sepehr.shaparak.ir',
  });
  const [showTerminal, setShowTerminal] = useState(false);
  const [saving, setSaving] = useState(false);

  const callbackUrl = `${apiBase.replace(/\/$/, '')}/payments/sepehr/callback`;

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!isAdmin) return;
    setSaving(true);
    try {
      const res = await fetch(`${apiBase}/admin/settings`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          key: 'sepehrpay',
          value: {
            ...form,
            title: form.title.trim(),
            description: form.description.trim(),
            terminalId: form.terminalId.trim(),
          },
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(typeof data.message === 'string' ? data.message : 'ذخیره تنظیمات سپهر پی انجام نشد.');
        return;
      }
      toast.success('تنظیمات درگاه سپهر پی ذخیره و فعال شد.');
      await onRefresh();
    } catch {
      toast.error('ارتباط با سرور برای ذخیره تنظیمات برقرار نشد.');
    } finally {
      setSaving(false);
    }
  };

  if (!isAdmin) {
    return (
      <div className="rounded-3xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-800">
        مدیریت تنظیمات درگاه پرداخت سپهر پی فقط برای حساب مدیر اصلی (<b>ADMIN</b>) مجاز است.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-pink-50 text-[#e4097f]">
              <CreditCard className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-black text-stone-900">تنظیمات درگاه پرداخت سپهر پی</h2>
              <p className="text-xs text-stone-500">
                پرداخت الکترونیک سپهر (بانک صادرات / شاپرک) بر اساس افزونه رسمی <code>pas-woocommerce</code>.
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-bold text-emerald-700">
            <ShieldCheck className="h-3.5 w-3.5" />
            محفوظ برای ADMIN
          </span>
        </div>

        <form onSubmit={handleSave} className="space-y-5">
          <label className="flex cursor-pointer items-center justify-between gap-2 rounded-2xl border border-stone-200 bg-stone-50/70 px-4 py-3 text-xs font-bold text-stone-800">
            <span>فعالسازی درگاه پرداخت سپهر پی در تسویه‌حساب</span>
            <input
              type="checkbox"
              checked={form.enabled}
              onChange={(e) => setForm((p) => ({ ...p, enabled: e.target.checked }))}
              className="h-4 w-4 accent-[#e4097f]"
            />
          </label>

          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label htmlFor="sepehr-terminal" className="mb-1.5 block text-xs font-bold text-stone-700">
                شماره ترمینال (TerminalID)
              </label>
              <div className="relative">
                <input
                  id="sepehr-terminal"
                  type={showTerminal ? 'text' : 'password'}
                  dir="ltr"
                  placeholder="کد ترمینال سپهر پی"
                  value={form.terminalId}
                  onChange={(e) => setForm((p) => ({ ...p, terminalId: e.target.value }))}
                  className="w-full rounded-2xl border border-stone-200 bg-stone-50 px-4 py-3 pl-11 font-mono text-xs outline-none focus:border-[#e4097f] focus:bg-white"
                />
                <button
                  type="button"
                  onClick={() => setShowTerminal((v) => !v)}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700"
                >
                  {showTerminal ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-stone-700">سرور درگاه شاپرک</label>
              <CustomSelect
                value={form.host}
                onChange={(val) =>
                  setForm((p) => ({ ...p, host: val as SepehrSettingsValue['host'] }))
                }
                options={[
                  { value: 'sepehr.shaparak.ir', label: 'sepehr.shaparak.ir (نسخه جدید)' },
                  { value: 'mabna.shaparak.ir', label: 'mabna.shaparak.ir (نسخه قدیمی افزونه)' },
                ]}
              />
            </div>

            <div>
              <label htmlFor="sepehr-title" className="mb-1.5 block text-xs font-bold text-stone-700">
                عنوان درگاه در صفحه پرداخت
              </label>
              <input
                id="sepehr-title"
                type="text"
                value={form.title}
                onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                className="w-full rounded-2xl border border-stone-200 bg-stone-50 px-4 py-3 text-xs font-bold outline-none focus:border-[#e4097f] focus:bg-white"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-stone-700">واحد مبلغ سفارش در سایت</label>
              <CustomSelect
                value={form.unit}
                onChange={(val) => setForm((p) => ({ ...p, unit: val === 'rial' ? 'rial' : 'toman' }))}
                options={[
                  { value: 'toman', label: 'تومان (تبدیل خودکار × ۱۰ به ریال برای شاپرک)' },
                  { value: 'rial', label: 'ریال (بدون تبدیل)' },
                ]}
              />
            </div>

            <div className="md:col-span-2">
              <label htmlFor="sepehr-desc" className="mb-1.5 block text-xs font-bold text-stone-700">
                توضیحات کوتاه زیر عنوان درگاه
              </label>
              <textarea
                id="sepehr-desc"
                rows={2}
                value={form.description}
                onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                className="w-full rounded-2xl border border-stone-200 bg-stone-50 px-4 py-3 text-xs outline-none focus:border-[#e4097f] focus:bg-white"
              />
            </div>
          </div>

          <div className="rounded-2xl border border-stone-200 bg-stone-50 p-4 text-xs">
            <div className="mb-1.5 font-bold text-stone-800">آدرس بازگشت (Callback URL):</div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <code className="font-mono text-[11px] text-stone-700" dir="ltr">
                {callbackUrl}
              </code>
              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard.writeText(callbackUrl);
                  toast.success('آدرس بازگشت کپی شد.');
                }}
                className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-[11px] font-bold text-stone-700 hover:border-[#e4097f] hover:text-[#e4097f]"
              >
                <Copy className="h-3.5 w-3.5" />
                کپی
              </button>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-gradient-to-l from-[#e4097f] to-[#c5076d] px-6 py-3 text-sm font-bold text-white shadow-lg shadow-pink-500/20 transition hover:brightness-110 disabled:opacity-60"
            >
              <Save className="h-4 w-4" />
              {saving ? 'در حال ذخیره…' : 'ذخیره تنظیمات سپهر پی'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
