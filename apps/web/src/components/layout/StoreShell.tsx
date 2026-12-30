'use client';

import { Offer } from '@/components/Club';
import { usePathname } from 'next/navigation';
import { Toaster } from 'sonner';
import { V2Header } from '@/components/v2/V2Header';
import { Footer } from './Footer';
import { MobileBottomNav } from './MobileBottomNav';
import { CartDrawer } from '@/components/cart/CartDrawer';
import { MotionRoot } from '@/components/motion/MotionPrimitives';
import { StorefrontAdminToolbar } from '@/components/admin/StorefrontEditLink';
import { NavigationProgress } from './NavigationProgress';

export function StoreShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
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
      {toaster}
    </MotionRoot>
  );
}
