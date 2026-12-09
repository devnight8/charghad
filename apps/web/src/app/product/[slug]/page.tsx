import { notFound } from 'next/navigation';
import { fetchLiveProductBySlug } from '@/lib/api';
import { ProductDetailView } from '@/components/shop/ProductDetailView';

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const decodedSlug = decodeURIComponent(slug);
  const product = await fetchLiveProductBySlug(decodedSlug);

  if (!product) {
    notFound();
  }

  return <ProductDetailView product={product} />;
}
