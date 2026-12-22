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
  const swatches = ['#ecb8c4', '#6ca69b', '#af98cc', '#e7b277'];
  const lines = (x: number, y: number, width: number, count: number, fill: string) =>
    Array.from({ length: count }, (_, i) =>
      <rect key={i} x={x} y={y + i * 8} width={width} height="3" rx="1.5" fill={fill} />);
  return (
    <svg viewBox="0 0 136 60" aria-hidden className="w-full max-w-36 rounded-lg bg-stone-50">
      {layout === 'atlas' && <>
        <path d="M6 53V25a16 16 0 0 1 32 0v28Z" fill="#ddb5b0" />
        {lines(47, 15, 25, 4, '#985770')}
        <rect x="80" width="56" height="60" fill="#511a35" />
        {lines(87, 12, 17, 5, '#f3cbd3')}{lines(111, 12, 17, 5, '#f3cbd3')}
      </>}
      {layout === 'pleats' && <>
        {Array.from({ length: 8 }, (_, i) =>
          <rect key={i} x={5 + i * 16} y="5" width="14" height="34" rx="3" fill={swatches[i % 4]} />)}
        {lines(12, 47, 110, 1, '#b38990')}
      </>}
      {layout === 'termeh' && <>
        <rect width="136" height="60" fill="#103d3c" />
        {lines(8, 12, 24, 5, '#e6bf83')}{lines(104, 12, 24, 5, '#e6bf83')}
        <path d="M41 52V24Q41 8 57 8H95V36Q95 52 79 52Z" fill="#fff6df" />
        {lines(54, 21, 28, 3, '#917141')}
      </>}
      {layout === 'journal' && <>
        <rect width="88" height="60" fill="#2e252e" />
        <path d="M0 60V20L28 0H53L24 60Z" fill="#987d84" />
        {lines(49, 24, 31, 3, '#fff')}{lines(96, 12, 32, 5, '#817772')}
      </>}
      {layout === 'bow' && <>
        {Array.from({ length: 12 }, (_, i) =>
          <rect key={i} x={56 + (i % 4) * 19} y={7 + Math.floor(i / 4) * 16} width="16" height="13" rx="4" fill={swatches[i % 4]} />)}
        {lines(9, 16, 36, 4, '#817772')}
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
            className="flex flex-wrap items-center justify-center gap-2 rounded-xl border border-stone-200 p-3 text-sm font-bold text-stone-600 aria-pressed:border-pink-600 aria-pressed:bg-pink-50 aria-pressed:text-pink-800">
            <Icon size={18} />{label}
            <span className="text-xs">{MEGA_MENU_LAYOUTS.find((layout) => layout.id === selected[id])?.label}</span>
            {saved[id] !== selected[id] && <span className="size-2 rounded-full bg-amber-500" />}
          </button>
        ))}
      </div>
      <fieldset className="grid min-w-0 grid-cols-2 gap-2 py-4 md:grid-cols-5">
        <legend className="sr-only">انتخاب طرح {mobile ? 'موبایل' : 'دسکتاپ'}</legend>
        {MEGA_MENU_LAYOUTS.map(({ id, label }) => (
          <label key={id} className="flex cursor-pointer flex-col items-center gap-2 rounded-xl border border-stone-200 p-2 text-xs font-bold text-stone-700 hover:border-pink-300 has-checked:border-pink-600 has-checked:bg-pink-50 has-checked:text-pink-800 has-focus-visible:ring-2 has-focus-visible:ring-pink-500">
            <Miniature layout={id} />
            <span className="flex items-center gap-2">
              <input type="radio" name={device + 'Layout'} value={id} className="accent-pink-600"
                checked={selected[device] === id} onChange={() => onChange(device, id)} />
              {label}
            </span>
            {saved[device] === id && <span className="text-[10px] text-emerald-700">طرح فعلی سایت</span>}
          </label>
        ))}
      </fieldset>
      <p className="pb-3 text-xs leading-6 text-stone-600" aria-live="polite">
        <strong>{active?.label} — </strong>{active?.description}. {mobile ? 'برای دیدن زیردسته‌ها، دسته را لمس کنید.' : 'نشانگر را روی هر دسته ببرید تا زیردسته‌هایش را ببینید.'}
      </p>
      {mobile && !header.showMobileMenu && <p className="pb-3 text-xs text-amber-800">منوی موبایل غیرفعال است.</p>}
      {!mobile && !header.navItems.some((item) => item.isActive && item.hasMegaMenu) && (
        <p className="pb-3 text-xs text-amber-800">برای نمایش روی دسکتاپ، مگامنو را برای یکی از گزینه‌های فعال منو روشن کنید.</p>
      )}
      <div className="overflow-x-auto rounded-xl bg-stone-100 p-3">
        <div className={mobile ? 'mx-auto max-w-[340px]' : 'mx-auto min-w-[960px] max-w-[1180px]'}>
          <div key={device + selected[device]} className="max-h-[60dvh] overflow-y-auto rounded-2xl border border-stone-200 bg-white shadow-sm">
            <MegaMenu header={header} categories={categories} device={device} />
          </div>
        </div>
      </div>
      {pending.length > 0 && (
        <p className="mt-3 text-xs font-bold text-amber-800" role="status">
          برای اعمال طرح {pending.map(({ label }) => label).join(' و ')}، «ذخیره تغییرات» را بزنید.
        </p>
      )}
    </section>
  );
}
