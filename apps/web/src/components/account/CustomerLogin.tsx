'use client';

import styles from './CustomerLogin.module.css';
import { useRef, useState, type FormEvent } from 'react';
import { ArrowRightLeft, Crown, Eye, EyeOff, KeyRound, MessageSquare, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/context/AuthContext';
import { PreviewGitHubLink } from '@/components/admin/PreviewGitHubLink';

const preview = process.env.NEXT_PUBLIC_PREVIEW === 'true';
const managerPhone = '09169925621';

export function CustomerLogin({ checkout = false, managerOnly = false, modal = false }: { checkout?: boolean; managerOnly?: boolean; modal?: boolean }) {
  const { sendOtp, verifyOtp, loginWithPassword, registerWithPassword, sendPreviewOtp, verifyPreviewOtp } = useAuth();
  const [authMethod, setAuthMethod] = useState<'otp' | 'password'>('otp');
  const [passwordMode, setPasswordMode] = useState<'login' | 'register'>('login');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const [activeDigit, setActiveDigit] = useState(0);
  const [status, setStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [devCodeHint, setDevCodeHint] = useState<string | undefined>();
  const [pending, setPending] = useState(false);

  const handleSendOtp = async (e: FormEvent) => {
    e.preventDefault();
    const number = phone.trim();
    if (managerOnly && number !== managerPhone) {
      toast.error('برای ورود به پنل، شمارهٔ مدیر را وارد کنید.');
      return;
    }
    setPending(true);
    try {
      if (preview) {
        if (await sendPreviewOtp(number)) setOtpSent(true);
        return;
      }

      const result = await sendOtp(number, false);
      if (result.ok) {
        setOtpSent(true);
        setDevCodeHint(result.devCode);
      }
    } finally {
      setPending(false);
    }
  };

  const handleVerifyOtp = async (code: string) => {
    if (pending || code.length !== 6) return;
    setPending(true);
    setStatus('idle');
    const showSuccess = async () => {
      setStatus('success');
      await new Promise(resolve => setTimeout(resolve, 950));
    };
    try {
      const number = phone.trim();
      const ok = preview
        ? await verifyPreviewOtp(number, code, showSuccess)
        : await verifyOtp(number, code, false, showSuccess);
      if (!ok) {
        setStatus('error');
        input.current?.focus();
        input.current?.select();
      }
    } finally {
      setPending(false);
    }
  };

  const handlePasswordSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const number = phone.trim().replace(/[۰-۹٠-٩]/g, digit => String(digit.charCodeAt(0) % 16));
    if (!/^09\d{9}$/.test(number)) {
      toast.error('شماره موبایل معتبر نیست (مثال: 09169925621).');
      return;
    }
    if (managerOnly && number !== managerPhone) {
      toast.error('برای ورود به پنل، شمارهٔ مدیر را وارد کنید.');
      return;
    }
    if (passwordMode === 'register' && password.length < 8) {
      toast.error('رمز عبور باید حداقل ۸ کاراکتر باشد.');
      return;
    }
    if (password.length < 6) {
      toast.error('رمز عبور باید حداقل ۶ کاراکتر باشد.');
      return;
    }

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

  const card = (
    <div className="mx-auto grid max-w-4xl overflow-hidden rounded-3xl border border-stone-200/80 bg-white shadow-2xl shadow-stone-950/25 md:grid-cols-2">
        {/* Brand Showcase Side */}
        <div className="relative flex flex-col justify-between bg-gradient-to-br from-[#1C1917] via-[#27201d] to-[#141210] p-8 text-white">
          <div className="pointer-events-none absolute -left-16 -top-16 h-52 w-52 rounded-full bg-[var(--brand-primary)]/25 blur-3xl" />
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-3 py-1 text-[11px] font-bold text-amber-300">
              <Crown className="h-3.5 w-3.5" /> باشگاه مشتریان حجاب‌سرای چارقد
            </span>
            <h2 className="mt-4 text-2xl font-black leading-snug">
              تجربه خریدی اصیل، هوشمند و اختصاصی
            </h2>
            <p className="mt-2 text-xs leading-6 text-stone-300">
              با ورود به حساب کاربری، از پروفایل سایز اختصاصی، پیگیری لحظه‌ای سفارش‌ها، کیف پول و امتیاز باشگاه مشتریان بهره‌مند شوید.
            </p>
          </div>

          <div className="mt-8 space-y-2.5 text-xs text-stone-200">
            <div className="flex items-center gap-2.5 rounded-xl bg-white/5 px-3.5 py-2.5">
              <Sparkles className="h-4 w-4 text-[#ff5ca8]" />
              پیشنهاد هوشمند قد چادر و عبا در تمام محصولات
            </div>
            <div className="flex items-center gap-2.5 rounded-xl bg-white/5 px-3.5 py-2.5">
              <ArrowRightLeft className="h-4 w-4 text-amber-300" />
              ضمانت تعویض سایز آنلاین و بازگشت وجه آنی به کیف پول
            </div>
          </div>
        </div>

        {/* OTP Form Side */}
        <div className="flex flex-col justify-center p-8 sm:p-10">
          <div className="mb-6">
            <h1 className="text-xl font-black text-stone-900">{managerOnly ? 'ورود به پنل مدیریت' : 'ورود یا ثبت‌نام سریع'}</h1>
            <p className="mt-1 text-xs text-stone-500">
              {otpSent ? <>کد ۶ رقمی را برای شمارهٔ <bdi dir="ltr">{phone}</bdi> وارد کنید.</> : checkout
                ? 'برای ادامهٔ تسویه وارد شوید یا حساب بسازید. سبد خرید شما حفظ می‌شود.'
                : preview
                  ? 'شماره موبایل را وارد کنید تا کد تأیید در اعلان بالای صفحه نمایش داده شود.'
                  : 'شماره موبایل خود را وارد کنید تا کد تأیید ارسال شود.'}
            </p>
          </div>

          {preview && managerOnly && <div className="mb-4"><PreviewGitHubLink /></div>}

          {/* Method Switcher: OTP vs Password */}
          {!otpSent && (
            <div className="mb-5 grid grid-cols-2 gap-1.5 rounded-2xl bg-stone-100 p-1">
              <button
                type="button"
                onClick={() => setAuthMethod('otp')}
                className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold transition ${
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
                onClick={() => setAuthMethod('password')}
                className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold transition ${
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
                    className={`border-b-2 pb-1 transition ${
                      passwordMode === 'login' ? 'border-[var(--brand-primary)] text-[var(--brand-primary)]' : 'border-transparent text-stone-400 hover:text-stone-700'
                    }`}
                  >
                    ورود به حساب
                  </button>
                  <button
                    type="button"
                    onClick={() => setPasswordMode('register')}
                    className={`border-b-2 pb-1 transition ${
                      passwordMode === 'register' ? 'border-[var(--brand-primary)] text-[var(--brand-primary)]' : 'border-transparent text-stone-400 hover:text-stone-700'
                    }`}
                  >
                    ثبت‌نام جدید
                  </button>
                </div>
              )}

              {passwordMode === 'register' && (
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label htmlFor="reg-first" className="mb-1 block text-[11px] font-bold text-stone-700">نام (اختیاری)</label>
                    <input
                      id="reg-first"
                      type="text"
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      className="w-full rounded-2xl border border-stone-200 bg-stone-50 px-3 py-2.5 text-xs outline-none transition focus:border-[var(--brand-primary)] focus:bg-white"
                    />
                  </div>
                  <div>
                    <label htmlFor="reg-last" className="mb-1 block text-[11px] font-bold text-stone-700">نام خانوادگی (اختیاری)</label>
                    <input
                      id="reg-last"
                      type="text"
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      className="w-full rounded-2xl border border-stone-200 bg-stone-50 px-3 py-2.5 text-xs outline-none transition focus:border-[var(--brand-primary)] focus:bg-white"
                    />
                  </div>
                </div>
              )}

              <div>
                <label htmlFor="pwd-phone" className="mb-1.5 block text-xs font-bold text-stone-700">شماره موبایل</label>
                <input
                  id="pwd-phone"
                  type="tel"
                  dir="ltr"
                  placeholder={managerPhone}
                  autoComplete="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full rounded-2xl border border-stone-200 bg-stone-50 px-4 py-3 text-center text-sm font-black tracking-widest outline-none transition focus:border-[var(--brand-primary)] focus:bg-white focus:ring-4 focus:ring-pink-500/10"
                />
              </div>

              <div>
                <label htmlFor="login-password" className="mb-1.5 block text-xs font-bold text-stone-700">
                  {passwordMode === 'register' ? 'انتخاب رمز عبور (حداقل ۸ کاراکتر)' : 'رمز عبور'}
                </label>
                <div className="relative">
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    dir="ltr"
                    autoComplete={passwordMode === 'register' ? 'new-password' : 'current-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-2xl border border-stone-200 bg-stone-50 px-10 py-3 text-center text-sm font-bold outline-none transition focus:border-[var(--brand-primary)] focus:bg-white focus:ring-4 focus:ring-pink-500/10"
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? 'مخفی کردن رمز' : 'نمایش رمز'}
                    onClick={() => setShowPassword(v => !v)}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={pending}
                className="w-full rounded-2xl bg-gradient-to-l from-[var(--brand-primary)] to-[var(--brand-primary-hover)] py-3.5 text-sm font-bold text-white shadow-lg shadow-pink-500/20 transition hover:brightness-110 disabled:opacity-60"
              >
                {pending
                  ? 'در حال بررسی…'
                  : passwordMode === 'register'
                    ? 'ساخت حساب با رمز عبور'
                    : 'ورود با رمز عبور'}
              </button>
            </form>
          ) : !otpSent ? (
            <form noValidate onSubmit={handleSendOtp} className="space-y-4">
              <div>
                <label htmlFor="login-phone" className="mb-1.5 block text-xs font-bold text-stone-700">شماره موبایل</label>
                <input
                  id="login-phone"
                  type="tel"
                  dir="ltr"
                  placeholder={managerPhone}
                  autoComplete="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full rounded-2xl border border-stone-200 bg-stone-50 px-4 py-3.5 text-center text-sm font-black tracking-widest outline-none transition focus:border-[var(--brand-primary)] focus:bg-white focus:ring-4 focus:ring-pink-500/10"
                />
              </div>
              <button
                type="submit"
                disabled={pending}
                className="w-full rounded-2xl bg-gradient-to-l from-[var(--brand-primary)] to-[var(--brand-primary-hover)] py-3.5 text-sm font-bold text-white shadow-lg shadow-pink-500/20 transition hover:brightness-110"
              >
                {preview ? 'دریافت کد تأیید' : 'دریافت کد تایید پیامکی'}
              </button>
              {preview && (
                <div className="rounded-xl bg-stone-50 p-3 text-center text-[11px] text-stone-500">
                  شمارهٔ مدیر تستی <b dir="ltr" className="ms-1 font-mono text-stone-900">{managerPhone}</b>
                </div>
              )}
            </form>
          ) : (
            <form noValidate onSubmit={event => {
              event.preventDefault();
              void handleVerifyOtp(otpCode);
            }} className="space-y-4">
              {devCodeHint && (
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-3 text-center text-xs font-bold text-emerald-700">
                  کد تایید محیط توسعه: <span className="font-mono text-base">{devCodeHint}</span>
                </div>
              )}
              <div
                className={styles.code}
                data-status={status}
                dir="ltr"
              >
                <input
                  ref={input}
                  autoFocus
                  aria-label="کد تأیید ۶ رقمی"
                  aria-invalid={status === 'error'}
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  readOnly={pending}
                  value={otpCode}
                  onSelect={event => setActiveDigit(event.currentTarget.selectionStart ?? 0)}
                  onClick={event => {
                    const field = event.currentTarget;
                    const bounds = field.getBoundingClientRect();
                    const index = Math.min(5, Math.floor((event.clientX - bounds.left) * 6 / bounds.width));
                    if (index >= 0) field.setSelectionRange(index, index + 1);
                  }}
                  onChange={event => {
                    const digits = event.target.value.replace(/[۰-۹٠-٩]/g, digit => String(digit.charCodeAt(0) % 16))
                      .replace(/\D/g, '').slice(0, 6);
                    if (digits === otpCode) return;
                    setStatus('idle');
                    setOtpCode(digits);
                    setActiveDigit(digits.length);
                    if (digits.length === 6) void handleVerifyOtp(digits);
                  }}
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
              <button
                type="submit"
                disabled={pending || otpCode.length !== 6}
                className="w-full rounded-2xl bg-[#1C1917] py-3.5 text-sm font-bold text-white shadow-md transition enabled:hover:bg-[var(--brand-primary)] disabled:opacity-60"
              >
                {status === 'success' ? 'کد تأیید شد' : pending ? 'در حال بررسی…' : 'تأیید و ورود به حساب'}
              </button>
              <button
                type="button"
                disabled={pending}
                onClick={() => { setOtpSent(false); setOtpCode(''); setStatus('idle'); setActiveDigit(0); }}
                className="w-full text-center text-xs font-bold text-stone-500 hover:text-stone-900"
              >
                ویرایش شماره موبایل
              </button>
            </form>
          )}
        </div>
      </div>
  );

  if (modal) return card;

  return (
    <div className="min-h-[75vh] bg-gradient-to-b from-[#FAFAF9] via-pink-50/30 to-[#FAFAF9] px-4 py-14">
      {card}
    </div>
  );
}
