import { cache } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ChevronLeft, Tag as TagIcon } from 'lucide-react';
import { fetchCatalogProducts, fetchLiveTagBySlug } from '@/lib/api';
import { fetchSiteSeo } from '@/lib/site-seo';
import { buildSeoDescription, buildSeoTitle, formatTitleWithGlobalTemplate, resolveSeoTemplates } from '@/lib/seo-templates';
import { ProductCard } from '@/components/shop/ProductCard';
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
  const products = (await fetchCatalogProducts({ tag: slug, limit: 48 }, undefined, 120)) ?? [];
  const heading = tag.seoH1?.trim() || tag.name;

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
    <div className="store-container space-y-8 py-6 sm:py-8">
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

      <nav className="flex flex-wrap items-center gap-1.5 text-xs text-stone-500" aria-label="مسیر صفحه">
        <Link href="/" className="hover:text-brand">خانه</Link>
        <ChevronLeft className="h-3.5 w-3.5 text-stone-400" />
        <Link href="/shop" className="hover:text-brand">فروشگاه</Link>
        <ChevronLeft className="h-3.5 w-3.5 text-stone-400" />
        <span className="font-bold text-ink-heading">{tag.name}</span>
      </nav>

      <header className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-stone-200/80 bg-white p-5 shadow-2xs sm:p-6">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-pink-50 text-brand">
            <TagIcon className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-xl font-black text-ink-heading sm:text-2xl">{heading}</h1>
            {tag.seoDescription && (
              <p className="mt-1 max-w-2xl text-xs leading-6 text-stone-600">{tag.seoDescription}</p>
            )}
          </div>
        </div>
        <span className="rounded-full bg-stone-100 px-3.5 py-1.5 text-xs font-bold text-stone-700 tabular-nums">
          {products.length.toLocaleString('fa-IR')} محصول
        </span>
      </header>

      {products.length > 0 ? (
        <section className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </section>
      ) : (
        <div className="rounded-3xl border border-dashed border-stone-300 bg-stone-50 px-6 py-14 text-center">
          <TagIcon className="mx-auto mb-3 h-9 w-9 text-stone-300" />
          <p className="text-sm font-bold text-stone-700">در حال حاضر محصول فعالی با برچسب «{tag.name}» ثبت نشده است.</p>
          <Link
            href="/shop"
            className="mt-4 inline-flex rounded-full bg-brand px-5 py-2.5 text-xs font-bold text-white transition hover:bg-brand-hover"
          >
            مشاهده سایر محصولات فروشگاه
          </Link>
        </div>
      )}

      <CategorySeoSection
        categoryName={tag.name}
        htmlContent={tag.description}
        faqs={validFaqs}
      />
    </div>
  );
}
