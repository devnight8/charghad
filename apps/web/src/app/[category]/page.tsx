import { cache } from 'react';
import { notFound } from 'next/navigation';
import { fetchLiveCategoryBySlug, fetchCatalogProducts } from '@/lib/api';
import { fetchSiteSeo } from '@/lib/site-seo';
import { buildSeoDescription, buildSeoTitle, formatTitleWithGlobalTemplate, resolveSeoTemplates } from '@/lib/seo-templates';
import { CategoryContent } from '@/components/shop/CategoryContent';
import { CategoryLoader } from '@/components/shop/CategoryLoader';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://charghadhejab.com';
const loadCategory = cache(fetchLiveCategoryBySlug);

export const revalidate = 120;

export async function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: { params: Promise<{ category: string }> }) {
  const [result, seo] = await Promise.all([loadCategory((await params).category), fetchSiteSeo()]);
  if (result.status === 'missing') return { robots: { index: false } };
  if (result.status === 'unavailable') return {};
  const { category } = result;

  const templates = resolveSeoTemplates(seo.templates);
  const vars = { title: category.name, category: category.name, brand: 'حجاب‌سرای چارقد' };
  const hasCatTemplate = Boolean(templates.categories.titlePrefix.trim() || templates.categories.titleSuffix.trim());
  const resolvedTitle = buildSeoTitle({
    manualTitle: category.seoTitle,
    fallbackBase: hasCatTemplate ? category.name : `خرید ${category.name}`,
    template: templates.categories,
    vars,
    titleTemplate: seo.titleTemplate,
  });
  const ogTitle = formatTitleWithGlobalTemplate(resolvedTitle, seo.titleTemplate);
  const description = buildSeoDescription({
    manualDesc: category.seoDescription,
    fallbackDesc: `قیمت و خرید آنلاین ${category.name}، مقایسه مدل‌ها و مشاهده رنگ‌های موجود در حجاب‌سرای چارقد.`,
    template: templates.categories,
    vars,
  });
  const canonical = category.seoCanonical?.trim() || `/${encodeURIComponent(category.slug)}`;

  return {
    title: resolvedTitle.absolute ? { absolute: resolvedTitle.text } : resolvedTitle.text,
    description,
    alternates: { canonical },
    ...(category.seoNoIndex ? { robots: { index: false, follow: true } } : {}),
    openGraph: {
      title: ogTitle,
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
