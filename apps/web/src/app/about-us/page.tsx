import type { Metadata } from 'next';
import Link from 'next/link';
import { Award, CheckCircle2, HeartHandshake, Scissors, ShieldCheck, Sparkles } from 'lucide-react';
import { BRAND_CONFIG } from '@charghad/shared';

export const metadata: Metadata = {
  title: 'درباره حجاب‌سرای چارقد | داستان برند و کیفیت دوخت مزونی',
  description:
    'آشنایی با حجاب‌سرای چارقد؛ فروشگاه تخصصی چادر مشکی، عبا جده، مانتو عبایی و روسری با ضمانت اصالت پارچه و دوخت مزونی دقیق.',
};

const VALUES = [
  {
    icon: Scissors,
    title: 'الگو و دوخت مزونی اختصاصی',
    desc: 'تمامی مدل‌های چادر و عبا بر اساس آناتومی و قد استاندارد بانوان ایرانی (۱۵۰ تا ۱۷۰) با دقت میلی‌متری برش و دوخت می‌شوند.',
  },
  {
    icon: Sparkles,
    title: 'اصالت پارچه‌های وارداتی',
    desc: 'استفاده از پارچه‌های درجه‌یک کرپ ژرژت مات، کن‌کن و ندا اصل با مشکی پرکلاغی، ضدچروک و بدون آب‌رفت.',
  },
  {
    icon: HeartHandshake,
    title: 'ضمانت ۷ روزه تعویض سایز',
    desc: 'خرید اینترنتی حجاب بدون دغدغه قد؛ در صورت عدم تناسب سایز می‌توانید آنلاین درخواست تعویض ثبت کنید.',
  },
  {
    icon: ShieldCheck,
    title: 'بسته‌بندی شیک و ارسال سریع',
    desc: 'ارسال امن و سریع با پست پیشتاز و تیپاکس به سراسر ایران با بسته‌بندی اختصاصی مناسب هدیه.',
  },
];

export default function AboutUsPage() {
  return (
    <div className="min-h-screen bg-[#FAFAF9] pb-20">
      {/* Editorial Hero */}
      <section className="relative overflow-hidden bg-gradient-to-bl from-[#1C1917] via-[#2a1f24] to-[#141210] py-16 text-white">
        <div className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-[#e4097f]/25 blur-3xl" />
        <div className="store-container relative max-w-5xl text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-4 py-1.5 text-xs font-bold text-amber-300">
            <Award className="h-3.5 w-3.5" /> درباره {BRAND_CONFIG.name}
          </span>
          <h1 className="mt-4 text-3xl font-black leading-snug sm:text-4xl">
            ترکیب اصالت حجاب، ظرافت دوخت مزونی و تجربه خرید مدرن
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-sm leading-8 text-stone-300">
            حجاب‌سرای چارقد با هدف ارائه پوشش باوقار، خوش‌ایست و باکیفیت برای بانوان خوش‌سلیقه ایرانی شکل گرفت. امروز با بیش از ۱۰۰۰ تنوع چادر، عبا جده، مانتو عبایی و شال و روسری، همراه استایل روزمره و مجلسی شما در سراسر ایران هستیم.
          </p>
        </div>
      </section>

      <div className="store-container mt-12 max-w-6xl space-y-12">
        {/* Story Split Section */}
        <div className="grid grid-cols-1 items-center gap-8 rounded-3xl border border-stone-200/80 bg-white p-6 shadow-2xs sm:p-10 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            <h2 className="text-2xl font-black text-[#1C1917]">چرا بانوان ایرانی چارقد را انتخاب می‌کنند؟</h2>
            <p className="text-sm leading-8 text-stone-600">
              یکی از بزرگ‌ترین چالش‌های خرید اینترنتی چادر و عبا، اطمینان از کیفیت واقعی پارچه، مشکی بودن رنگ و دقیق بودن قد لباس است. ما در چارقد این دغدغه را با کنترل کیفیت مرحله‌به‌مرحله پارچه، عکاسی واقعی و تمام‌قد از محصولات و طراحی **دستیار هوشمند انتخاب قد** برطرف کرده‌ایم.
            </p>
            <ul className="space-y-2.5 pt-2 text-xs font-bold text-stone-800 sm:text-sm">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-[#e4097f]" />
                بیش از ۱۰ سال تجربه تخصصی در دوخت و عرضه محصولات حجاب
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-[#e4097f]" />
                بیش از ۱,۲۰۰ خریدار تاییدشده با میانگین رضایت ۴.۹ از ۵
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-[#e4097f]" />
                مشاوره رایگان پیش از خرید برای انتخاب پارچه و قدبندی دقیق
              </li>
            </ul>
          </div>

          <div className="flex justify-center lg:col-span-5">
            <div className="relative overflow-hidden rounded-3xl bg-stone-100 p-3 shadow-lg">
              <img
                src="/images/products/laya-2.webp"
                alt="حجاب‌سرای چارقد"
                className="h-80 w-auto rounded-2xl object-cover"
              />
            </div>
          </div>
        </div>

        {/* Values Grid */}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {VALUES.map((v) => {
            const Icon = v.icon;
            return (
              <div key={v.title} className="rounded-3xl border border-stone-200/80 bg-white p-6 shadow-2xs transition hover:-translate-y-1 hover:shadow-md">
                <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-2xl bg-pink-50 text-[#e4097f]">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="text-sm font-black text-stone-900">{v.title}</h3>
                <p className="mt-2 text-xs leading-6 text-stone-500">{v.desc}</p>
              </div>
            );
          })}
        </div>

        {/* Bottom CTA */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-gradient-to-l from-pink-50 to-amber-50/70 p-7 border border-pink-100">
          <div>
            <h3 className="text-lg font-black text-[#1C1917]">آماده انتخاب استایل جدید خود هستید؟</h3>
            <p className="mt-1 text-xs text-stone-600">
              جدیدترین کالکشن عباهای جده، چادرهای مجلسی و روسری‌های ابریشم چارقد را ببینید.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/shop"
              className="rounded-2xl bg-[#e4097f] px-6 py-3 text-xs font-bold text-white shadow-md transition hover:bg-[#c5076d]"
            >
              مشاهده فروشگاه
            </Link>
            <Link
              href="/contact-us"
              className="rounded-2xl border border-stone-300 bg-white px-6 py-3 text-xs font-bold text-stone-800 transition hover:border-[#1C1917]"
            >
              تماس با پشتیبانی
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
