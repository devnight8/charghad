import Link from 'next/link';
import { MapPin, Phone, ShieldCheck } from 'lucide-react';
import { BRAND_CONFIG } from '@charghad/shared';
import { SITE_ASSETS } from '@/lib/catalog';

export function V2Footer() {
  return (
    <footer className="mt-20 border-t border-stone-800 bg-[#1C1917] text-stone-300">
      <div className="store-container py-14">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-4">
            <img
              src={SITE_ASSETS.logoUrl}
              alt={BRAND_CONFIG.name}
              className="h-10 w-auto object-contain"
            />
            <p className="text-xs leading-7 text-stone-400">
              طراحی و عرضه تخصصی چادرهای مجلسی، عباهای مزونی، شال و روسری ابریشم با تمرکز بر اصالت پارچه، دوخت دقیق و تجربه خرید مدرن.
            </p>
          </div>

          <div>
            <h4 className="mb-4 text-sm font-bold text-white">کالکشن‌ها</h4>
            <ul className="space-y-2.5 text-xs text-stone-400">
              <li><Link href="/chador" className="hover:text-white">چادر مشکی و مجلسی</Link></li>
              <li><Link href="/abaya-manto" className="hover:text-white">مانتو و عباهای جده</Link></li>
              <li><Link href="/scarves-and-shawls" className="hover:text-white">شال و روسری ابریشم</Link></li>
              <li><Link href="/wedding-chador" className="hover:text-white">کالکشن عقد و عروسی</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="mb-4 text-sm font-bold text-white">ارتباط و پشتیبانی</h4>
            <ul className="space-y-3 text-xs text-stone-400">
              <li className="flex items-center gap-2">
                <Phone className="h-4 w-4 text-amber-400" />
                <a href={`tel:${BRAND_CONFIG.phonePrimary}`} dir="ltr" className="hover:text-white">
                  {BRAND_CONFIG.phonePrimary}
                </a>
              </li>
              <li className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                <span>اهواز — ارسال سریع به سراسر ایران</span>
              </li>
              <li className="text-stone-500">{BRAND_CONFIG.supportHours}</li>
            </ul>
          </div>

          <div>
            <h4 className="mb-4 text-sm font-bold text-white">اعتماد و اصالت</h4>
            <div className="flex items-center gap-3 rounded-xl border border-stone-700/80 bg-stone-900/70 p-4">
              <ShieldCheck className="h-8 w-8 shrink-0 text-amber-400" />
              <div className="text-xs">
                <p className="font-bold text-white">نماد اعتماد الکترونیکی</p>
                <p className="mt-0.5 text-[11px] text-stone-400">پرداخت امن شاپرک و ضمانت تعویض سایز</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="border-t border-stone-800 py-4 text-center text-[11px] text-stone-500">
        © ۱۴۰۵ {BRAND_CONFIG.name} — نسخه پیشنهادی رابط کاربری مدرن (V2)
      </div>
    </footer>
  );
}
