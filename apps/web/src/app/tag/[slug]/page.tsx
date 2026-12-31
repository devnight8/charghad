import { cache } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { fetchCatalogProducts, fetchLiveTagBySlug, fetchLiveTags } from '@/lib/api';
import { fetchSiteSeo } from '@/lib/site-seo';
import { buildSeoDescription, buildSeoTitle, formatTitleWithGlobalTemplate, resolveSeoTemplates } from '@/lib/seo-templates';
import { ShopCatalogView } from '@/components/shop/ShopCatalogView';
import { CategorySeoSection } from '@/components/shop/CategorySeoSection';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://charghadhejab.com';
const loadTag = cache(fetchLiveTagBySlug);

export const revalidate = 120;

export async function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const [result, seo] = await Promise.all([loadTag((await params).slug), fetchSiteSeo()]);
  if (result.status === 'missing') return { robots: { index: false } };
  if (result.status === 'unavailable') return {};
  const { tag } = result;

  const templates = resolveSeoTemplates(seo.templates);
  const vars = { title: tag.name, brand: 'حجاب‌سرای چارقد' };
  const resolvedTitle = buildSeoTitle({
    manualTitle: tag.seoTitle,
    fallbackBase: tag.name,
    template: templates.tags,
    vars,
    titleTemplate: seo.titleTemplate,
  });
  const ogTitle = formatTitleWithGlobalTemplate(resolvedTitle, seo.titleTemplate);
  const description = buildSeoDescription({
    manualDesc: tag.seoDescription,
    fallbackDesc: `مشاهده و خرید جدیدترین مدل‌های ${tag.name} با ضمانت اصالت و راهنمای انتخاب سایز در حجاب‌سرای چارقد.`,
    template: templates.tags,
    vars,
  });
  const canonical = tag.seoCanonical?.trim() || `/tag/${encodeURIComponent(tag.slug)}`;

  return {
    title: resolvedTitle.absolute ? { absolute: resolvedTitle.text } : resolvedTitle.text,
    description,
    alternates: { canonical },
    ...(tag.seoNoIndex ? { robots: { index: false, follow: true } } : {}),
    openGraph: {
      title: ogTitle,
      description,
      url: canonical.startsWith('http') ? canonical : `${SITE_URL}${canonical}`,
      ...(tag.imageUrl ? { images: [tag.imageUrl] } : {}),
    },
  };
}

export default async function TagPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const result = await loadTag(slug);
  if (result.status === 'missing') notFound();

  if (result.status === 'unavailable') {
    return (
      <div className="store-container py-16 text-center">
        <p className="text-sm font-bold text-stone-700">دریافت اطلاعات این برچسب موقتاً با مشکل مواجه شد.</p>
        <Link
          href="/shop"
          className="mt-4 inline-flex rounded-full bg-brand px-5 py-2 text-xs font-bold text-white"
        >
          مشاهده همه محصولات
        </Link>
      </div>
    );
  }

  const { tag } = result;
  const [products, allTags] = await Promise.all([
    fetchCatalogProducts({ tag: slug, limit: 48 }, undefined, 120),
    fetchLiveTags().catch(() => []),
  ]);
  const heading = tag.seoH1?.trim() || tag.name;

  const relatedTags = allTags
    .filter((t) => t.slug !== tag.slug && (t.productCount ?? 0) > 0)
    .slice(0, 10)
    .map((t) => ({ name: t.name, slug: t.slug, productCount: t.productCount }));

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'خانه', item: SITE_URL },
      { '@type': 'ListItem', position: 2, name: 'فروشگاه', item: `${SITE_URL}/shop` },
      { '@type': 'ListItem', position: 3, name: tag.name, item: `${SITE_URL}/tag/${encodeURIComponent(tag.slug)}` },
    ],
  };

  const collectionSchema = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: heading,
    description: tag.seoDescription || `مجموعه محصولات ${tag.name} در حجاب‌سرای چارقد`,
    url: `${SITE_URL}/tag/${encodeURIComponent(tag.slug)}`,
  };

  const validFaqs = Array.isArray(tag.seoFaqs)
    ? tag.seoFaqs.filter((f) => f && f.question?.trim() && f.answer?.trim())
    : [];

  const faqSchema =
    validFaqs.length > 0
      ? {
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: validFaqs.map((f) => ({
            '@type': 'Question',
            name: f.question,
            acceptedAnswer: { '@type': 'Answer', text: f.answer },
          })),
        }
      : null;

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema).replace(/</g, '\\u003c') }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(collectionSchema).replace(/</g, '\\u003c') }}
      />
      {faqSchema && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema).replace(/</g, '\\u003c') }}
        />
      )}

      <ShopCatalogView
        tag={{
          name: tag.name,
          slug: tag.slug,
          imageUrl: tag.imageUrl,
          seoH1: tag.seoH1,
          seoDescription: tag.seoDescription,
        }}
        relatedTags={relatedTags}
        initialProducts={products ?? []}
      />

      <div className="store-container pb-10">
        <CategorySeoSection
          categoryName={tag.name}
          htmlContent={tag.description}
          faqs={validFaqs}
        />
      </div>
    </>
  );
}
