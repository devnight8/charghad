'use client';

import { useEffect, useState } from 'react';
import { Plus, RotateCcw, Save, Sparkles, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { CustomSelect } from '@/components/admin/CustomSelect';
import {
  ChadorModelRow,
  DEFAULT_UX_SETTINGS,
  HomeProductTab,
  resolveUxSettings,
  StorefrontUxSettings,
} from '@/lib/ux-settings';
import { PROVINCE_NAMES } from '@/data/iran-locations';

interface Props {
  settings: Record<string, unknown>;
  apiBase: string;
  token: string;
  isAdmin?: boolean;
  onRefresh: () => void;
}

interface AdminAlertForm {
  enabled: boolean;
  notifyOnNewOrder: boolean;
  notifyOnCardReceipt: boolean;
  notifyOnNewTicket: boolean;
  notifyOnLowStock: boolean;
  smsPhones: string;
  telegramBotToken: string;
  telegramChatId: string;
  baleBotToken: string;
  baleChatId: string;
}

const DEFAULT_ALERTS: AdminAlertForm = {
  enabled: false,
  notifyOnNewOrder: true,
  notifyOnCardReceipt: true,
  notifyOnNewTicket: true,
  notifyOnLowStock: true,
  smsPhones: '',
  telegramBotToken: '',
  telegramChatId: '',
  baleBotToken: '',
  baleChatId: '',
};

interface CustomerEventConfig {
  enabled: boolean;
  template: string;
}

interface CustomerAlertsForm {
  enabled: boolean;
  events: Record<string, CustomerEventConfig>;
}

const CUSTOMER_EVENT_META: Array<{
  key: string;
  label: string;
  vars: string;
  defaultTemplate: string;
}> = [
  {
    key: 'orderCreated',
    label: 'ثبت سفارش جدید',
    vars: '%name%, %order_id%, %amount%',
    defaultTemplate: 'سلام %name% عزیز، سفارش شما با شماره %order_id% به مبلغ %amount% تومان در حجاب‌سرای چارقد ثبت شد.',
  },
  {
    key: 'orderPaid',
    label: 'تأیید پرداخت سفارش',
    vars: '%name%, %order_id%, %amount%',
    defaultTemplate: '%name% عزیز، پرداخت سفارش شماره %order_id% به مبلغ %amount% تومان با موفقیت تأیید شد.',
  },
  {
    key: 'orderShipped',
    label: 'ارسال سفارش و کد رهگیری',
    vars: '%name%, %order_id%, %tracking%',
    defaultTemplate: '%name% عزیز، سفارش %order_id% تحویل پست شد. کد رهگیری پستی: %tracking%',
  },
  {
    key: 'orderDelivered',
    label: 'تحویل سفارش به مشتری',
    vars: '%name%, %order_id%',
    defaultTemplate: '%name% عزیز، سفارش شماره %order_id% تحویل داده شد. سپاس از اعتماد شما به حجاب‌سرای چارقد!',
  },
  {
    key: 'ticketReplied',
    label: 'پاسخ به تیکت پشتیبانی',
    vars: '%name%',
    defaultTemplate: '%name% عزیز، پاسخ تیکت پشتیبانی شما در حجاب‌سرای چارقد ثبت شد. برای مشاهده وارد حساب کاربری شوید.',
  },
  {
    key: 'walletAdjusted',
    label: 'شارژ یا تغییر کیف پول',
    vars: '%name%, %amount%, %wallet%',
    defaultTemplate: '%name% عزیز، موجودی کیف پول شما به مبلغ %amount% تومان تغییر کرد. موجودی فعلی: %wallet% تومان.',
  },
  {
    key: 'welcome',
    label: 'خوش‌آمدگویی ثبت‌نام جدید',
    vars: '%name%',
    defaultTemplate: '%name% عزیز، به خانواده بزرگ حجاب‌سرای چارقد خوش آمدید!',
  },
  {
    key: 'stockAlert',
    label: 'موجودشدن محصول (خبرم‌کن)',
    vars: '%product%, %link%',
    defaultTemplate: 'سلام، %product% در حجاب‌سرای چارقد موجود شد. مشاهده و خرید: %link%',
  },
];

function buildCustomerAlerts(raw?: Partial<CustomerAlertsForm> | null): CustomerAlertsForm {
  const events: Record<string, CustomerEventConfig> = {};
  for (const meta of CUSTOMER_EVENT_META) {
    const saved = raw?.events?.[meta.key];
    events[meta.key] = {
      enabled: saved?.enabled !== false,
      template: typeof saved?.template === 'string' && saved.template.trim() ? saved.template : meta.defaultTemplate,
    };
  }
  return {
    enabled: raw?.enabled === true,
    events,
  };
}

const TOGGLE_ITEMS: Array<{
  key: keyof Pick<
    StorefrontUxSettings,
    | 'showFreeShippingBar'
    | 'showCartCrossSell'
    | 'showSizeAssistant'
    | 'showModelComparison'
    | 'showCompleteTheLook'
    | 'showFabricZoom'
    | 'showStickyBuyBar'
    | 'showDeliveryEstimate'
    | 'showOrderTrackingLink'
  >;
  label: string;
  hint: string;
}> = [
  { key: 'showFreeShippingBar', label: 'نوار پیشرفت ارسال رایگان در سبد خرید', hint: 'نمایش مبلغ باقی‌مانده تا ارسال رایگان داخل کشوی سبد' },
  { key: 'showCartCrossSell', label: 'پیشنهاد تکمیل سبد در سبد خرید', hint: 'نمایش ۲ محصول ارزان‌تر برای رسیدن به ارسال رایگان' },
  { key: 'showSizeAssistant', label: 'سایزیاب سریع با قد در صفحه محصول', hint: 'نمایش دکمه محاسبه سایز از روی قد و پیشنهاد روی سایزها' },
  { key: 'showModelComparison', label: 'مقایسه مدل‌های چادر و عبا', hint: 'دکمه باز کردن جدول مقایسه در صفحه محصول و فروشگاه' },
  { key: 'showCompleteTheLook', label: 'بخش «ست پیشنهادی با این محصول»', hint: 'افزودن چند محصول هماهنگ به سبد خرید با یک کلیک' },
  { key: 'showFabricZoom', label: 'بزرگنمایی بافت پارچه روی تصویر', hint: 'لنز زوم روی تصویر اصلی محصول هنگام حرکت ماوس' },
  { key: 'showStickyBuyBar', label: 'نوار خرید چسبان پایین موبایل', hint: 'نمایش ثابت قیمت و دکمه خرید در پایین صفحه محصول در موبایل' },
  { key: 'showDeliveryEstimate', label: 'نمایش تخمین زمان تحویل', hint: 'نوار زمان تقریبی ارسال در صفحه محصول' },
  { key: 'showOrderTrackingLink', label: 'لینک پیگیری سریع سفارش بدون ورود', hint: 'نمایش لینک صفحه /track-order در صفحه محصول' },
];

export function AdminUxSettingsTab({ settings, apiBase, token, isAdmin = false, onRefresh }: Props) {
  const [form, setForm] = useState<StorefrontUxSettings>(() => resolveUxSettings(settings?.storefrontUx));
  const [alerts, setAlerts] = useState<AdminAlertForm>(() => ({
    ...DEFAULT_ALERTS,
    ...((settings?.adminAlerts as Partial<AdminAlertForm>) || {}),
  }));
  const [savingAlerts, setSavingAlerts] = useState(false);
  const [testingAlerts, setTestingAlerts] = useState(false);
  const [customerAlerts, setCustomerAlerts] = useState<CustomerAlertsForm>(() =>
    buildCustomerAlerts(settings?.customerAlerts as Partial<CustomerAlertsForm> | undefined),
  );
  const [savingCustomerAlerts, setSavingCustomerAlerts] = useState(false);
  const [testingCustomerAlerts, setTestingCustomerAlerts] = useState(false);
  const [testCustomerPhone, setTestCustomerPhone] = useState('');
  const [testCustomerEvent, setTestCustomerEvent] = useState('orderCreated');
  const [newTerm, setNewTerm] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm(resolveUxSettings(settings?.storefrontUx));
    setAlerts({ ...DEFAULT_ALERTS, ...((settings?.adminAlerts as Partial<AdminAlertForm>) || {}) });
    if (settings?.customerAlerts && typeof settings.customerAlerts === 'object') {
      setCustomerAlerts(buildCustomerAlerts(settings.customerAlerts as Partial<CustomerAlertsForm>));
    }
  }, [settings?.storefrontUx, settings?.adminAlerts, settings?.customerAlerts]);

  const handleSaveCustomerAlerts = async () => {
    setSavingCustomerAlerts(true);
    try {
      const res = await fetch(`${apiBase}/admin/settings`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ key: 'customerAlerts', value: customerAlerts }),
      });
      if (res.ok) {
        toast.success('تنظیمات پیامک‌های مشتری ذخیره شد.');
        onRefresh();
      } else {
        toast.error('ذخیره تنظیمات پیامک مشتری انجام نشد.');
      }
    } finally {
      setSavingCustomerAlerts(false);
    }
  };

  const handleTestCustomerAlert = async () => {
    const phone = testCustomerPhone.trim();
    if (!phone) {
      toast.error('شماره موبایل تست را وارد کنید.');
      return;
    }
    setTestingCustomerAlerts(true);
    try {
      const res = await fetch(`${apiBase}/admin/customer-alerts/test`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          phone,
          eventKey: testCustomerEvent,
          message: customerAlerts.events[testCustomerEvent]?.template || '',
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.sent) {
        toast.success(`پیامک تست مشتری به ${phone} ارسال شد.`);
      } else {
        const rawErr = String(data?.error || data?.message || 'ارسال پیامک تست ناموفق بود.');
        let msg = rawErr;
        try {
          const obj = JSON.parse(rawErr);
          msg = String(obj?.meta?.message || obj?.message || rawErr);
        } catch {
          // Keep raw string
        }
        toast.error(msg);
      }
    } finally {
      setTestingCustomerAlerts(false);
    }
  };

  const handleSaveAlerts = async () => {
    setSavingAlerts(true);
    try {
      const res = await fetch(`${apiBase}/admin/settings`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ key: 'adminAlerts', value: alerts }),
      });
      if (!res.ok) {
        toast.error('ذخیره تنظیمات هشدارهای مدیر انجام نشد.');
        return;
      }
      toast.success('تنظیمات اطلاع‌رسانی فوری مدیر ذخیره شد.');
      onRefresh();
    } catch {
      toast.error('خطا در ارتباط با سرور.');
    } finally {
      setSavingAlerts(false);
    }
  };

  const handleTestAlerts = async () => {
    setTestingAlerts(true);
    try {
      const res = await fetch(`${apiBase}/admin/alerts/test`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.message || 'ارسال پیام تست ناموفق بود.');
        return;
      }
      if (Array.isArray(data.sent) && data.sent.length > 0) {
        toast.success(`پیام تست ارسال شد: ${data.sent.join('، ')}`);
      } else {
        toast.warning('هیچ کانال فعالی تنظیم نشده یا ارسال ناموفق بود. ابتدا توکن/شماره را ذخیره کنید.');
      }
    } catch {
      toast.error('خطا در ارسال پیام تست.');
    } finally {
      setTestingAlerts(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch(`${apiBase}/admin/settings`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ key: 'storefrontUx', value: form }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.message || 'ذخیره تنظیمات انجام نشد.');
        return;
      }
      toast.success('تنظیمات تجربه کاربری با موفقیت ذخیره شد.');
      window.dispatchEvent(new Event('site-config:refresh'));
      onRefresh();
    } catch {
      toast.error('خطا در ارتباط با سرور.');
    } finally {
      setSaving(false);
    }
  };

  const addSearchTerm = () => {
    const clean = newTerm.trim();
    if (!clean) return;
    if (form.popularSearchTerms.includes(clean)) {
      setNewTerm('');
      return;
    }
    setForm((prev) => ({ ...prev, popularSearchTerms: [...prev.popularSearchTerms, clean] }));
    setNewTerm('');
  };

  const updateModel = (index: number, field: keyof ChadorModelRow, value: string) => {
    setForm((prev) => ({
      ...prev,
      chadorModels: prev.chadorModels.map((row, idx) => (idx === index ? { ...row, [field]: value } : row)),
    }));
  };

  const addModel = () => {
    setForm((prev) => ({
      ...prev,
      chadorModels: [
        ...prev.chadorModels,
        { name: '', sleeve: '', coverage: '', occasion: '', fabric: '', drape: '' },
      ],
    }));
  };

  const removeModel = (index: number) => {
    setForm((prev) => ({
      ...prev,
      chadorModels: prev.chadorModels.filter((_, idx) => idx !== index),
    }));
  };

  const updateHomeTab = (index: number, field: keyof HomeProductTab, value: string | boolean) => {
    setForm((prev) => ({
      ...prev,
      homeProductTabs: prev.homeProductTabs.map((tab, idx) => (idx === index ? { ...tab, [field]: value } : tab)),
    }));
  };

  const addHomeTab = () => {
    setForm((prev) => ({
      ...prev,
      homeProductTabs: [
        ...prev.homeProductTabs,
        { id: `tab-${Date.now()}`, label: 'تب جدید', categorySlug: '', enabled: true },
      ],
    }));
  };

  const removeHomeTab = (index: number) => {
    setForm((prev) => ({
      ...prev,
      homeProductTabs: prev.homeProductTabs.filter((_, idx) => idx !== index),
    }));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-white p-5">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand/10 text-brand">
            <Sparkles className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-base font-black text-stone-900">تنظیمات تجربه کاربری (UX) فروشگاه</h2>
            <p className="text-xs text-stone-500">
              کنترل قابلیت‌های هوشمند صفحه محصول، سبد خرید، جستجو، مقایسه مدل‌ها و پیامک کارت‌به‌کارت
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setForm(DEFAULT_UX_SETTINGS)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-stone-200 px-3.5 py-2 text-xs font-bold text-stone-600 hover:bg-stone-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>بازنشانی پیش‌فرض</span>
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-brand px-5 py-2 text-xs font-bold text-white shadow-sm hover:bg-brand-hover disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            <span>{saving ? 'در حال ذخیره...' : 'ذخیره تنظیمات UX'}</span>
          </button>
        </div>
      </div>

      {/* Loading Style Selector */}
      <section className="rounded-2xl border border-stone-200 bg-white p-5">
        <div className="mb-4">
          <h3 className="text-sm font-black text-stone-900">۰. استایل لودینگ هنگام جابه‌جایی بین صفحات</h3>
          <p className="mt-0.5 text-xs text-stone-500">
            یکی از ۳ مدل نمایش لودینگ را انتخاب و ذخیره کنید تا بلافاصله برای همه‌ی کاربران اعمال شود.
          </p>
        </div>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {([
            {
              id: 'bar' as const,
              title: 'نوار پیشرفت بالا',
              desc: 'ساده و سریع؛ فقط نوار باریک صورتی بالای صفحه بدون هیچ المانی وسط صفحه.',
            },
            {
              id: 'brand' as const,
              title: 'لوگوی درخشان چارقد',
              desc: 'نمایش تایپوگرافی «حجاب‌سرای چارقد» با درخشش نرم و متن کوتاه در حال بارگذاری.',
            },
            {
              id: 'skeleton' as const,
              title: 'اسکلتون ساختار صفحه',
              desc: 'نمایش قالب محو بنر و ۴ کارت محصول تا کاربر حس باز شدن فوری صفحه را داشته باشد.',
            },
          ]).map((opt) => {
            const active = form.loadingStyle === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setForm((prev) => ({ ...prev, loadingStyle: opt.id }))}
                className={`flex cursor-pointer flex-col gap-3 rounded-2xl border p-4 text-right transition ${
                  active
                    ? 'border-[var(--brand-primary)] bg-pink-50/40 ring-2 ring-pink-500/15'
                    : 'border-stone-200 bg-stone-50/50 hover:border-stone-300 hover:bg-white'
                }`}
              >
                <div className="relative flex h-20 w-full flex-col items-center justify-center overflow-hidden rounded-xl border border-stone-200/80 bg-white p-2.5">
                  <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-l from-[var(--brand-primary)] via-[#f472b6] to-pink-200" />
                  {opt.id === 'bar' && (
                    <span className="text-[11px] font-bold text-stone-400">فضای کاملاً تمیز بدون نقطه</span>
                  )}
                  {opt.id === 'brand' && (
                    <div className="space-y-1 text-center">
                      <div className="text-xs font-black text-[var(--brand-primary)]">حجاب‌سرای چارقد</div>
                      <div className="mx-auto h-1 w-12 rounded-full bg-pink-200" />
                    </div>
                  )}
                  {opt.id === 'skeleton' && (
                    <div className="w-full space-y-1.5">
                      <div className="h-5 w-full rounded-md bg-stone-200/80" />
                      <div className="grid grid-cols-4 gap-1">
                        <div className="h-7 rounded-md bg-stone-200/70" />
                        <div className="h-7 rounded-md bg-stone-200/70" />
                        <div className="h-7 rounded-md bg-stone-200/70" />
                        <div className="h-7 rounded-md bg-stone-200/70" />
                      </div>
                    </div>
                  )}
                </div>
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-black text-stone-900">{opt.title}</span>
                    {active && (
                      <span className="rounded-full bg-[var(--brand-primary)] px-2 py-0.5 text-[10px] font-bold text-white">
                        فعال
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-[11px] leading-5 text-stone-500">{opt.desc}</p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 1. Feature Toggles */}
      <section className="rounded-2xl border border-stone-200 bg-white p-5">
        <h3 className="mb-4 text-sm font-black text-stone-900">۱. فعال / غیرفعال‌سازی قابلیت‌های فروشگاه</h3>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {TOGGLE_ITEMS.map((item) => (
            <label
              key={item.key}
              className="flex cursor-pointer items-start justify-between gap-3 rounded-xl border border-stone-200 bg-stone-50/70 p-3.5 transition hover:border-brand/40"
            >
              <div>
                <div className="text-xs font-extrabold text-stone-900">{item.label}</div>
                <div className="mt-0.5 text-[11px] text-stone-500">{item.hint}</div>
              </div>
              <input
                type="checkbox"
                checked={form[item.key]}
                onChange={(e) => setForm((prev) => ({ ...prev, [item.key]: e.target.checked }))}
                className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer accent-brand"
              />
            </label>
          ))}
        </div>
      </section>

      {/* 2. Copy & Popular Search Terms */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="space-y-4 rounded-2xl border border-stone-200 bg-white p-5">
          <h3 className="text-sm font-black text-stone-900">۲. جستجوهای پرتکرار در هدر</h3>
          <div className="flex gap-2">
            <input
              type="text"
              value={newTerm}
              onChange={(e) => setNewTerm(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addSearchTerm();
                }
              }}
              placeholder="مثلاً: چادر بحرینی"
              className="flex-1 rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs focus:border-brand focus:bg-white focus:outline-none"
            />
            <button
              type="button"
              onClick={addSearchTerm}
              className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-stone-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-brand"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>افزودن</span>
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {form.popularSearchTerms.map((term) => (
              <span
                key={term}
                className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-stone-50 px-3 py-1 text-xs font-bold text-stone-800"
              >
                {term}
                <button
                  type="button"
                  onClick={() =>
                    setForm((prev) => ({
                      ...prev,
                      popularSearchTerms: prev.popularSearchTerms.filter((t) => t !== term),
                    }))
                  }
                  className="cursor-pointer text-stone-400 hover:text-red-600"
                  aria-label={`حذف ${term}`}
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        </div>

        <div className="space-y-4 rounded-2xl border border-stone-200 bg-white p-5">
          <h3 className="text-sm font-black text-stone-900">۳. متون صفحه محصول</h3>
          <div>
            <label className="mb-1 block text-xs font-bold text-stone-700">متن نوار تخمین زمان ارسال</label>
            <input
              type="text"
              value={form.deliveryEstimateText}
              onChange={(e) => setForm((prev) => ({ ...prev, deliveryEstimateText: e.target.value }))}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs focus:border-brand focus:bg-white focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-stone-700">عنوان بخش ست پیشنهادی</label>
            <input
              type="text"
              value={form.completeTheLookTitle}
              onChange={(e) => setForm((prev) => ({ ...prev, completeTheLookTitle: e.target.value }))}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs focus:border-brand focus:bg-white focus:outline-none"
            />
          </div>
        </div>
      </section>

      {/* 3. Home Product Tabs */}
      <section className="space-y-4 rounded-2xl border border-stone-200 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-black text-stone-900">تب‌های محصولات جدید صفحه اصلی</h3>
            <p className="text-[11px] text-stone-500">برچسب تب و slug دسته‌بندی را تنظیم کنید؛ slug خالی یعنی همه محصولات جدید.</p>
          </div>
          <button
            type="button"
            onClick={addHomeTab}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-stone-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-brand"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>افزودن تب</span>
          </button>
        </div>

        <div className="space-y-2">
          {form.homeProductTabs.map((tab, index) => (
            <div key={tab.id} className="grid grid-cols-1 gap-2 rounded-xl border border-stone-200 bg-stone-50/60 p-3 sm:grid-cols-[1fr_1.2fr_auto_auto] sm:items-center">
              <input
                type="text"
                value={tab.label}
                onChange={(e) => updateHomeTab(index, 'label', e.target.value)}
                placeholder="عنوان تب"
                className="rounded-lg border border-stone-200 bg-white px-2.5 py-2 text-xs font-bold"
              />
              <input
                type="text"
                dir="ltr"
                value={tab.categorySlug}
                onChange={(e) => updateHomeTab(index, 'categorySlug', e.target.value.trim().toLowerCase())}
                placeholder="category-slug مثل chador"
                className="rounded-lg border border-stone-200 bg-white px-2.5 py-2 text-xs font-mono"
              />
              <label className="flex items-center gap-2 px-1 text-xs font-bold text-stone-700">
                <input
                  type="checkbox"
                  checked={tab.enabled}
                  onChange={(e) => updateHomeTab(index, 'enabled', e.target.checked)}
                  className="h-4 w-4 accent-brand"
                />
                فعال
              </label>
              <button
                type="button"
                onClick={() => removeHomeTab(index)}
                aria-label="حذف تب"
                className="justify-self-start rounded-lg p-2 text-stone-400 hover:bg-red-50 hover:text-red-600 sm:justify-self-end"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>

        <div>
          <label className="mb-1 block text-xs font-bold text-stone-700">پیام وقتی دسته‌بندی محصولی ندارد</label>
          <input
            type="text"
            value={form.homeProductsEmptyText}
            onChange={(e) => setForm((prev) => ({ ...prev, homeProductsEmptyText: e.target.value }))}
            className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs focus:border-brand focus:bg-white focus:outline-none"
          />
        </div>
      </section>

      {/* 4. Chador Models Comparison Table Editor */}
      <section className="rounded-2xl border border-stone-200 bg-white p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-black text-stone-900">۴. جدول مقایسه مدل‌های چادر و عبا</h3>
            <p className="text-[11px] text-stone-500">این ردیف‌ها در پنجره «مقایسه مدل‌ها» در صفحه محصول و فروشگاه نمایش داده می‌شوند</p>
          </div>
          <button
            type="button"
            onClick={addModel}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-stone-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-brand"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>افزودن مدل جدید</span>
          </button>
        </div>

        <div className="space-y-3">
          {form.chadorModels.map((row, idx) => (
            <div key={idx} className="grid grid-cols-1 gap-2 rounded-xl border border-stone-200 bg-stone-50/60 p-3 sm:grid-cols-2 lg:grid-cols-6">
              <input
                type="text"
                placeholder="نام مدل (مثلاً عربی اصیل)"
                value={row.name}
                onChange={(e) => updateModel(idx, 'name', e.target.value)}
                className="rounded-lg border border-stone-200 bg-white px-2.5 py-2 text-xs font-bold"
              />
              <input
                type="text"
                placeholder="نوع آستین"
                value={row.sleeve}
                onChange={(e) => updateModel(idx, 'sleeve', e.target.value)}
                className="rounded-lg border border-stone-200 bg-white px-2.5 py-2 text-xs"
              />
              <input
                type="text"
                placeholder="میزان پوشش"
                value={row.coverage}
                onChange={(e) => updateModel(idx, 'coverage', e.target.value)}
                className="rounded-lg border border-stone-200 bg-white px-2.5 py-2 text-xs"
              />
              <input
                type="text"
                placeholder="مناسبت (مجلسی/روزمره)"
                value={row.occasion}
                onChange={(e) => updateModel(idx, 'occasion', e.target.value)}
                className="rounded-lg border border-stone-200 bg-white px-2.5 py-2 text-xs"
              />
              <input
                type="text"
                placeholder="پارچه پیشنهادی"
                value={row.fabric}
                onChange={(e) => updateModel(idx, 'fabric', e.target.value)}
                className="rounded-lg border border-stone-200 bg-white px-2.5 py-2 text-xs"
              />
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  placeholder="ریزش و ایستایی"
                  value={row.drape}
                  onChange={(e) => updateModel(idx, 'drape', e.target.value)}
                  className="w-full rounded-lg border border-stone-200 bg-white px-2.5 py-2 text-xs"
                />
                <button
                  type="button"
                  onClick={() => removeModel(idx)}
                  aria-label="حذف مدل"
                  className="shrink-0 cursor-pointer rounded-lg p-2 text-stone-400 hover:bg-red-50 hover:text-red-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 4. Card-to-Card SMS Templates */}
      <section className="space-y-4 rounded-2xl border border-stone-200 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-black text-stone-900">۵. پیامک خودکار تأیید / رد رسید کارت‌به‌کارت</h3>
            <p className="text-[11px] text-stone-500">
              از <code dir="ltr" className="rounded bg-stone-100 px-1 py-0.5 text-brand">{'{orderNumber}'}</code> برای درج خودکار شماره سفارش استفاده کنید
            </p>
          </div>
          <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-stone-800">
            <input
              type="checkbox"
              checked={form.cardSmsEnabled}
              onChange={(e) => setForm((prev) => ({ ...prev, cardSmsEnabled: e.target.checked }))}
              className="h-4 w-4 accent-brand"
            />
            <span>ارسال خودکار پیامک فعال باشد</span>
          </label>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-bold text-emerald-700">متن پیامک هنگام تأیید واریز</label>
            <textarea
              rows={3}
              value={form.cardApproveSmsText}
              onChange={(e) => setForm((prev) => ({ ...prev, cardApproveSmsText: e.target.value }))}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 p-3 text-xs leading-6 focus:border-brand focus:bg-white focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-red-700">متن پیامک هنگام رد و درخواست اصلاح رسید</label>
            <textarea
              rows={3}
              value={form.cardRejectSmsText}
              onChange={(e) => setForm((prev) => ({ ...prev, cardRejectSmsText: e.target.value }))}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 p-3 text-xs leading-6 focus:border-brand focus:bg-white focus:outline-none"
            />
          </div>
        </div>
      </section>

      {/* 5.5 Print Sender, Address Validation, Magazine Shoppable Cards & SEO Targets */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="space-y-3 rounded-2xl border border-stone-200 bg-white p-5">
          <h3 className="text-sm font-black text-stone-900">تنظیمات چاپ برچسب پستی و فاکتور گروهی</h3>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-stone-700">نام فرستنده روی برچسب</label>
              <input
                type="text"
                value={form.senderName}
                onChange={(e) => setForm((prev) => ({ ...prev, senderName: e.target.value }))}
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-stone-700">تلفن فرستنده</label>
              <input
                type="text"
                dir="ltr"
                value={form.senderPhone}
                onChange={(e) => setForm((prev) => ({ ...prev, senderPhone: e.target.value }))}
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 font-mono text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-stone-700">کد پستی فرستنده</label>
              <input
                type="text"
                dir="ltr"
                value={form.senderPostalCode}
                onChange={(e) => setForm((prev) => ({ ...prev, senderPostalCode: e.target.value.replace(/\D/g, '').slice(0, 10) }))}
                placeholder="۱۰ رقمی"
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 font-mono text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-stone-700">استان پیش‌فرض فرم آدرس</label>
              <CustomSelect
                value={form.defaultProvince}
                onChange={(val) => setForm((prev) => ({ ...prev, defaultProvince: val }))}
                searchable
                buttonClassName="rounded-xl py-2 text-xs"
                options={[
                  { value: '', label: 'بدون پیش‌فرض' },
                  ...PROVINCE_NAMES.map((p) => ({ value: p, label: p })),
                ]}
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-stone-700">آدرس فرستنده روی برچسب پستی</label>
            <input
              type="text"
              value={form.senderAddress}
              onChange={(e) => setForm((prev) => ({ ...prev, senderAddress: e.target.value }))}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-stone-700">یادداشت پایین فاکتور</label>
            <input
              type="text"
              value={form.invoiceFooterNote}
              onChange={(e) => setForm((prev) => ({ ...prev, invoiceFooterNote: e.target.value }))}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs"
            />
          </div>
          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-xs font-bold text-stone-700">
            <span>اعتبارسنجی سخت‌گیرانه کد پستی ۱۰ رقمی ایران</span>
            <input
              type="checkbox"
              checked={form.strictPostalCodeValidation}
              onChange={(e) => setForm((prev) => ({ ...prev, strictPostalCodeValidation: e.target.checked }))}
              className="h-4 w-4 accent-brand"
            />
          </label>
        </div>

        <div className="space-y-4 rounded-2xl border border-stone-200 bg-white p-5">
          <h3 className="text-sm font-black text-stone-900">تنظیمات محصولات داخل مجله و آنالیزور سئو</h3>
          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-xs font-bold text-stone-700">
            <span>نمایش کارت خرید محصولات مرتبط وسط مقالات مجله</span>
            <input
              type="checkbox"
              checked={form.showArticleProducts}
              onChange={(e) => setForm((prev) => ({ ...prev, showArticleProducts: e.target.checked }))}
              className="h-4 w-4 accent-brand"
            />
          </label>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-bold text-stone-700">عنوان باکس محصولات در مقاله</label>
              <input
                type="text"
                value={form.articleProductsTitle}
                onChange={(e) => setForm((prev) => ({ ...prev, articleProductsTitle: e.target.value }))}
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-stone-700">تعداد محصولات</label>
              <CustomSelect
                value={String(form.articleProductsCount)}
                onChange={(val) => setForm((prev) => ({ ...prev, articleProductsCount: Number(val) }))}
                buttonClassName="rounded-xl py-2 text-xs"
                options={[2, 3, 4, 6].map((n) => ({
                  value: String(n),
                  label: `${n.toLocaleString('fa-IR')} محصول`,
                }))}
              />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 border-t border-stone-100 pt-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-stone-700">حداقل کلمه استاندارد سئو محصول</label>
              <input
                type="number"
                min={50}
                max={2000}
                value={form.seoMinProductWords}
                onChange={(e) => setForm((prev) => ({ ...prev, seoMinProductWords: Number(e.target.value) || 180 }))}
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs font-bold"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-stone-700">حداقل کلمه استاندارد سئو مقاله</label>
              <input
                type="number"
                min={100}
                max={5000}
                value={form.seoMinArticleWords}
                onChange={(e) => setForm((prev) => ({ ...prev, seoMinArticleWords: Number(e.target.value) || 300 }))}
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs font-bold"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 5. Admin Instant Alerts (Telegram / Bale / SMS) */}
      {isAdmin && (
        <section className="space-y-4 rounded-2xl border border-stone-200 bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-black text-stone-900">۶. اطلاع‌رسانی فوری به مدیر (تلگرام / بله / پیامک)</h3>
              <p className="text-[11px] text-stone-500">
                ارسال هشدار آنی هنگام ثبت سفارش جدید، آپلود رسید کارت‌به‌کارت و ثبت تیکت پشتیبانی
              </p>
            </div>
            <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-stone-800">
              <input
                type="checkbox"
                checked={alerts.enabled}
                onChange={(e) => setAlerts((prev) => ({ ...prev, enabled: e.target.checked }))}
                className="h-4 w-4 accent-brand"
              />
              <span>سیستم هشدار فوری فعال باشد</span>
            </label>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[
              { key: 'notifyOnNewOrder' as const, label: 'سفارش جدید پرداخت‌شده' },
              { key: 'notifyOnCardReceipt' as const, label: 'ثبت رسید کارت‌به‌کارت' },
              { key: 'notifyOnNewTicket' as const, label: 'تیکت / فرم تماس جدید' },
              { key: 'notifyOnLowStock' as const, label: 'هشدار اتمام موجودی' },
            ].map((ev) => (
              <label key={ev.key} className="flex cursor-pointer items-center gap-2 rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-[11px] font-bold">
                <input
                  type="checkbox"
                  checked={alerts[ev.key]}
                  onChange={(e) => setAlerts((prev) => ({ ...prev, [ev.key]: e.target.checked }))}
                  className="h-3.5 w-3.5 accent-brand"
                />
                <span>{ev.label}</span>
              </label>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-stone-700">توکن ربات تلگرام (اختیاری)</label>
              <input
                type="password"
                dir="ltr"
                value={alerts.telegramBotToken}
                onChange={(e) => setAlerts((prev) => ({ ...prev, telegramBotToken: e.target.value }))}
                placeholder="123456:ABC-DEF..."
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 font-mono text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-stone-700">چت آیدی تلگرام مدیر</label>
              <input
                type="text"
                dir="ltr"
                value={alerts.telegramChatId}
                onChange={(e) => setAlerts((prev) => ({ ...prev, telegramChatId: e.target.value }))}
                placeholder="مثلاً 123456789 یا -100..."
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 font-mono text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-stone-700">توکن بازوی بله (Bale Bot Token)</label>
              <input
                type="password"
                dir="ltr"
                value={alerts.baleBotToken}
                onChange={(e) => setAlerts((prev) => ({ ...prev, baleBotToken: e.target.value }))}
                placeholder="توکن بازوی بله"
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 font-mono text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-stone-700">چت آیدی بله مدیر</label>
              <input
                type="text"
                dir="ltr"
                value={alerts.baleChatId}
                onChange={(e) => setAlerts((prev) => ({ ...prev, baleChatId: e.target.value }))}
                placeholder="شناسه چت یا گروه در بله"
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 font-mono text-xs"
              />
            </div>
            <div className="md:col-span-2">
              <label className="mb-1 block text-xs font-bold text-stone-700">شماره موبایل مدیران برای پیامک فوری (با ویرگول جدا کنید)</label>
              <input
                type="text"
                dir="ltr"
                value={alerts.smsPhones}
                onChange={(e) => setAlerts((prev) => ({ ...prev, smsPhones: e.target.value }))}
                placeholder="09162913501, 0912..."
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 font-mono text-xs"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              disabled={savingAlerts}
              onClick={handleSaveAlerts}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#1C1917] px-4 py-2 text-xs font-bold text-white hover:bg-brand disabled:opacity-60"
            >
              <Save className="h-3.5 w-3.5" />
              <span>{savingAlerts ? 'در حال ذخیره...' : 'ذخیره تنظیمات هشدارهای مدیر'}</span>
            </button>
            <button
              type="button"
              disabled={testingAlerts}
              onClick={handleTestAlerts}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-stone-200 bg-stone-50 px-4 py-2 text-xs font-bold text-stone-700 hover:border-brand hover:text-brand disabled:opacity-60"
            >
              <span>{testingAlerts ? 'در حال ارسال تست...' : 'ارسال پیام تست'}</span>
            </button>
          </div>
        </section>
      )}

      {/* Customer Automated SMS Alerts */}
      {isAdmin && (
        <section className="space-y-4 rounded-2xl border border-stone-200 bg-white p-5 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-black text-stone-900">پیامک‌های خودکار مشتری (Customer SMS)</h3>
              <p className="mt-0.5 text-[11px] text-stone-500">
                متن پیش‌فرض و وضعیت فعال‌بودن پیامک‌های ارسالی به مشتریان را مدیریت کنید (پشتیبانی از پترن و ارسال ساده).
              </p>
            </div>
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-stone-200 bg-stone-50 px-3 py-1.5 text-xs font-bold text-stone-800">
              <input
                type="checkbox"
                checked={customerAlerts.enabled}
                onChange={(e) => setCustomerAlerts((p) => ({ ...p, enabled: e.target.checked }))}
                className="h-4 w-4 accent-[var(--brand-primary)]"
              />
              <span>فعال‌سازی پیامک‌های مشتری</span>
            </label>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            {CUSTOMER_EVENT_META.map((meta) => {
              const ev = customerAlerts.events[meta.key] || {
                enabled: true,
                template: meta.defaultTemplate,
              };
              return (
                <div
                  key={meta.key}
                  className={`space-y-2 rounded-2xl border p-3.5 transition ${
                    ev.enabled ? 'border-stone-200 bg-stone-50/70' : 'border-stone-100 bg-stone-50/30 opacity-65'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-extrabold text-stone-800">
                      <input
                        type="checkbox"
                        checked={ev.enabled}
                        onChange={(e) =>
                          setCustomerAlerts((p) => ({
                            ...p,
                            events: {
                              ...p.events,
                              [meta.key]: { ...ev, enabled: e.target.checked },
                            },
                          }))
                        }
                        className="h-4 w-4 accent-[var(--brand-primary)]"
                      />
                      <span>{meta.label}</span>
                    </label>
                    <code dir="ltr" className="rounded-md bg-white px-1.5 py-0.5 font-mono text-[10px] text-stone-400 ring-1 ring-stone-200">
                      {meta.vars}
                    </code>
                  </div>
                  <textarea
                    rows={2}
                    value={ev.template}
                    onChange={(e) =>
                      setCustomerAlerts((p) => ({
                        ...p,
                        events: {
                          ...p.events,
                          [meta.key]: { ...ev, template: e.target.value },
                        },
                      }))
                    }
                    className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-[11px] leading-6 text-stone-700 outline-none focus:border-[var(--brand-primary)]"
                  />
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2 border-t border-stone-100 pt-3">
            <button
              type="button"
              disabled={savingCustomerAlerts}
              onClick={handleSaveCustomerAlerts}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[var(--brand-primary)] px-4 py-2 text-xs font-bold text-white hover:bg-[var(--brand-primary-hover)] disabled:opacity-60"
            >
              <Save className="h-3.5 w-3.5" />
              <span>{savingCustomerAlerts ? 'در حال ذخیره...' : 'ذخیره تنظیمات پیامک مشتری'}</span>
            </button>
            <button
              type="button"
              onClick={() => setCustomerAlerts((p) => ({ ...buildCustomerAlerts(null), enabled: p.enabled }))}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-bold text-stone-600 hover:bg-stone-50"
            >
              <RotateCcw className="h-3.5 w-3.5" /> بازنشانی متن‌های پیش‌فرض
            </button>

            <div className="mr-auto flex flex-wrap items-center gap-1.5">
              <select
                value={testCustomerEvent}
                onChange={(e) => setTestCustomerEvent(e.target.value)}
                className="rounded-xl border border-stone-200 bg-stone-50 px-2.5 py-2 text-[11px] font-bold text-stone-700 outline-none"
              >
                {CUSTOMER_EVENT_META.map((m) => (
                  <option key={m.key} value={m.key}>
                    {m.label}
                  </option>
                ))}
              </select>
              <input
                type="tel"
                dir="ltr"
                value={testCustomerPhone}
                onChange={(e) => setTestCustomerPhone(e.target.value)}
                placeholder="0916..."
                className="w-32 rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 font-mono text-xs outline-none focus:border-[var(--brand-primary)] focus:bg-white"
              />
              <button
                type="button"
                disabled={testingCustomerAlerts}
                onClick={handleTestCustomerAlert}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-pink-200 bg-pink-50 px-3 py-2 text-xs font-bold text-[var(--brand-primary)] hover:bg-[var(--brand-primary)] hover:text-white disabled:opacity-60"
              >
                {testingCustomerAlerts ? 'در حال ارسال...' : 'تست ارسال به مشتری'}
              </button>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
