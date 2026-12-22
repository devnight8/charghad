'use client';

import { Offer } from '@/components/Club';
import { usePathname } from 'next/navigation';
import { Toaster } from 'sonner';
import { V2Header } from '@/components/v2/V2Header';
import { Footer } from './Footer';
import { MobileBottomNav } from './MobileBottomNav';
import { UiVersionSwitcher } from './UiVersionSwitcher';
import { CartDrawer } from '@/components/cart/CartDrawer';
import { MotionRoot } from '@/components/motion/MotionPrimitives';
import { StorefrontAdminToolbar } from '@/components/admin/StorefrontEditLink';
import { NavigationProgress } from './NavigationProgress';

export function StoreShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isV2 = pathname.startsWith('/v2');
  const isAdmin = pathname.startsWith('/admin');

  const toaster = (
    <Toaster
      dir="rtl"
      position="top-center"
      richColors
      closeButton
      toastOptions={{
        style: {
          fontFamily: 'IRANSansX, Tahoma, sans-serif',
          borderRadius: '14px',
          fontSize: '13px',
          width: 'fit-content',
          maxWidth: 'min(92vw, 680px)',
        },
      }}
    />
  );

  if (isAdmin) {
    return (
      <MotionRoot>
        <NavigationProgress />
        <main className="flex-1">{children}</main>
        {toaster}
      </MotionRoot>
    );
  }

  if (isV2) {
    return (
      <MotionRoot>
        <NavigationProgress />
        <StorefrontAdminToolbar />
        <main className="flex-1 bg-[#FAFAF9] text-[#0C0A09]">{children}</main>
        <CartDrawer />
        <UiVersionSwitcher />
        {toaster}
      </MotionRoot>
    );
  }

  return (
    <MotionRoot>
      <NavigationProgress />
      <StorefrontAdminToolbar />
      <Offer />
      <V2Header />
      <main className="flex-1">{children}</main>
      <Footer />
      <MobileBottomNav />
      <CartDrawer />
      <UiVersionSwitcher />
      {toaster}
    </MotionRoot>
  );
}
