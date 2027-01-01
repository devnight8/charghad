import { cache } from 'react';
import { notFound } from 'next/navigation';
import { fetchLiveCategoryBySlug, fetchCatalogProducts } from '@/lib/api';
import { fetchSiteSeo } from '@/lib/site-seo';
import { buildSeoDescription, buildSeoTitle, formatTitleWithGlobalTemplate, resolveSeoTemplates } from '@/lib/seo-templates';
import { CategoryContent } from '@/components/shop/CategoryContent';
import { CategoryLoader } from '@/components/shop/CategoryLoader';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://charghadhejab.com';
const DEFAULT_OG_IMAGE = `${SITE_URL}/images/mag/chador-size-guide.webp`;
const loadCategory = cache(fetchLiveCategoryBySlug);
const loadCategoryProducts = cache((slug: string) =>
  fetchCatalogProducts({ category: slug, includeDescendants: true, limit: 48 }, undefined, 120),
);

function toAbsUrl(raw?: string | null): string | null {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  return /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `${SITE_URL}${trimmed.startsWith('/') ? '' : '/'}${trimmed}`;
}

export const revalidate = 120;

export async function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: { params: Promise<{ category: string }> }) {
  const slug = (await params).category;
  const [result, seo, products] = await Promise.all([
    loadCategory(slug),
    fetchSiteSeo(),
    loadCategoryProducts(slug).catch(() => null),
  ]);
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
  const isEmpty = Array.isArray(products) && products.length === 0;
  const shouldNoIndex = Boolean(category.seoNoIndex || isEmpty);
  const ogImage =
    toAbsUrl(category.imageUrl) ||
    toAbsUrl(Array.isArray(products) ? products[0]?.imageUrl : null) ||
    DEFAULT_OG_IMAGE;

  return {
    title: resolvedTitle.absolute ? { absolute: resolvedTitle.text } : resolvedTitle.text,
    description,
    alternates: { canonical },
    ...(shouldNoIndex ? { robots: { index: false, follow: true } } : {}),
    openGraph: {
      title: ogTitle,
      description,
      url: canonical.startsWith('http') ? canonical : `${SITE_URL}${canonical}`,
      images: [ogImage],
    },
    twitter: {
      card: 'summary_large_image',
      title: ogTitle,
      description,
      images: [ogImage],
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

  const products = await loadCategoryProducts(slug);
  return <CategoryContent category={result.category} products={products} />;
}
