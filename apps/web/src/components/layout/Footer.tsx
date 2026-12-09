import Link from 'next/link';
import { Phone, MapPin, ShieldCheck } from 'lucide-react';
import { BRAND_CONFIG } from '@charghad/shared';
import { SITE_ASSETS } from '@/lib/catalog';

export function Footer() {
  return (
    <footer className="mt-16 pb-14 lg:pb-0">
      {/* Elevated White Contact & Social Bar */}
      <div className="store-container relative z-10 -mb-8">
        <div className="flex flex-col items-center justify-between gap-4 rounded-2xl border border-line-light bg-white px-6 py-5 shadow-md md:flex-row">
          <div className="flex flex-wrap items-center justify-center gap-4 text-sm font-semibold text-ink-heading">
            <a href={`tel:${BRAND_CONFIG.phonePrimary}`} dir="ltr" className="flex items-center gap-1.5 hover:text-brand">
              <Phone className="h-4 w-4 text-brand" />
              {BRAND_CONFIG.phonePrimary}
            </a>
            <span className="text-line">|</span>
            <a href={`tel:${BRAND_CONFIG.phoneSecondary}`} dir="ltr" className="flex items-center gap-1.5 hover:text-brand">
              <Phone className="h-4 w-4 text-brand" />
              {BRAND_CONFIG.phoneSecondary}
            </a>
          </div>

          <img
            src={SITE_ASSETS.logoUrl}
            alt={BRAND_CONFIG.name}
            className="h-12 w-auto object-contain"
          />

          <div className="flex items-center gap-2">
            {/* Instagram */}
            <a
              href="https://instagram.com"
              target="_blank"
              rel="noreferrer"
              title="اینستاگرام چارقد"
              aria-label="اینستاگرام"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-stone-100 text-stone-700 transition hover:-translate-y-0.5 hover:bg-gradient-to-tr hover:from-[#f9ce34] hover:via-[#ee2a7b] hover:to-[#6228d7] hover:text-white hover:shadow-md"
            >
              <svg className="h-[18px] w-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
              </svg>
            </a>

            {/* WhatsApp */}
            <a
              href={`https://wa.me/98${BRAND_CONFIG.phonePrimary.replace(/^0/, '')}`}
              target="_blank"
              rel="noreferrer"
              title="واتساپ چارقد"
              aria-label="واتساپ"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-stone-100 text-stone-700 transition hover:-translate-y-0.5 hover:bg-[#25D366] hover:text-white hover:shadow-md"
            >
              <svg className="h-[18px] w-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
              </svg>
            </a>

            {/* Rubika */}
            <a
              href="https://rubika.ir"
              target="_blank"
              rel="noreferrer"
              title="روبیکا چارقد"
              aria-label="روبیکا"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-stone-100 text-stone-700 transition hover:-translate-y-0.5 hover:bg-[#7b2cbf] hover:text-white hover:shadow-md"
            >
              <svg className="h-[18px] w-[18px]" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2L4.5 6.5v11L12 22l7.5-4.5v-11L12 2zm0 2.3l5.3 3.2-5.3 3.2-5.3-3.2L12 4.3zm-5.5 5l4.5 2.7v6.6l-4.5-2.7V9.3zm6.5 9.3V12l4.5-2.7v6.6L13 18.6z" />
              </svg>
            </a>

            {/* Bale */}
            <a
              href="https://ble.ir"
              target="_blank"
              rel="noreferrer"
              title="پیام‌رسان بله"
              aria-label="بله"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-stone-100 text-stone-700 transition hover:-translate-y-0.5 hover:bg-[#00b594] hover:text-white hover:shadow-md"
            >
              <svg className="h-[18px] w-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 12a9 9 0 1 1-3.5-7.1" />
                <path d="M9 12.5l2.2 2.2L17 9" />
              </svg>
            </a>

            {/* Eitaa */}
            <a
              href="https://eitaa.com"
              target="_blank"
              rel="noreferrer"
              title="کانال ایتا چارقد"
              aria-label="ایتا"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-stone-100 text-stone-700 transition hover:-translate-y-0.5 hover:bg-[#ea7600] hover:text-white hover:shadow-md"
            >
              <svg className="h-[18px] w-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M22 2L11 13" />
                <path d="M22 2l-7 20-4-9-9-4 20-7z" />
              </svg>
            </a>
          </div>
        </div>
      </div>

      {/* Main Dark Footer (#32373c) */}
      <div className="bg-footer pt-16 pb-10 text-gray-300">
        <div className="store-container grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-4">
          {/* Column 1: About */}
          <div>
            <h3 className="mb-3 text-base font-bold text-white">درباره {BRAND_CONFIG.name}</h3>
            <p className="text-sm leading-7 text-gray-300">
              فروشگاه تخصصی محصولات حجاب، چادرهای مجلسی و روزمره، عبا، شال و روسری با ضمانت کیفیت پارچه و دوخت مزونی.
            </p>
          </div>

          {/* Column 2: Customer Guide */}
          <div>
            <h3 className="mb-3 text-base font-bold text-white">راهنمای مشتریان</h3>
            <ul className="space-y-2 text-sm">
              <li><Link href="/shop" className="hover:text-brand">فروشگاه محصولات</Link></li>
              <li><Link href="/refund-returns" className="hover:text-brand">شرایط تعویض یا مرجوع</Link></li>
              <li><Link href="/mag" className="hover:text-brand">مجله چارقد</Link></li>
              <li><Link href="/about-us" className="hover:text-brand">درباره ما</Link></li>
            </ul>
          </div>

          {/* Column 3: Contact Info */}
          <div>
            <h3 className="mb-3 text-base font-bold text-white">اطلاعات تماس</h3>
            <ul className="space-y-2.5 text-sm">
              <li className="flex items-start gap-2">
                <MapPin className="mt-1 h-4 w-4 shrink-0 text-brand" />
                <span>اهواز — پاسخگویی آنلاین و ارسال به سراسر کشور</span>
              </li>
              <li className="flex items-center gap-2">
                <Phone className="h-4 w-4 shrink-0 text-brand" />
                <span dir="ltr">{BRAND_CONFIG.phonePrimary}</span>
              </li>
            </ul>
          </div>

          {/* Column 4: Trust Seal (eNamad) */}
          <div>
            <h3 className="mb-3 text-base font-bold text-white">اعتماد شما افتخار ماست</h3>
            <div className="flex h-28 w-28 flex-col items-center justify-center rounded-xl bg-white/10 text-center text-xs text-white">
              <ShieldCheck className="mb-1.5 h-8 w-8 text-brand" />
              <span>نماد اعتماد الکترونیکی</span>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Brand Copyright Bar (#e4097f) */}
      <div className="bg-brand py-3 text-center text-xs font-medium text-white">
        تمامی حقوق مادی و معنوی این وب‌سایت متعلق به {BRAND_CONFIG.name} می‌باشد.
      </div>
    </footer>
  );
}
