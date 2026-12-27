'use client';

import { useEffect, useState } from 'react';
import { Loader2, Ruler, Sparkles, X } from 'lucide-react';
import type { AuthUser } from '@/context/AuthContext';
import { useSiteConfig } from '@/context/SiteConfigContext';

function recommendChadorSize(heightCm: number, fitPreference?: string | null): string {
  let eff = heightCm;
  if (fitPreference === 'TALL_HEELS') eff += 5;
  if (fitPreference === 'LOOSE') eff += 3;
  if (eff <= 152) return '150';
  if (eff <= 158) return '155';
  if (eff <= 163) return '160';
  if (eff <= 168) return '165';
  if (eff <= 173) return '170';
  return '175';
}

export function FirstLoginWelcomeCard({
  user,
  onUpdateProfile,
  onSaveSizeProfile,
}: {
  user: AuthUser;
  onUpdateProfile: (data: { firstName?: string; lastName?: string; email?: string }) => Promise<boolean>;
  onSaveSizeProfile: (data: { heightCm: number; fitPreference: string; preferredStyle: string }) => Promise<string | null>;
}) {
  const { auth: authSettings } = useSiteConfig();
  const needsName = authSettings.welcomeAskName && !user.firstName?.trim();
  const needsHeight = authSettings.welcomeAskHeight && !user.heightCm;
  const heightPresets = authSettings.welcomeHeightPresets;
  const storageKey = `charghad_welcome_dismissed_${user.id}`;

  const [dismissed, setDismissed] = useState(true);
  const [firstName, setFirstName] = useState(user.firstName || '');
  const [heightInput, setHeightInput] = useState(user.heightCm ? String(user.heightCm) : '');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    try {
      setDismissed(window.localStorage.getItem(storageKey) === '1');
    } catch {
      setDismissed(false);
    }
  }, [storageKey]);

  useEffect(() => {
    if (user.firstName && !firstName) setFirstName(user.firstName);
    if (user.heightCm && !heightInput) setHeightInput(String(user.heightCm));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user.firstName, user.heightCm]);

  if (!authSettings.welcomeCardEnabled || dismissed || (!needsName && !needsHeight)) return null;

  const parsedHeight = Number(heightInput.replace(/[۰-۹٠-٩]/g, (d) => String(d.charCodeAt(0) % 16)).replace(/\D/g, ''));
  const validHeight = parsedHeight >= 135 && parsedHeight <= 205;
  const suggestedSize = validHeight ? recommendChadorSize(parsedHeight, user.fitPreference) : null;

  const handleDismiss = () => {
    setDismissed(true);
    try {
      window.localStorage.setItem(storageKey, '1');
    } catch {
      // ignore storage errors
    }
  };

  const handleSave = async () => {
    const cleanName = firstName.trim();
    if (!cleanName && !validHeight) {
      handleDismiss();
      return;
    }
    setSaving(true);
    try {
      let ok = true;
      if (needsName && cleanName) {
        ok = (await onUpdateProfile({ firstName: cleanName, lastName: user.lastName || undefined, email: user.email || undefined })) && ok;
      }
      if (needsHeight && validHeight) {
        const res = await onSaveSizeProfile({
          heightCm: parsedHeight,
          fitPreference: user.fitPreference || 'STANDARD',
          preferredStyle: user.preferredStyle || 'BOTH',
        });
        if (!res) ok = false;
      }
      if (ok) handleDismiss();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="relative overflow-hidden rounded-3xl border border-pink-200/80 bg-gradient-to-l from-pink-50/90 via-white to-amber-50/60 p-5 shadow-xs sm:p-6">
      <button
        type="button"
        aria-label="بستن پیام خوشامدگویی"
        onClick={handleDismiss}
        className="absolute left-3.5 top-3.5 cursor-pointer rounded-full p-1.5 text-stone-400 transition hover:bg-stone-200/60 hover:text-stone-700"
      >
        <X className="h-4 w-4" />
      </button>

      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-1 pl-8 lg:pl-0">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[var(--brand-primary)]/10 px-3 py-1 text-[11px] font-bold text-[var(--brand-primary)]">
            <Sparkles className="h-3.5 w-3.5" />
            <span>خوش آمدید به حجاب‌سرای چارقد</span>
          </div>
          <h3 className="text-sm font-black text-stone-900 sm:text-base">
            {authSettings.welcomeTitle}
          </h3>
          {authSettings.welcomeDescription && (
            <p className="text-xs leading-5 text-stone-600">
              {authSettings.welcomeDescription}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          {needsName && (
            <div className="sm:w-40">
              <label htmlFor="welcome-name" className="mb-1 block text-[11px] font-bold text-stone-700">
                نام شما (اختیاری)
              </label>
              <input
                id="welcome-name"
                type="text"
                placeholder="مثلاً: فاطمه"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                className="h-10 w-full rounded-xl border border-stone-200 bg-white px-3 text-xs font-semibold text-stone-900 outline-none transition focus:border-[var(--brand-primary)]"
              />
            </div>
          )}

          {needsHeight && (
            <div className="sm:w-52">
              <div className="mb-1 flex items-center justify-between">
                <label htmlFor="welcome-height" className="inline-flex items-center gap-1 text-[11px] font-bold text-stone-700">
                  <Ruler className="h-3.5 w-3.5 text-[var(--brand-primary)]" />
                  <span>قد شما (سانتی‌متر)</span>
                </label>
                {suggestedSize && (
                  <span className="rounded-md bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700">
                    سایز {suggestedSize}
                  </span>
                )}
              </div>
              <input
                id="welcome-height"
                type="tel"
                inputMode="numeric"
                dir="ltr"
                maxLength={3}
                placeholder="163"
                value={heightInput}
                onChange={(e) =>
                  setHeightInput(
                    e.target.value
                      .replace(/[۰-۹٠-٩]/g, (d) => String(d.charCodeAt(0) % 16))
                      .replace(/\D/g, '')
                      .slice(0, 3),
                  )
                }
                className="h-10 w-full rounded-xl border border-stone-200 bg-white px-3 text-center text-sm font-black text-stone-900 outline-none transition focus:border-[var(--brand-primary)]"
              />
              <div className="mt-1.5 flex items-center gap-1">
                {heightPresets.map((h) => (
                  <button
                    key={h}
                    type="button"
                    onClick={() => setHeightInput(String(h))}
                    className={`flex-1 cursor-pointer rounded-lg py-0.5 text-[10px] font-bold transition ${
                      parsedHeight === h
                        ? 'bg-[#1C1917] text-white'
                        : 'bg-white text-stone-600 ring-1 ring-stone-200 hover:ring-[var(--brand-primary)]'
                    }`}
                  >
                    {h.toLocaleString('fa-IR')}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={saving || (!firstName.trim() && !validHeight)}
              onClick={() => void handleSave()}
              className="inline-flex h-10 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-gradient-to-l from-[var(--brand-primary)] to-[var(--brand-primary-hover)] px-4 text-xs font-bold text-white shadow-sm transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>ذخیره</span>
            </button>
            <button
              type="button"
              onClick={handleDismiss}
              className="h-10 shrink-0 cursor-pointer rounded-xl px-2.5 text-xs font-semibold text-stone-500 transition hover:bg-stone-100 hover:text-stone-800"
            >
              بعداً
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
