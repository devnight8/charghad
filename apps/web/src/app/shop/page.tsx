import type { Metadata } from 'next';
import { ShopCatalogView } from '@/components/shop/ShopCatalogView';
import { fetchLiveProducts } from '@/lib/api';

type ShopSearchParams = {
  search?: string;
  specialOffer?: string;
  length?: string;
  sort?: string;
  minPrice?: string;
  maxPrice?: string;
  category?: string;
  page?: string;
};

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<ShopSearchParams>;
}): Promise<Metadata> {
  const params = await searchParams;
  const hasFilter = Boolean(
    params.search?.trim() ||
      params.specialOffer ||
      params.length ||
      params.sort ||
      params.minPrice ||
      params.maxPrice ||
      params.category ||
      (params.page && params.page !== '1'),
  );

  return {
    title: params.search?.trim()
      ? `جستجو: ${params.search.trim()}`
      : 'فروشگاه چادر مشکی، عبا و روسری',
    alternates: { canonical: '/shop' },
    ...(hasFilter ? { robots: { index: false, follow: true } } : {}),
  };
}

export default async function ShopPage({
  searchParams,
}: {
  searchParams: Promise<ShopSearchParams>;
}) {
  const params = await searchParams;
  const products = await fetchLiveProducts({
    search: params.search,
    specialOffer: params.specialOffer === 'true',
    length: params.length,
    limit: 48,
  });

  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://charghadhejab.com').replace(/\/$/, '');
  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'خانه', item: `${siteUrl}/` },
      { '@type': 'ListItem', position: 2, name: 'فروشگاه محصولات', item: `${siteUrl}/shop` },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema).replace(/</g, '\\u003c') }}
      />
      <ShopCatalogView
        initialProducts={products}
        initialSearch={params.search || ''}
        initialSpecialOffer={params.specialOffer === 'true'}
        initialLength={params.length || ''}
      />
    </>
  );
}
