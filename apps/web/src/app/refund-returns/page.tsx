import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRightLeft, CheckCircle2, Clock, PackageCheck, ShieldCheck, Wallet } from 'lucide-react';

export const metadata: Metadata = {
  title: 'شرایط تعویض سایز و مرجوعی | حجاب‌سرای چارقد',
  description:
    'قوانین شفاف و آسان تعویض قد چادر و عبا و ضمانت ۷ روزه بازگشت کالا در فروشگاه اینترنتی حجاب‌سرای چارقد.',
};

const STEPS = [
  {
    step: '۰۱',
    title: 'ثبت درخواست آنلاین',
    desc: 'وارد حساب کاربری شوید و در تب «مرجوعی و خبرم‌کن»، شماره سفارش و سایز جایگزین را انتخاب کنید.',
  },
  {
    step: '۰۲',
    title: 'تایید سریع پشتیبانی',
    desc: 'در کمتر از ۲۴ ساعت کاری درخواست شما بررسی و آدرس ارسال مرجوعی برایتان فعال می‌شود.',
  },
  {
    step: '۰۳',
    title: 'ارسال بسته با تگ سالم',
    desc: 'کالا را در بسته‌بندی اصلی بدون استفاده و شستشو با پست پیشتاز ارسال کنید.',
  },
  {
    step: '۰۴',
    title: 'ارسال سایز جدید یا واریز آنی',
    desc: 'به‌محض دریافت بسته، سایز جدید برایتان ارسال یا مبلغ به‌صورت آنی به کیف پول شما واریز می‌شود.',
  },
];

export default function RefundReturnsPage() {
  return (
    <div className="min-h-screen bg-[#FAFAF9] pb-20 pt-10">
      <div className="store-container max-w-5xl space-y-10">
        <div className="rounded-3xl bg-gradient-to-l from-[#1C1917] to-[#2c1d24] p-8 text-white shadow-xl sm:p-10">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-3.5 py-1 text-xs font-bold text-amber-300">
            <ShieldCheck className="h-4 w-4" /> ضمانت خرید بی‌دغدغه چارقد
          </span>
          <h1 className="mt-3 text-2xl font-black sm:text-3xl">شرایط تعویض سایز و مرجوعی کالا</h1>
          <p className="mt-2 max-w-2xl text-xs leading-7 text-stone-300 sm:text-sm">
            رضایت شما از ایستایی و قد چادر و عبا اولویت اول ماست. تا ۷ روز پس از تحویل سفارش می‌توانید به‌سادگی درخواست تعویض سایز یا مرجوعی ثبت کنید.
          </p>
        </div>

        {/* 4 Steps */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((s) => (
            <div key={s.step} className="rounded-3xl border border-stone-200/80 bg-white p-5 shadow-2xs">
              <span className="font-mono text-2xl font-black text-pink-200">{s.step}</span>
              <h2 className="mt-2 text-sm font-black text-stone-900">{s.title}</h2>
              <p className="mt-1.5 text-xs leading-6 text-stone-500">{s.desc}</p>
            </div>
          ))}
        </div>

        {/* Conditions */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="rounded-3xl border border-stone-200/80 bg-white p-6 shadow-2xs">
            <h2 className="mb-4 flex items-center gap-2 text-base font-black text-stone-900">
              <PackageCheck className="h-5 w-5 text-emerald-600" />
              شرایط پذیرش تعویض و مرجوعی
            </h2>
            <ul className="space-y-3 text-xs leading-6 text-stone-600">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-emerald-500" />
                حداکثر تا ۷ روز تقویمی پس از دریافت مرسوله درخواست ثبت شده باشد.
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-emerald-500" />
                کالا کاملاً نو، بدون استفاده، بدون بوی عطر و بدون شستشو و اتوکشی باشد.
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-emerald-500" />
                اتیکت و بسته‌بندی اصلی حجاب‌سرای چارقد سالم همراه کالا بازگردانده شود.
              </li>
            </ul>
          </div>

          <div className="rounded-3xl border border-stone-200/80 bg-white p-6 shadow-2xs">
            <h2 className="mb-4 flex items-center gap-2 text-base font-black text-stone-900">
              <Wallet className="h-5 w-5 text-[#e4097f]" />
              هزینه ارسال و بازگشت وجه
            </h2>
            <ul className="space-y-3 text-xs leading-6 text-stone-600">
              <li className="flex items-start gap-2">
                <Clock className="mt-1 h-4 w-4 shrink-0 text-[#e4097f]" />
                در صورت مغایرت کالا یا ایراد دوخت/پارچه، کل هزینه ارسال رفت و برگشت بر عهده چارقد است.
              </li>
              <li className="flex items-start gap-2">
                <ArrowRightLeft className="mt-1 h-4 w-4 shrink-0 text-[#e4097f]" />
                مبلغ مرجوعی به انتخاب شما به‌صورت آنی به کیف پول چارقد یا ظرف ۲۴ تا ۴۸ ساعت به شماره شبا واریز می‌شود.
              </li>
            </ul>
          </div>
        </div>

        <div className="text-center">
          <Link
            href="/my-account"
            className="inline-flex items-center gap-2 rounded-2xl bg-[#e4097f] px-7 py-3.5 text-xs font-bold text-white shadow-md transition hover:bg-[#c5076d]"
          >
            <ArrowRightLeft className="h-4 w-4" />
            ثبت آنلاین درخواست تعویض سایز در حساب کاربری
          </Link>
        </div>
      </div>
    </div>
  );
}
