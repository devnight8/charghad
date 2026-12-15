import { notFound } from 'next/navigation';
import { fetchLiveCategoryBySlug, fetchLiveProducts } from '@/lib/api';
import { ShopCatalogView } from '@/components/shop/ShopCatalogView';
import { CategorySeoSection } from '@/components/shop/CategorySeoSection';
import { StorefrontEditLink } from '@/components/admin/StorefrontEditLink';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://charghadhejab.com';

export async function generateMetadata({ params }: { params: Promise<{ category: string }> }) {
  const category = await fetchLiveCategoryBySlug((await params).category);
  if (!category) return { robots: { index: false } };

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
  const category = await fetchLiveCategoryBySlug(slug);
  if (!category) {
    notFound();
  }

  const products = await fetchLiveProducts({ category: category.slug, limit: 48 });
  const categoryUrl = `${SITE_URL}/${encodeURIComponent(category.slug)}`;

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'خانه', item: SITE_URL },
      { '@type': 'ListItem', position: 2, name: 'فروشگاه', item: `${SITE_URL}/shop` },
      { '@type': 'ListItem', position: 3, name: category.name, item: categoryUrl },
    ],
  };

  const collectionSchema = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: category.seoH1?.trim() || category.seoTitle?.trim() || category.name,
    description:
      category.seoDescription?.trim() ||
      `مشاهده و خرید آنلاین محصولات دسته‌بندی ${category.name} در حجاب‌سرای چارقد`,
    url: categoryUrl,
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: products.length,
    },
  };

  const validFaqs = Array.isArray(category.seoFaqs)
    ? category.seoFaqs.filter((f) => f?.question?.trim() && f?.answer?.trim())
    : [];

  const faqSchema =
    validFaqs.length > 0
      ? {
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: validFaqs.map((faq) => ({
            '@type': 'Question',
            name: faq.question.trim(),
            acceptedAnswer: {
              '@type': 'Answer',
              text: faq.answer.trim(),
            },
          })),
        }
      : null;

  return (
    <>
      <StorefrontEditLink kind="category" slug={category.slug} />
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
      <ShopCatalogView key={category.slug} category={category} initialProducts={products} />
      <CategorySeoSection
        categoryName={category.name}
        htmlContent={category.description}
        faqs={validFaqs}
      />
    </>
  );
}
