import type { Metadata } from 'next';
import { HomeClient } from '@/components/home/HomeClient';
import { fetchMagazineArticles } from '@/lib/magazine-api';
import { fetchPageContent } from '@/lib/page-content-api';
import { StorefrontEditLink } from '@/components/admin/StorefrontEditLink';
import { fetchHomeCatalog } from '@/lib/home-catalog';
import { fetchSiteSeo, fetchSiteSettings } from '@/lib/site-seo';
import { buildLocalBusinessJsonLd, resolveLocalBusiness } from '@/lib/local-seo';

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://charghadhejab.com').replace(/\/$/, '');

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const seo = await fetchSiteSeo();
  const title = seo.siteTitle?.trim() || 'حجاب‌سرای چارقد | فروشگاه تخصصی چادر، عبا و روسری';
  const description =
    seo.metaDescription?.trim() ||
    'خرید اینترنتی چادر مشکی، عبا جده، مانتو عبایی و روسری ابریشم با ضمانت اصالت پارچه، دوخت مزونی و ارسال سریع به سراسر ایران.';
  const ogImage = seo.ogImage?.trim() || '/images/mag/chador-size-guide.webp';

  return {
    title,
    description,
    alternates: { canonical: '/' },
    openGraph: {
      type: 'website',
      locale: 'fa_IR',
      siteName: 'حجاب‌سرای چارقد',
      title,
      description,
      url: `${SITE_URL}/`,
      images: [ogImage],
    },
  };
}

export default async function HomePage() {
  const [articles, content, catalog, settings] = await Promise.all([
    fetchMagazineArticles(),
    fetchPageContent('home'),
    fetchHomeCatalog(),
    fetchSiteSettings(),
  ]);

  const general = settings?.general ?? {};
  const phone =
    typeof general.phonePrimary === 'string' && general.phonePrimary.trim()
      ? general.phonePrimary.trim()
      : typeof general.phone === 'string' && general.phone.trim()
        ? general.phone.trim()
        : undefined;
  const logoRaw = typeof general.logoUrl === 'string' && general.logoUrl.trim() ? general.logoUrl.trim() : '/images/logo.png';
  const logoUrl = /^https?:\/\//i.test(logoRaw) ? logoRaw : `${SITE_URL}${logoRaw.startsWith('/') ? '' : '/'}${logoRaw}`;
  const siteName =
    typeof general.brandName === 'string' && general.brandName.trim() ? general.brandName.trim() : 'حجاب‌سرای چارقد';

  const footer = settings?.footer ?? {};
  const sameAs: string[] = [];
  if (Array.isArray(footer.socialLinks)) {
    for (const item of footer.socialLinks) {
      if (item && typeof item === 'object' && typeof (item as { url?: unknown }).url === 'string') {
        const u = ((item as { url: string }).url).trim();
        if (/^https?:\/\//i.test(u)) sameAs.push(u);
      }
    }
  }

  const organizationSchema = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: siteName,
    url: `${SITE_URL}/`,
    logo: logoUrl,
    ...(phone ? { contactPoint: { '@type': 'ContactPoint', telephone: phone, contactType: 'customer service', areaServed: 'IR', availableLanguage: 'Persian' } } : {}),
    ...(sameAs.length > 0 ? { sameAs } : {}),
  };

  const websiteSchema = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: siteName,
    url: `${SITE_URL}/`,
    inLanguage: 'fa-IR',
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: `${SITE_URL}/shop?search={search_term_string}`,
      },
      'query-input': 'required name=search_term_string',
    },
  };

  const localBusinessSchema = buildLocalBusinessJsonLd({
    local: resolveLocalBusiness(settings?.seo?.localBusiness),
    siteUrl: SITE_URL,
    logoUrl,
    fallbackPhone: phone,
    sameAs,
  });

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationSchema).replace(/</g, '\\u003c') }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteSchema).replace(/</g, '\\u003c') }}
      />
      {localBusinessSchema && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(localBusinessSchema).replace(/</g, '\\u003c') }}
        />
      )}
      <StorefrontEditLink kind="page" slug="home" />
      <HomeClient articles={articles.slice(0, 4)} content={content} catalog={catalog} />
    </>
  );
}
