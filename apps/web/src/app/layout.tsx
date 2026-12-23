import type { Metadata } from 'next';
import './globals.css';
import { AuthProvider } from '@/context/AuthContext';
import { CartProvider } from '@/context/CartContext';
import { SiteConfigProvider } from '@/context/SiteConfigContext';
import { StoreShell } from '@/components/layout/StoreShell';
import { BRAND_CONFIG } from '@charghad/shared';
import { fetchSiteSeo, isSiteNoIndex } from '@/lib/site-seo';

export async function generateMetadata(): Promise<Metadata> {
  let siteTitle = `${BRAND_CONFIG.name} | فروشگاه تخصصی چادر، عبا، شال و روسری`;
  let titleTemplate = `%s | ${BRAND_CONFIG.name}`;
  let description =
    'خرید آنلاین انواع چادر مشکی و رنگی، عبا، مانتو عبایی، شال، روسری و اکسسوری حجاب با بهترین کیفیت و ارسال سریع به سراسر ایران.';
  let ogImage = '/images/mag/chador-size-guide.webp';
  let gscCode = '';

  const seo = await fetchSiteSeo();
  if (seo.siteTitle) siteTitle = seo.siteTitle;
  if (seo.titleTemplate) titleTemplate = seo.titleTemplate;
  if (seo.metaDescription) description = seo.metaDescription;
  if (seo.ogImage) ogImage = seo.ogImage;
  if (seo.gscCode) gscCode = seo.gscCode;

  return {
    metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'),
    title: {
      default: siteTitle,
      template: titleTemplate,
    },
    description,
    ...(isSiteNoIndex(seo) ? { robots: { index: false, follow: true } } : {}),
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
    <html lang="fa" dir="rtl" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=JSON.parse(localStorage.getItem('charghad_theme')||'null');if(!t||typeof t!=='object')return;var isAdmin=location.pathname.indexOf('/admin')===0;if(isAdmin&&t.applyToAdmin===false)return;var r=document.documentElement.style;if(/^#[0-9a-fA-F]{6}$/.test(t.primary||''))r.setProperty('--brand-primary',t.primary);if(/^#[0-9a-fA-F]{6}$/.test(t.primaryHover||''))r.setProperty('--brand-primary-hover',t.primaryHover);if(/^#[0-9a-fA-F]{6}$/.test(t.secondary||''))r.setProperty('--brand-secondary',t.secondary);if(/^#[0-9a-fA-F]{6}$/.test(t.surface||''))r.setProperty('--surface-bg',t.surface);if(typeof t.fontScale==='number'&&t.fontScale>=85&&t.fontScale<=120)r.setProperty('font-size',t.fontScale+'%');var fm={iransansx:"'IRANSansX',Tahoma,sans-serif",vazirmatn:"'Vazirmatn','IRANSansX',Tahoma,sans-serif",noto:"'Noto Sans Arabic','IRANSansX',Tahoma,sans-serif",readex:"'Readex Pro','IRANSansX',Tahoma,sans-serif",tahoma:"Tahoma,Arial,sans-serif"};if(fm[t.fontFamily])r.setProperty('--site-font-family',fm[t.fontFamily]);if(t.fontSizeBody)r.setProperty('--fs-body',t.fontSizeBody+'px');if(t.fontSizeH1)r.setProperty('--fs-h1',t.fontSizeH1+'px');if(t.fontSizeH2)r.setProperty('--fs-h2',t.fontSizeH2+'px');if(t.lineHeight)r.setProperty('--site-line-height',String(t.lineHeight));}catch(e){}})();`,
          }}
        />
      </head>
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
