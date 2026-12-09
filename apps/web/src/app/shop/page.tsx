import { ShopCatalogView } from '@/components/shop/ShopCatalogView';
import { fetchLiveProducts } from '@/lib/api';

export default async function ShopPage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string; specialOffer?: string; length?: string }>;
}) {
  const params = await searchParams;
  const products = await fetchLiveProducts({ limit: 48 });

  return (
    <ShopCatalogView
      initialProducts={products}
      initialSearch={params.search || ''}
      initialSpecialOffer={params.specialOffer === 'true'}
      initialLength={params.length || ''}
    />
  );
}
