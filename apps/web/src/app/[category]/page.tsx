import { notFound } from 'next/navigation';
import { fetchLiveCategoryBySlug, fetchLiveProducts } from '@/lib/api';
import { ShopCatalogView } from '@/components/shop/ShopCatalogView';
import { StorefrontEditLink } from '@/components/admin/StorefrontEditLink';

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ category: string }>;
}) {
  const { category: slug } = await params;
  const category = await fetchLiveCategoryBySlug(slug);
  if (!category) {
    notFound();
  }

  const products = await fetchLiveProducts({ category: category.slug, limit: 48 });
  return (
    <>
      <StorefrontEditLink kind="category" slug={category.slug} />
      <ShopCatalogView key={category.slug} category={category} initialProducts={products} />
    </>
  );
}
