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
      ? `جستجو: ${params.search.trim()} | حجاب‌سرای چارقد`
      : 'فروشگاه محصولات | حجاب‌سرای چارقد',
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

  return (
    <ShopCatalogView
      initialProducts={products}
      initialSearch={params.search || ''}
      initialSpecialOffer={params.specialOffer === 'true'}
      initialLength={params.length || ''}
    />
  );
}
