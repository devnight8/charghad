'use client';

import { useState, type FormEvent } from 'react';
import { methodIds, shippingSettings, validShipping, type ShippingId, type ShippingRule, type ShippingSettings } from '@charghad/shared';
import { toast } from 'sonner';
import { CustomSelect } from '@/components/admin/CustomSelect';

const field = 'mt-2 block w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-3 text-sm outline-none focus:border-brand focus:bg-white';

export function ShippingTab({ settings, apiBase, token, onSaved }: {
  settings: Record<string, Record<string, unknown>>;
  apiBase: string;
  token: string;
  onSaved: (shipping: ShippingSettings) => void;
}) {
  const [rules, setRules] = useState(() => shippingSettings(settings.shipping, settings.general));
  const [saving, setSaving] = useState(false);

  function change(id: ShippingId, patch: Partial<ShippingRule>) {
    setRules(current => ({ ...current, [id]: { ...current[id], ...patch } }));
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!validShipping(rules)) return toast.error('حداقل یک روش فعال با عنوان و هزینه معتبر لازم است.');
    setSaving(true);
    try {
      const response = await fetch(apiBase + '/admin/settings', {
        method: 'PATCH',
        headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
        body: JSON.stringify({ key: 'shipping', value: rules }),
      });
      if (!response.ok) throw new Error();
      onSaved(rules);
      window.dispatchEvent(new Event('site-config:refresh'));
      toast.success('تنظیمات ارسال ذخیره شد');
    } catch {
      toast.error('ذخیره تنظیمات ارسال انجام نشد');
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={save} className="space-y-5 text-sm text-stone-800">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-black">تنظیمات ارسال</h2>
          <p className="mt-2 text-xs leading-6 text-stone-500">مبالغ به تومان هستند. حد نصاب ارسال رایگان بعد از تخفیف محاسبه می‌شود.</p>
        </div>
        <button disabled={saving} className="rounded-xl bg-brand px-5 py-3 font-bold text-white disabled:opacity-60">
          {saving ? 'در حال ذخیره…' : 'ذخیره تنظیمات ارسال'}
        </button>
      </div>
      <div className="grid gap-5 xl:grid-cols-2">
        {methodIds.map(id => {
          const rule = rules[id];
          return (
            <fieldset key={id} disabled={saving} className="min-w-0 space-y-5 rounded-2xl border border-stone-200 bg-white p-5">
              <div className="flex justify-between border-b border-stone-100 pb-4">
                <h3 className="font-black">{id === 'post_pishtaz' ? 'پست پیشتاز' : 'تیپاکس'}</h3>
                <label className="flex items-center gap-2">
                  <input className="size-4 accent-brand" type="checkbox" checked={rule.enabled} onChange={event => change(id, { enabled: event.target.checked })} />
                  {rule.enabled ? 'فعال' : 'غیرفعال'}
                </label>
              </div>
              <label className="block">عنوان در تسویه‌حساب
                <input className={field} required maxLength={60} value={rule.title} onChange={event => change(id, { title: event.target.value })} />
              </label>
              <label className="block">توضیحات اختیاری
                <input className={field} maxLength={160} placeholder="مثلاً تحویل طی ۲ تا ۴ روز کاری" value={rule.description} onChange={event => change(id, { description: event.target.value })} />
              </label>
              <label className="block">نحوه دریافت کرایه
                <CustomSelect
                  value={rule.collect ? 'collect' : 'fixed'}
                  onChange={(val) => change(id, { collect: val === 'collect' })}
                  className="mt-1"
                  options={[
                    { value: 'fixed', label: 'هزینه ثابت یا رایگان' },
                    { value: 'collect', label: 'پس‌کرایه در محل' },
                  ]}
                />
              </label>
              {rule.collect ? <p className="rounded-xl bg-stone-50 p-3 text-xs leading-6">مشتری کرایه را هنگام تحویل می‌پردازد. مبلغی به سفارش اضافه نمی‌شود.</p> : <>
                <label className="block">هزینه ارسال (صفر برای ارسال رایگان)
                  <input className={field} dir="ltr" type="number" required min={0} max={1000000000} value={Number.isNaN(rule.fee) ? '' : rule.fee} onChange={event => change(id, { fee: event.target.valueAsNumber })} />
                </label>
                <label className="flex items-center gap-2">
                  <input className="size-4 accent-brand" type="checkbox" checked={rule.freeFrom !== null} onChange={event => change(id, { freeFrom: event.target.checked ? 2000000 : null })} />
                  ارسال رایگان از حداقل مبلغ خرید
                </label>
                {rule.freeFrom !== null && <label className="block">حداقل خرید (تومان)
                  <input className={field} dir="ltr" type="number" required min={0} max={1000000000} value={Number.isNaN(rule.freeFrom) ? '' : rule.freeFrom} onChange={event => change(id, { freeFrom: event.target.valueAsNumber })} />
                </label>}
              </>}
            </fieldset>
          );
        })}
      </div>
    </form>
  );
}
