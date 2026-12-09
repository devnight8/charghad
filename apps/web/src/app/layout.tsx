import type { Metadata } from 'next';
import './globals.css';
import { AuthProvider } from '@/context/AuthContext';
import { CartProvider } from '@/context/CartContext';
import { StoreShell } from '@/components/layout/StoreShell';
import { BRAND_CONFIG } from '@charghad/shared';

export const metadata: Metadata = {
  title: `${BRAND_CONFIG.name} | فروشگاه تخصصی چادر، عبا، شال و روسری`,
  description:
    'خرید آنلاین انواع چادر مشکی و رنگی، عبا، مانتو عبایی، شال، روسری و اکسسوری حجاب با بهترین کیفیت و ارسال سریع به سراسر ایران.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fa" dir="rtl">
      <body className="flex min-h-screen flex-col font-sans antialiased">
        <AuthProvider>
          <CartProvider>
            <StoreShell>{children}</StoreShell>
          </CartProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
