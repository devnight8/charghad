import { cache } from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { BookOpen, ChevronLeft } from 'lucide-react';
import { notFound } from 'next/navigation';
import { fetchLiveProductBySlug } from '@/lib/api';
import { fetchMagazineArticles } from '@/lib/magazine-api';
import { fetchSiteSeo } from '@/lib/site-seo';
import { buildSeoDescription, buildSeoTitle, formatTitleWithGlobalTemplate, resolveSeoTemplates } from '@/lib/seo-templates';
import { ProductDetailView } from '@/components/shop/ProductDetailView';
import { ProductDetailLoader } from '@/components/shop/ProductDetailLoader';
import { StorefrontEditLink } from '@/components/admin/StorefrontEditLink';

const loadProduct = cache(fetchLiveProductBySlug);
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://charghadhejab.com';

export const revalidate = 60;

export async function generateStaticParams() {
  return [];
}

function stripHtmlForSeo(input?: string | null): string {
  if (!input) return '';
  return input
    .replace(/<\/(li|p|div|br)[^>]*>/gi, ' • ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s*•\s*•\s*/g, ' • ')
    .replace(/\s+/g, ' ')
    .replace(/^[•\s]+|[•\s]+$/g, '')
    .trim();
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const [product, seo] = await Promise.all([loadProduct(decodeURIComponent(slug)), fetchSiteSeo()]);
  if (!product) {
    return { title: 'محصول یافت نشد' };
  }
  const templates = resolveSeoTemplates(seo.templates);
  const vars = {
    title: product.title,
    category: product.categoryName,
    brand: 'حجاب‌سرای چارقد',
  };
  const resolvedTitle = buildSeoTitle({
    manualTitle: product.seoTitle,
    fallbackBase: product.title,
    template: templates.products,
    vars,
    titleTemplate: seo.titleTemplate,
  });
  const ogTitle = formatTitleWithGlobalTemplate(resolvedTitle, seo.titleTemplate);
  const fallbackDesc =
    stripHtmlForSeo(product.shortDescription) ||
    `خرید اینترنتی ${product.title} با ضمانت اصالت پارچه و دوخت مزونی از حجاب‌سرای چارقد.`;
  const cleanDesc = buildSeoDescription({
    manualDesc: stripHtmlForSeo(product.seoDescription),
    fallbackDesc,
    template: templates.products,
    vars,
  });
  return {
    title: resolvedTitle.absolute ? { absolute: resolvedTitle.text } : resolvedTitle.text,
    description: cleanDesc,
    alternates: { canonical: `/product/${product.slug}` },
    openGraph: {
      title: ogTitle,
      description: cleanDesc || product.title,
      url: `${SITE_URL}/product/${product.slug}`,
      images: [product.imageUrl],
    },
  };
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const decodedSlug = decodeURIComponent(slug);
  const [product, allArticles] = await Promise.all([
    loadProduct(decodedSlug),
    fetchMagazineArticles().catch(() => []),
  ]);

  if (!product) {
    return <ProductDetailLoader slug={decodedSlug} />;
  }

  // Pick up to 3 relevant magazine articles for smart internal linking
  const matchedArticles = allArticles.filter((art) => {
    if (art.relatedProductSlugs?.includes(product.slug)) return true;
    const cat = (product.categoryName || '').trim();
    if (cat && (art.title.includes(cat) || art.category.includes(cat))) return true;
    if (Array.isArray(product.tags)) {
      return product.tags.some((t) => t.name && art.title.includes(t.name));
    }
    return false;
  });
  const relatedArticles = (matchedArticles.length >= 2 ? matchedArticles : allArticles).slice(0, 3);

  const productVideoSchema =
    product.videoUrl && product.videoUrl.trim()
      ? {
          '@context': 'https://schema.org',
          '@type': 'VideoObject',
          name: `ویدئوی بررسی ${product.title}`,
          description: stripHtmlForSeo(product.shortDescription) || `مشاهده جزئیات و ریزش پارچه ${product.title}`,
          thumbnailUrl: /^https?:\/\//i.test(product.imageUrl) ? product.imageUrl : `${SITE_URL}${product.imageUrl}`,
          contentUrl: /^https?:\/\//i.test(product.videoUrl) ? product.videoUrl : `${SITE_URL}${product.videoUrl}`,
          uploadDate: '2026-12-01T00:00:00+03:30',
        }
      : null;

  // Product + Offer + AggregateRating JSON-LD Schema for Google Rich Snippets
  const productSchema = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.title,
    image: product.gallery?.length ? product.gallery : [product.imageUrl],
    description: stripHtmlForSeo(product.seoDescription) || stripHtmlForSeo(product.shortDescription) || product.title,
    sku: product.variants?.[0]?.sku || product.slug,
    brand: {
      '@type': 'Brand',
      name: 'حجاب‌سرای چارقد',
    },
    offers: {
      '@type': 'Offer',
      url: `${SITE_URL}/product/${product.slug}`,
      priceCurrency: 'IRR',
      ...(product.basePrice > 0 ? { price: product.basePrice * 10 } : {}),
      priceValidUntil: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
      availability:
        product.totalStock > 0 && product.basePrice > 0
          ? 'https://schema.org/InStock'
          : 'https://schema.org/OutOfStock',
      itemCondition: 'https://schema.org/NewCondition',
      hasMerchantReturnPolicy: {
        '@type': 'MerchantReturnPolicy',
        applicableCountry: 'IR',
        returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow',
        merchantReturnDays: 7,
        returnMethod: 'https://schema.org/ReturnByMail',
      },
      shippingDetails: {
        '@type': 'OfferShippingDetails',
        shippingDestination: {
          '@type': 'DefinedRegion',
          addressCountry: 'IR',
        },
        deliveryTime: {
          '@type': 'ShippingDeliveryTime',
          handlingTime: {
            '@type': 'QuantitativeValue',
            minValue: 1,
            maxValue: 2,
            unitCode: 'DAY',
          },
          transitTime: {
            '@type': 'QuantitativeValue',
            minValue: 2,
            maxValue: 5,
            unitCode: 'DAY',
          },
        },
      },
    },
    ...(product.ratingCount > 0
      ? {
          aggregateRating: {
            '@type': 'AggregateRating',
            ratingValue: product.ratingAvg,
            reviewCount: product.ratingCount,
          },
        }
      : {}),
  };

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'صفحه اصلی', item: `${SITE_URL}/` },
      {
        '@type': 'ListItem',
        position: 2,
        name: product.categoryName || 'فروشگاه',
        item: `${SITE_URL}/${product.categorySlug || 'shop'}`,
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: product.title,
        item: `${SITE_URL}/product/${product.slug}`,
      },
    ],
  };

  const faqItems: Array<{ question: string; answer: string }> = [
    {
      question: `آیا ${product.title} ضمانت اصالت پارچه و دوخت دارد؟`,
      answer: 'بله، تمامی محصولات حجاب‌سرای چارقد با ضمانت اصالت پارچه، دوخت مزونی دقیق و کنترل کیفیت قبل از ارسال ارائه می‌شوند.',
    },
    {
      question: 'شرایط تعویض سایز و مرجوعی این محصول چیست؟',
      answer: 'تا ۷ روز پس از تحویل سفارش می‌توانید در صورت عدم استفاده و حفظ برچسب محصول، درخواست تعویض سایز یا مرجوعی ثبت کنید.',
    },
  ];
  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqItems.map((f) => ({
      '@type': 'Question',
      name: f.question,
      acceptedAnswer: { '@type': 'Answer', text: f.answer },
    })),
  };

  return (
    <>
      <StorefrontEditLink kind="product" slug={product.slug} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productSchema).replace(/</g, '\\u003c') }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema).replace(/</g, '\\u003c') }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema).replace(/</g, '\\u003c') }}
      />
      {productVideoSchema && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(productVideoSchema).replace(/</g, '\\u003c') }}
        />
      )}
      <ProductDetailView key={product.id} product={product} />
      {relatedArticles.length > 0 && (
        <section className="store-container pb-10">
          <div className="rounded-3xl border border-stone-200/80 bg-white p-5 shadow-2xs sm:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-base font-black text-stone-900">
                <BookOpen className="h-4 w-4 text-[var(--brand-primary)]" />
                <span>راهنمای خرید و مقالات مرتبط</span>
              </h2>
              <Link href="/mag" className="inline-flex items-center gap-1 text-xs font-bold text-[var(--brand-primary)] hover:underline">
                <span>مشاهده همه مقالات مجله</span>
                <ChevronLeft className="h-3.5 w-3.5" />
              </Link>
            </div>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              {relatedArticles.map((art) => (
                <Link
                  key={art.slug}
                  href={`/mag/${encodeURIComponent(art.slug)}`}
                  className="group flex items-center gap-3 rounded-2xl border border-stone-100 bg-stone-50/70 p-2.5 transition hover:border-pink-200 hover:bg-pink-50/30"
                >
                  <img
                    src={art.coverImage || '/images/mag/chador-size-guide.webp'}
                    alt={art.title}
                    width={80}
                    height={64}
                    loading="lazy"
                    className="h-16 w-20 shrink-0 rounded-xl object-cover"
                  />
                  <div className="min-w-0">
                    <span className="line-clamp-2 text-xs font-bold leading-5 text-stone-800 group-hover:text-[var(--brand-primary)]">
                      {art.title}
                    </span>
                    <span className="mt-1 block text-[10px] font-medium text-stone-500">{art.readTime}</span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
