'use client';

import { Clock, ExternalLink, MapPin, Phone, Save, Store } from 'lucide-react';
import { CustomSelect } from '@/components/admin/CustomSelect';
import type { LocalBusinessSettings } from '@/lib/local-seo';

export function AdminLocalSeoSection({
  value,
  saving,
  onChange,
  onSave,
}: {
  value: LocalBusinessSettings;
  saving: boolean;
  onChange: (next: LocalBusinessSettings) => void;
  onSave: () => void;
}) {
  const update = (patch: Partial<LocalBusinessSettings>) => onChange({ ...value, ...patch });

  return (
    <section className="space-y-5 rounded-3xl border border-stone-200/90 bg-white p-6 shadow-2xs">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-4">
        <div>
          <h3 className="flex items-center gap-2 text-base font-black text-stone-900">
            <MapPin className="h-5 w-5 text-[var(--brand-primary)]" />
            سئوی محلی (Local SEO · اسکیمای ClothingStore)
          </h3>
          <p className="mt-0.5 text-xs text-stone-500">
            اطلاعات فروشگاه حضوری را وارد کنید تا اسکیمای رسمی LocalBusiness روی صفحه اصلی و تماس با ما قرار بگیرد.
          </p>
        </div>

        <button
          type="button"
          disabled={saving}
          onClick={onSave}
          className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-xl bg-[#1C1917] px-4 py-1.5 text-xs font-bold text-white transition hover:bg-[var(--brand-primary)] disabled:opacity-50"
        >
          <Save className="h-3.5 w-3.5" />
          <span>{saving ? 'در حال ذخیره...' : 'ذخیره سئوی محلی'}</span>
        </button>
      </div>

      <label className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-stone-50/70 px-4 py-3 text-xs font-bold text-stone-900">
        <span className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={value.enabled}
            onChange={(e) => update({ enabled: e.target.checked })}
            className="h-4 w-4 accent-[var(--brand-primary)]"
          />
          <span>فعال‌سازی اسکیمای ClothingStore / LocalBusiness روی سایت</span>
        </span>
        <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${value.enabled ? 'bg-emerald-100 text-emerald-800' : 'bg-stone-200 text-stone-600'}`}>
          {value.enabled ? 'فعال' : 'غیرفعال'}
        </span>
      </label>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        <div>
          <label className="mb-1.5 block text-xs font-bold text-stone-800">نام رسمی فروشگاه</label>
          <input
            type="text"
            value={value.storeName}
            onChange={(e) => update({ storeName: e.target.value })}
            placeholder="حجاب‌سرای چارقد"
            className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-xs outline-none focus:border-[var(--brand-primary)] focus:bg-white"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-bold text-stone-800">شماره تماس فروشگاه</label>
          <input
            type="text"
            dir="ltr"
            value={value.telephone}
            onChange={(e) => update({ telephone: e.target.value })}
            placeholder="+986132221234"
            className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 font-mono text-xs outline-none focus:border-[var(--brand-primary)] focus:bg-white"
          />
        </div>

        <div>
          <span className="mb-1.5 block text-xs font-bold text-stone-800">بازه قیمتی (priceRange)</span>
          <CustomSelect
            aria-label="بازه قیمتی"
            value={value.priceRange}
            onChange={(priceRange) => update({ priceRange })}
            options={[
              { value: '$', label: '$ — اقتصادی' },
              { value: '$$', label: '$$ — متوسط / مزونی' },
              { value: '$$$', label: '$$$ — ویژه / لوکس' },
            ]}
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-bold text-stone-800">استان</label>
          <input
            type="text"
            value={value.region}
            onChange={(e) => update({ region: e.target.value })}
            placeholder="خوزستان"
            className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-xs outline-none focus:border-[var(--brand-primary)] focus:bg-white"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-bold text-stone-800">شهر</label>
          <input
            type="text"
            value={value.city}
            onChange={(e) => update({ city: e.target.value })}
            placeholder="اهواز"
            className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-xs outline-none focus:border-[var(--brand-primary)] focus:bg-white"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-bold text-stone-800">کد پستی</label>
          <input
            type="text"
            dir="ltr"
            value={value.postalCode}
            onChange={(e) => update({ postalCode: e.target.value })}
            placeholder="6135712345"
            className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 font-mono text-xs outline-none focus:border-[var(--brand-primary)] focus:bg-white"
          />
        </div>

        <div className="md:col-span-2">
          <label className="mb-1.5 block text-xs font-bold text-stone-800">نشانی کامل پستی (خیابان، پلاک، طبقه)</label>
          <input
            type="text"
            value={value.streetAddress}
            onChange={(e) => update({ streetAddress: e.target.value })}
            placeholder="خیابان نادری، پاساژ ...، طبقه ..."
            className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-xs outline-none focus:border-[var(--brand-primary)] focus:bg-white"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-bold text-stone-800">ساعات کاری (فرمت استاندارد)</label>
          <input
            type="text"
            dir="ltr"
            value={value.openingHours}
            onChange={(e) => update({ openingHours: e.target.value })}
            placeholder="Sa-Th 09:00-22:00"
            className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 font-mono text-xs outline-none focus:border-[var(--brand-primary)] focus:bg-white"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-bold text-stone-800">عرض جغرافیایی (Latitude)</label>
          <input
            type="text"
            dir="ltr"
            value={value.latitude}
            onChange={(e) => update({ latitude: e.target.value })}
            placeholder="31.3183"
            className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 font-mono text-xs outline-none focus:border-[var(--brand-primary)] focus:bg-white"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-bold text-stone-800">طول جغرافیایی (Longitude)</label>
          <input
            type="text"
            dir="ltr"
            value={value.longitude}
            onChange={(e) => update({ longitude: e.target.value })}
            placeholder="48.6706"
            className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 font-mono text-xs outline-none focus:border-[var(--brand-primary)] focus:bg-white"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-bold text-stone-800">لینک نقشه (گوگل‌مپ / نشان / بلد)</label>
          <input
            type="url"
            dir="ltr"
            value={value.mapUrl}
            onChange={(e) => update({ mapUrl: e.target.value })}
            placeholder="https://maps.google.com/?q=..."
            className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 font-mono text-xs outline-none focus:border-[var(--brand-primary)] focus:bg-white"
          />
        </div>

        <div className="md:col-span-2 lg:col-span-3">
          <label className="mb-1.5 block text-xs font-bold text-stone-800">توضیح کوتاه فروشگاه برای نقشه و اسکیما</label>
          <input
            type="text"
            value={value.description}
            onChange={(e) => update({ description: e.target.value })}
            className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-xs outline-none focus:border-[var(--brand-primary)] focus:bg-white"
          />
        </div>
      </div>

      {/* Live Preview + Map Platform Quick Links */}
      <div className="grid grid-cols-1 gap-3 rounded-2xl border border-stone-200 bg-[#FAFAF9] p-4 lg:grid-cols-12">
        <div className="space-y-1.5 lg:col-span-7">
          <div className="flex items-center gap-1.5 text-xs font-black text-stone-900">
            <Store className="h-4 w-4 text-[var(--brand-primary)]" />
            <span>{value.storeName || 'حجاب‌سرای چارقد'}</span>
            <span className="text-[11px] font-normal text-stone-500">· {value.priceRange || '$$'}</span>
          </div>
          <p className="text-[11px] text-stone-600">{value.description}</p>
          <div className="flex flex-wrap gap-x-4 gap-y-1 pt-1 text-[11px] text-stone-700">
            {(value.city || value.streetAddress) && (
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-stone-400" />
                {[value.region, value.city, value.streetAddress].filter(Boolean).join('، ')}
              </span>
            )}
            {value.telephone && (
              <span className="inline-flex items-center gap-1" dir="ltr">
                <Phone className="h-3.5 w-3.5 text-stone-400" />
                {value.telephone}
              </span>
            )}
            {value.openingHours && (
              <span className="inline-flex items-center gap-1" dir="ltr">
                <Clock className="h-3.5 w-3.5 text-stone-400" />
                {value.openingHours}
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 lg:col-span-5 lg:justify-end">
          <a
            href="https://business.google.com/"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-[11px] font-bold text-stone-700 hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)]"
          >
            گوگل مپ (GBP) <ExternalLink className="h-3 w-3" />
          </a>
          <a
            href="https://neshan.org/maps"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-[11px] font-bold text-stone-700 hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)]"
          >
            نقشه نشان <ExternalLink className="h-3 w-3" />
          </a>
          <a
            href="https://balad.ir/"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-[11px] font-bold text-stone-700 hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)]"
          >
            نقشه بلد <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      </div>
    </section>
  );
}
