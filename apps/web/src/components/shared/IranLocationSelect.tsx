'use client';

import { IRAN_PROVINCES, PROVINCE_NAMES } from '@/data/iran-locations';

export function IranLocationSelect({
  province,
  city,
  onProvinceChange,
  onCityChange,
  selectClassName = 'w-full rounded-xl border border-line bg-surface px-3 py-2.5 text-xs font-medium text-ink-heading outline-none focus:border-brand focus:bg-white',
}: {
  province: string;
  city: string;
  onProvinceChange: (province: string) => void;
  onCityChange: (city: string) => void;
  selectClassName?: string;
}) {
  const cities = province ? IRAN_PROVINCES[province] || [] : [];

  return (
    <>
      <div>
        <label className="mb-1 block text-xs font-bold text-stone-700">استان</label>
        <select
          value={province}
          onChange={(e) => {
            const nextProvince = e.target.value;
            onProvinceChange(nextProvince);
            const nextCities = IRAN_PROVINCES[nextProvince] || [];
            onCityChange(nextCities[0] || '');
          }}
          className={selectClassName}
        >
          <option value="">انتخاب استان...</option>
          {PROVINCE_NAMES.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="mb-1 block text-xs font-bold text-stone-700">شهر</label>
        {cities.length > 0 ? (
          <select
            value={cities.includes(city) ? city : ''}
            onChange={(e) => onCityChange(e.target.value)}
            className={selectClassName}
          >
            <option value="">انتخاب شهر...</option>
            {cities.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        ) : (
          <input
            type="text"
            value={city}
            onChange={(e) => onCityChange(e.target.value)}
            placeholder="ابتدا استان را انتخاب کنید"
            className={selectClassName}
          />
        )}
      </div>
    </>
  );
}
