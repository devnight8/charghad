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

          {/* Minimal Monochrome Social Brand Icons */}
          <div className="flex items-center gap-1">
            {/* Instagram */}
            <a
              href="https://instagram.com"
              target="_blank"
              rel="noreferrer"
              title="اینستاگرام"
              aria-label="اینستاگرام"
              className="flex h-9 w-9 items-center justify-center rounded-full text-stone-500 transition hover:bg-stone-100 hover:text-brand"
            >
              <svg className="h-[18px] w-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <rect width="18" height="18" x="3" y="3" rx="5" />
                <circle cx="12" cy="12" r="4" />
                <circle cx="17.2" cy="6.8" r="0.9" fill="currentColor" stroke="none" />
              </svg>
            </a>

            {/* Telegram */}
            <a
              href="https://t.me"
              target="_blank"
              rel="noreferrer"
              title="تلگرام"
              aria-label="تلگرام"
              className="flex h-9 w-9 items-center justify-center rounded-full text-stone-500 transition hover:bg-stone-100 hover:text-[#229ED9]"
            >
              <svg className="h-[18px] w-[18px]" viewBox="0 0 24 24" fill="currentColor">
                <path d="M20.665 3.717l-17.73 6.837c-1.21.486-1.203 1.161-.222 1.462l4.552 1.42 10.532-6.645c.498-.303.953-.14.579.192l-8.533 7.701h-.002l.002.001-.314 4.692c.46 0 .663-.211.921-.46l2.211-2.15 4.599 3.397c.848.467 1.457.227 1.668-.785l3.019-14.228c.309-1.239-.473-1.8-1.282-1.434z" />
              </svg>
            </a>

            {/* WhatsApp */}
            <a
              href={`https://wa.me/98${BRAND_CONFIG.phonePrimary.replace(/^0/, '')}`}
              target="_blank"
              rel="noreferrer"
              title="واتساپ"
              aria-label="واتساپ"
              className="flex h-9 w-9 items-center justify-center rounded-full text-stone-500 transition hover:bg-stone-100 hover:text-[#25D366]"
            >
              <svg className="h-[18px] w-[18px]" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12.031 2c-5.516 0-9.969 4.453-9.969 9.969 0 1.766.469 3.484 1.344 5l-1.406 5.031 5.156-1.344c1.469.797 3.125 1.219 4.875 1.219 5.516 0 9.969-4.453 9.969-9.969S17.547 2 12.031 2zm5.828 14.125c-.25.703-1.438 1.344-2 1.422-.516.078-1.172.109-1.891-.125-.438-.141-1-.328-1.719-.641-3.031-1.313-5-4.375-5.156-4.578-.156-.203-1.234-1.641-1.234-3.125s.781-2.219 1.063-2.516c.281-.297.609-.375.813-.375.203 0 .406.016.578.016.188 0 .438-.078.688.516.25.609.859 2.094.938 2.25.078.156.125.344.031.547-.094.203-.141.328-.297.5-.156.172-.313.391-.453.516-.156.141-.313.297-.141.594.172.297.781 1.281 1.672 2.078 1.156 1.031 2.125 1.359 2.422 1.5.297.141.469.125.641-.078.172-.203.75-.875.953-1.172.203-.297.406-.25.672-.156.266.094 1.719.813 2.016.953.297.156.5.219.578.344.078.125.078.734-.172 1.438z" />
              </svg>
            </a>

            {/* Eitaa (Official Styled Mark) */}
            <a
              href="https://eitaa.com"
              target="_blank"
              rel="noreferrer"
              title="ایتا"
              aria-label="ایتا"
              className="flex h-9 w-9 items-center justify-center rounded-full text-stone-500 transition hover:bg-stone-100 hover:text-[#EA7600]"
            >
              <svg className="h-[18px] w-[18px]" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2.5C6.75 2.5 2.5 6.75 2.5 12c0 2.04.64 3.93 1.74 5.48L3 21.5l4.18-1.18A9.45 9.45 0 0 0 12 21.5c5.25 0 9.5-4.25 9.5-9.5S17.25 2.5 12 2.5zm4.55 6.95c-.35 2.2-1.85 6.45-2.6 8.2-.22.52-.66.65-1.14.32l-2.85-2.1-1.38 1.33c-.15.15-.28.28-.56.28l.2-2.92 5.3-4.78c.23-.2-.05-.32-.36-.12l-6.55 4.12-2.82-.88c-.61-.19-.62-.61.13-.9l11.02-4.25c.51-.19.96.12.71 1.7z" />
              </svg>
            </a>

            {/* Rubika (Official Styled Hex-Knot Mark) */}
            <a
              href="https://rubika.ir"
              target="_blank"
              rel="noreferrer"
              title="روبیکا"
              aria-label="روبیکا"
              className="flex h-9 w-9 items-center justify-center rounded-full text-stone-500 transition hover:bg-stone-100 hover:text-[#7b2cbf]"
            >
              <svg className="h-[18px] w-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 2.5L20 7v10l-8 4.5L4 17V7l8-4.5z" />
                <path d="M12 12l8-5" />
                <path d="M12 12v9.5" />
                <path d="M12 12L4 7" />
              </svg>
            </a>

            {/* Bale */}
            <a
              href="https://ble.ir"
              target="_blank"
              rel="noreferrer"
              title="بله"
              aria-label="بله"
              className="flex h-9 w-9 items-center justify-center rounded-full text-stone-500 transition hover:bg-stone-100 hover:text-[#00b594]"
            >
              <svg className="h-[18px] w-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 3a9 9 0 1 0 7.6 13.8L21 21l-4.2-1.4A8.96 8.96 0 0 0 12 3z" />
                <path d="M8.5 12.5l2.3 2.3 4.8-5" />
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
