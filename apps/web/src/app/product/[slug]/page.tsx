import { notFound } from 'next/navigation';
import { getProductBySlug } from '@/lib/catalog';
import { ProductDetailView } from '@/components/shop/ProductDetailView';

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const decodedSlug = decodeURIComponent(slug);
  const product = getProductBySlug(decodedSlug);

  if (!product) {
    notFound();
  }

  return <ProductDetailView product={product} />;
}
