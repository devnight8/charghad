import { notFound } from 'next/navigation';
import { fetchLiveCategories, fetchLiveProducts } from '@/lib/api';
import { ShopCatalogView } from '@/components/shop/ShopCatalogView';

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ category: string }>;
}) {
  const { category: slug } = await params;
  const [categories, products] = await Promise.all([
    fetchLiveCategories(),
    fetchLiveProducts({ limit: 48 }),
  ]);

  const category = categories.find((c) => c.slug === slug);
  if (!category) {
    notFound();
  }

  return <ShopCatalogView category={category} initialProducts={products} />;
}
