'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Download,
  Loader2,
  Move,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { AnimatePresence, motion } from 'framer-motion';

export interface VirtualTryOnPublicConfig {
  enabled: boolean;
  mode: 'overlay' | 'ai';
  buttonLabel: string;
  privacyNote: string;
  dailyLimit: number;
  requireLogin: boolean;
  allowedCategorySlugs: string[];
  hasApiKey: boolean;
}

interface VirtualTryOnModalProps {
  open: boolean;
  onClose: () => void;
  config: VirtualTryOnPublicConfig;
  productTitle: string;
  galleryImages: string[];
  initialGarmentImage: string;
  apiBase: string;
  token?: string | null;
  onAddToCart?: () => void;
}

export function VirtualTryOnModal({
  open,
  onClose,
  config,
  productTitle,
  galleryImages,
  initialGarmentImage,
  apiBase,
  token,
  onAddToCart,
}: VirtualTryOnModalProps) {
  const [activeMode, setActiveMode] = useState<'overlay' | 'ai'>(config.mode);
  const [personImage, setPersonImage] = useState<string | null>(null);
  const [garmentImage, setGarmentImage] = useState<string>(initialGarmentImage);

  // Overlay controls
  const [pos, setPos] = useState<{ x: number; y: number }>({ x: 50, y: 52 });
  const [scale, setScale] = useState<number>(82);
  const [opacity, setOpacity] = useState<number>(92);
  const [rotation, setRotation] = useState<number>(0);
  const [blendMultiply, setBlendMultiply] = useState<boolean>(true);
  const draggingRef = useRef(false);
  const stageRef = useRef<HTMLDivElement>(null);

  // AI controls
  const [generating, setGenerating] = useState(false);
  const [aiResultUrl, setAiResultUrl] = useState<string | null>(null);
  const [compareSplit, setCompareSplit] = useState<number>(50);
  const [remainingToday, setRemainingToday] = useState<number | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setActiveMode(config.mode === 'ai' && config.hasApiKey ? 'ai' : 'overlay');
      setGarmentImage(initialGarmentImage || galleryImages[0] || '');
    }
  }, [open, config.mode, config.hasApiKey, initialGarmentImage, galleryImages]);

  const handleFileSelected = (file: File | null | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('لطفاً فقط فایل تصویری (JPG, PNG, WebP) انتخاب کنید.');
      return;
    }
    if (file.size > 4.5 * 1024 * 1024) {
      toast.error('حجم تصویر نباید بیشتر از ۴.۵ مگابایت باشد.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPersonImage(reader.result);
        setAiResultUrl(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const resetOverlay = () => {
    setPos({ x: 50, y: 52 });
    setScale(82);
    setOpacity(92);
    setRotation(0);
    setBlendMultiply(true);
  };

  const updateDragPos = (clientX: number, clientY: number) => {
    if (!stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const nx = Math.max(0, Math.min(100, ((clientX - rect.left) / rect.width) * 100));
    const ny = Math.max(0, Math.min(100, ((clientY - rect.top) / rect.height) * 100));
    setPos({ x: nx, y: ny });
  };

  const handleRunAi = async () => {
    if (!personImage) {
      toast.error('ابتدا تصویر خودتان را انتخاب یا ثبت کنید.');
      return;
    }
    if (!garmentImage) {
      toast.error('تصویر محصول انتخاب نشده است.');
      return;
    }
    setGenerating(true);
    setAiResultUrl(null);
    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      };
      if (token) headers.Authorization = `Bearer ${token}`;

      const res = await fetch(`${apiBase}/try-on`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          personImage,
          garmentImage,
          productTitle,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.resultUrl) {
        toast.error(typeof data?.message === 'string' ? data.message : 'پردازش پرو مجازی هوشمند انجام نشد.');
        return;
      }
      setAiResultUrl(String(data.resultUrl));
      if (typeof data.remainingToday === 'number') {
        setRemainingToday(data.remainingToday);
      }
      toast.success('تصویر پرو مجازی با موفقیت آماده شد!');
    } catch {
      toast.error('ارتباط با سرور هوش مصنوعی برقرار نشد.');
    } finally {
      setGenerating(false);
    }
  };

  const handleDownloadOverlay = () => {
    if (!personImage || !garmentImage) return;
    const canvas = document.createElement('canvas');
    canvas.width = 720;
    canvas.height = 960;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const loadImg = (src: string, crossOrigin = false) =>
      new Promise<HTMLImageElement>((resolve, reject) => {
        const img = new Image();
        if (crossOrigin) img.crossOrigin = 'anonymous';
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = src;
      });

    loadImg(personImage)
      .then(async (pImg) => {
        ctx.fillStyle = '#fafaf9';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        const ratio = Math.max(canvas.width / pImg.width, canvas.height / pImg.height);
        const pw = pImg.width * ratio;
        const ph = pImg.height * ratio;
        ctx.drawImage(pImg, (canvas.width - pw) / 2, (canvas.height - ph) / 2, pw, ph);

        try {
          const gImg = await loadImg(garmentImage, true);
          ctx.save();
          ctx.globalAlpha = opacity / 100;
          if (blendMultiply) ctx.globalCompositeOperation = 'multiply';
          ctx.translate((pos.x / 100) * canvas.width, (pos.y / 100) * canvas.height);
          ctx.rotate((rotation * Math.PI) / 180);
          const gw = (scale / 100) * canvas.width;
          const gh = gw * (gImg.height / gImg.width);
          ctx.drawImage(gImg, -gw / 2, -gh / 2, gw, gh);
          ctx.restore();
        } catch {
          toast.error('دانلود تصویر به دلیل محدودیت دامنه تصویر محصول ممکن نشد.');
          return;
        }

        const link = document.createElement('a');
        link.download = `charghad-tryon-${Date.now()}.png`;
        link.href = canvas.toDataURL('image/png');
        link.click();
      })
      .catch(() => toast.error('خطا در ساخت تصویر پیش‌نمایش.'));
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-3 backdrop-blur-xs sm:p-5"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            onClick={(e) => e.stopPropagation()}
            dir="rtl"
            className="max-h-[94vh] w-full max-w-4xl overflow-y-auto rounded-3xl bg-white p-4 shadow-2xl sm:p-6"
          >
            {/* Header */}
            <div className="mb-4 flex items-start justify-between gap-3 border-b border-stone-100 pb-3">
              <div>
                <h2 className="flex items-center gap-2 text-base font-black text-stone-900 sm:text-lg">
                  <Sparkles className="h-5 w-5 text-[var(--brand-primary)]" />
                  {config.buttonLabel || 'پرو مجازی'} — {productTitle}
                </h2>
                <p className="mt-1 flex items-center gap-1.5 text-[11px] font-medium text-emerald-700">
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                  {config.privacyNote || 'تصویر شما کاملاً محفوظ است و روی سرور ذخیره نمی‌شود.'}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl p-2 text-stone-500 transition hover:bg-stone-100 hover:text-stone-900"
                aria-label="بستن"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Mode switcher (only show AI tab when configured & enabled) */}
            {config.mode === 'ai' && (
              <div className="mb-4 inline-flex rounded-xl border border-stone-200 bg-stone-50 p-1">
                <button
                  type="button"
                  onClick={() => setActiveMode('ai')}
                  className={`cursor-pointer rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
                    activeMode === 'ai'
                      ? 'bg-[var(--brand-primary)] text-white shadow-2xs'
                      : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  پرو هوشمند (AI)
                </button>
                <button
                  type="button"
                  onClick={() => setActiveMode('overlay')}
                  className={`cursor-pointer rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
                    activeMode === 'overlay'
                      ? 'bg-stone-900 text-white shadow-2xs'
                      : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  تست لایه‌ای فوری (آفلاین)
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              {/* Stage */}
              <div className="lg:col-span-7">
                <div
                  ref={stageRef}
                  onPointerDown={(e) => {
                    if (activeMode !== 'overlay' || !personImage) return;
                    draggingRef.current = true;
                    (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
                    updateDragPos(e.clientX, e.clientY);
                  }}
                  onPointerMove={(e) => {
                    if (!draggingRef.current || activeMode !== 'overlay') return;
                    updateDragPos(e.clientX, e.clientY);
                  }}
                  onPointerUp={() => {
                    draggingRef.current = false;
                  }}
                  className="relative aspect-[3/4] w-full select-none overflow-hidden rounded-2xl border border-stone-200 bg-stone-100"
                >
                  {!personImage ? (
                    <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
                      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white text-[var(--brand-primary)] shadow-sm">
                        <Upload className="h-7 w-7" />
                      </div>
                      <div className="text-sm font-extrabold text-stone-800">
                        عکس خودتان را انتخاب کنید
                      </div>
                      <p className="max-w-xs text-xs leading-6 text-stone-500">
                        یک عکس تمام‌قد یا نیم‌تنه با نور مناسب و روبه‌رو انتخاب کنید تا بهترین نتیجه را ببینید.
                      </p>
                      <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[var(--brand-primary)] px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[var(--brand-primary-hover)]"
                        >
                          <Upload className="h-4 w-4" /> انتخاب از گالری
                        </button>
                        <button
                          type="button"
                          onClick={() => cameraInputRef.current?.click()}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-xs font-bold text-stone-700 transition hover:bg-stone-50"
                        >
                          <Camera className="h-4 w-4" /> گرفتن عکس
                        </button>
                      </div>
                    </div>
                  ) : activeMode === 'ai' && aiResultUrl ? (
                    <div className="relative h-full w-full">
                      <img src={aiResultUrl} alt="نتیجه پرو مجازی" className="h-full w-full object-cover object-top" />
                      <div
                        className="absolute inset-0 overflow-hidden"
                        style={{ clipPath: `inset(0 ${100 - compareSplit}% 0 0)` }}
                      >
                        <img src={personImage} alt="عکس اصلی" className="h-full w-full object-cover object-top" />
                      </div>
                      <div
                        className="pointer-events-none absolute inset-y-0 w-0.5 bg-white shadow"
                        style={{ left: `${compareSplit}%` }}
                      />
                      <div className="absolute inset-x-4 bottom-3 flex items-center gap-2 rounded-xl bg-black/55 px-3 py-1.5 text-[10px] font-bold text-white backdrop-blur-md">
                        <span>قبل</span>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          value={compareSplit}
                          onChange={(e) => setCompareSplit(Number(e.target.value))}
                          className="flex-1 accent-[var(--brand-primary)]"
                        />
                        <span>بعد (پرو شده)</span>
                      </div>
                    </div>
                  ) : (
                    <>
                      <img
                        src={personImage}
                        alt="عکس کاربر"
                        className="h-full w-full object-cover object-top"
                        draggable={false}
                      />
                      {activeMode === 'overlay' && garmentImage && (
                        <img
                          src={garmentImage}
                          alt={productTitle}
                          draggable={false}
                          style={{
                            left: `${pos.x}%`,
                            top: `${pos.y}%`,
                            width: `${scale}%`,
                            opacity: opacity / 100,
                            transform: `translate(-50%, -50%) rotate(${rotation}deg)`,
                            mixBlendMode: blendMultiply ? 'multiply' : 'normal',
                          }}
                          className="pointer-events-none absolute max-w-none cursor-grab transition-[opacity] duration-75"
                        />
                      )}
                      {activeMode === 'overlay' && (
                        <div className="pointer-events-none absolute top-3 right-3 inline-flex items-center gap-1 rounded-full bg-black/55 px-2.5 py-1 text-[10px] font-bold text-white backdrop-blur-md">
                          <Move className="h-3 w-3" /> لباس را روی تصویر بکشید
                        </div>
                      )}
                      {generating && (
                        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/55 text-white backdrop-blur-xs">
                          <Loader2 className="h-8 w-8 animate-spin" />
                          <div className="text-sm font-extrabold">هوش مصنوعی در حال پرو لباس است...</div>
                          <div className="text-[11px] text-white/80">معمولاً ۱۰ تا ۲۵ ثانیه زمان می‌برد</div>
                        </div>
                      )}
                    </>
                  )}
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleFileSelected(e.target.files?.[0])}
                />
                <input
                  ref={cameraInputRef}
                  type="file"
                  accept="image/*"
                  capture="user"
                  className="hidden"
                  onChange={(e) => handleFileSelected(e.target.files?.[0])}
                />
              </div>

              {/* Controls */}
              <div className="flex flex-col gap-4 lg:col-span-5">
                {/* Photo change actions */}
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs font-bold text-stone-700 hover:bg-stone-100"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    {personImage ? 'تغییر عکس' : 'انتخاب عکس'}
                  </button>
                  <button
                    type="button"
                    onClick={() => cameraInputRef.current?.click()}
                    className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs font-bold text-stone-700 hover:bg-stone-100"
                  >
                    <Camera className="h-3.5 w-3.5" /> دوربین
                  </button>
                </div>

                {/* Product image picker */}
                {galleryImages.length > 0 && (
                  <div className="rounded-2xl border border-stone-200 bg-stone-50/70 p-3">
                    <div className="mb-2 text-[11px] font-bold text-stone-600">انتخاب تصویر محصول</div>
                    <div className="flex gap-2 overflow-x-auto pb-1">
                      {galleryImages.filter((url) => !/\.(mp4|webm|mov)(\?|$)/i.test(url)).map((url) => (
                        <button
                          key={url}
                          type="button"
                          onClick={() => {
                            setGarmentImage(url);
                            setAiResultUrl(null);
                          }}
                          className={`h-16 w-12 shrink-0 cursor-pointer overflow-hidden rounded-xl border-2 transition ${
                            garmentImage === url ? 'border-[var(--brand-primary)] ring-2 ring-[var(--brand-primary)]/20' : 'border-stone-200'
                          }`}
                        >
                          <img src={url} alt={productTitle} className="h-full w-full object-cover" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {activeMode === 'overlay' ? (
                  <div className="space-y-3 rounded-2xl border border-stone-200 bg-stone-50/70 p-3.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-extrabold text-stone-800">تنظیمات جایگذاری</span>
                      <button
                        type="button"
                        onClick={resetOverlay}
                        className="inline-flex cursor-pointer items-center gap-1 text-[10px] font-bold text-stone-500 hover:text-[var(--brand-primary)]"
                      >
                        <RotateCcw className="h-3 w-3" /> بازنشانی
                      </button>
                    </div>
                    <div>
                      <div className="mb-1 flex justify-between text-[11px] font-bold text-stone-600">
                        <span>اندازه</span>
                        <span className="font-mono">{scale}%</span>
                      </div>
                      <input type="range" min={35} max={150} value={scale} onChange={(e) => setScale(Number(e.target.value))} className="w-full accent-[var(--brand-primary)]" />
                    </div>
                    <div>
                      <div className="mb-1 flex justify-between text-[11px] font-bold text-stone-600">
                        <span>شفافیت</span>
                        <span className="font-mono">{opacity}%</span>
                      </div>
                      <input type="range" min={30} max={100} value={opacity} onChange={(e) => setOpacity(Number(e.target.value))} className="w-full accent-[var(--brand-primary)]" />
                    </div>
                    <div>
                      <div className="mb-1 flex justify-between text-[11px] font-bold text-stone-600">
                        <span>چرخش</span>
                        <span className="font-mono">{rotation}°</span>
                      </div>
                      <input type="range" min={-30} max={30} value={rotation} onChange={(e) => setRotation(Number(e.target.value))} className="w-full accent-[var(--brand-primary)]" />
                    </div>
                    <label className="flex cursor-pointer items-center gap-2 text-[11px] font-bold text-stone-700">
                      <input
                        type="checkbox"
                        checked={blendMultiply}
                        onChange={(e) => setBlendMultiply(e.target.checked)}
                        className="h-4 w-4 accent-[var(--brand-primary)]"
                      />
                      محوکردن پس‌زمینه سفید عکس محصول
                    </label>
                    {personImage && (
                      <button
                        type="button"
                        onClick={handleDownloadOverlay}
                        className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-stone-300 bg-white py-2 text-xs font-bold text-stone-700 hover:bg-stone-100"
                      >
                        <Download className="h-3.5 w-3.5" /> دانلود پیش‌نمایش
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="space-y-3 rounded-2xl border border-pink-100 bg-pink-50/50 p-4">
                    <div className="text-xs font-extrabold text-stone-900">پرو مجازی با هوش مصنوعی</div>
                    <p className="text-[11px] leading-6 text-stone-600">
                      تصویر محصول با هوش مصنوعی روی فرم بدن و نور عکس شما قرار می‌گیرد.
                      {remainingToday !== null && (
                        <span className="mr-1 font-bold text-[var(--brand-primary)]">
                          ({remainingToday.toLocaleString('fa-IR')} تست باقی‌مانده امروز)
                        </span>
                      )}
                    </p>
                    <button
                      type="button"
                      disabled={generating || !personImage}
                      onClick={() => void handleRunAi()}
                      className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[var(--brand-primary)] py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[var(--brand-primary-hover)] disabled:opacity-50"
                    >
                      {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                      {generating ? 'در حال پردازش...' : aiResultUrl ? 'اجرای دوباره پرو مجازی' : 'شروع پرو مجازی هوشمند'}
                    </button>
                    {aiResultUrl && (
                      <a
                        href={aiResultUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-stone-300 bg-white py-2 text-xs font-bold text-stone-700 hover:bg-stone-50"
                      >
                        <Download className="h-3.5 w-3.5" /> مشاهده / ذخیره تصویر
                      </a>
                    )}
                  </div>
                )}

                {onAddToCart && (
                  <button
                    type="button"
                    onClick={() => {
                      onAddToCart();
                      onClose();
                    }}
                    className="mt-auto inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-stone-900 py-3 text-xs font-black text-white transition hover:bg-[var(--brand-primary)]"
                  >
                    <ShoppingBag className="h-4 w-4" /> افزودن همین محصول به سبد خرید
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
