import { cache } from 'react';
import { notFound } from 'next/navigation';
import { fetchLiveCategoryBySlug, fetchCatalogProducts } from '@/lib/api';
import { CategoryContent } from '@/components/shop/CategoryContent';
import { CategoryLoader } from '@/components/shop/CategoryLoader';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://charghadhejab.com';
const loadCategory = cache(fetchLiveCategoryBySlug);

export const revalidate = 120;

export async function generateMetadata({ params }: { params: Promise<{ category: string }> }) {
  const result = await loadCategory((await params).category);
  if (result.status === 'missing') return { robots: { index: false } };
  if (result.status === 'unavailable') return {};
  const { category } = result;

  const title = category.seoTitle?.trim() || `خرید ${category.name} | حجاب‌سرای چارقد`;
  const description =
    category.seoDescription?.trim() ||
    `قیمت و خرید آنلاین ${category.name}، مقایسه مدل‌ها و مشاهده رنگ‌های موجود در حجاب‌سرای چارقد.`;
  const canonical = category.seoCanonical?.trim() || `/${encodeURIComponent(category.slug)}`;

  return {
    title,
    description,
    alternates: { canonical },
    ...(category.seoNoIndex ? { robots: { index: false, follow: true } } : {}),
    openGraph: {
      title,
      description,
      url: canonical.startsWith('http') ? canonical : `${SITE_URL}${canonical}`,
      ...(category.imageUrl ? { images: [category.imageUrl] } : {}),
    },
  };
}

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ category: string }>;
}) {
  const { category: slug } = await params;
  const result = await loadCategory(slug);
  if (result.status === 'missing') notFound();
  if (result.status === 'unavailable') return <CategoryLoader key={slug} slug={slug} />;

  const products = await fetchCatalogProducts({ category: slug, limit: 48 }, undefined, 120);
  return <CategoryContent category={result.category} products={products} />;
}
