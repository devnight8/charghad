'use client';

import styles from './CustomerLogin.module.css';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import {
  ArrowRightLeft,
  Crown,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  MessageSquare,
  RotateCw,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/context/AuthContext';
import { useSiteConfig } from '@/context/SiteConfigContext';
import { PreviewGitHubLink } from '@/components/admin/PreviewGitHubLink';

const preview = process.env.NEXT_PUBLIC_PREVIEW === 'true';
const managerPhone = process.env.NEXT_PUBLIC_PREVIEW_ADMIN_PHONE || '';

/** Convert Persian/Arabic-Indic digits to Latin and normalize +98/0098/9xxxxxxxxx → 09xxxxxxxxx */
function normalizeIranMobile(raw: string): string {
  const latin = raw.replace(/[۰-۹٠-٩]/g, (d) => String(d.charCodeAt(0) % 16));
  let digits = latin.replace(/\D/g, '');
  if (digits.startsWith('0098')) {
    digits = '0' + digits.slice(4);
  } else if (digits.startsWith('98') && digits.length >= 12) {
    digits = '0' + digits.slice(2);
  } else if (digits.startsWith('9') && digits.length === 10) {
    digits = '0' + digits;
  }
  return digits.slice(0, 11);
}

function formatTimerFa(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${m}:${String(s).padStart(2, '0')}`.replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);
}

/** Extract a 6-digit OTP code from either raw digits, Persian/Arabic digits, or a full pasted SMS message */
function extractOtpDigits(raw: string): string {
  const latin = raw.replace(/[۰-۹٠-٩]/g, (d) => String(d.charCodeAt(0) % 16));
  const exactSix = latin.match(/(?:^|\D)(\d{6})(?:\D|$)/);
  if (exactSix?.[1]) return exactSix[1];
  return latin.replace(/\D/g, '').slice(0, 6);
}

function getPasswordStrength(pwd: string): { level: 0 | 1 | 2 | 3; label: string; barClass: string; textClass: string } {
  if (!pwd) return { level: 0, label: '', barClass: 'bg-stone-200', textClass: 'text-stone-400' };
  let score = 0;
  if (pwd.length >= 8) score++;
  if (/[A-Za-z]/.test(pwd) && /\d/.test(pwd)) score++;
  if (pwd.length >= 10 || /[^A-Za-z0-9]/.test(pwd)) score++;
  if (score <= 1) return { level: 1, label: 'ضعیف', barClass: 'bg-rose-500', textClass: 'text-rose-600' };
  if (score === 2) return { level: 2, label: 'متوسط', barClass: 'bg-amber-500', textClass: 'text-amber-600' };
  return { level: 3, label: 'قوی', barClass: 'bg-emerald-500', textClass: 'text-emerald-600' };
}

type OtpCredential = Credential & { code?: string };

export function CustomerLogin({
  checkout = false,
  managerOnly = false,
  modal = false,
}: {
  checkout?: boolean;
  managerOnly?: boolean;
  modal?: boolean;
}) {
  const { sendOtp, verifyOtp, loginWithPassword, registerWithPassword, sendPreviewOtp, verifyPreviewOtp } = useAuth();
  const { auth: authSettings } = useSiteConfig();
  const otpAllowed = managerOnly ? true : authSettings.otpEnabled;
  const pwdAllowed = managerOnly ? true : authSettings.passwordEnabled;
  const effectiveDefault: 'otp' | 'password' =
    authSettings.defaultMethod === 'password' && pwdAllowed
      ? 'password'
      : otpAllowed
        ? 'otp'
        : 'password';
  const [authMethod, setAuthMethod] = useState<'otp' | 'password'>(effectiveDefault);
  const [userPickedMethod, setUserPickedMethod] = useState(false);
  const [passwordMode, setPasswordMode] = useState<'login' | 'register'>('login');
  const [phone, setPhone] = useState('');
  const [phoneTouched, setPhoneTouched] = useState(false);
  const [password, setPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [resendLeft, setResendLeft] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const phoneInputRef = useRef<HTMLInputElement>(null);
  const verifyGuardRef = useRef<string>('');
  const [activeDigit, setActiveDigit] = useState(0);
  const [status, setStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [devCodeHint, setDevCodeHint] = useState<string | undefined>();
  const [pending, setPending] = useState(false);

  // Sync default method when async site settings arrive (without overriding user's manual switch)
  useEffect(() => {
    if (otpSent) return;
    if (!userPickedMethod) {
      setAuthMethod(effectiveDefault);
      return;
    }
    if (authMethod === 'otp' && !otpAllowed) setAuthMethod('password');
    if (authMethod === 'password' && !pwdAllowed) setAuthMethod('otp');
  }, [effectiveDefault, otpAllowed, pwdAllowed, authMethod, userPickedMethod, otpSent]);

  const resendSeconds = authSettings.otpResendSeconds;
  const minPasswordLen = authSettings.minPasswordLength;
  const phonePlaceholder = managerOnly ? managerPhone : authSettings.phonePlaceholder;

  const normalizedPhone = normalizeIranMobile(phone);
  const isPhoneValid = /^09\d{9}$/.test(normalizedPhone);
  const showPhoneError = phoneTouched && normalizedPhone.length > 0 && !isPhoneValid;
  const pwdStrength = getPasswordStrength(password);

  // Countdown timer for OTP resend
  useEffect(() => {
    if (!otpSent || resendLeft <= 0) return;
    const id = window.setInterval(() => {
      setResendLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [otpSent, resendLeft]);

  // Progressive enhancement: WebOTP API for Android Chrome auto-read SMS
  useEffect(() => {
    if (!authSettings.webOtpEnabled || !otpSent || authMethod !== 'otp' || status === 'success') return;
    if (typeof window === 'undefined' || !('OTPCredential' in window) || !navigator.credentials?.get) {
      return;
    }
    const ac = new AbortController();
    const creds = navigator.credentials;
    creds
      .get({
        otp: { transport: ['sms'] },
        signal: ac.signal,
      } as unknown as CredentialRequestOptions)
      .then((cred) => {
        const rawCode = (cred as OtpCredential | null)?.code ?? '';
        const digits = extractOtpDigits(rawCode);
        if (digits.length === 6) {
          if (input.current) input.current.value = digits;
          setStatus('idle');
          setErrorMsg('');
          setOtpCode(digits);
          setActiveDigit(6);
          if (verifyGuardRef.current !== digits) {
            verifyGuardRef.current = digits;
            void handleVerifyOtp(digits);
          }
        }
      })
      .catch(() => {
        // Silently ignore abort / unsupported browsers
      });

    return () => ac.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [otpSent, authMethod, authSettings.webOtpEnabled]);

  const sendOtpForNumber = async (rawNumber: string) => {
    const number = normalizeIranMobile(rawNumber);
    setPhoneTouched(true);
    if (!/^09\d{9}$/.test(number)) {
      toast.error('شماره موبایل معتبر نیست (مثال: 09123456789).');
      phoneInputRef.current?.focus();
      return;
    }
    if (managerOnly && managerPhone && number !== managerPhone) {
      toast.error('برای ورود به پنل، شمارهٔ مدیر را وارد کنید.');
      return;
    }
    setPhone(number);
    verifyGuardRef.current = '';
    setPending(true);
    setStatus('idle');
    setErrorMsg('');
    try {
      if (preview) {
        if (await sendPreviewOtp(number)) {
          setOtpSent(true);
          setOtpCode('');
          setActiveDigit(0);
          setResendLeft(resendSeconds);
        }
        return;
      }

      const result = await sendOtp(number, false);
      if (result.ok) {
        setOtpSent(true);
        setOtpCode('');
        setActiveDigit(0);
        setDevCodeHint(result.devCode);
        setResendLeft(resendSeconds);
      }
    } finally {
      setPending(false);
    }
  };

  const handleSendOtp = async (e: FormEvent) => {
    e.preventDefault();
    await sendOtpForNumber(phone);
  };

  const handleResendOtp = async () => {
    if (pending || resendLeft > 0) return;
    await sendOtpForNumber(normalizedPhone);
  };

  const handleForgotPassword = async () => {
    setAuthMethod('otp');
    setOtpSent(false);
    setOtpCode('');
    setStatus('idle');
    setErrorMsg('');
    if (isPhoneValid && !pending) {
      await sendOtpForNumber(normalizedPhone);
    } else {
      window.setTimeout(() => phoneInputRef.current?.focus(), 60);
    }
  };

  const applyOtpValue = (raw: string) => {
    const digits = extractOtpDigits(raw);
    if (digits === otpCode && digits.length < 6) return;
    setStatus('idle');
    setErrorMsg('');
    setOtpCode(digits);
    setActiveDigit(digits.length);
    if (digits.length < 6) {
      verifyGuardRef.current = '';
      return;
    }
    if (verifyGuardRef.current !== digits) {
      verifyGuardRef.current = digits;
      void handleVerifyOtp(digits);
    }
  };

  const handleVerifyOtp = async (code: string) => {
    if (pending || code.length !== 6) return;
    setPending(true);
    setStatus('idle');
    setErrorMsg('');
    const showSuccess = async () => {
      setStatus('success');
      await new Promise((resolve) => setTimeout(resolve, 900));
    };
    try {
      const number = normalizeIranMobile(phone);
      const ok = preview
        ? await verifyPreviewOtp(number, code, showSuccess)
        : await verifyOtp(number, code, false, showSuccess);
      if (!ok) {
        verifyGuardRef.current = '';
        setStatus('error');
        setErrorMsg('کد وارد شده نادرست یا منقضی است. دوباره تلاش کنید یا کد جدید بگیرید.');
        input.current?.focus();
        input.current?.select();
      }
    } finally {
      setPending(false);
    }
  };

  const handlePasswordSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const number = normalizeIranMobile(phone);
    setPhoneTouched(true);
    if (!/^09\d{9}$/.test(number)) {
      toast.error('شماره موبایل معتبر نیست (مثال: 09123456789).');
      phoneInputRef.current?.focus();
      return;
    }
    if (managerOnly && managerPhone && number !== managerPhone) {
      toast.error('برای ورود به پنل، شمارهٔ مدیر را وارد کنید.');
      return;
    }
    if (passwordMode === 'register' && password.length < minPasswordLen) {
      toast.error(`رمز عبور باید حداقل ${minPasswordLen.toLocaleString('fa-IR')} کاراکتر باشد.`);
      return;
    }
    if (password.length < 6) {
      toast.error('رمز عبور باید حداقل ۶ کاراکتر باشد.');
      return;
    }

    setPhone(number);
    verifyGuardRef.current = '';
    setPending(true);
    try {
      if (passwordMode === 'login') {
        await loginWithPassword(number, password);
      } else {
        await registerWithPassword({
          phone: number,
          password,
          firstName: firstName.trim() || undefined,
          lastName: lastName.trim() || undefined,
        });
      }
    } finally {
      setPending(false);
    }
  };

  const handlePhoneChange = (value: string) => {
    // Allow pasting +98 / spaces / Persian digits; normalize smoothly
    const rawLatin = value.replace(/[۰-۹٠-٩]/g, (d) => String(d.charCodeAt(0) % 16));
    if (rawLatin.length >= 11 || rawLatin.startsWith('+') || rawLatin.startsWith('0098') || rawLatin.includes(' ')) {
      setPhone(normalizeIranMobile(value));
    } else {
      setPhone(rawLatin.replace(/\D/g, '').slice(0, 11));
    }
  };

  const card = (
    <div className="mx-auto grid max-w-4xl overflow-hidden rounded-3xl border border-stone-200/80 bg-white shadow-2xl shadow-stone-950/25 md:grid-cols-2">
      {/* Brand Showcase Side (below form on mobile so phone input is immediately visible) */}
      <div
        className={`relative order-2 flex-col justify-between bg-gradient-to-br from-[#1C1917] via-[#27201d] to-[#141210] text-white md:order-1 md:flex ${
          authSettings.showBrandPanelOnMobile ? 'flex' : 'hidden'
        } ${modal ? 'p-5 sm:p-6 md:p-8' : 'p-6 sm:p-8'}`}
      >
        <div className="pointer-events-none absolute -left-16 -top-16 h-52 w-52 rounded-full bg-[var(--brand-primary)]/25 blur-3xl" />
        <div>
          {authSettings.brandBadge && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-3 py-1 text-[11px] font-bold text-amber-300">
              <Crown className="h-3.5 w-3.5" /> {authSettings.brandBadge}
            </span>
          )}
          <h2 className="mt-3 text-lg font-black leading-snug sm:mt-4 sm:text-2xl">
            {authSettings.brandTitle}
          </h2>
          {authSettings.brandDescription && (
            <p className="mt-1.5 text-xs leading-6 text-stone-300 sm:mt-2">
              {authSettings.brandDescription}
            </p>
          )}
        </div>

        {(authSettings.brandBullet1 || authSettings.brandBullet2) && (
          <div className="mt-5 space-y-2 text-xs text-stone-200 sm:mt-8 sm:space-y-2.5">
            {authSettings.brandBullet1 && (
              <div className="flex items-center gap-2.5 rounded-xl bg-white/5 px-3.5 py-2.5">
                <Sparkles className="h-4 w-4 shrink-0 text-[#ff5ca8]" />
                <span>{authSettings.brandBullet1}</span>
              </div>
            )}
            {authSettings.brandBullet2 && (
              <div className="flex items-center gap-2.5 rounded-xl bg-white/5 px-3.5 py-2.5">
                <ArrowRightLeft className="h-4 w-4 shrink-0 text-amber-300" />
                <span>{authSettings.brandBullet2}</span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Form Side (first on mobile) */}
      <div className="order-1 flex flex-col justify-center p-5 sm:p-8 md:order-2 md:p-10">
        <div className={`mb-5 sm:mb-6 ${modal ? 'pl-12' : ''}`}>
          <h1 className="text-xl font-black text-stone-900">
            {managerOnly ? 'ورود به پنل مدیریت' : authSettings.formTitle}
          </h1>
          <p className="mt-1 text-xs leading-5 text-stone-500">
            {otpSent ? (
              <>
                کد ۶ رقمی ارسال‌شده به شمارهٔ <bdi dir="ltr" className="font-bold text-stone-800">{normalizedPhone}</bdi> را وارد کنید.
              </>
            ) : checkout ? (
              'برای ادامهٔ تسویه وارد شوید یا حساب بسازید. سبد خرید شما حفظ می‌شود.'
            ) : preview ? (
              'شماره موبایل را وارد کنید تا کد تأیید در اعلان بالای صفحه نمایش داده شود.'
            ) : (
              authSettings.formSubtitle
            )}
          </p>
        </div>

        {preview && managerOnly && (
          <div className="mb-4">
            <PreviewGitHubLink />
          </div>
        )}

        {/* Method Switcher: OTP vs Password */}
        {!otpSent && otpAllowed && pwdAllowed && (
          <div className="mb-5 grid grid-cols-2 gap-1.5 rounded-2xl bg-stone-100 p-1">
            <button
              type="button"
              onClick={() => {
                setUserPickedMethod(true);
                setAuthMethod('otp');
              }}
              className={`flex min-h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold transition ${
                authMethod === 'otp'
                  ? 'bg-white text-stone-900 shadow-sm'
                  : 'text-stone-500 hover:text-stone-800'
              }`}
            >
              <MessageSquare className="h-3.5 w-3.5" />
              کد پیامکی
            </button>
            <button
              type="button"
              onClick={() => {
                setUserPickedMethod(true);
                setAuthMethod('password');
              }}
              className={`flex min-h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold transition ${
                authMethod === 'password'
                  ? 'bg-white text-stone-900 shadow-sm'
                  : 'text-stone-500 hover:text-stone-800'
              }`}
            >
              <KeyRound className="h-3.5 w-3.5" />
              رمز عبور
            </button>
          </div>
        )}

        {authMethod === 'password' ? (
          <form noValidate onSubmit={handlePasswordSubmit} className="space-y-3.5">
            {!managerOnly && (
              <div className="flex items-center justify-center gap-4 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setPasswordMode('login')}
                  className={`min-h-9 cursor-pointer border-b-2 px-1 pb-1 transition ${
                    passwordMode === 'login'
                      ? 'border-[var(--brand-primary)] text-[var(--brand-primary)]'
                      : 'border-transparent text-stone-400 hover:text-stone-700'
                  }`}
                >
                  ورود به حساب
                </button>
                <button
                  type="button"
                  onClick={() => setPasswordMode('register')}
                  className={`min-h-9 cursor-pointer border-b-2 px-1 pb-1 transition ${
                    passwordMode === 'register'
                      ? 'border-[var(--brand-primary)] text-[var(--brand-primary)]'
                      : 'border-transparent text-stone-400 hover:text-stone-700'
                  }`}
                >
                  ثبت‌نام جدید
                </button>
              </div>
            )}

            {passwordMode === 'register' && (
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:items-end">
                <div>
                  <label htmlFor="reg-first" className="mb-1 block text-[11px] font-bold text-stone-700">
                    نام (اختیاری)
                  </label>
                  <input
                    id="reg-first"
                    type="text"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    className="w-full rounded-2xl border border-stone-200 bg-stone-50 px-3 py-2.5 text-base text-stone-900 outline-none transition focus:border-[var(--brand-primary)] focus:bg-white sm:text-xs"
                  />
                </div>
                <div>
                  <label htmlFor="reg-last" className="mb-1 block text-[11px] font-bold text-stone-700">
                    نام خانوادگی (اختیاری)
                  </label>
                  <input
                    id="reg-last"
                    type="text"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    className="w-full rounded-2xl border border-stone-200 bg-stone-50 px-3 py-2.5 text-base text-stone-900 outline-none transition focus:border-[var(--brand-primary)] focus:bg-white sm:text-xs"
                  />
                </div>
              </div>
            )}

            <div>
              <label htmlFor="pwd-phone" className="mb-1.5 block text-xs font-bold text-stone-700">
                شماره موبایل
              </label>
              <div className="relative">
                <input
                  ref={phoneInputRef}
                  id="pwd-phone"
                  type="tel"
                  inputMode="numeric"
                  dir="ltr"
                  maxLength={14}
                  placeholder={phonePlaceholder}
                  autoComplete="tel"
                  value={phone}
                  onBlur={() => setPhoneTouched(true)}
                  onChange={(e) => handlePhoneChange(e.target.value)}
                  className={`w-full rounded-2xl border bg-stone-50 px-12 py-3 text-center text-base font-black tracking-widest text-stone-900 outline-none transition focus:bg-white focus:ring-4 focus:ring-pink-500/10 sm:text-sm ${
                    showPhoneError
                      ? 'border-rose-400 focus:border-rose-500'
                      : 'border-stone-200 focus:border-[var(--brand-primary)]'
                  }`}
                />
                {phone && (
                  <button
                    type="button"
                    aria-label="پاک کردن شماره"
                    onClick={() => {
                      setPhone('');
                      setPhoneTouched(false);
                      phoneInputRef.current?.focus();
                    }}
                    className="absolute right-1.5 top-1/2 flex h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-stone-400 hover:bg-stone-200/70 hover:text-stone-700"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
              {showPhoneError && (
                <p className="mt-1 text-[11px] font-semibold text-rose-600">
                  شماره موبایل باید ۱۱ رقم باشد و با 09 شروع شود.
                </p>
              )}
            </div>

            <div>
              <label htmlFor="login-password" className="mb-1.5 block text-xs font-bold text-stone-700">
                {passwordMode === 'register'
                  ? `انتخاب رمز عبور (حداقل ${minPasswordLen.toLocaleString('fa-IR')} کاراکتر)`
                  : 'رمز عبور'}
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  dir="ltr"
                  autoComplete={passwordMode === 'register' ? 'new-password' : 'current-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-2xl border border-stone-200 bg-stone-50 px-12 py-3 text-center text-base font-bold text-stone-900 outline-none transition focus:border-[var(--brand-primary)] focus:bg-white focus:ring-4 focus:ring-pink-500/10 sm:text-sm"
                />
                <button
                  type="button"
                  aria-label={showPassword ? 'مخفی کردن رمز' : 'نمایش رمز'}
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute left-1.5 top-1/2 flex h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-stone-400 hover:bg-stone-200/70 hover:text-stone-700"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>

              {authSettings.showPasswordStrength && passwordMode === 'register' && password.length > 0 && (
                <div className="mt-2 flex items-center gap-2">
                  <div className="grid flex-1 grid-cols-3 gap-1">
                    {[1, 2, 3].map((step) => (
                      <div
                        key={step}
                        className={`h-1.5 rounded-full transition-colors ${
                          pwdStrength.level >= step ? pwdStrength.barClass : 'bg-stone-200'
                        }`}
                      />
                    ))}
                  </div>
                  <span className={`text-[10px] font-bold ${pwdStrength.textClass}`}>{pwdStrength.label}</span>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={pending}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-gradient-to-l from-[var(--brand-primary)] to-[var(--brand-primary-hover)] py-3.5 text-sm font-bold text-white shadow-lg shadow-pink-500/20 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {pending && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>
                {pending
                  ? 'در حال بررسی…'
                  : passwordMode === 'register'
                    ? 'ساخت حساب با رمز عبور'
                    : 'ورود با رمز عبور'}
              </span>
            </button>

            {passwordMode === 'login' && authSettings.showForgotPasswordLink && otpAllowed && (
              <button
                type="button"
                disabled={pending}
                onClick={() => {
                  setUserPickedMethod(true);
                  void handleForgotPassword();
                }}
                className="min-h-10 w-full cursor-pointer py-2 text-center text-xs font-bold text-stone-500 transition hover:text-[var(--brand-primary)] disabled:opacity-50"
              >
                رمز را فراموش کرده‌ام · ورود با کد پیامکی
              </button>
            )}
          </form>
        ) : !otpSent ? (
          <form noValidate onSubmit={handleSendOtp} className="space-y-4">
            <div>
              <label htmlFor="login-phone" className="mb-1.5 block text-xs font-bold text-stone-700">
                شماره موبایل
              </label>
              <div className="relative">
                <input
                  ref={phoneInputRef}
                  id="login-phone"
                  type="tel"
                  inputMode="numeric"
                  dir="ltr"
                  maxLength={14}
                  placeholder={phonePlaceholder}
                  autoComplete="tel"
                  value={phone}
                  onBlur={() => setPhoneTouched(true)}
                  onChange={(e) => handlePhoneChange(e.target.value)}
                  className={`w-full rounded-2xl border bg-stone-50 px-12 py-3.5 text-center text-base font-black tracking-widest text-stone-900 outline-none transition focus:bg-white focus:ring-4 focus:ring-pink-500/10 sm:text-sm ${
                    showPhoneError
                      ? 'border-rose-400 focus:border-rose-500'
                      : 'border-stone-200 focus:border-[var(--brand-primary)]'
                  }`}
                />
                {phone && (
                  <button
                    type="button"
                    aria-label="پاک کردن شماره"
                    onClick={() => {
                      setPhone('');
                      setPhoneTouched(false);
                      phoneInputRef.current?.focus();
                    }}
                    className="absolute right-1.5 top-1/2 flex h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-stone-400 hover:bg-stone-200/70 hover:text-stone-700"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
              {showPhoneError && (
                <p className="mt-1.5 text-[11px] font-semibold text-rose-600">
                  شماره موبایل باید ۱۱ رقم باشد و با 09 شروع شود.
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={pending}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-gradient-to-l from-[var(--brand-primary)] to-[var(--brand-primary-hover)] py-3.5 text-sm font-bold text-white shadow-lg shadow-pink-500/20 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {pending && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>
                {pending
                  ? 'در حال ارسال کد…'
                  : preview
                    ? 'دریافت کد تأیید'
                    : 'دریافت کد تایید پیامکی'}
              </span>
            </button>

            {preview && (
              <div className="rounded-xl bg-stone-50 p-3 text-center text-[11px] text-stone-500">
                شمارهٔ مدیر تستی{' '}
                <b dir="ltr" className="ms-1 font-mono text-stone-900">
                  {managerPhone}
                </b>
              </div>
            )}
          </form>
        ) : (
          <form
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              void handleVerifyOtp(otpCode);
            }}
            className="space-y-4"
          >
            {devCodeHint && (
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-3 text-center text-xs font-bold text-emerald-700">
                کد تایید محیط توسعه: <span className="font-mono text-base">{devCodeHint}</span>
              </div>
            )}

            <div className={styles.code} data-status={status} dir="ltr">
              <input
                ref={input}
                type="text"
                name="one-time-code"
                autoFocus
                aria-label="کد تأیید ۶ رقمی"
                aria-invalid={status === 'error'}
                inputMode="numeric"
                pattern="[0-9]*"
                autoComplete="one-time-code"
                autoCorrect="off"
                autoCapitalize="off"
                spellCheck={false}
                readOnly={pending}
                value={otpCode}
                onSelect={(event) => setActiveDigit(event.currentTarget.selectionStart ?? 0)}
                onClick={(event) => {
                  const field = event.currentTarget;
                  if (field.value.length === 0) return;
                  const bounds = field.getBoundingClientRect();
                  const index = Math.min(5, Math.floor(((event.clientX - bounds.left) * 6) / bounds.width));
                  if (index >= 0 && index < field.value.length) {
                    field.setSelectionRange(index, index + 1);
                  }
                }}
                onPaste={(event) => {
                  const pasted = event.clipboardData?.getData('text') ?? '';
                  const digits = extractOtpDigits(pasted);
                  if (digits.length > 0) {
                    event.preventDefault();
                    applyOtpValue(digits);
                  }
                }}
                onInput={(event) => applyOtpValue(event.currentTarget.value)}
                onChange={(event) => applyOtpValue(event.target.value)}
              />
              {Array.from({ length: 6 }, (_, index) => (
                <span
                  key={index}
                  aria-hidden="true"
                  data-active={index === Math.min(activeDigit, 5)}
                  style={{ animationDelay: `${index * 75}ms` }}
                >
                  {otpCode[index]}
                </span>
              ))}
            </div>

            {status === 'error' && errorMsg && (
              <div className="flex items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-[11px] font-semibold text-rose-700">
                <span>{errorMsg}</span>
                {otpCode.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setOtpCode('');
                      setActiveDigit(0);
                      setStatus('idle');
                      setErrorMsg('');
                      input.current?.focus();
                    }}
                    className="min-h-9 shrink-0 cursor-pointer rounded-md bg-white px-2.5 py-1.5 text-[11px] font-bold text-rose-700 shadow-2xs hover:bg-rose-100"
                  >
                    پاک کردن
                  </button>
                )}
              </div>
            )}

            <button
              type="submit"
              disabled={pending || otpCode.length !== 6}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-[#1C1917] py-3.5 text-sm font-bold text-white shadow-md transition enabled:hover:bg-[var(--brand-primary)] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {pending && status !== 'success' && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>
                {status === 'success'
                  ? 'کد تأیید شد ✓'
                  : pending
                    ? 'در حال بررسی…'
                    : 'تأیید و ورود به حساب'}
              </span>
            </button>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs font-bold">
              <button
                type="button"
                disabled={pending}
                onClick={() => {
                  setOtpSent(false);
                  verifyGuardRef.current = '';
                  setOtpCode('');
                  setStatus('idle');
                  setErrorMsg('');
                  setActiveDigit(0);
                  setResendLeft(0);
                }}
                className="inline-flex min-h-9 cursor-pointer items-center py-1.5 text-stone-500 transition hover:text-stone-900 disabled:opacity-50"
              >
                ویرایش شماره موبایل
              </button>

              {resendLeft > 0 ? (
                <span className="text-[11px] font-semibold text-stone-400 tabular-nums">
                  ارسال مجدد تا {formatTimerFa(resendLeft)}
                </span>
              ) : (
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => void handleResendOtp()}
                  className="inline-flex min-h-9 cursor-pointer items-center gap-1 py-1.5 text-[var(--brand-primary)] transition hover:brightness-90 disabled:opacity-50"
                >
                  <RotateCw className="h-3.5 w-3.5" />
                  <span>ارسال مجدد کد</span>
                </button>
              )}
            </div>
          </form>
        )}

        {!managerOnly && (authSettings.trustNote || authSettings.termsLabel) && (
          <p className="mt-5 flex items-start justify-center gap-1.5 border-t border-stone-100 pt-4 text-center text-[10px] leading-5 text-stone-400">
            <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600/80" />
            <span>
              {authSettings.trustNote}{' '}
              {authSettings.termsLabel && (
                <Link
                  href={authSettings.termsHref}
                  className="font-semibold text-stone-600 underline decoration-stone-300 underline-offset-2 hover:text-[var(--brand-primary)]"
                >
                  {authSettings.termsLabel}
                </Link>
              )}
              {authSettings.termsLabel ? ' است.' : ''}
            </span>
          </p>
        )}
      </div>
    </div>
  );

  if (modal) return card;

  return (
    <div className="min-h-[75dvh] bg-gradient-to-b from-[#FAFAF9] via-pink-50/30 to-[#FAFAF9] px-4 py-8 sm:py-14">
      {card}
    </div>
  );
}
