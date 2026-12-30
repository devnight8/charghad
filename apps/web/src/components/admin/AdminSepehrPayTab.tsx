'use client';

import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  Building2,
  Copy,
  CreditCard,
  Eye,
  EyeOff,
  Loader2,
  RefreshCw,
  Save,
  ShieldCheck,
} from 'lucide-react';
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

interface CardTransferSettingsValue {
  enabled: boolean;
  number: string;
  holder: string;
  bank: string;
}

export function AdminSepehrPayTab({
  settings,
  settingsStatus = 'ready',
  onRetrySettings,
  apiBase,
  token,
  isAdmin,
  onRefresh,
  onSaved,
}: {
  settings: Record<string, unknown>;
  settingsStatus?: 'loading' | 'ready' | 'error';
  onRetrySettings?: () => void;
  apiBase: string;
  token: string;
  isAdmin: boolean;
  onRefresh: () => Promise<void> | void;
  onSaved?: (key: string, value: Record<string, unknown>) => void;
}) {
  const buildSepehr = (raw: unknown): SepehrSettingsValue => {
    const s = (raw && typeof raw === 'object' ? raw : {}) as Partial<SepehrSettingsValue>;
    return {
      enabled: s.enabled === true,
      title: typeof s.title === 'string' && s.title.trim() ? s.title : 'پرداخت آنلاین سپهر پی (بانک صادرات)',
      description:
        typeof s.description === 'string' && s.description.trim()
          ? s.description
          : 'پرداخت امن با تمامی کارت‌های عضو شبکه شتاب',
      terminalId: typeof s.terminalId === 'string' ? s.terminalId : '',
      unit: s.unit === 'rial' ? 'rial' : 'toman',
      host: s.host === 'mabna.shaparak.ir' ? 'mabna.shaparak.ir' : 'sepehr.shaparak.ir',
    };
  };

  const buildCard = (raw: unknown): CardTransferSettingsValue => {
    const c = (raw && typeof raw === 'object' ? raw : {}) as Partial<CardTransferSettingsValue>;
    return {
      enabled: c.enabled === true,
      number: typeof c.number === 'string' ? c.number : '',
      holder: typeof c.holder === 'string' ? c.holder : '',
      bank: typeof c.bank === 'string' ? c.bank : '',
    };
  };

  const [sepehr, setSepehr] = useState<SepehrSettingsValue>(() => buildSepehr(settings.sepehrpay));
  const [card, setCard] = useState<CardTransferSettingsValue>(() => buildCard(settings.cardTransfer));

  const [showTerminal, setShowTerminal] = useState(false);
  const [savingSepehr, setSavingSepehr] = useState(false);
  const [savingCard, setSavingCard] = useState(false);
  const [togglingGateway, setTogglingGateway] = useState<'sepehr' | 'card' | null>(null);

  const settingsReady = settingsStatus === 'ready';

  // Sync local state whenever async /admin/settings arrives (fixes deep-link reload & toggle persistence!)
  useEffect(() => {
    if (settingsStatus !== 'ready') return;
    setSepehr(buildSepehr(settings.sepehrpay));
  }, [settings.sepehrpay, settingsStatus]);

  useEffect(() => {
    if (settingsStatus !== 'ready') return;
    setCard(buildCard(settings.cardTransfer));
  }, [settings.cardTransfer, settingsStatus]);

  const callbackUrl = `${apiBase.replace(/\/$/, '')}/payments/sepehr/callback`;
  const formattedCardNumber = card.number
    .replace(/\D/g, '')
    .slice(0, 16)
    .replace(/(.{4})/g, '$1 ')
    .trim();

  const saveSetting = async (
    key: string,
    value: Record<string, unknown>,
    successMsg: string,
  ): Promise<Record<string, unknown> | null> => {
    const res = await fetch(`${apiBase}/admin/settings`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ key, value }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      toast.error(typeof data.message === 'string' ? data.message : 'ذخیره تنظیمات انجام نشد.');
      return null;
    }
    const persisted = (data?.value && typeof data.value === 'object' ? data.value : value) as Record<string, unknown>;
    onSaved?.(key, persisted);
    window.dispatchEvent(new Event('site-config:refresh'));
    toast.success(successMsg);
    if (!onSaved) {
      await onRefresh();
    }
    return persisted;
  };

  const handleSaveSepehr = async (e: FormEvent) => {
    e.preventDefault();
    if (!isAdmin || !settingsReady) return;
    setSavingSepehr(true);
    try {
      const payload = {
        ...sepehr,
        title: sepehr.title.trim() || 'پرداخت آنلاین سپهر پی (بانک صادرات)',
        description: sepehr.description.trim(),
        terminalId: sepehr.terminalId.trim(),
      };
      const persisted = await saveSetting('sepehrpay', payload, 'تنظیمات درگاه سپهر پی ذخیره شد.');
      if (persisted) setSepehr(buildSepehr(persisted));
    } catch {
      toast.error('ارتباط با سرور برقرار نشد.');
    } finally {
      setSavingSepehr(false);
    }
  };

  const handleSaveCard = async (e: FormEvent) => {
    e.preventDefault();
    if (!isAdmin || !settingsReady) return;
    const cleanNum = card.number.replace(/\D/g, '');
    if (card.enabled && cleanNum.length !== 16) {
      toast.error('برای فعال‌سازی کارت‌به‌کارت، شماره ۱۶ رقمی کارت را وارد کنید.');
      return;
    }
    setSavingCard(true);
    try {
      const payload = {
        enabled: card.enabled,
        number: cleanNum,
        holder: card.holder.trim(),
        bank: card.bank.trim(),
      };
      const persisted = await saveSetting('cardTransfer', payload, 'تنظیمات کارت‌به‌کارت ذخیره شد.');
      if (persisted) setCard(buildCard(persisted));
    } catch {
      toast.error('ارتباط با سرور برقرار نشد.');
    } finally {
      setSavingCard(false);
    }
  };

  const toggleGateway = async (gateway: 'sepehr' | 'card') => {
    if (!isAdmin || !settingsReady || togglingGateway) return;

    if (gateway === 'sepehr') {
      const prev = sepehr;
      const next: SepehrSettingsValue = { ...sepehr, enabled: !sepehr.enabled };
      setSepehr(next);
      setTogglingGateway('sepehr');
      try {
        const persisted = await saveSetting(
          'sepehrpay',
          {
            ...next,
            title: next.title.trim() || 'پرداخت آنلاین سپهر پی (بانک صادرات)',
            description: next.description.trim(),
            terminalId: next.terminalId.trim(),
          },
          next.enabled ? 'درگاه سپهر پی فعال شد.' : 'درگاه سپهر پی غیرفعال شد.',
        );
        if (persisted) {
          setSepehr(buildSepehr(persisted));
        } else {
          setSepehr(prev);
        }
      } catch {
        setSepehr(prev);
        toast.error('ارتباط با سرور برقرار نشد.');
      } finally {
        setTogglingGateway(null);
      }
    } else {
      const cleanNum = card.number.replace(/\D/g, '');
      if (!card.enabled && cleanNum.length !== 16) {
        toast.error('ابتدا شماره ۱۶ رقمی کارت را در بخش پایین وارد و ذخیره کنید.');
        return;
      }
      const prev = card;
      const next: CardTransferSettingsValue = { ...card, number: cleanNum, enabled: !card.enabled };
      setCard(next);
      setTogglingGateway('card');
      try {
        const persisted = await saveSetting(
          'cardTransfer',
          {
            enabled: next.enabled,
            number: next.number,
            holder: next.holder.trim(),
            bank: next.bank.trim(),
          },
          next.enabled ? 'روش کارت‌به‌کارت فعال شد.' : 'روش کارت‌به‌کارت غیرفعال شد.',
        );
        if (persisted) {
          setCard(buildCard(persisted));
        } else {
          setCard(prev);
        }
      } catch {
        setCard(prev);
        toast.error('ارتباط با سرور برقرار نشد.');
      } finally {
        setTogglingGateway(null);
      }
    }
  };

  if (!isAdmin) {
    return (
      <div className="rounded-3xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-800">
        مدیریت درگاه‌های پرداخت فقط برای حساب مدیر اصلی (<b>ADMIN</b>) مجاز است.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {settingsStatus === 'loading' && (
        <div className="flex items-center gap-2.5 rounded-2xl border border-sky-200 bg-sky-50 px-5 py-3.5 text-xs font-bold text-sky-900">
          <Loader2 className="h-4 w-4 shrink-0 animate-spin text-sky-600" />
          در حال دریافت وضعیت فعلی درگاه‌های پرداخت از سرور...
        </div>
      )}
      {settingsStatus === 'error' && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-5 py-3.5 text-xs font-bold text-rose-900">
          <span className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600" />
            دریافت اطلاعات درگاه‌ها با خطا روبه‌رو شد. برای حفظ اطلاعات قبلی، دوباره تلاش کنید.
          </span>
          {onRetrySettings && (
            <button
              type="button"
              onClick={onRetrySettings}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-rose-700"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              تلاش مجدد
            </button>
          )}
        </div>
      )}

      {/* Unified Gateways Overview */}
      <div className="rounded-3xl border border-stone-200 bg-white p-4 shadow-sm sm:p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-pink-50 text-[var(--brand-primary)]">
              <CreditCard className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-black text-stone-900 sm:text-lg">مدیریت درگاه‌های پرداخت</h2>
              <p className="text-xs text-stone-500">
                همه روش‌های پرداخت آنلاین و کارت‌به‌کارت را یکجا فعال، غیرفعال و پیکربندی کنید.
              </p>
            </div>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-bold text-emerald-700">
            <ShieldCheck className="h-3.5 w-3.5" />
            محفوظ برای ADMIN
          </span>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-stone-50/70 p-4">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-[var(--brand-primary)] shadow-xs">
                <CreditCard className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-black text-stone-900">سپهر پی (بانک صادرات)</div>
                <div className="text-[11px] text-stone-500">درگاه شتابی / شاپرک</div>
              </div>
            </div>
            <button
              type="button"
              disabled={!settingsReady || togglingGateway !== null}
              onClick={() => void toggleGateway('sepehr')}
              className={`inline-flex min-h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold transition disabled:cursor-not-allowed disabled:opacity-60 ${
                sepehr.enabled
                  ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                  : 'bg-stone-200 text-stone-700 hover:bg-stone-300'
              }`}
            >
              {togglingGateway === 'sepehr' && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {sepehr.enabled ? 'فعال ✓' : 'غیرفعال'}
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-stone-50/70 p-4">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-stone-800 shadow-xs">
                <Building2 className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-black text-stone-900">کارت‌به‌کارت بانکی</div>
                <div className="text-[11px] text-stone-500">انتقال مستقیم با آپلود رسید</div>
              </div>
            </div>
            <button
              type="button"
              disabled={!settingsReady || togglingGateway !== null}
              onClick={() => void toggleGateway('card')}
              className={`inline-flex min-h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold transition disabled:cursor-not-allowed disabled:opacity-60 ${
                card.enabled
                  ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                  : 'bg-stone-200 text-stone-700 hover:bg-stone-300'
              }`}
            >
              {togglingGateway === 'card' && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {card.enabled ? 'فعال ✓' : 'غیرفعال'}
            </button>
          </div>
        </div>

        {settingsReady && sepehr.enabled && !sepehr.terminalId.trim() && (
          <div className="mt-3 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-bold text-amber-900">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
            درگاه سپهر پی فعال است، اما تا زمانی که «شماره ترمینال (TerminalID)» زیر را وارد و ذخیره نکنید، در صفحه تسویه‌حساب نمایش داده نمی‌شود.
          </div>
        )}
      </div>

      {/* Section 1: SepehrPay Settings */}
      <form
        onSubmit={handleSaveSepehr}
        className="rounded-3xl border border-stone-200 bg-white p-4 shadow-sm sm:p-6"
      >
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-black text-stone-900">۱. تنظیمات درگاه سپهر پی (شاپرک)</h3>
          <span
            className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-bold ${
              sepehr.enabled ? 'bg-emerald-50 text-emerald-700' : 'bg-stone-100 text-stone-500'
            }`}
          >
            {sepehr.enabled ? 'فعال در تسویه‌حساب' : 'غیرفعال'}
          </span>
        </div>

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
                value={sepehr.terminalId}
                onChange={(e) => setSepehr((p) => ({ ...p, terminalId: e.target.value }))}
                className="w-full rounded-2xl border border-stone-200 bg-stone-50 px-4 py-3 pl-12 font-mono text-base outline-none focus:border-[var(--brand-primary)] focus:bg-white sm:text-xs"
              />
              <button
                type="button"
                aria-label={showTerminal ? 'مخفی کردن ترمینال' : 'نمایش ترمینال'}
                onClick={() => setShowTerminal((v) => !v)}
                className="absolute left-1.5 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full text-stone-400 hover:text-stone-700"
              >
                {showTerminal ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-stone-700">سرور درگاه شاپرک</label>
            <CustomSelect
              value={sepehr.host}
              onChange={(val) =>
                setSepehr((p) => ({ ...p, host: val as SepehrSettingsValue['host'] }))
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
              value={sepehr.title}
              onChange={(e) => setSepehr((p) => ({ ...p, title: e.target.value }))}
              className="w-full rounded-2xl border border-stone-200 bg-stone-50 px-4 py-3 text-xs font-bold outline-none focus:border-[var(--brand-primary)] focus:bg-white"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-stone-700">واحد مبلغ سفارش در سایت</label>
            <CustomSelect
              value={sepehr.unit}
              onChange={(val) => setSepehr((p) => ({ ...p, unit: val === 'rial' ? 'rial' : 'toman' }))}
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
              value={sepehr.description}
              onChange={(e) => setSepehr((p) => ({ ...p, description: e.target.value }))}
              className="w-full rounded-2xl border border-stone-200 bg-stone-50 px-4 py-3 text-xs outline-none focus:border-[var(--brand-primary)] focus:bg-white"
            />
          </div>
        </div>

        <div className="mt-4 rounded-2xl border border-stone-200 bg-stone-50 p-3.5 text-xs sm:p-4">
          <div className="mb-1.5 font-bold text-stone-800">آدرس بازگشت (Callback URL):</div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <code className="min-w-0 max-w-full break-all font-mono text-[11px] text-stone-700" dir="ltr">
              {callbackUrl}
            </code>
            <button
              type="button"
              onClick={() => {
                if (!navigator.clipboard?.writeText) {
                  toast.error('کپی خودکار در این مرورگر در دسترس نیست.');
                  return;
                }
                navigator.clipboard
                  .writeText(callbackUrl)
                  .then(() => toast.success('آدرس بازگشت کپی شد.'))
                  .catch(() => toast.error('کپی آدرس بازگشت انجام نشد؛ لطفاً دستی کپی کنید.'));
              }}
              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-[11px] font-bold text-stone-700 hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)]"
            >
              <Copy className="h-3.5 w-3.5" />
              کپی
            </button>
          </div>
        </div>

        <div className="mt-5 flex justify-end">
          <button
            type="submit"
            disabled={savingSepehr || !settingsReady}
            className="inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-gradient-to-l from-[var(--brand-primary)] to-[var(--brand-primary-hover)] px-6 py-3 text-sm font-bold text-white shadow-lg shadow-pink-500/20 transition hover:brightness-110 disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            {savingSepehr ? 'در حال ذخیره…' : 'ذخیره تنظیمات سپهر پی'}
          </button>
        </div>
      </form>

      {/* Section 2: Card-to-Card Settings */}
      <form
        onSubmit={handleSaveCard}
        className="rounded-3xl border border-stone-200 bg-white p-4 shadow-sm sm:p-6"
      >
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-black text-stone-900">۲. تنظیمات کارت‌به‌کارت بانکی</h3>
          <span
            className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-bold ${
              card.enabled ? 'bg-emerald-50 text-emerald-700' : 'bg-stone-100 text-stone-500'
            }`}
          >
            {card.enabled ? 'فعال در تسویه‌حساب' : 'غیرفعال'}
          </span>
        </div>

        <div className="grid gap-5 lg:grid-cols-2">
          <div className="space-y-4">
            <div>
              <label htmlFor="card-num" className="mb-1.5 block text-xs font-bold text-stone-700">
                شماره ۱۶ رقمی کارت
              </label>
              <input
                id="card-num"
                type="text"
                dir="ltr"
                placeholder="6037997391406775"
                value={card.number}
                onChange={(e) =>
                  setCard((p) => ({ ...p, number: e.target.value.replace(/\D/g, '').slice(0, 16) }))
                }
                className="w-full rounded-2xl border border-stone-200 bg-stone-50 px-4 py-3 text-center font-mono text-sm font-bold tracking-widest outline-none focus:border-[var(--brand-primary)] focus:bg-white"
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="card-holder" className="mb-1.5 block text-xs font-bold text-stone-700">
                  نام صاحب کارت
                </label>
                <input
                  id="card-holder"
                  type="text"
                  value={card.holder}
                  onChange={(e) => setCard((p) => ({ ...p, holder: e.target.value }))}
                  className="w-full rounded-2xl border border-stone-200 bg-stone-50 px-4 py-3 text-xs font-bold outline-none focus:border-[var(--brand-primary)] focus:bg-white"
                />
              </div>
              <div>
                <label htmlFor="card-bank" className="mb-1.5 block text-xs font-bold text-stone-700">
                  نام بانک
                </label>
                <input
                  id="card-bank"
                  type="text"
                  value={card.bank}
                  onChange={(e) => setCard((p) => ({ ...p, bank: e.target.value }))}
                  className="w-full rounded-2xl border border-stone-200 bg-stone-50 px-4 py-3 text-xs font-bold outline-none focus:border-[var(--brand-primary)] focus:bg-white"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-2xl bg-gradient-to-br from-[#1C1917] to-[#2c2522] p-5 text-white shadow-inner">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-stone-300">{card.bank || 'نام بانک'}</span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                  card.enabled ? 'bg-emerald-500/20 text-emerald-300' : 'bg-white/10 text-stone-300'
                }`}
              >
                {card.enabled ? 'فعال در تسویه' : 'غیرفعال'}
              </span>
            </div>
            <div className="my-6 whitespace-nowrap text-center font-mono text-[clamp(0.9rem,4.4vw,1.125rem)] font-black tracking-normal sm:tracking-[0.2em]" dir="ltr">
              {formattedCardNumber || '•••• •••• •••• ••••'}
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-stone-400">کارت‌به‌کارت چارقد</span>
              <span className="font-bold">{card.holder || 'نام صاحب کارت'}</span>
            </div>
          </div>
        </div>

        <div className="mt-5 flex justify-end">
          <button
            type="submit"
            disabled={savingCard || !settingsReady}
            className="inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-gradient-to-l from-[var(--brand-primary)] to-[var(--brand-primary-hover)] px-6 py-3 text-sm font-bold text-white shadow-lg shadow-pink-500/20 transition hover:brightness-110 disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            {savingCard ? 'در حال ذخیره…' : 'ذخیره تنظیمات کارت‌به‌کارت'}
          </button>
        </div>
      </form>
    </div>
  );
}
