'use client';

import { useState, type FormEvent } from 'react';
import { ArrowRightLeft, Crown, Sparkles } from 'lucide-react';
import { PreviewOtpLogin } from '@/components/PreviewOtpLogin';
import { useAuth } from '@/context/AuthContext';

const preview = process.env.NEXT_PUBLIC_PREVIEW === 'true';

export function CustomerLogin({ checkout = false }: { checkout?: boolean }) {
  const { sendOtp, verifyOtp } = useAuth();
  const [phone, setPhone] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [devCodeHint, setDevCodeHint] = useState<string | undefined>();

  const handleSendOtp = async (e: FormEvent) => {
    e.preventDefault();
    const res = await sendOtp(phone.trim(), !checkout);
    if (res.ok) {
      setOtpSent(true);
      setDevCodeHint(res.devCode);
    }
  };

  const handleVerifyOtp = async (e: FormEvent) => {
    e.preventDefault();
    const ok = await verifyOtp(phone.trim(), otpCode.trim(), !checkout);
    if (ok) {
      setOtpSent(false);
      setOtpCode('');
    }
  };

  return (
    <div className="min-h-[75vh] bg-gradient-to-b from-[#FAFAF9] via-pink-50/30 to-[#FAFAF9] px-4 py-14">
      <div className="mx-auto grid max-w-4xl overflow-hidden rounded-3xl border border-stone-200/80 bg-white shadow-2xl shadow-stone-200/70 md:grid-cols-2">
        {/* Brand Showcase Side */}
        <div className="relative flex flex-col justify-between bg-gradient-to-br from-[#1C1917] via-[#27201d] to-[#141210] p-8 text-white">
          <div className="pointer-events-none absolute -left-16 -top-16 h-52 w-52 rounded-full bg-[#e4097f]/25 blur-3xl" />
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
            <h1 className="text-xl font-black text-stone-900">ورود یا ثبت‌نام سریع</h1>
            <p className="mt-1 text-xs text-stone-500">
              {checkout
                ? 'برای ادامهٔ تسویه وارد شوید یا حساب بسازید. سبد خرید شما حفظ می‌شود.'
                : preview
                  ? 'کد تأیید تستی روی همین صفحه نمایش داده می‌شود.'
                  : 'شماره موبایل خود را وارد کنید تا کد تأیید ارسال شود.'}
            </p>
          </div>

          {preview ? <PreviewOtpLogin customer /> : !otpSent ? (
            <form noValidate onSubmit={handleSendOtp} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-bold text-stone-700">شماره موبایل</label>
                <input
                  type="tel"
                  dir="ltr"
                  placeholder="09162913501"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full rounded-2xl border border-stone-200 bg-stone-50 px-4 py-3.5 text-center text-sm font-black tracking-widest outline-none transition focus:border-[#e4097f] focus:bg-white focus:ring-4 focus:ring-pink-500/10"
                />
              </div>
              <button
                type="submit"
                className="w-full rounded-2xl bg-gradient-to-l from-[#e4097f] to-[#c5076d] py-3.5 text-sm font-bold text-white shadow-lg shadow-pink-500/20 transition hover:brightness-110"
              >
                دریافت کد تایید پیامکی
              </button>
            </form>
          ) : (
            <form noValidate onSubmit={handleVerifyOtp} className="space-y-4">
              {devCodeHint && (
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-3 text-center text-xs font-bold text-emerald-700">
                  کد تایید محیط توسعه: <span className="font-mono text-base">{devCodeHint}</span>
                </div>
              )}
              <input
                type="text"
                dir="ltr"
                maxLength={6}
                placeholder="کد ۶ رقمی"
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value)}
                className="w-full rounded-2xl border border-stone-200 bg-stone-50 px-4 py-3.5 text-center font-mono text-xl font-black tracking-[0.45em] outline-none focus:border-[#e4097f] focus:bg-white"
              />
              <button
                type="submit"
                className="w-full rounded-2xl bg-[#1C1917] py-3.5 text-sm font-bold text-white shadow-md transition hover:bg-[#e4097f]"
              >
                تایید و ورود به حساب
              </button>
              <button
                type="button"
                onClick={() => setOtpSent(false)}
                className="w-full text-center text-xs font-bold text-stone-500 hover:text-stone-900"
              >
                ویرایش شماره موبایل
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
