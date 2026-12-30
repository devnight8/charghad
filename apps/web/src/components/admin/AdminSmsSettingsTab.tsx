'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { Bell, Eye, EyeOff, MessageSquare, Plus, RotateCcw, Save, ShieldCheck, Sparkles, Trash2, Users } from 'lucide-react';
import { toast } from 'sonner';
import { CustomSelect } from '@/components/admin/CustomSelect';

type SmsProvider = 'ippanel' | 'melipayamak' | 'kavenegar' | 'smsir' | 'console';

export interface SmsPatternItem {
  id: string;
  key: string;
  title: string;
  mode?: 'pattern' | 'webservice';
  code: string;
  variables: string;
  sampleText: string;
  sender?: string;
  active: boolean;
}

export const DEFAULT_SMS_PATTERNS: SmsPatternItem[] = [
  {
    id: 'tpl_stock_alert',
    key: 'stock_alert',
    title: 'خبرم کن (موجود شدن محصول)',
    code: '',
    variables: 'product, link',
    sampleText: 'سلام، %product% در حجاب‌سرای چارقد موجود شد. مشاهده و خرید: %link%',
    active: true,
  },
  {
    id: 'tpl_order_pending',
    key: 'order_pending',
    title: 'در انتظار پرداخت (ثبت سفارش)',
    code: '',
    variables: 'name, order_id, amount',
    sampleText: '%name% عزیز، سفارش شماره %order_id% به مبلغ %amount% تومان ثبت شد و در انتظار پرداخت است.',
    active: true,
  },
  {
    id: 'tpl_order_paid',
    key: 'order_paid',
    title: 'پرداخت شده (تأیید سفارش)',
    code: '',
    variables: 'name, order_id, amount',
    sampleText: '%name% عزیز، پرداخت سفارش شماره %order_id% به مبلغ %amount% تومان با موفقیت انجام شد.',
    active: true,
  },
  {
    id: 'tpl_order_processing',
    key: 'order_processing',
    title: 'در حال آماده‌سازی',
    code: '',
    variables: 'name, order_id',
    sampleText: '%name% عزیز، سفارش شماره %order_id% در حال آماده‌سازی و بسته‌بندی است.',
    active: true,
  },
  {
    id: 'tpl_order_shipped',
    key: 'order_shipped',
    title: 'تحویل به پست (ارسال‌شده)',
    code: '',
    variables: 'name, order_id, tracking',
    sampleText: '%name% عزیز، سفارش %order_id% تحویل پست شد. کد رهگیری: %tracking%',
    active: true,
  },
  {
    id: 'tpl_order_delivered',
    key: 'order_delivered',
    title: 'تحویل شده به مشتری',
    code: '',
    variables: 'name, order_id',
    sampleText: '%name% عزیز، سفارش شماره %order_id% تحویل داده شد. ممنون از خرید شما از چارقد!',
    active: true,
  },
  {
    id: 'tpl_order_cancelled',
    key: 'order_cancelled',
    title: 'لغو شده',
    code: '',
    variables: 'name, order_id',
    sampleText: '%name% عزیز، سفارش شماره %order_id% لغو شد. در صورت نیاز با پشتیبانی در تماس باشید.',
    active: true,
  },
  {
    id: 'tpl_order_refunded',
    key: 'order_refunded',
    title: 'مرجوع شده',
    code: '',
    variables: 'name, order_id',
    sampleText: '%name% عزیز، درخواست مرجوعی سفارش شماره %order_id% ثبت و تکمیل شد.',
    active: true,
  },
];

interface SmsSettingsValue {
  provider: SmsProvider;
  apiKey: string;
  templateOtp: string;
  sender: string;
  patternVar: string;
  orderSmsMode: 'auto' | 'manual';
  patterns: SmsPatternItem[];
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

type SmsSubTab = 'panel' | 'customer' | 'admin';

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

function buildSmsForm(raw: Partial<SmsSettingsValue>): SmsSettingsValue {
  const initialPatterns =
    Array.isArray(raw.patterns) && raw.patterns.length > 0
      ? raw.patterns.map((p, i) => ({
          id: p.id || `tpl_${i}_${Date.now()}`,
          key: p.key || '',
          title: p.title || '',
          mode: (p.mode === 'webservice' ? 'webservice' : 'pattern') as 'pattern' | 'webservice',
          code: p.code || '',
          variables: p.variables || '',
          sampleText: p.sampleText || '',
          sender: p.sender || '',
          active: p.active !== false,
        }))
      : DEFAULT_SMS_PATTERNS;

  return {
    provider: (raw.provider as SmsProvider) || 'ippanel',
    apiKey: raw.apiKey ?? '',
    templateOtp: raw.templateOtp ?? '',
    sender: raw.sender ?? '+983000505',
    patternVar: raw.patternVar ?? 'code',
    orderSmsMode: (raw.orderSmsMode === 'manual' ? 'manual' : 'auto') as 'auto' | 'manual',
    patterns: initialPatterns,
  };
}

export function AdminSmsSettingsTab({
  settings,
  settingsStatus = 'ready',
  apiBase,
  token,
  isAdmin,
  onRefresh,
}: {
  settings: Record<string, unknown>;
  settingsStatus?: 'loading' | 'ready' | 'error';
  apiBase: string;
  token: string;
  isAdmin: boolean;
  onRefresh: () => Promise<void> | void;
}) {
  const smsJson = JSON.stringify(settings.sms ?? null);
  const customerAlertsJson = JSON.stringify(settings.customerAlerts ?? null);
  const adminAlertsJson = JSON.stringify(settings.adminAlerts ?? null);
  const [activeSubTab, setActiveSubTab] = useState<SmsSubTab>('panel');
  const [form, setForm] = useState<SmsSettingsValue>(() =>
    buildSmsForm((settings.sms ?? {}) as Partial<SmsSettingsValue>),
  );
  const [showKey, setShowKey] = useState(false);
  const [saving, setSaving] = useState(false);
  const [customerAlerts, setCustomerAlerts] = useState<CustomerAlertsForm>(() =>
    buildCustomerAlerts(settings?.customerAlerts as Partial<CustomerAlertsForm> | undefined),
  );
  const [savingCustomerAlerts, setSavingCustomerAlerts] = useState(false);
  const [testingCustomerAlerts, setTestingCustomerAlerts] = useState(false);
  const [testCustomerPhone, setTestCustomerPhone] = useState('');
  const [testCustomerEvent, setTestCustomerEvent] = useState('orderCreated');
  const [alerts, setAlerts] = useState<AdminAlertForm>(() => ({
    ...DEFAULT_ALERTS,
    ...((settings?.adminAlerts as Partial<AdminAlertForm>) || {}),
  }));
  const [savingAlerts, setSavingAlerts] = useState(false);
  const [testingAlerts, setTestingAlerts] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const sub = params.get('subtab');
    if (sub === 'panel' || sub === 'customer' || sub === 'admin') {
      setActiveSubTab(sub);
    }
  }, []);

  const switchSubTab = (tab: SmsSubTab) => {
    setActiveSubTab(tab);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('subtab', tab);
      window.history.replaceState({}, '', url.toString());
    }
  };

  useEffect(() => {
    const raw = (settings.sms ?? {}) as Partial<SmsSettingsValue>;
    if (Object.keys(raw).length > 0) {
      setForm(buildSmsForm(raw));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [smsJson]);

  useEffect(() => {
    const raw = settings?.customerAlerts;
    if (raw && typeof raw === 'object') {
      setCustomerAlerts(buildCustomerAlerts(raw as Partial<CustomerAlertsForm>));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [customerAlertsJson]);

  useEffect(() => {
    const raw = settings?.adminAlerts;
    if (raw && typeof raw === 'object') {
      setAlerts({ ...DEFAULT_ALERTS, ...(raw as Partial<AdminAlertForm>) });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [adminAlertsJson]);

  const handleSaveAlerts = async () => {
    if (!isAdmin) return;
    if (settingsStatus !== 'ready') {
      toast.error('تنظیمات هنوز از سرور بارگذاری نشده است؛ برای جلوگیری از پاک شدن کلیدها صبر کنید.');
      return;
    }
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
      await onRefresh();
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

  const handleSaveCustomerAlerts = async () => {
    if (!isAdmin) return;
    if (settingsStatus !== 'ready') {
      toast.error('تنظیمات هنوز از سرور بارگذاری نشده است؛ لطفاً چند لحظه صبر کنید.');
      return;
    }
    setSavingCustomerAlerts(true);
    try {
      const res = await fetch(`${apiBase}/admin/settings`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ key: 'customerAlerts', value: customerAlerts }),
      });
      if (res.ok) {
        toast.success('تنظیمات پیامک‌های مشتری ذخیره شد.');
        await onRefresh();
      } else {
        toast.error('ذخیره تنظیمات پیامک مشتری انجام نشد.');
      }
    } catch {
      toast.error('ارتباط با سرور برای ذخیره پیامک‌های مشتری برقرار نشد.');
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
    } catch {
      toast.error('ارتباط با سرور برای ارسال پیامک تست برقرار نشد.');
    } finally {
      setTestingCustomerAlerts(false);
    }
  };

  const selectedProvider = PROVIDERS.find((p) => p.id === form.provider) ?? PROVIDERS[0];

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!isAdmin) {
      toast.error('فقط مدیر اصلی (ADMIN) مجاز به ویرایش تنظیمات پیامک است.');
      return;
    }
    if (settingsStatus !== 'ready') {
      toast.error('تنظیمات پیامک هنوز از سرور بارگذاری نشده است؛ برای جلوگیری از پاک شدن کلید API صبر کنید.');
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
            orderSmsMode: form.orderSmsMode,
            patterns: form.patterns.map((p) => ({
              id: p.id,
              key: p.key.trim(),
              title: p.title.trim(),
              mode: (p.mode === 'webservice' ? 'webservice' : 'pattern') as 'pattern' | 'webservice',
              code: p.code.trim(),
              variables: p.variables.trim(),
              sampleText: p.sampleText.trim(),
              sender: (p.sender || '').trim(),
              active: p.active,
            })),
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

  const activePatternCount = form.patterns.filter((p) => p.active).length;

  return (
    <div className="space-y-5">
      {/* Unified Sub-Tabs Bar */}
      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-stone-200 bg-white p-2 shadow-2xs">
        <button
          type="button"
          onClick={() => switchSubTab('panel')}
          className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold transition ${
            activeSubTab === 'panel'
              ? 'bg-[var(--brand-primary)] text-white shadow-sm'
              : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900'
          }`}
        >
          <MessageSquare className="h-4 w-4" />
          <span>پنل و الگوها (OTP)</span>
          <span
            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
              activeSubTab === 'panel' ? 'bg-white/20 text-white' : 'bg-stone-100 text-stone-600'
            }`}
          >
            {activePatternCount.toLocaleString('fa-IR')} الگو
          </span>
        </button>

        <button
          type="button"
          onClick={() => switchSubTab('customer')}
          className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold transition ${
            activeSubTab === 'customer'
              ? 'bg-[var(--brand-primary)] text-white shadow-sm'
              : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900'
          }`}
        >
          <Users className="h-4 w-4" />
          <span>پیامک‌های مشتری</span>
          <span
            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
              customerAlerts.enabled
                ? activeSubTab === 'customer'
                  ? 'bg-emerald-400/30 text-white'
                  : 'bg-emerald-50 text-emerald-700'
                : activeSubTab === 'customer'
                  ? 'bg-white/20 text-white'
                  : 'bg-stone-100 text-stone-500'
            }`}
          >
            {customerAlerts.enabled ? 'فعال' : 'غیرفعال'}
          </span>
        </button>

        <button
          type="button"
          onClick={() => switchSubTab('admin')}
          className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold transition ${
            activeSubTab === 'admin'
              ? 'bg-[var(--brand-primary)] text-white shadow-sm'
              : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900'
          }`}
        >
          <Bell className="h-4 w-4" />
          <span>هشدارهای مدیر</span>
          <span
            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
              alerts.enabled
                ? activeSubTab === 'admin'
                  ? 'bg-emerald-400/30 text-white'
                  : 'bg-emerald-50 text-emerald-700'
                : activeSubTab === 'admin'
                  ? 'bg-white/20 text-white'
                  : 'bg-stone-100 text-stone-500'
            }`}
          >
            {alerts.enabled ? 'فعال' : 'غیرفعال'}
          </span>
        </button>
      </div>

      {activeSubTab === 'panel' && (
      <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-pink-50 text-[var(--brand-primary)]">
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
            <CustomSelect
              id="sms-provider"
              value={form.provider}
              onChange={(val) => setForm((prev) => ({ ...prev, provider: val as SmsProvider }))}
              options={PROVIDERS.map((p) => ({
                value: p.id,
                label: p.label,
                description: p.hint,
              }))}
            />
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
                    className="w-full rounded-2xl border border-stone-200 bg-stone-50 px-4 py-3 pl-11 font-mono text-xs outline-none transition focus:border-[var(--brand-primary)] focus:bg-white focus:ring-4 focus:ring-pink-500/10"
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
                  className="w-full rounded-2xl border border-stone-200 bg-stone-50 px-4 py-3 font-mono text-xs outline-none transition focus:border-[var(--brand-primary)] focus:bg-white focus:ring-4 focus:ring-pink-500/10"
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
                    className="w-full rounded-2xl border border-stone-200 bg-stone-50 px-4 py-3 font-mono text-xs outline-none transition focus:border-[var(--brand-primary)] focus:bg-white focus:ring-4 focus:ring-pink-500/10"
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
                    className="w-full rounded-2xl border border-stone-200 bg-stone-50 px-4 py-3 font-mono text-xs outline-none transition focus:border-[var(--brand-primary)] focus:bg-white focus:ring-4 focus:ring-pink-500/10"
                  />
                </div>
              )}
            </div>
          )}

          {/* Order Status SMS Mode */}
          <div className="rounded-2xl border border-pink-100 bg-pink-50/50 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-black text-stone-900">نحوه ارسال پیامک تغییر وضعیت سفارش</h3>
                <p className="mt-0.5 text-[11px] text-stone-600">
                  مشخص کنید با تغییر وضعیت سفارش، پیامک به‌صورت خودکار ارسال شود یا فقط با کلیک دستی شما روی کارت سفارش.
                </p>
              </div>
              <div className="inline-flex rounded-xl border border-stone-200 bg-white p-1">
                <button
                  type="button"
                  onClick={() => setForm((prev) => ({ ...prev, orderSmsMode: 'auto' }))}
                  className={`cursor-pointer rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
                    form.orderSmsMode === 'auto'
                      ? 'bg-[var(--brand-primary)] text-white shadow-2xs'
                      : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  ارسال خودکار
                </button>
                <button
                  type="button"
                  onClick={() => setForm((prev) => ({ ...prev, orderSmsMode: 'manual' }))}
                  className={`cursor-pointer rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
                    form.orderSmsMode === 'manual'
                      ? 'bg-stone-900 text-white shadow-2xs'
                      : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  ارسال دستی
                </button>
              </div>
            </div>
          </div>

          {/* Multi-pattern manager */}
          <div className="space-y-4 border-t border-stone-100 pt-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-black text-stone-900">پترن‌ها و الگوهای پیامک</h3>
                <p className="mt-0.5 text-[11px] text-stone-500">
                  برای هر رویداد می‌توانید کد الگوی تأییدشده را ثبت کنید و در بخش‌هایی مثل «خبرم کن» انتخاب کنید.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const existingKeys = new Set(form.patterns.map((p) => p.key.trim()));
                    const missing = DEFAULT_SMS_PATTERNS.filter((d) => !existingKeys.has(d.key));
                    if (!missing.length) {
                      toast.info('همه پترن‌های پیش‌فرض از قبل موجود هستند.');
                      return;
                    }
                    setForm((prev) => ({ ...prev, patterns: [...prev.patterns, ...missing] }));
                    toast.success(`${missing.length.toLocaleString('fa-IR')} پترن پیش‌فرض اضافه شد.`);
                  }}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-[11px] font-bold text-amber-800 transition hover:bg-amber-100"
                >
                  <Sparkles className="h-3.5 w-3.5" /> افزودن پیش‌فرض‌ها
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setForm((prev) => ({
                      ...prev,
                      patterns: [
                        ...prev.patterns,
                        {
                          id: `tpl_custom_${Date.now()}`,
                          key: `custom_${prev.patterns.length + 1}`,
                          title: 'پترن جدید',
                          code: '',
                          variables: 'name',
                          sampleText: '',
                          active: true,
                        },
                      ],
                    }))
                  }
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-pink-200 bg-pink-50 px-3 py-1.5 text-[11px] font-bold text-[var(--brand-primary-hover)] transition hover:bg-pink-100"
                >
                  <Plus className="h-3.5 w-3.5" /> افزودن پترن دلخواه
                </button>
              </div>
            </div>

            <div className="space-y-3">
              {form.patterns.map((pattern, idx) => (
                <div
                  key={pattern.id}
                  className={`rounded-2xl border p-4 transition ${
                    pattern.active
                      ? 'border-stone-200 bg-stone-50/70'
                      : 'border-stone-100 bg-stone-50/40 opacity-65'
                  }`}
                >
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-extrabold text-stone-800">
                      <input
                        type="checkbox"
                        checked={pattern.active}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            patterns: prev.patterns.map((item, i) =>
                              i === idx ? { ...item, active: e.target.checked } : item,
                            ),
                          }))
                        }
                        className="h-4 w-4 accent-[var(--brand-primary)]"
                      />
                      <span>{pattern.title || 'پترن بدون عنوان'}</span>
                      {pattern.key && (
                        <code className="rounded-md bg-white px-1.5 py-0.5 font-mono text-[10px] text-stone-500 ring-1 ring-stone-200">
                          {pattern.key}
                        </code>
                      )}
                    </label>
                    <div className="flex flex-wrap items-center gap-2">
                      <CustomSelect
                        value={pattern.mode || 'pattern'}
                        onChange={(val) =>
                          setForm((prev) => ({
                            ...prev,
                            patterns: prev.patterns.map((item, i) =>
                              i === idx
                                ? { ...item, mode: val as 'pattern' | 'webservice' }
                                : item,
                            ),
                          }))
                        }
                        aria-label="حالت ارسال پترن"
                        className="w-full sm:!w-44"
                        options={[
                          { value: 'pattern', label: 'ارسال با پترن (سریع)' },
                          { value: 'webservice', label: 'ارسال ساده / بدون پترن' },
                        ]}
                        buttonClassName="!rounded-lg !bg-white !px-2.5 !py-1 !text-[11px] !font-bold"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setForm((prev) => ({
                            ...prev,
                            patterns: prev.patterns.filter((_, i) => i !== idx),
                          }))
                        }
                        className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold text-rose-600 hover:bg-rose-50"
                        title="حذف پترن"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> حذف
                      </button>
                    </div>
                  </div>

                  <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
                    <div>
                      <span className="mb-1 block text-[10px] font-bold text-stone-500">عنوان پترن</span>
                      <input
                        type="text"
                        value={pattern.title}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            patterns: prev.patterns.map((item, i) =>
                              i === idx ? { ...item, title: e.target.value } : item,
                            ),
                          }))
                        }
                        className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-semibold outline-none focus:border-[var(--brand-primary)]"
                      />
                    </div>
                    <div>
                      <span className="mb-1 block text-[10px] font-bold text-stone-500">کلید رویداد (Key)</span>
                      <input
                        type="text"
                        dir="ltr"
                        value={pattern.key}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            patterns: prev.patterns.map((item, i) =>
                              i === idx ? { ...item, key: e.target.value } : item,
                            ),
                          }))
                        }
                        placeholder="stock_alert"
                        className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2 font-mono text-xs outline-none focus:border-[var(--brand-primary)]"
                      />
                    </div>
                    <div>
                      <span className="mb-1 block text-[10px] font-bold text-stone-500">
                        {pattern.mode === 'webservice' ? 'شماره خط اختصاصی (اختیاری)' : 'کد پترن (Pattern Code)'}
                      </span>
                      {pattern.mode === 'webservice' ? (
                        <input
                          type="text"
                          dir="ltr"
                          value={pattern.sender || ''}
                          onChange={(e) =>
                            setForm((prev) => ({
                              ...prev,
                              patterns: prev.patterns.map((item, i) =>
                                i === idx ? { ...item, sender: e.target.value } : item,
                              ),
                            }))
                          }
                          placeholder={form.sender || '+985000125475'}
                          className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2 font-mono text-xs outline-none focus:border-[var(--brand-primary)]"
                        />
                      ) : (
                        <input
                          type="text"
                          dir="ltr"
                          value={pattern.code}
                          onChange={(e) =>
                            setForm((prev) => ({
                              ...prev,
                              patterns: prev.patterns.map((item, i) =>
                                i === idx ? { ...item, code: e.target.value } : item,
                              ),
                            }))
                          }
                          placeholder="مثلاً x9a8b7c6d5"
                          className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2 font-mono text-xs outline-none focus:border-[var(--brand-primary)]"
                        />
                      )}
                    </div>
                    <div>
                      <span className="mb-1 block text-[10px] font-bold text-stone-500">نام متغیرها (با کاما)</span>
                      <input
                        type="text"
                        dir="ltr"
                        value={pattern.variables}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            patterns: prev.patterns.map((item, i) =>
                              i === idx ? { ...item, variables: e.target.value } : item,
                            ),
                          }))
                        }
                        placeholder="product, link"
                        className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2 font-mono text-xs outline-none focus:border-[var(--brand-primary)]"
                      />
                    </div>
                  </div>
                  <div className="mt-2.5">
                    <span className="mb-1 block text-[10px] font-bold text-stone-500">
                      {pattern.mode === 'webservice'
                        ? 'متن پیامک ارسالی (از متغیرهایی مثل %product% و %link% استفاده کنید)'
                        : 'متن نمونه برای ثبت در پنل پیامک'}
                    </span>
                    <input
                      type="text"
                      value={pattern.sampleText}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          patterns: prev.patterns.map((item, i) =>
                            i === idx ? { ...item, sampleText: e.target.value } : item,
                          ),
                        }))
                      }
                      placeholder="سلام، %product% موجود شد..."
                      className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-[11px] text-stone-600 outline-none focus:border-[var(--brand-primary)]"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-l from-[var(--brand-primary)] to-[var(--brand-primary-hover)] px-6 py-3 text-sm font-bold text-white shadow-lg shadow-pink-500/20 transition hover:brightness-110 disabled:opacity-60"
            >
              <Save className="h-4 w-4" />
              {saving ? 'در حال ذخیره…' : 'ذخیره تنظیمات پیامک'}
            </button>
          </div>
        </form>
      </div>
      )}

      {/* Customer Automated SMS Alerts */}
      {activeSubTab === 'customer' && (
      <section className="space-y-4 rounded-3xl border border-stone-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-black text-stone-900">پیامک‌های خودکار مشتری (Customer SMS)</h3>
            <p className="mt-0.5 text-xs text-stone-500">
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
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="inline-flex min-w-0 cursor-pointer items-center gap-2 text-xs font-extrabold text-stone-800">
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
                      className="h-4 w-4 shrink-0 accent-[var(--brand-primary)]"
                    />
                    <span className="break-words">{meta.label}</span>
                  </label>
                  <code dir="ltr" className="max-w-full break-all rounded-md bg-white px-1.5 py-0.5 font-mono text-[10px] text-stone-400 ring-1 ring-stone-200">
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

          <div className="flex w-full flex-wrap items-center gap-1.5 sm:mr-auto sm:w-auto">
            <CustomSelect
              value={testCustomerEvent}
              onChange={setTestCustomerEvent}
              aria-label="رویداد تست پیامک مشتری"
              className="w-full sm:!w-48"
              options={CUSTOMER_EVENT_META.map((m) => ({ value: m.key, label: m.label }))}
              buttonClassName="!rounded-xl !bg-stone-50 !px-2.5 !py-2 !text-[11px] !font-bold"
            />
            <input
              type="tel"
              dir="ltr"
              value={testCustomerPhone}
              onChange={(e) => setTestCustomerPhone(e.target.value)}
              placeholder="0916..."
              className="min-h-10 min-w-0 flex-1 rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 font-mono text-base outline-none focus:border-[var(--brand-primary)] focus:bg-white sm:w-32 sm:flex-none sm:text-xs"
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

      {/* Admin Instant Alerts (Telegram / Bale / SMS) */}
      {activeSubTab === 'admin' && (
        <section className="space-y-4 rounded-3xl border border-stone-200 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-black text-stone-900">اطلاع‌رسانی فوری به مدیر (تلگرام / بله / پیامک)</h3>
              <p className="mt-0.5 text-xs text-stone-500">
                ارسال هشدار آنی هنگام ثبت سفارش جدید، آپلود رسید کارت‌به‌کارت و ثبت تیکت پشتیبانی
              </p>
            </div>
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-stone-200 bg-stone-50 px-3 py-1.5 text-xs font-bold text-stone-800">
              <input
                type="checkbox"
                checked={alerts.enabled}
                onChange={(e) => setAlerts((prev) => ({ ...prev, enabled: e.target.checked }))}
                className="h-4 w-4 accent-[var(--brand-primary)]"
              />
              <span>سیستم هشدار فوری فعال باشد</span>
            </label>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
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
                  className="h-3.5 w-3.5 accent-[var(--brand-primary)]"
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
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 font-mono text-xs outline-none focus:border-[var(--brand-primary)] focus:bg-white"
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
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 font-mono text-xs outline-none focus:border-[var(--brand-primary)] focus:bg-white"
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
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 font-mono text-xs outline-none focus:border-[var(--brand-primary)] focus:bg-white"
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
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 font-mono text-xs outline-none focus:border-[var(--brand-primary)] focus:bg-white"
              />
            </div>
            <div className="md:col-span-2">
              <label className="mb-1 block text-xs font-bold text-stone-700">شماره موبایل مدیران برای پیامک فوری (با ویرگول جدا کنید)</label>
              <input
                type="text"
                dir="ltr"
                value={alerts.smsPhones}
                onChange={(e) => setAlerts((prev) => ({ ...prev, smsPhones: e.target.value }))}
                placeholder="09123456789, 0913..."
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 font-mono text-xs outline-none focus:border-[var(--brand-primary)] focus:bg-white"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 border-t border-stone-100 pt-3">
            <button
              type="button"
              disabled={savingAlerts}
              onClick={handleSaveAlerts}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[var(--brand-primary)] px-4 py-2 text-xs font-bold text-white hover:bg-[var(--brand-primary-hover)] disabled:opacity-60"
            >
              <Save className="h-3.5 w-3.5" />
              <span>{savingAlerts ? 'در حال ذخیره...' : 'ذخیره تنظیمات هشدارهای مدیر'}</span>
            </button>
            <button
              type="button"
              disabled={testingAlerts}
              onClick={handleTestAlerts}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-pink-200 bg-pink-50 px-4 py-2 text-xs font-bold text-[var(--brand-primary)] hover:bg-[var(--brand-primary)] hover:text-white disabled:opacity-60"
            >
              <span>{testingAlerts ? 'در حال ارسال تست...' : 'ارسال پیام تست'}</span>
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
