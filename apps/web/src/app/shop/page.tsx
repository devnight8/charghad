import { ShopCatalogView } from '@/components/shop/ShopCatalogView';

export default async function ShopPage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string; specialOffer?: string; length?: string }>;
}) {
  const params = await searchParams;
  return (
    <ShopCatalogView
      initialSearch={params.search || ''}
      initialSpecialOffer={params.specialOffer === 'true'}
      initialLength={params.length || ''}
    />
  );
}
