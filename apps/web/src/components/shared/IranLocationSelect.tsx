'use client';

import { useMemo } from 'react';
import { CustomSelect } from '@/components/admin/CustomSelect';
import { IRAN_PROVINCES, PROVINCE_NAMES } from '@/data/iran-locations';

export function IranLocationSelect({
  province,
  city,
  onProvinceChange,
  onCityChange,
  selectClassName = 'h-10 w-full rounded-xl border border-stone-200 bg-white px-3 text-base font-medium text-ink-heading outline-none focus:border-[var(--brand-primary)] sm:text-xs',
}: {
  province: string;
  city: string;
  onProvinceChange: (province: string) => void;
  onCityChange: (city: string) => void;
  selectClassName?: string;
}) {
  const cities = useMemo(() => (province ? IRAN_PROVINCES[province] || [] : []), [province]);
  const provinceOptions = useMemo(
    () => PROVINCE_NAMES.map((p) => ({ value: p, label: p })),
    [],
  );
  const cityOptions = useMemo(
    () => cities.map((c) => ({ value: c, label: c })),
    [cities],
  );
  const triggerCls = selectClassName
    ? `min-h-10 !rounded-xl !py-0 !font-medium ${selectClassName}`
    : '!h-10 !rounded-xl !bg-white !px-3 !py-0 !text-xs !font-medium';

  return (
    <>
      <div className="space-y-1">
        <label className="block text-xs font-bold text-stone-800">استان</label>
        <CustomSelect
          value={province}
          onChange={(nextProvince) => {
            onProvinceChange(nextProvince);
            const nextCities = IRAN_PROVINCES[nextProvince] || [];
            onCityChange(nextCities[0] || '');
          }}
          options={provinceOptions}
          placeholder="انتخاب استان…"
          searchable
          aria-label="استان"
          buttonClassName={triggerCls}
        />
      </div>

      <div className="space-y-1">
        <label className="block text-xs font-bold text-stone-800">شهر</label>
        {cities.length > 0 ? (
          <CustomSelect
            value={cities.includes(city) ? city : ''}
            onChange={onCityChange}
            options={cityOptions}
            placeholder="انتخاب شهر…"
            searchable
            aria-label="شهر"
            buttonClassName={triggerCls}
          />
        ) : (
          <input
            type="text"
            value={city}
            onChange={(e) => onCityChange(e.target.value)}
            placeholder="ابتدا استان را انتخاب کنید"
            className={`${selectClassName} text-base sm:text-xs`}
          />
        )}
      </div>
    </>
  );
}
