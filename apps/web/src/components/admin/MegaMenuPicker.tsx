'use client';

import { useState } from 'react';
import { Columns3, GalleryVerticalEnd, Images, LayoutPanelLeft, Monitor, Search, Smartphone, CircleDot } from 'lucide-react';
import { MEGA_MENU_LAYOUTS, type HeaderMegaCategory, type LiveHeaderSettings, type MegaMenuLayout } from '@/lib/header-config';
import { MegaMenu } from '@/components/v2/MegaMenu';

const icons = {
  gallery: Images, directory: Columns3, atelier: GalleryVerticalEnd,
  stories: CircleDot, finder: Search, classic: LayoutPanelLeft,
};

export function MegaMenuPicker({ header, categories, onChange, saved }: {
  header: LiveHeaderSettings;
  categories: HeaderMegaCategory[];
  onChange: (layout: MegaMenuLayout) => void;
  saved: MegaMenuLayout;
}) {
  const [mobile, setMobile] = useState(false);
  const active = MEGA_MENU_LAYOUTS.find(({ id }) => id === header.megaMenuLayout);
  return (
    <section className="overflow-hidden rounded-2xl border border-stone-200 bg-white">
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 pt-4">
        <h3 className="text-base font-black text-stone-900">طرح مگامنو</h3>
        <div className="flex gap-1 rounded-xl bg-stone-100 p-1">
          {([false, true] as const).map((small) => {
            const Icon = small ? Smartphone : Monitor;
            return (
              <button type="button" key={String(small)} aria-pressed={mobile === small}
                onClick={() => setMobile(small)}
                className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-bold text-stone-600 aria-pressed:bg-white aria-pressed:text-pink-700 aria-pressed:shadow-sm">
                <Icon size={16} />{small ? 'موبایل' : 'دسکتاپ'}
              </button>
            );
          })}
        </div>
      </div>
      <fieldset className="grid grid-cols-2 gap-2 px-5 py-4 md:grid-cols-3 xl:grid-cols-6">
        <legend className="sr-only">انتخاب طرح مگامنو</legend>
        {MEGA_MENU_LAYOUTS.map(({ id, label }) => {
          const Icon = icons[id];
          return (
            <label key={id} className="relative flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-stone-200 px-1 py-3 text-xs font-bold text-stone-700 hover:border-pink-300 has-checked:border-pink-600 has-checked:bg-pink-50 has-checked:text-pink-800 has-focus-visible:ring-2 has-focus-visible:ring-pink-500">
              <input type="radio" name="megaMenuLayout" className="absolute start-2 top-2 accent-pink-600"
                checked={header.megaMenuLayout === id} onChange={() => onChange(id)} />
              <Icon size={22} />{label}
              {saved === id && <span className="text-[10px] text-emerald-700">طرح فعلی سایت</span>}
            </label>
          );
        })}
      </fieldset>
      <p className="px-5 pb-3 text-xs leading-6 text-stone-600" aria-live="polite">
        <strong>پیش‌نمایش {active?.label} — </strong>{active?.description}
        {saved !== header.megaMenuLayout && ' برای اعمال روی سایت، «ذخیره تغییرات» را بزنید.'}
      </p>
      {(!header.navItems.some((item) => item.isActive && item.hasMegaMenu) || !header.showMobileMenu) && (
        <p className="px-5 pb-3 text-xs text-amber-800">
          {!header.showMobileMenu ? 'منوی موبایل غیرفعال است. ' : ''}
          {!header.navItems.some((item) => item.isActive && item.hasMegaMenu) && 'برای نمایش روی دسکتاپ، مگامنو را برای یکی از گزینه‌های فعال منو روشن کنید.'}
        </p>
      )}
      <div className="overflow-x-auto bg-stone-100 p-3">
        <div className={mobile ? 'mx-auto max-w-[280px]' : 'mx-auto min-w-[940px] max-w-[1180px]'}>
          <div key={header.megaMenuLayout + String(mobile)} className="max-h-[55dvh] overflow-y-auto rounded-2xl border border-stone-200 bg-white shadow-sm">
            <MegaMenu header={header} categories={categories} />
          </div>
        </div>
      </div>
    </section>
  );
}
