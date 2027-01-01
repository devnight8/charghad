import type { Metadata } from 'next';
import { MagazineClient } from '@/components/magazine/MagazineClient';
import { fetchLiveProducts } from '@/lib/api';
import { FALLBACK_PRODUCTS } from '@/lib/catalog';
import { fetchMagazineArticles } from '@/lib/magazine-api';

export const revalidate = 300;

export const metadata: Metadata = {
  title: 'مجله مد و حجاب؛ راهنمای خرید چادر و عبا',
  description:
    'مقالات تخصصی راهنمای انتخاب قد چادر، شناخت پارچه‌های کرپ و کن‌کن، اصول ست کردن عبا جده و نگهداری از لباس‌های مشکی در مجله حجاب‌سرای چارقد.',
  alternates: { canonical: '/mag' },
};

export default async function MagazinePage() {
  const [articles, featuredProducts] = await Promise.all([
    fetchMagazineArticles(),
    fetchLiveProducts({ sort: 'popular', limit: 3 }, FALLBACK_PRODUCTS.slice(0, 3), 300).catch(
      () => FALLBACK_PRODUCTS.slice(0, 3),
    ),
  ]);

  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://charghadhejab.com').replace(/\/$/, '');
  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'خانه', item: `${siteUrl}/` },
      { '@type': 'ListItem', position: 2, name: 'مجله مد و حجاب', item: `${siteUrl}/mag` },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema).replace(/</g, '\\u003c') }}
      />
      <MagazineClient articles={articles} featuredProducts={featuredProducts.slice(0, 3)} />
    </>
  );
}
