'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Layers, Sparkles } from 'lucide-react';

export function UiVersionSwitcher() {
  const pathname = usePathname();
  const isV2 = pathname.startsWith('/v2');

  return (
    <div
      aria-label="تغییر نسخه رابط کاربری"
      className="fixed right-4 bottom-16 z-30 flex items-center gap-1 rounded-full border border-stone-300/80 bg-white/95 p-1 shadow-xl backdrop-blur-md lg:bottom-5"
    >
      <Link
        href="/"
        className={`flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold transition duration-200 ${
          !isV2
            ? 'bg-brand text-white shadow-sm'
            : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900'
        }`}
      >
        <Layers className="h-3.5 w-3.5" />
        <span>UI اصلی چارقد</span>
      </Link>

      <Link
        href="/v2"
        className={`flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold transition duration-200 ${
          isV2
            ? 'bg-[#1C1917] text-white shadow-sm'
            : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900'
        }`}
      >
        <Sparkles className="h-3.5 w-3.5 text-amber-400" />
        <span>UI پیشنهادی (مدرن)</span>
      </Link>
    </div>
  );
}
