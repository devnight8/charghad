'use client';

import { useState } from 'react';
import { Eye, FolderTree, Package, RotateCcw, Save, Sparkles, Tag } from 'lucide-react';
import {
  buildSeoDescription,
  buildSeoTitle,
  formatTitleWithGlobalTemplate,
  type SeoEntityTemplate,
  type SeoTemplatesConfig,
} from '@/lib/seo-templates';

type EntityKey = 'products' | 'categories' | 'tags';

const ENTITY_META: Record<
  EntityKey,
  {
    label: string;
    icon: typeof Package;
    samples: Array<{ label: string; path: string; manualTitle?: string; base: string; category?: string; fallbackDesc: string }>;
    prefixHint: string;
    suffixHint: string;
  }
> = {
  products: {
    label: 'محصولات',
    icon: Package,
    prefixHint: 'مثال: خرید و قیمت',
    suffixHint: 'مثال: | حجاب‌سرای چارقد',
    samples: [
      {
        label: 'محصول بدون عنوان سئوی دستی',
        path: '/product/chador-hosna-matte-crepe',
        base: 'چادر مدل حسنی (کرپ مات)',
        category: 'چادر مشکی',
        fallbackDesc: 'خرید اینترنتی چادر مدل حسنی (کرپ مات) با ضمانت اصالت پارچه و دوخت مزونی از حجاب‌سرای چارقد.',
      },
      {
        label: 'محصول دارای عنوان دستی تکراری',
        path: '/product/chador-bahraini',
        manualTitle: 'خرید و قیمت چادر مدل بحرینی (ندا بویینگ)',
        base: 'چادر مدل بحرینی (ندا بویینگ)',
        category: 'چادر مشکی',
        fallbackDesc: 'بررسی و خرید چادر مدل بحرینی پارچه ندا بویینگ کره.',
      },
    ],
  },
  categories: {
    label: 'دسته‌بندی‌ها',
    icon: FolderTree,
    prefixHint: 'مثال: خرید و قیمت انواع',
    suffixHint: 'مثال: | حجاب‌سرای چارقد',
    samples: [
      {
        label: 'دسته‌بندی بدون عنوان سئوی دستی',
        path: '/black-chador',
        base: 'چادر مشکی',
        fallbackDesc: 'قیمت و خرید آنلاین چادر مشکی، مقایسه مدل‌ها و مشاهده رنگ‌های موجود در حجاب‌سرای چارقد.',
      },
      {
        label: 'دسته‌بندی دارای عنوان دستی',
        path: '/abaya-manteau',
        manualTitle: 'خرید و قیمت عبا و مانتو عبایی | حجاب‌سرای چارقد',
        base: 'عبا و مانتو عبایی',
        fallbackDesc: 'جدیدترین مدل‌های عبا و مانتو عبایی مزونی.',
      },
    ],
  },
  tags: {
    label: 'برچسب‌ها',
    icon: Tag,
    prefixHint: 'مثال: خرید مدل‌های',
    suffixHint: 'مثال: | حجاب‌سرای چارقد',
    samples: [
      {
        label: 'برچسب بدون عنوان سئوی دستی',
        path: '/tag/crepe-fabric',
        base: 'پارچه کرپ',
        fallbackDesc: 'مشاهده و خرید جدیدترین مدل‌های پارچه کرپ با ضمانت اصالت در حجاب‌سرای چارقد.',
      },
    ],
  },
};

function charBadgeClass(len: number, maxGood: number, maxWarn: number): string {
  if (len === 0) return 'bg-stone-100 text-stone-500';
  if (len <= maxGood) return 'bg-emerald-50 text-emerald-700';
  if (len <= maxWarn) return 'bg-amber-50 text-amber-700';
  return 'bg-rose-50 text-rose-700';
}

export function AdminSeoTemplatesSection({
  templates,
  titleTemplate,
  saving,
  onChange,
  onSave,
}: {
  templates: SeoTemplatesConfig;
  titleTemplate: string;
  saving: boolean;
  onChange: (next: SeoTemplatesConfig) => void;
  onSave: () => void;
}) {
  const [activeEntity, setActiveEntity] = useState<EntityKey>('products');
  const current = templates[activeEntity];
  const meta = ENTITY_META[activeEntity];

  const updateCurrent = (patch: Partial<SeoEntityTemplate>) => {
    onChange({
      ...templates,
      [activeEntity]: { ...current, ...patch },
    });
  };

  const resetCurrent = () => {
    updateCurrent({
      titlePrefix: '',
      titleSuffix: '',
      descPrefix: '',
      descSuffix: '',
      applyMode: 'fallback',
      dedupe: true,
    });
  };

  const insertToken = (field: 'titlePrefix' | 'titleSuffix' | 'descPrefix' | 'descSuffix', token: string) => {
    const val = current[field];
    const next = val ? `${val.trimEnd()} ${token}` : token;
    updateCurrent({ [field]: next });
  };

  return (
    <section className="space-y-5 rounded-3xl border border-stone-200/90 bg-white p-6 shadow-2xs">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-4">
        <div>
          <h3 className="flex items-center gap-2 text-base font-black text-stone-900">
            <Sparkles className="h-5 w-5 text-[var(--brand-primary)]" />
            الگوی سراسری عنوان و متای محصولات، دسته‌بندی‌ها و برچسب‌ها
          </h3>
          <p className="mt-0.5 text-xs text-stone-500">
            با یک تنظیم، عبارت دلخواه (مثل «خرید و قیمت») را قبل یا بعد از عنوان و توضیحات همه صفحات اضافه کنید.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={resetCurrent}
            className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs font-bold text-stone-600 transition hover:bg-stone-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>پاک کردن این تب</span>
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={onSave}
            className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-xl bg-[#1C1917] px-4 py-1.5 text-xs font-bold text-white transition hover:bg-[var(--brand-primary)] disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" />
            <span>{saving ? 'در حال ذخیره...' : 'ذخیره الگوها'}</span>
          </button>
        </div>
      </div>

      {/* Entity Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-2xl bg-stone-100 p-1 text-xs font-bold">
          {(['products', 'categories', 'tags'] as EntityKey[]).map((key) => {
            const Icon = ENTITY_META[key].icon;
            const active = activeEntity === key;
            const hasRule = Boolean(
              templates[key].titlePrefix.trim() ||
                templates[key].titleSuffix.trim() ||
                templates[key].descPrefix.trim() ||
                templates[key].descSuffix.trim(),
            );
            return (
              <button
                key={key}
                type="button"
                onClick={() => setActiveEntity(key)}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-2 transition ${
                  active ? 'bg-white text-stone-900 shadow-2xs' : 'text-stone-500 hover:text-stone-800'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{ENTITY_META[key].label}</span>
                {hasRule ? <span className="h-1.5 w-1.5 rounded-full bg-[var(--brand-primary)]" /> : null}
              </button>
            );
          })}
        </div>

        {/* Quick presets */}
        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
          <span className="font-bold text-stone-400">پیش‌فرض سریع:</span>
          {activeEntity === 'products' ? (
            <>
              <button
                type="button"
                onClick={() => updateCurrent({ titlePrefix: 'خرید و قیمت' })}
                className="cursor-pointer rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1 font-bold text-stone-700 hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)]"
              >
                + خرید و قیمت
              </button>
              <button
                type="button"
                onClick={() => updateCurrent({ titlePrefix: 'قیمت و خرید' })}
                className="cursor-pointer rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1 font-bold text-stone-700 hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)]"
              >
                + قیمت و خرید
              </button>
            </>
          ) : null}
          {activeEntity === 'categories' ? (
            <button
              type="button"
              onClick={() => updateCurrent({ titlePrefix: 'خرید و قیمت' })}
              className="cursor-pointer rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1 font-bold text-stone-700 hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)]"
            >
              + خرید و قیمت
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => updateCurrent({ titleSuffix: '| حجاب‌سرای چارقد' })}
            className="cursor-pointer rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1 font-bold text-stone-700 hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)]"
          >
            + | حجاب‌سرای چارقد
          </button>
        </div>
      </div>

      {/* Inputs */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-xs font-bold text-stone-800">
            پیشوند عنوان متا (قبل از نام {meta.label})
          </label>
          <input
            type="text"
            value={current.titlePrefix}
            onChange={(e) => updateCurrent({ titlePrefix: e.target.value })}
            placeholder={meta.prefixHint}
            className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-xs text-stone-900 outline-none focus:border-[var(--brand-primary)] focus:bg-white focus:ring-2 focus:ring-pink-500/15"
          />
          <div className="mt-1.5 flex flex-wrap gap-1">
            {activeEntity === 'products' ? (
              <button
                type="button"
                onClick={() => insertToken('titlePrefix', '{category}')}
                className="cursor-pointer rounded-md bg-stone-100 px-2 py-0.5 font-mono text-[10px] font-bold text-stone-600 hover:bg-pink-50 hover:text-[var(--brand-primary)]"
              >
                {'{category}'}
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => insertToken('titlePrefix', '{brand}')}
              className="cursor-pointer rounded-md bg-stone-100 px-2 py-0.5 font-mono text-[10px] font-bold text-stone-600 hover:bg-pink-50 hover:text-[var(--brand-primary)]"
            >
              {'{brand}'}
            </button>
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-bold text-stone-800">
            پسوند عنوان متا (بعد از نام {meta.label})
          </label>
          <input
            type="text"
            value={current.titleSuffix}
            onChange={(e) => updateCurrent({ titleSuffix: e.target.value })}
            placeholder={meta.suffixHint}
            className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-xs text-stone-900 outline-none focus:border-[var(--brand-primary)] focus:bg-white focus:ring-2 focus:ring-pink-500/15"
          />
          <p className="mt-1.5 text-[11px] text-stone-400">
            اگر نام برند در عنوان باشد، به‌صورت خودکار دوبار اضافه نمی‌شود.
          </p>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-bold text-stone-800">
            پیشوند Meta Description (اختیاری)
          </label>
          <input
            type="text"
            value={current.descPrefix}
            onChange={(e) => updateCurrent({ descPrefix: e.target.value })}
            placeholder="مثال: ارسال سریع به سراسر ایران -"
            className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-xs text-stone-900 outline-none focus:border-[var(--brand-primary)] focus:bg-white"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-bold text-stone-800">
            پسوند Meta Description (اختیاری)
          </label>
          <input
            type="text"
            value={current.descSuffix}
            onChange={(e) => updateCurrent({ descSuffix: e.target.value })}
            placeholder="مثال: همراه با ۷ روز ضمانت تعویض سایز."
            className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-xs text-stone-900 outline-none focus:border-[var(--brand-primary)] focus:bg-white"
          />
        </div>
      </div>

      {/* Mode & Dedupe controls */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <label
          className={`flex cursor-pointer items-start gap-2.5 rounded-2xl border p-3.5 text-xs transition ${
            current.applyMode === 'fallback' ? 'border-[var(--brand-primary)] bg-pink-50/40' : 'border-stone-200 bg-stone-50/40'
          }`}
        >
          <input
            type="radio"
            name={`seo-apply-mode-${activeEntity}`}
            checked={current.applyMode === 'fallback'}
            onChange={() => updateCurrent({ applyMode: 'fallback' })}
            className="mt-0.5 accent-[var(--brand-primary)]"
          />
          <span>
            <b className="block text-stone-900">فقط روی موارد بدون Meta Title / Description دستی (پیشنهادی)</b>
            <span className="mt-0.5 block text-[11px] text-stone-500">
              عناوین اختصاصی که قبلاً دستی نوشته‌اید دست‌نخورده می‌مانند.
            </span>
          </span>
        </label>

        <label
          className={`flex cursor-pointer items-start gap-2.5 rounded-2xl border p-3.5 text-xs transition ${
            current.applyMode === 'all' ? 'border-[var(--brand-primary)] bg-pink-50/40' : 'border-stone-200 bg-stone-50/40'
          }`}
        >
          <input
            type="radio"
            name={`seo-apply-mode-${activeEntity}`}
            checked={current.applyMode === 'all'}
            onChange={() => updateCurrent({ applyMode: 'all' })}
            className="mt-0.5 accent-[var(--brand-primary)]"
          />
          <span>
            <b className="block text-stone-900">اعمال روی همه {meta.label} (حتی عناوین دستی)</b>
            <span className="mt-0.5 block text-[11px] text-stone-500">
              پیشوند و پسوند به تمام صفحات {meta.label} اضافه می‌شود.
            </span>
          </span>
        </label>
      </div>

      <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-stone-200/80 bg-stone-50/70 px-4 py-2.5 text-xs font-bold text-stone-800">
        <input
          type="checkbox"
          checked={current.dedupe}
          onChange={(e) => updateCurrent({ dedupe: e.target.checked })}
          className="h-4 w-4 accent-[var(--brand-primary)]"
        />
        <span>جلوگیری هوشمند از تکرار عبارت (مثلاً عدم تولید «خرید و قیمت خرید و قیمت...» یا تکرار نام برند)</span>
      </label>

      {/* Live Preview */}
      <div className="space-y-3 rounded-2xl border border-stone-200 bg-[#FAFAF9] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold text-stone-600">
          <span className="flex items-center gap-1.5">
            <Eye className="h-3.5 w-3.5 text-[var(--brand-primary)]" />
            پیش‌نمایش زنده خروجی نهایی در گوگل
          </span>
          <span className="text-[10px] font-normal text-stone-400">
            متغیرهای قابل استفاده: <code className="rounded bg-stone-200/60 px-1 font-mono">{'{title}'}</code>{' '}
            <code className="rounded bg-stone-200/60 px-1 font-mono">{'{category}'}</code>{' '}
            <code className="rounded bg-stone-200/60 px-1 font-mono">{'{brand}'}</code>
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {meta.samples.map((sample) => {
            const titleResolved = buildSeoTitle({
              manualTitle: sample.manualTitle,
              fallbackBase: sample.base,
              template: current,
              vars: { title: sample.base, category: sample.category, brand: 'حجاب‌سرای چارقد' },
              titleTemplate,
            });
            const finalTitle = formatTitleWithGlobalTemplate(titleResolved, titleTemplate);
            const finalDesc = buildSeoDescription({
              manualDesc: undefined,
              fallbackDesc: sample.fallbackDesc,
              template: current,
              vars: { title: sample.base, category: sample.category, brand: 'حجاب‌سرای چارقد' },
            });
            return (
              <div key={sample.path} className="space-y-1.5 rounded-xl border border-stone-200/80 bg-white p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-1 text-[10px]">
                  <span className="font-bold text-stone-500">{sample.label}</span>
                  <div className="flex items-center gap-1.5">
                    <span className={`rounded-md px-1.5 py-0.5 font-bold ${charBadgeClass(finalTitle.length, 60, 68)}`}>
                      عنوان: {finalTitle.length.toLocaleString('fa-IR')}/۶۰
                    </span>
                    <span className={`rounded-md px-1.5 py-0.5 font-bold ${charBadgeClass(finalDesc.length, 155, 165)}`}>
                      متا: {finalDesc.length.toLocaleString('fa-IR')}/۱۵۵
                    </span>
                  </div>
                </div>
                <div className="truncate text-[10px] text-stone-400" dir="ltr">
                  https://charghadhejab.com{sample.path}
                </div>
                <div className="line-clamp-2 text-sm font-bold text-[#1a0dab]">{finalTitle}</div>
                <p className="line-clamp-2 text-[11px] leading-5 text-[#4d5156]">{finalDesc}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
