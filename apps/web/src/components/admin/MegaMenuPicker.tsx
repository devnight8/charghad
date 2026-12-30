'use client';

import { useState } from 'react';
import { Monitor, Smartphone } from 'lucide-react';
import {
  MEGA_MENU_LAYOUTS, type HeaderMegaCategory, type LiveHeaderSettings,
  type MegaMenuLayout, type MenuDevice,
} from '@/lib/header-config';
import { MegaMenu } from '@/components/v2/MegaMenu';

const devices = [
  { id: 'desktop', label: 'دسکتاپ', icon: Monitor },
  { id: 'mobile', label: 'موبایل', icon: Smartphone },
] as const;

function Miniature({ layout }: { layout: MegaMenuLayout }) {
  const lines = (x: number, y: number, width: number, count: number) =>
    Array.from({ length: count }, (_, i) =>
      <rect key={i} x={x} y={y + i * 9} width={width - (i % 3) * 3} height="2.5" rx="1.25" fill="currentColor" />);
  return (
    <svg viewBox="0 0 136 60" aria-hidden className="w-full max-w-36 rounded bg-white text-stone-400">
      {layout === 'atlas' && <>
        <rect x="68" width="68" height="60" fill="#f5f5f4" />
        {lines(38, 13, 22, 3)}{lines(78, 10, 20, 5)}{lines(106, 10, 20, 5)}
      </>}
      {layout === 'pleats' && <>
        <rect width="136" height="29" fill="#f5f5f4" />
        {[8, 33, 58, 83, 108].map((x) => <g key={x}>{lines(x, 9, 18, 2)}</g>)}
        {lines(106, 38, 21, 1)}{lines(78, 38, 18, 1)}{lines(52, 38, 18, 1)}
      </>}
      {layout === 'termeh' && <>
        <rect x="42" width="52" height="60" fill="#f5f5f4" />
        {lines(8, 10, 24, 5)}{lines(54, 14, 26, 3)}{lines(104, 10, 24, 5)}
      </>}
      {layout === 'journal' && <>
        <rect x="7" y="10" width="30" height="38" rx="3" fill="#e7e5e4" />
        {lines(46, 12, 20, 3)}{lines(78, 10, 20, 5)}{lines(106, 10, 20, 5)}
      </>}
      {layout === 'bow' && <>
        <rect x="8" y="6" width="120" height="10" rx="4" fill="#f5f5f4" />
        <circle cx="121" cy="11" r="2.5" fill="none" stroke="currentColor" />
        {lines(104, 24, 22, 3)}{lines(76, 24, 22, 3)}{lines(48, 24, 22, 3)}{lines(8, 24, 20, 2)}
      </>}
    </svg>
  );
}

export function MegaMenuPicker({ header, categories, onChange, saved }: {
  header: LiveHeaderSettings;
  categories: HeaderMegaCategory[];
  onChange: (device: MenuDevice, layout: MegaMenuLayout) => void;
  saved: Record<MenuDevice, MegaMenuLayout>;
}) {
  const [device, setDevice] = useState<MenuDevice>('desktop');
  const selected = { desktop: header.megaMenuLayout, mobile: header.mobileMegaMenuLayout };
  const active = MEGA_MENU_LAYOUTS.find(({ id }) => id === selected[device]);
  const mobile = device === 'mobile';
  const pending = devices.filter(({ id }) => selected[id] !== saved[id]);
  return (
    <section className="min-w-0 overflow-hidden rounded-2xl border border-stone-200 bg-white p-4">
      <h3 className="mb-3 text-base font-black text-stone-900">طرح مگامنو</h3>
      <div className="grid grid-cols-2 gap-2">
        {devices.map(({ id, icon: Icon, label }) => (
          <button type="button" key={id} aria-label={label} aria-pressed={device === id} onClick={() => setDevice(id)}
            className="flex flex-wrap items-center justify-center gap-2 rounded-xl border border-stone-200 p-3 text-sm font-bold text-stone-600 aria-pressed:border-stone-800 aria-pressed:bg-stone-50 aria-pressed:text-stone-900">
            <Icon size={18} />{label}
            <span className="text-xs">{MEGA_MENU_LAYOUTS.find((layout) => layout.id === selected[id])?.label}</span>
            {saved[id] !== selected[id] && <span className="size-2 rounded-full bg-stone-500" />}
          </button>
        ))}
      </div>
      <fieldset className="grid min-w-0 grid-cols-2 gap-2 py-4 md:grid-cols-3 lg:grid-cols-5">
        <legend className="sr-only">انتخاب طرح {mobile ? 'موبایل' : 'دسکتاپ'}</legend>
        {MEGA_MENU_LAYOUTS.map(({ id, label }) => (
          <label key={id} className="flex cursor-pointer flex-col items-center gap-2 rounded-xl border border-stone-200 p-2 text-xs font-bold text-stone-700 hover:border-stone-400 has-checked:border-stone-800 has-checked:text-stone-950 has-focus-visible:ring-2 has-focus-visible:ring-stone-600">
            {!mobile && <Miniature layout={id} />}
            <span className="flex items-center gap-2">
              <input type="radio" name={device + 'Layout'} value={id} className="accent-pink-600"
                checked={selected[device] === id} onChange={() => onChange(device, id)} />
              {label}
            </span>
            {saved[device] === id && <span className="text-[10px] text-stone-500">طرح فعلی سایت</span>}
          </label>
        ))}
      </fieldset>
      <p className="pb-3 text-xs leading-6 text-stone-600" aria-live="polite">
        {mobile ? active?.mobile : active?.description}.
      </p>
      {mobile && !header.showMobileMenu && <p className="pb-3 text-xs text-stone-700">منوی موبایل غیرفعال است.</p>}
      {!mobile && !header.navItems.some((item) => item.isActive && item.hasMegaMenu) && (
        <p className="pb-3 text-xs text-stone-700">برای نمایش روی دسکتاپ، مگامنو را برای یکی از گزینه‌های فعال منو روشن کنید.</p>
      )}
      {!mobile && (
        <p className="mb-1.5 text-[11px] text-stone-500 lg:hidden">
          برای دیدن پیش‌نمایش کامل دسکتاپ، کادر زیر را به چپ و راست بکشید.
        </p>
      )}
      <div className="overflow-x-auto rounded-xl bg-stone-100 p-3">
        <div className={mobile ? 'mx-auto max-w-[340px]' : 'mx-auto min-w-[960px] max-w-[1048px]'}>
          <div key={device + selected[device]} className="max-h-[60dvh] overflow-y-auto rounded-2xl border border-stone-200 bg-white shadow-sm">
            <MegaMenu header={header} categories={categories} device={device} />
          </div>
        </div>
      </div>
      {pending.length > 0 && (
        <p className="mt-3 text-xs font-bold text-stone-700" role="status">
          برای اعمال طرح {pending.map(({ label }) => label).join(' و ')}، «ذخیره تغییرات» را بزنید.
        </p>
      )}
    </section>
  );
}
