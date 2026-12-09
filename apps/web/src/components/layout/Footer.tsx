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
            {['اینستاگرام', 'واتساپ', 'روبیکا', 'بله', 'ایتا'].map((network) => (
              <a
                key={network}
                href="#"
                className="flex h-9 items-center justify-center rounded-md bg-footer-dark px-2.5 text-xs font-medium text-white transition hover:bg-brand"
              >
                {network}
              </a>
            ))}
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
