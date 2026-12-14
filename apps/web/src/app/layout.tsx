import type { Metadata } from 'next';
import './globals.css';
import { AuthProvider } from '@/context/AuthContext';
import { CartProvider } from '@/context/CartContext';
import { SiteConfigProvider } from '@/context/SiteConfigContext';
import { StoreShell } from '@/components/layout/StoreShell';
import { BRAND_CONFIG } from '@charghad/shared';

const API_BASE = process.env.SERVER_API_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

export async function generateMetadata(): Promise<Metadata> {
  let siteTitle = `${BRAND_CONFIG.name} | فروشگاه تخصصی چادر، عبا، شال و روسری`;
  let titleTemplate = `%s | ${BRAND_CONFIG.name}`;
  let description =
    'خرید آنلاین انواع چادر مشکی و رنگی، عبا، مانتو عبایی، شال، روسری و اکسسوری حجاب با بهترین کیفیت و ارسال سریع به سراسر ایران.';
  let ogImage = '/images/mag/chador-size-guide.webp';
  let gscCode = '';

  try {
    const res = await fetch(`${API_BASE}/site-config`, { next: { revalidate: 30 } });
    if (res.ok) {
      const data = await res.json();
      const seo = data?.settings?.seo;
      if (seo) {
        if (seo.siteTitle) siteTitle = seo.siteTitle;
        if (seo.titleTemplate) titleTemplate = seo.titleTemplate;
        if (seo.metaDescription) description = seo.metaDescription;
        if (seo.ogImage) ogImage = seo.ogImage;
        if (seo.gscCode) gscCode = seo.gscCode;
      }
    }
  } catch {
    // Fallback to defaults when API is starting up
  }

  return {
    metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'),
    title: {
      default: siteTitle,
      template: titleTemplate,
    },
    description,
    openGraph: {
      title: siteTitle,
      description,
      images: [ogImage],
      locale: 'fa_IR',
      type: 'website',
    },
    ...(gscCode ? { verification: { google: gscCode } } : {}),
  };
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fa" dir="rtl">
      <body className="flex min-h-screen flex-col font-sans antialiased">
        <SiteConfigProvider>
          <AuthProvider>
            <CartProvider>
              <StoreShell>{children}</StoreShell>
            </CartProvider>
          </AuthProvider>
        </SiteConfigProvider>
      </body>
    </html>
  );
}
