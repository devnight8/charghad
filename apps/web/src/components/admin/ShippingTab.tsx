'use client';

import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  Bike,
  Calculator,
  ChevronDown,
  Clock,
  Loader2,
  MapPin,
  Package,
  RefreshCw,
  SlidersHorizontal,
  Star,
  Store,
  Truck,
} from 'lucide-react';
import {
  defaultShippingMethodId,
  isShippingRuleAvailable,
  methodIds,
  orderedShippingIds,
  SHIPPING_METHOD_LABELS,
  shippingFee,
  shippingSettings,
  validShipping,
  type ShippingId,
  type ShippingRule,
  type ShippingSettings,
} from '@charghad/shared';
import { toast } from 'sonner';
import { CustomSelect } from '@/components/admin/CustomSelect';
import { AdminStickySaveBar } from '@/components/admin/AdminStickySaveBar';

const field =
  'mt-1.5 block w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2.5 text-xs outline-none transition focus:border-brand focus:bg-white';

function methodIcon(id: ShippingId) {
  switch (id) {
    case 'post_pishtaz':
      return <Package className="h-4 w-4 text-brand" />;
    case 'tipax':
      return <Truck className="h-4 w-4 text-sky-600" />;
    case 'courier':
      return <Bike className="h-4 w-4 text-amber-600" />;
    case 'in_person':
      return <Store className="h-4 w-4 text-emerald-600" />;
  }
}

function listToCsv(items?: string[]): string {
  return Array.isArray(items) && items.length > 0 ? items.join('، ') : '';
}

function csvToList(raw: string): string[] {
  return Array.from(
    new Set(
      raw
        .split(/[،,؛;\n]+/)
        .map((s) => s.trim())
        .filter(Boolean),
    ),
  );
}

export function ShippingTab({
  settings,
  settingsStatus = 'ready',
  onRetrySettings,
  apiBase,
  token,
  onSaved,
}: {
  settings: Record<string, Record<string, unknown>>;
  settingsStatus?: 'loading' | 'ready' | 'error';
  onRetrySettings?: () => void;
  apiBase: string;
  token: string;
  onSaved: (shipping: ShippingSettings) => void;
}) {
  const hydratedRef = useRef(false);
  const [rules, setRules] = useState<ShippingSettings>(() =>
    shippingSettings(settings.shipping, settings.general),
  );
  const [savedSnapshot, setSavedSnapshot] = useState<string>(() =>
    JSON.stringify(shippingSettings(settings.shipping, settings.general)),
  );
  const [saving, setSaving] = useState(false);
  const [advancedOpen, setAdvancedOpen] = useState<Record<ShippingId, boolean>>({
    post_pishtaz: false,
    tipax: false,
    courier: true,
    in_person: true,
  });

  // Raw CSV buffers for city/province text inputs so typing commas feels natural
  const [cityInputs, setCityInputs] = useState<Record<ShippingId, string>>(() => ({
    post_pishtaz: listToCsv(rules.post_pishtaz.allowedCities),
    tipax: listToCsv(rules.tipax.allowedCities),
    courier: listToCsv(rules.courier.allowedCities),
    in_person: listToCsv(rules.in_person.allowedCities),
  }));
  const [provinceInputs, setProvinceInputs] = useState<Record<ShippingId, string>>(() => ({
    post_pishtaz: listToCsv(rules.post_pishtaz.allowedProvinces),
    tipax: listToCsv(rules.tipax.allowedProvinces),
    courier: listToCsv(rules.courier.allowedProvinces),
    in_person: listToCsv(rules.in_person.allowedProvinces),
  }));

  // Live checkout shipping simulator for quick verification
  const [simAmount, setSimAmount] = useState(1500000);
  const [simProvince, setSimProvince] = useState('خوزستان');
  const [simCity, setSimCity] = useState('اهواز');

  const isDirty = JSON.stringify(rules) !== savedSnapshot;
  const settingsReady = settingsStatus === 'ready';

  useEffect(() => {
    if (settingsStatus !== 'ready') return;
    if (hydratedRef.current && isDirty) return;
    const next = shippingSettings(settings.shipping, settings.general);
    setRules(next);
    setSavedSnapshot(JSON.stringify(next));
    setCityInputs({
      post_pishtaz: listToCsv(next.post_pishtaz.allowedCities),
      tipax: listToCsv(next.tipax.allowedCities),
      courier: listToCsv(next.courier.allowedCities),
      in_person: listToCsv(next.in_person.allowedCities),
    });
    setProvinceInputs({
      post_pishtaz: listToCsv(next.post_pishtaz.allowedProvinces),
      tipax: listToCsv(next.tipax.allowedProvinces),
      courier: listToCsv(next.courier.allowedProvinces),
      in_person: listToCsv(next.in_person.allowedProvinces),
    });
    hydratedRef.current = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings.shipping, settings.general, settingsStatus]);

  function change(id: ShippingId, patch: Partial<ShippingRule>) {
    setRules((current) => ({ ...current, [id]: { ...current[id], ...patch } }));
  }

  function setDefaultMethod(id: ShippingId) {
    setRules((current) => {
      const next = { ...current };
      for (const mId of methodIds) {
        next[mId] = { ...next[mId], isDefault: mId === id };
      }
      return next;
    });
  }

  const enabledCount = useMemo(
    () => methodIds.filter((id) => rules[id].enabled).length,
    [rules],
  );
  const activeDefaultId = useMemo(() => defaultShippingMethodId(rules), [rules]);

  const persistShipping = async () => {
    if (!settingsReady) {
      toast.error('تنظیمات ارسال هنوز از سرور بارگذاری نشده است.');
      return;
    }
    const normalized: ShippingSettings = {
      post_pishtaz: {
        ...rules.post_pishtaz,
        title: rules.post_pishtaz.title.trim(),
        description: rules.post_pishtaz.description.trim(),
        estimatedDelivery: (rules.post_pishtaz.estimatedDelivery ?? '').trim(),
        originProvince: (rules.post_pishtaz.originProvince ?? 'خوزستان').trim(),
        allowedCities: csvToList(cityInputs.post_pishtaz),
        allowedProvinces: csvToList(provinceInputs.post_pishtaz),
      },
      tipax: {
        ...rules.tipax,
        title: rules.tipax.title.trim(),
        description: rules.tipax.description.trim(),
        estimatedDelivery: (rules.tipax.estimatedDelivery ?? '').trim(),
        originProvince: (rules.tipax.originProvince ?? 'خوزستان').trim(),
        allowedCities: csvToList(cityInputs.tipax),
        allowedProvinces: csvToList(provinceInputs.tipax),
      },
      courier: {
        ...rules.courier,
        title: rules.courier.title.trim(),
        description: rules.courier.description.trim(),
        estimatedDelivery: (rules.courier.estimatedDelivery ?? '').trim(),
        originProvince: (rules.courier.originProvince ?? 'خوزستان').trim(),
        allowedCities: csvToList(cityInputs.courier),
        allowedProvinces: csvToList(provinceInputs.courier),
      },
      in_person: {
        ...rules.in_person,
        title: rules.in_person.title.trim(),
        description: rules.in_person.description.trim(),
        estimatedDelivery: (rules.in_person.estimatedDelivery ?? '').trim(),
        pickupAddress: (rules.in_person.pickupAddress ?? '').trim(),
        allowedCities: csvToList(cityInputs.in_person),
        allowedProvinces: csvToList(provinceInputs.in_person),
      },
    };

    if (!validShipping(normalized)) {
      toast.error('حداقل یک روش فعال با عنوان، هزینه و بازه مبلغ معتبر لازم است.');
      return;
    }

    setSaving(true);
    try {
      const response = await fetch(apiBase + '/admin/settings', {
        method: 'PATCH',
        headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
        body: JSON.stringify({ key: 'shipping', value: normalized }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(typeof payload?.message === 'string' ? payload.message : 'ذخیره تنظیمات ارسال انجام نشد.');
      }
      const persisted = shippingSettings(payload?.value ?? normalized);
      setRules(persisted);
      setSavedSnapshot(JSON.stringify(persisted));
      onSaved(persisted);
      window.dispatchEvent(new Event('site-config:refresh'));
      toast.success('تنظیمات کامل ارسال با موفقیت ذخیره شد.');
    } catch (err) {
      toast.error(err instanceof Error && err.message ? err.message : 'ذخیره تنظیمات ارسال انجام نشد.');
    } finally {
      setSaving(false);
    }
  };

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void persistShipping();
  }

  const orderedIds = orderedShippingIds(rules);

  return (
    <form onSubmit={handleSubmit} className="space-y-6 text-sm text-stone-800">
      {/* Sync guard */}
      {settingsStatus === 'loading' && (
        <div className="flex items-center gap-2.5 rounded-2xl border border-sky-200 bg-sky-50 px-5 py-3.5 text-xs font-bold text-sky-900">
          <Loader2 className="h-4 w-4 shrink-0 animate-spin text-sky-600" />
          در حال دریافت تنظیمات فعلی ارسال از سرور...
        </div>
      )}
      {settingsStatus === 'error' && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-5 py-3.5 text-xs font-bold text-rose-900">
          <span className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600" />
            دریافت تنظیمات ارسال از سرور انجام نشد.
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

      {/* Header + Summary */}
      <div className="rounded-3xl border border-stone-200/90 bg-white p-5 shadow-2xs">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="flex items-center gap-2 text-base font-black text-stone-900">
              <Truck className="h-5 w-5 text-brand" />
              مدیریت جامع روش‌ها و تعرفه‌های ارسال
            </h2>
            <p className="mt-1 text-xs leading-6 text-stone-500">
              پست پیشتاز، تیپاکس، پیک شهری و تحویل حضوری را با تعرفه درون‌استانی، ارسال رایگان، هزینه بسته‌بندی، محدودیت شهر/استان و بازه مبلغ سفارش مدیریت کنید.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="rounded-xl bg-emerald-50 px-3 py-1.5 font-bold text-emerald-700 ring-1 ring-emerald-200/70">
              {enabledCount.toLocaleString('fa-IR')} روش فعال
            </span>
            {activeDefaultId && (
              <span className="rounded-xl bg-pink-50 px-3 py-1.5 font-bold text-brand ring-1 ring-pink-200/70">
                پیش‌فرض: {rules[activeDefaultId].title}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* 4 Shipping Method Cards */}
      <div className="grid gap-5 xl:grid-cols-2">
        {methodIds.map((id) => {
          const rule = rules[id];
          const isAdvOpen = advancedOpen[id];
          return (
            <fieldset
              key={id}
              disabled={saving || !settingsReady}
              className={`min-w-0 space-y-4 rounded-3xl border bg-white p-5 shadow-2xs transition ${
                rule.enabled ? 'border-stone-200/90' : 'border-stone-200/60 bg-stone-50/40 opacity-85'
              }`}
            >
              {/* Card Header */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-3.5">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-stone-100">
                    {methodIcon(id)}
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-stone-900">{SHIPPING_METHOD_LABELS[id]}</h3>
                    <span className="text-[11px] text-stone-400">
                      {id === 'courier'
                        ? 'مناسب ارسال سریع درون‌شهری (مثلاً اهواز)'
                        : id === 'in_person'
                          ? 'تحویل مستقیم در فروشگاه بدون هزینه پست'
                          : id === 'tipax'
                            ? 'ارسال بین‌شهری با تیپاکس'
                            : 'ارسال سراسری با شرکت ملی پست'}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={!rule.enabled}
                    onClick={() => setDefaultMethod(id)}
                    title="انتخاب به‌عنوان روش پیش‌فرض در تسویه‌حساب"
                    className={`inline-flex min-h-9 cursor-pointer items-center gap-1 rounded-xl border px-2.5 py-1.5 text-[11px] font-bold transition disabled:cursor-not-allowed disabled:opacity-40 ${
                      rule.isDefault
                        ? 'border-amber-300 bg-amber-50 text-amber-800'
                        : 'border-stone-200 bg-white text-stone-500 hover:border-amber-200 hover:text-amber-700'
                    }`}
                  >
                    <Star className={`h-3 w-3 ${rule.isDefault ? 'fill-amber-500 text-amber-500' : ''}`} />
                    {rule.isDefault ? 'پیش‌فرض' : 'انتخاب پیش‌فرض'}
                  </button>

                  <label className="flex min-h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-stone-200 bg-stone-50 px-2.5 py-1.5 text-xs font-bold">
                    <input
                      className="size-4 accent-brand"
                      type="checkbox"
                      checked={rule.enabled}
                      onChange={(event) => change(id, { enabled: event.target.checked })}
                    />
                    <span className={rule.enabled ? 'text-emerald-700' : 'text-stone-500'}>
                      {rule.enabled ? 'فعال' : 'غیرفعال'}
                    </span>
                  </label>
                </div>
              </div>

              {/* Core Fields */}
              <div className="grid gap-3.5 sm:grid-cols-2">
                <label className="block text-xs font-bold text-stone-700">
                  عنوان نمایشی در تسویه‌حساب
                  <input
                    className={field}
                    required
                    maxLength={60}
                    value={rule.title}
                    onChange={(event) => change(id, { title: event.target.value })}
                  />
                </label>

                <label className="block text-xs font-bold text-stone-700">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5 text-stone-400" />
                    زمان تحویل تخمینی
                  </span>
                  <input
                    className={field}
                    maxLength={80}
                    placeholder={id === 'courier' ? 'مثلاً همان روز (۲ تا ۴ ساعت)' : 'مثلاً ۲ تا ۴ روز کاری'}
                    value={rule.estimatedDelivery ?? ''}
                    onChange={(event) => change(id, { estimatedDelivery: event.target.value })}
                  />
                </label>
              </div>

              <div className="grid gap-3.5 sm:grid-cols-3">
                <label className="block text-xs font-bold text-stone-700 sm:col-span-2">
                  توضیحات کوتاه برای مشتری
                  <input
                    className={field}
                    maxLength={160}
                    placeholder="توضیح مختصر درباره بسته‌بندی یا نحوه تحویل"
                    value={rule.description}
                    onChange={(event) => change(id, { description: event.target.value })}
                  />
                </label>
                <label className="block text-xs font-bold text-stone-700">
                  اولویت نمایش
                  <input
                    className={field}
                    dir="ltr"
                    type="number"
                    min={1}
                    max={99}
                    value={rule.sortOrder ?? 1}
                    onChange={(event) =>
                      change(id, {
                        sortOrder: Number.isFinite(event.target.valueAsNumber)
                          ? Math.max(1, Math.min(99, Math.trunc(event.target.valueAsNumber)))
                          : 1,
                      })
                    }
                  />
                </label>
              </div>

              {/* Pricing Mode */}
              <div className="grid gap-3.5 sm:grid-cols-2">
                <label className="block text-xs font-bold text-stone-700">
                  نحوه دریافت کرایه
                  <CustomSelect
                    value={rule.collect ? 'collect' : 'fixed'}
                    onChange={(val) => change(id, { collect: val === 'collect' })}
                    className="mt-1.5"
                    options={[
                      { value: 'fixed', label: 'هزینه ثابت یا رایگان (در فاکتور)' },
                      { value: 'collect', label: 'پس‌کرایه در محل تحویل' },
                    ]}
                  />
                </label>

                {!rule.collect && (
                  <label className="block text-xs font-bold text-stone-700">
                    هزینه ارسال پایه (تومان — ۰ برای رایگان)
                    <input
                      className={field}
                      dir="ltr"
                      type="number"
                      required
                      min={0}
                      max={1000000000}
                      value={Number.isNaN(rule.fee) ? '' : rule.fee}
                      onChange={(event) =>
                        change(id, {
                          fee: Number.isFinite(event.target.valueAsNumber)
                            ? Math.max(0, Math.trunc(event.target.valueAsNumber))
                            : 0,
                        })
                      }
                    />
                  </label>
                )}
              </div>

              {rule.collect ? (
                <p className="rounded-xl bg-amber-50/70 px-3.5 py-2.5 text-xs leading-6 text-amber-900">
                  مشتری هزینه حمل را هنگام تحویل بسته مستقیماً به مامور ارسال می‌پردازد؛ مبلغی به جمع فاکتور سایت اضافه نمی‌شود.
                </p>
              ) : (
                <div className="space-y-3 rounded-2xl border border-stone-100 bg-stone-50/70 p-3.5">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="block text-xs font-bold text-stone-700">
                      هزینه بسته‌بندی / بیمه (اختیاری)
                      <input
                        className={field}
                        dir="ltr"
                        type="number"
                        min={0}
                        max={1000000000}
                        placeholder="0"
                        value={rule.packagingFee ?? 0}
                        onChange={(event) =>
                          change(id, {
                            packagingFee: Number.isFinite(event.target.valueAsNumber)
                              ? Math.max(0, Math.trunc(event.target.valueAsNumber))
                              : 0,
                          })
                        }
                      />
                    </label>

                    <div className="flex flex-col justify-end">
                      <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-xs font-bold text-stone-700">
                        <input
                          className="size-4 accent-brand"
                          type="checkbox"
                          checked={rule.freeFrom !== null}
                          onChange={(event) =>
                            change(id, { freeFrom: event.target.checked ? 2000000 : null })
                          }
                        />
                        ارسال رایگان از حداقل خرید
                      </label>
                    </div>
                  </div>

                  {rule.freeFrom !== null && (
                    <label className="block text-xs font-bold text-stone-700">
                      حداقل مبلغ سبد برای ارسال رایگان (تومان — پس از تخفیف)
                      <input
                        className={field}
                        dir="ltr"
                        type="number"
                        required
                        min={0}
                        max={1000000000}
                        value={Number.isNaN(rule.freeFrom) ? '' : rule.freeFrom}
                        onChange={(event) =>
                          change(id, {
                            freeFrom: Number.isFinite(event.target.valueAsNumber)
                              ? Math.max(0, Math.trunc(event.target.valueAsNumber))
                              : 0,
                          })
                        }
                      />
                    </label>
                  )}

                  {/* Same-province lower rate (great for Post Pishtaz / Khuzestan) */}
                  {(id === 'post_pishtaz' || id === 'tipax') && (
                    <div className="grid gap-3 border-t border-stone-200/70 pt-3 sm:grid-cols-2">
                      <label className="block text-xs font-bold text-stone-700">
                        استان مبدأ فروشگاه
                        <input
                          className={field}
                          maxLength={60}
                          placeholder="خوزستان"
                          value={rule.originProvince ?? 'خوزستان'}
                          onChange={(event) => change(id, { originProvince: event.target.value })}
                        />
                      </label>
                      <label className="block text-xs font-bold text-stone-700">
                        تعرفه درون‌استانی (خالی = برابر تعرفه پایه)
                        <input
                          className={field}
                          dir="ltr"
                          type="number"
                          min={0}
                          max={1000000000}
                          placeholder="مثلاً 45000"
                          value={rule.sameProvinceFee ?? ''}
                          onChange={(event) =>
                            change(id, {
                              sameProvinceFee:
                                event.target.value === ''
                                  ? null
                                  : Math.max(0, Math.trunc(event.target.valueAsNumber || 0)),
                            })
                          }
                        />
                      </label>
                    </div>
                  )}
                </div>
              )}

              {/* Pickup address specifically for In-Person */}
              {id === 'in_person' && (
                <label className="block text-xs font-bold text-stone-700">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-emerald-600" />
                    آدرس فروشگاه و ساعات مراجعه حضوری (نمایش در تسویه‌حساب)
                  </span>
                  <textarea
                    rows={2}
                    maxLength={260}
                    placeholder="مثلاً: اهواز، کیانپارس... — همه‌روزه ۱۰ تا ۱۳ و ۱۷ تا ۲۱"
                    value={rule.pickupAddress ?? ''}
                    onChange={(event) => change(id, { pickupAddress: event.target.value })}
                    className={field}
                  />
                </label>
              )}

              {/* Collapsible Advanced Conditions: City/Province & Min/Max Order Amount */}
              <div className="rounded-2xl border border-stone-200/80 bg-stone-50/50">
                <button
                  type="button"
                  onClick={() => setAdvancedOpen((prev) => ({ ...prev, [id]: !prev[id] }))}
                  className="flex min-h-11 w-full cursor-pointer items-center justify-between gap-2 px-3.5 py-2.5 text-right text-xs font-bold text-stone-700"
                >
                  <span className="inline-flex min-w-0 flex-wrap items-center gap-1.5">
                    <SlidersHorizontal className="h-3.5 w-3.5 text-stone-400" />
                    محدودیت شهر/استان و بازه مبلغ سفارش
                    {(csvToList(cityInputs[id]).length > 0 ||
                      csvToList(provinceInputs[id]).length > 0 ||
                      rule.minOrderAmount ||
                      rule.maxOrderAmount) && (
                      <span className="rounded-full bg-pink-100 px-2 py-0.5 text-[10px] font-black text-brand">
                        دارای شرط
                      </span>
                    )}
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 text-stone-400 transition-transform ${isAdvOpen ? 'rotate-180' : ''}`}
                  />
                </button>

                {isAdvOpen && (
                  <div className="space-y-3 border-t border-stone-200/70 p-3.5">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <label className="block text-xs font-bold text-stone-700">
                        محدود به شهرهای خاص (با ویرگول جدا کنید)
                        <input
                          className={field}
                          placeholder={id === 'courier' ? 'مثلاً: اهواز، کارون' : 'خالی = همه شهرها'}
                          value={cityInputs[id]}
                          onChange={(event) => {
                            const val = event.target.value;
                            setCityInputs((prev) => ({ ...prev, [id]: val }));
                            change(id, { allowedCities: csvToList(val) });
                          }}
                        />
                      </label>
                      <label className="block text-xs font-bold text-stone-700">
                        محدود به استان‌های خاص (با ویرگول جدا کنید)
                        <input
                          className={field}
                          placeholder="خالی = سراسر ایران"
                          value={provinceInputs[id]}
                          onChange={(event) => {
                            const val = event.target.value;
                            setProvinceInputs((prev) => ({ ...prev, [id]: val }));
                            change(id, { allowedProvinces: csvToList(val) });
                          }}
                        />
                      </label>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <label className="block text-xs font-bold text-stone-700">
                        حداقل مبلغ سفارش (تومان — اختیاری)
                        <input
                          className={field}
                          dir="ltr"
                          type="number"
                          min={0}
                          max={1000000000}
                          placeholder="بدون حداقل"
                          value={rule.minOrderAmount ?? ''}
                          onChange={(event) =>
                            change(id, {
                              minOrderAmount:
                                event.target.value === ''
                                  ? null
                                  : Math.max(0, Math.trunc(event.target.valueAsNumber || 0)),
                            })
                          }
                        />
                      </label>
                      <label className="block text-xs font-bold text-stone-700">
                        حداکثر مبلغ سفارش (تومان — اختیاری)
                        <input
                          className={field}
                          dir="ltr"
                          type="number"
                          min={0}
                          max={1000000000}
                          placeholder="بدون سقف"
                          value={rule.maxOrderAmount ?? ''}
                          onChange={(event) =>
                            change(id, {
                              maxOrderAmount:
                                event.target.value === ''
                                  ? null
                                  : Math.max(0, Math.trunc(event.target.valueAsNumber || 0)),
                            })
                          }
                        />
                      </label>
                    </div>
                  </div>
                )}
              </div>
            </fieldset>
          );
        })}
      </div>

      {/* Live Checkout Shipping Preview / Calculator */}
      <div className="rounded-3xl border border-stone-200/90 bg-white p-5 shadow-2xs">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 text-sm font-black text-stone-900">
            <Calculator className="h-4 w-4 text-brand" />
            شبیه‌ساز زنده هزینه ارسال (تست پیش از ذخیره)
          </h3>
          <span className="text-[11px] text-stone-400">
            ببینید مشتری با مبلغ سبد و شهر دلخواه چه گزینه‌ها و تعرفه‌ای می‌بیند
          </span>
        </div>

        <div className="mb-4 grid gap-3 sm:grid-cols-3">
          <label className="block text-xs font-bold text-stone-700">
            مبلغ خالص سبد (تومان)
            <input
              type="number"
              dir="ltr"
              min={0}
              step={50000}
              value={simAmount}
              onChange={(e) => setSimAmount(Math.max(0, Math.trunc(e.target.valueAsNumber || 0)))}
              className={field}
            />
          </label>
          <label className="block text-xs font-bold text-stone-700">
            استان مشتری
            <input
              type="text"
              value={simProvince}
              onChange={(e) => setSimProvince(e.target.value)}
              className={field}
            />
          </label>
          <label className="block text-xs font-bold text-stone-700">
            شهر مشتری
            <input
              type="text"
              value={simCity}
              onChange={(e) => setSimCity(e.target.value)}
              className={field}
            />
          </label>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {orderedIds.map((id) => {
            const rule = rules[id];
            const check = isShippingRuleAvailable(rule, simAmount, {
              province: simProvince,
              city: simCity,
            });
            const fee = shippingFee(rule, simAmount, {
              province: simProvince,
              city: simCity,
            });
            return (
              <div
                key={id}
                className={`rounded-2xl border p-3.5 text-xs ${
                  check.available
                    ? 'border-emerald-200 bg-emerald-50/40'
                    : 'border-stone-200 bg-stone-50 opacity-70'
                }`}
              >
                <div className="flex items-center justify-between gap-2 font-black text-stone-900">
                  <span className="truncate">{rule.title}</span>
                  {rule.isDefault && check.available && (
                    <span className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] text-amber-800">
                      پیش‌فرض
                    </span>
                  )}
                </div>
                {check.available ? (
                  <div className="mt-2 font-bold text-emerald-700">
                    {rule.collect
                      ? 'پس‌کرایه در محل'
                      : fee === 0
                        ? 'ارسال رایگان'
                        : `${fee.toLocaleString('fa-IR')} تومان`}
                  </div>
                ) : (
                  <div className="mt-2 text-[11px] font-semibold text-rose-600">{check.reason}</div>
                )}
                {rule.estimatedDelivery && (
                  <div className="mt-1 text-[11px] text-stone-500">{rule.estimatedDelivery}</div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Unified Sticky Save Bar */}
      <AdminStickySaveBar
        saving={saving}
        disabled={!settingsReady}
        isDirty={settingsReady ? isDirty : false}
        label="ذخیره تنظیمات ارسال"
        dirtyLabel="تغییرات تنظیمات ارسال ذخیره‌نشده دارید"
        cleanLabel={settingsReady ? 'تنظیمات ارسال ذخیره شده‌اند' : 'در حال همگام‌سازی با سرور...'}
        onSave={() => void persistShipping()}
      />
    </form>
  );
}
