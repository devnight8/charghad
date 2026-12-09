import { notFound } from 'next/navigation';
import { getCategoryBySlug } from '@/lib/catalog';
import { ShopCatalogView } from '@/components/shop/ShopCatalogView';

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ category: string }>;
}) {
  const { category: slug } = await params;
  const category = getCategoryBySlug(slug);

  if (!category) {
    notFound();
  }

  return <ShopCatalogView category={category} />;
}
