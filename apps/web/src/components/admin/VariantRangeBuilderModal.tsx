'use client';

import { useEffect, useMemo, useState } from 'react';
import { Check, Plus, Ruler, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';

export type RangeDimension = 'height' | 'size';

export interface VariantRangePreset {
  id: string;
  label: string;
  dimension: RangeDimension;
  from: number;
  to: number;
  step: number;
  prefix: string;
  isBuiltIn?: boolean;
}

const PRESETS_STORAGE_KEY = 'charghad_variant_range_presets_v1';

const BUILT_IN_PRESETS: VariantRangePreset[] = [
  {
    id: 'builtin-manteau-38-50',
    label: 'سایز مانتو/عبایی (۳۸ تا ۵۰، گام ۲)',
    dimension: 'size',
    from: 38,
    to: 50,
    step: 2,
    prefix: 'سایز',
    isBuiltIn: true,
  },
  {
    id: 'builtin-size-1-3',
    label: 'سایز ۱ / ۲ / ۳',
    dimension: 'size',
    from: 1,
    to: 3,
    step: 1,
    prefix: 'سایز',
    isBuiltIn: true,
  },
  {
    id: 'builtin-chador-height-5',
    label: 'قد چادر (۱۴۵ تا ۱۷۵، گام ۵)',
    dimension: 'height',
    from: 145,
    to: 175,
    step: 5,
    prefix: '',
    isBuiltIn: true,
  },
  {
    id: 'builtin-abaya-height-10',
    label: 'قد مانتوعبایی (۱۳۰ تا ۱۵۰، گام ۱۰)',
    dimension: 'height',
    from: 130,
    to: 150,
    step: 10,
    prefix: '',
    isBuiltIn: true,
  },
  {
    id: 'builtin-abaya-height-5',
    label: 'قد مانتوعبایی (۱۳۰ تا ۱۵۰، گام ۵)',
    dimension: 'height',
    from: 130,
    to: 150,
    step: 5,
    prefix: '',
    isBuiltIn: true,
  },
];

function toFaDigits(value: number | string): string {
  return String(value).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);
}

function normalizeAsciiDigits(value: string): string {
  return value.replace(/[۰-۹٠-٩]/g, (ch) => {
    const fi = '۰۱۲۳۴۵۶۷۸۹'.indexOf(ch);
    if (fi >= 0) return String(fi);
    const ai = '٠١٢٣٤٥٦٧٨٩'.indexOf(ch);
    return ai >= 0 ? String(ai) : ch;
  });
}

function loadCustomPresets(): VariantRangePreset[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(PRESETS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (p): p is VariantRangePreset =>
          Boolean(
            p &&
              typeof p === 'object' &&
              typeof p.id === 'string' &&
              typeof p.label === 'string' &&
              (p.dimension === 'height' || p.dimension === 'size') &&
              Number.isFinite(Number(p.from)) &&
              Number.isFinite(Number(p.to)) &&
              Number(p.step) > 0,
          ),
      )
      .map((p) => ({
        id: p.id,
        label: p.label,
        dimension: p.dimension,
        from: Number(p.from),
        to: Number(p.to),
        step: Math.max(1, Number(p.step)),
        prefix: typeof p.prefix === 'string' ? p.prefix : '',
        isBuiltIn: false,
      }));
  } catch {
    return [];
  }
}

function saveCustomPresets(list: VariantRangePreset[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PRESETS_STORAGE_KEY, JSON.stringify(list));
  } catch {
    // ignore quota errors
  }
}

export function detectSmartRangeDefaults(
  productTitle: string,
  preferredDimension?: RangeDimension,
): { dimension: RangeDimension; from: number; to: number; step: number; prefix: string } {
  const title = (productTitle || '').trim();
  const isChador = /چادر/.test(title);
  if (preferredDimension === 'height') {
    return isChador
      ? { dimension: 'height', from: 145, to: 175, step: 5, prefix: '' }
      : { dimension: 'height', from: 130, to: 150, step: 10, prefix: '' };
  }
  if (preferredDimension === 'size') {
    return { dimension: 'size', from: 38, to: 48, step: 2, prefix: 'سایز' };
  }
  if (isChador) {
    return { dimension: 'height', from: 145, to: 175, step: 5, prefix: '' };
  }
  return { dimension: 'size', from: 38, to: 48, step: 2, prefix: 'سایز' };
}

export function VariantRangeBuilderModal({
  open,
  title,
  productTitle = '',
  initialDimension,
  initialFrom,
  initialTo,
  initialStep,
  initialPrefix,
  allowDimensionSwitch = true,
  applyLabel,
  sharedSkuNote = false,
  onClose,
  onApply,
}: {
  open: boolean;
  title?: string;
  productTitle?: string;
  initialDimension?: RangeDimension;
  initialFrom?: number;
  initialTo?: number;
  initialStep?: number;
  initialPrefix?: string;
  allowDimensionSwitch?: boolean;
  applyLabel?: string;
  sharedSkuNote?: boolean;
  onClose: () => void;
  onApply: (values: string[], dimension: RangeDimension) => void | Promise<void>;
}) {
  const [dimension, setDimension] = useState<RangeDimension>('size');
  const [fromStr, setFromStr] = useState('38');
  const [toStr, setToStr] = useState('48');
  const [stepStr, setStepStr] = useState('2');
  const [prefix, setPrefix] = useState('سایز');
  const [excluded, setExcluded] = useState<Set<string>>(() => new Set());
  const [customPresets, setCustomPresets] = useState<VariantRangePreset[]>([]);
  const [newPresetName, setNewPresetName] = useState('');
  const [showSavePreset, setShowSavePreset] = useState(false);
  const [applying, setApplying] = useState(false);

  useEffect(() => {
    if (!open) return;
    setCustomPresets(loadCustomPresets());
    const defaults = detectSmartRangeDefaults(productTitle, initialDimension);
    const dim = initialDimension ?? defaults.dimension;
    setDimension(dim);
    setFromStr(String(initialFrom ?? defaults.from));
    setToStr(String(initialTo ?? defaults.to));
    setStepStr(String(initialStep ?? defaults.step));
    setPrefix(
      initialPrefix !== undefined
        ? initialPrefix
        : dim === 'size'
          ? 'سایز'
          : '',
    );
    setExcluded(new Set());
    setShowSavePreset(false);
    setNewPresetName('');
  }, [open, productTitle, initialDimension, initialFrom, initialTo, initialStep, initialPrefix]);

  const generated = useMemo(() => {
    const fromNum = Number(normalizeAsciiDigits(fromStr));
    const toNum = Number(normalizeAsciiDigits(toStr));
    const stepNum = Math.max(1, Number(normalizeAsciiDigits(stepStr)) || 1);
    if (!Number.isFinite(fromNum) || !Number.isFinite(toNum) || toNum < fromNum) {
      return { values: [] as string[], truncated: false };
    }
    const values: string[] = [];
    const maxCount = 40;
    let truncated = false;
    const cleanPrefix = prefix.trim();
    for (let current = fromNum; current <= toNum; current += stepNum) {
      if (values.length >= maxCount) {
        truncated = true;
        break;
      }
      const label =
        dimension === 'height'
          ? `${cleanPrefix ? `${cleanPrefix} ` : ''}${Math.round(current)}`
          : `${cleanPrefix ? `${cleanPrefix} ` : ''}${toFaDigits(Math.round(current))}`;
      values.push(label.trim());
    }
    return { values, truncated };
  }, [fromStr, toStr, stepStr, prefix, dimension]);

  const selectedValues = useMemo(
    () => generated.values.filter((v) => !excluded.has(v)),
    [generated.values, excluded],
  );

  if (!open) return null;

  const applyPreset = (preset: VariantRangePreset) => {
    if (allowDimensionSwitch) {
      setDimension(preset.dimension);
    }
    setFromStr(String(preset.from));
    setToStr(String(preset.to));
    setStepStr(String(preset.step));
    setPrefix(preset.prefix);
    setExcluded(new Set());
  };

  const handleSaveCustomPreset = () => {
    const name = newPresetName.trim();
    const fromNum = Number(normalizeAsciiDigits(fromStr));
    const toNum = Number(normalizeAsciiDigits(toStr));
    const stepNum = Math.max(1, Number(normalizeAsciiDigits(stepStr)) || 1);
    if (!name) {
      toast.error('یک نام کوتاه برای الگوی آماده بنویسید (مثلاً: قد چادر مجلسی).');
      return;
    }
    if (!Number.isFinite(fromNum) || !Number.isFinite(toNum) || toNum < fromNum) {
      toast.error('بازه «از» و «تا» معتبر نیست.');
      return;
    }
    const entry: VariantRangePreset = {
      id: `custom-${Date.now()}`,
      label: name,
      dimension,
      from: fromNum,
      to: toNum,
      step: stepNum,
      prefix: prefix.trim(),
      isBuiltIn: false,
    };
    const next = [...customPresets, entry];
    setCustomPresets(next);
    saveCustomPresets(next);
    setNewPresetName('');
    setShowSavePreset(false);
    toast.success(`الگوی «${name}» ذخیره شد.`);
  };

  const handleDeleteCustomPreset = (id: string) => {
    const next = customPresets.filter((p) => p.id !== id);
    setCustomPresets(next);
    saveCustomPresets(next);
  };

  const handleConfirm = async () => {
    if (selectedValues.length === 0) {
      toast.error('حداقل یک گزینه باید در پیش‌نمایش فعال باشد.');
      return;
    }
    setApplying(true);
    try {
      await onApply(selectedValues, dimension);
      onClose();
    } finally {
      setApplying(false);
    }
  };

  const allPresets = [...BUILT_IN_PRESETS, ...customPresets];

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/50 p-3 backdrop-blur-xs sm:p-5">
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-stone-100 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-pink-50 text-[var(--brand-primary)]">
              <Ruler className="h-4 w-4" />
            </div>
            <div>
              <h4 className="text-sm font-black text-stone-900">
                {title || 'تولید هوشمند بازه سایز و قدبندی'}
              </h4>
              <p className="text-[11px] text-stone-500">
                قبل از ثبت، گام افزایش را تعیین کنید و مواردی که موجود ندارید را خاموش کنید.
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="بستن"
            onClick={() => !applying && onClose()}
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl text-stone-500 hover:bg-stone-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5 text-xs">
          {/* Built-in + Saved Custom Presets */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-stone-600">الگوهای آماده (تک‌کلیکی):</span>
              <button
                type="button"
                onClick={() => setShowSavePreset((v) => !v)}
                className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-stone-100 px-2.5 py-1 text-[10px] font-bold text-stone-700 hover:bg-pink-50 hover:text-[var(--brand-primary)]"
              >
                <Plus className="h-3 w-3" />
                ذخیره تنظیم فعلی به‌عنوان الگو
              </button>
            </div>

            {showSavePreset && (
              <div className="flex flex-wrap items-center gap-2 rounded-xl border border-pink-200 bg-pink-50/50 p-2.5">
                <input
                  type="text"
                  value={newPresetName}
                  onChange={(e) => setNewPresetName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleSaveCustomPreset();
                    }
                  }}
                  placeholder="نام الگو (مثلاً: قد چادر مجلسی ۱۵۰ تا ۱۷۵)"
                  className="h-9 min-w-[200px] flex-1 rounded-lg border border-stone-200 bg-white px-3 text-xs outline-none focus:border-[var(--brand-primary)]"
                />
                <button
                  type="button"
                  onClick={handleSaveCustomPreset}
                  className="h-9 cursor-pointer rounded-lg bg-[var(--brand-primary)] px-4 text-xs font-bold text-white hover:bg-[var(--brand-primary-hover)]"
                >
                  ذخیره
                </button>
              </div>
            )}

            <div className="flex flex-wrap gap-1.5">
              {allPresets.map((preset) => (
                <div
                  key={preset.id}
                  className="inline-flex items-center overflow-hidden rounded-xl border border-stone-200 bg-stone-50"
                >
                  <button
                    type="button"
                    onClick={() => applyPreset(preset)}
                    className="cursor-pointer px-2.5 py-1.5 text-[11px] font-bold text-stone-700 transition hover:bg-pink-50 hover:text-[var(--brand-primary)]"
                  >
                    {preset.label}
                  </button>
                  {!preset.isBuiltIn && (
                    <button
                      type="button"
                      aria-label={`حذف الگوی ${preset.label}`}
                      onClick={() => handleDeleteCustomPreset(preset.id)}
                      className="cursor-pointer border-r border-stone-200 px-1.5 py-1.5 text-rose-500 hover:bg-rose-50"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Dimension + From/To/Step + Prefix */}
          <div className="grid grid-cols-2 gap-3 rounded-2xl border border-stone-200 bg-stone-50/70 p-3.5 sm:grid-cols-4">
            {allowDimensionSwitch && (
              <div className="col-span-2 flex flex-col gap-1 sm:col-span-4">
                <span className="text-[11px] font-bold text-stone-600">نوع ویژگی</span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setDimension('size');
                      setFromStr('38');
                      setToStr('48');
                      setStepStr('2');
                      setPrefix('سایز');
                      setExcluded(new Set());
                    }}
                    className={`h-9 flex-1 cursor-pointer rounded-xl text-xs font-bold transition ${
                      dimension === 'size'
                        ? 'bg-[var(--brand-primary)] text-white shadow-sm'
                        : 'border border-stone-200 bg-white text-stone-700 hover:border-[var(--brand-primary)]'
                    }`}
                  >
                    سایز لباس (مثلاً ۴۴ / ۴۶ / ۴۸)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const isChador = /چادر/.test(productTitle);
                      setDimension('height');
                      setFromStr(isChador ? '145' : '130');
                      setToStr(isChador ? '175' : '150');
                      setStepStr(isChador ? '5' : '10');
                      setPrefix('');
                      setExcluded(new Set());
                    }}
                    className={`h-9 flex-1 cursor-pointer rounded-xl text-xs font-bold transition ${
                      dimension === 'height'
                        ? 'bg-sky-600 text-white shadow-sm'
                        : 'border border-stone-200 bg-white text-stone-700 hover:border-sky-500'
                    }`}
                  >
                    قدبندی (مثلاً ۱۵۰ / ۱۵۵ / ۱۶۰)
                  </button>
                </div>
              </div>
            )}

            <label className="space-y-1">
              <span className="text-[11px] font-bold text-stone-600">از</span>
              <input
                type="text"
                inputMode="numeric"
                dir="ltr"
                value={fromStr}
                onChange={(e) => {
                  setFromStr(normalizeAsciiDigits(e.target.value).replace(/[^\d]/g, ''));
                  setExcluded(new Set());
                }}
                className="h-9 w-full rounded-xl border border-stone-200 bg-white px-3 text-center font-mono text-xs font-bold outline-none focus:border-[var(--brand-primary)]"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] font-bold text-stone-600">تا</span>
              <input
                type="text"
                inputMode="numeric"
                dir="ltr"
                value={toStr}
                onChange={(e) => {
                  setToStr(normalizeAsciiDigits(e.target.value).replace(/[^\d]/g, ''));
                  setExcluded(new Set());
                }}
                className="h-9 w-full rounded-xl border border-stone-200 bg-white px-3 text-center font-mono text-xs font-bold outline-none focus:border-[var(--brand-primary)]"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] font-bold text-stone-600">گام (فاصله)</span>
              <input
                type="text"
                inputMode="numeric"
                dir="ltr"
                value={stepStr}
                onChange={(e) => {
                  setStepStr(normalizeAsciiDigits(e.target.value).replace(/[^\d]/g, ''));
                  setExcluded(new Set());
                }}
                className="h-9 w-full rounded-xl border border-stone-200 bg-white px-3 text-center font-mono text-xs font-bold outline-none focus:border-[var(--brand-primary)]"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] font-bold text-stone-600">پیشوند برچسب</span>
              <input
                type="text"
                value={prefix}
                placeholder={dimension === 'height' ? 'خالی (فقط عدد)' : 'سایز'}
                onChange={(e) => {
                  setPrefix(e.target.value);
                  setExcluded(new Set());
                }}
                className="h-9 w-full rounded-xl border border-stone-200 bg-white px-3 text-xs font-bold outline-none focus:border-[var(--brand-primary)]"
              />
            </label>

            <div className="col-span-2 flex flex-wrap items-center gap-1.5 sm:col-span-4">
              <span className="text-[10px] font-bold text-stone-500">انتخاب سریع گام:</span>
              {[
                ['1', '+۱ (پیاپی)'],
                ['2', '+۲ (مانتو / لباس)'],
                ['5', '+۵ (قد چادر)'],
                ['10', '+۱۰ (قد عبایی)'],
              ].map(([val, lbl]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => {
                    setStepStr(val);
                    setExcluded(new Set());
                  }}
                  className={`cursor-pointer rounded-lg px-2.5 py-1 text-[10px] font-bold transition ${
                    stepStr === val
                      ? 'bg-stone-900 text-white'
                      : 'border border-stone-200 bg-white text-stone-600 hover:border-stone-400'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>

          {/* Toggleable Live Preview Chips */}
          <div className="space-y-2 rounded-2xl border border-stone-200 bg-white p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-black text-stone-800">
                پیش‌نمایش گزینه‌های نهایی ({selectedValues.length.toLocaleString('fa-IR')} از{' '}
                {generated.values.length.toLocaleString('fa-IR')} فعال)
              </span>
              {generated.values.length > 0 && (
                <div className="flex items-center gap-2 text-[10px] font-bold">
                  <button
                    type="button"
                    onClick={() => setExcluded(new Set())}
                    className="cursor-pointer text-emerald-700 hover:underline"
                  >
                    انتخاب همه
                  </button>
                  <span className="text-stone-300">|</span>
                  <button
                    type="button"
                    onClick={() => setExcluded(new Set(generated.values))}
                    className="cursor-pointer text-rose-600 hover:underline"
                  >
                    لغو همه
                  </button>
                </div>
              )}
            </div>

            {generated.values.length === 0 ? (
              <p className="rounded-xl bg-stone-50 py-5 text-center text-stone-400">
                مقادیر «از»، «تا» و «گام» را به‌درستی وارد کنید تا پیش‌نمایش ساخته شود.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {generated.values.map((label) => {
                  const isExcluded = excluded.has(label);
                  return (
                    <button
                      key={label}
                      type="button"
                      onClick={() => {
                        setExcluded((prev) => {
                          const next = new Set(prev);
                          if (next.has(label)) next.delete(label);
                          else next.add(label);
                          return next;
                        });
                      }}
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                        isExcluded
                          ? 'border-dashed border-stone-300 bg-stone-50 text-stone-400 line-through opacity-75 hover:opacity-100'
                          : dimension === 'height'
                            ? 'border-sky-300 bg-sky-50 text-sky-900 shadow-2xs hover:bg-sky-100'
                            : 'border-pink-300 bg-pink-50 text-[var(--brand-primary-hover)] shadow-2xs hover:bg-pink-100'
                      }`}
                    >
                      {!isExcluded && <Check className="h-3.5 w-3.5" />}
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>
            )}
            {generated.truncated && (
              <p className="text-[11px] font-bold text-amber-700">
                برای جلوگیری از شلوغی، حداکثر ۴۰ گزینه در هر بار نمایش داده می‌شود؛ گام را بزرگ‌تر یا بازه را کوتاه‌تر کنید.
              </p>
            )}
            {sharedSkuNote && (
              <p className="rounded-xl bg-amber-50 px-3 py-2 text-[11px] font-semibold text-amber-800">
                اگر این گزینه‌ها به یک کد پارسیک مشترک متصل باشند، موجودی همگی یکی نمایش داده می‌شود — مواردی را که موجود ندارید همین‌جا خاموش کنید.
              </p>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-stone-100 bg-stone-50/70 px-5 py-3.5">
          <button
            type="button"
            disabled={applying}
            onClick={onClose}
            className="h-10 cursor-pointer rounded-xl border border-stone-200 bg-white px-4 text-xs font-bold text-stone-700 hover:bg-stone-100 disabled:opacity-50"
          >
            انصراف
          </button>
          <button
            type="button"
            disabled={applying || selectedValues.length === 0}
            onClick={() => void handleConfirm()}
            className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl bg-[var(--brand-primary)] px-5 text-xs font-bold text-white shadow-sm shadow-pink-500/20 transition hover:bg-[var(--brand-primary-hover)] disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Check className="h-4 w-4" />
            {applying
              ? 'در حال اعمال…'
              : applyLabel || `اعمال ${selectedValues.length.toLocaleString('fa-IR')} گزینه`}
          </button>
        </div>
      </div>
    </div>
  );
}
