'use client';

import Link from 'next/link';
import { Store, Heart, ShoppingBag, User } from 'lucide-react';
import { useCart } from '@/context/CartContext';

export function MobileBottomNav() {
  const { totalQuantity } = useCart();
  return (
    <nav className="fixed right-0 bottom-0 left-0 z-40 flex h-[calc(56px+env(safe-area-inset-bottom))] items-center justify-around border-t border-line-light bg-white pb-[env(safe-area-inset-bottom)] shadow-lg lg:hidden">
      <Link href="/shop" className="flex min-h-11 min-w-14 flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-ink-title hover:text-brand">
        <Store className="h-5 w-5" />
        <span>فروشگاه</span>
      </Link>
      <Link href="/wishlist" className="flex min-h-11 min-w-14 flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-ink-title hover:text-brand">
        <Heart className="h-5 w-5" />
        <span>علاقه‌مندی</span>
      </Link>
      <Link href="/cart" className="relative flex min-h-11 min-w-14 flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-ink-title hover:text-brand">
        <div className="relative">
          <ShoppingBag className="h-5 w-5" />
          <span className="absolute -top-1 -left-2 flex h-4 w-4 items-center justify-center rounded-full bg-brand text-[10px] font-bold text-white">
            {totalQuantity.toLocaleString('fa-IR')}
          </span>
        </div>
        <span>سبد خرید</span>
      </Link>
      <Link href="/my-account" className="flex min-h-11 min-w-14 flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-ink-title hover:text-brand">
        <User className="h-5 w-5" />
        <span>حساب کاربری من</span>
      </Link>
    </nav>
  );
}
