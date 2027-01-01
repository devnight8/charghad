import { cache } from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { BookOpen, ChevronLeft, GitBranch } from 'lucide-react';
import { cookies } from 'next/headers';
import { notFound } from 'next/navigation';
import { fetchLiveProductResult } from '@/lib/api';
import { productOfferSummary } from '@/lib/product-pricing';
import { fetchMagazineArticles } from '@/lib/magazine-api';
import { fetchSiteSeo } from '@/lib/site-seo';
import { fetchCanonicalDirectory } from '@/lib/product-directory';
import { getSiblingProducts, resolveCanonicalSettings, resolveProductCanonical } from '@/lib/product-canonicals';
import { buildSeoDescription, buildSeoTitle, formatTitleWithGlobalTemplate, resolveSeoTemplates } from '@/lib/seo-templates';
import { ProductDetailView } from '@/components/shop/ProductDetailView';
import { ProductDetailLoader } from '@/components/shop/ProductDetailLoader';
import { StorefrontEditLink } from '@/components/admin/StorefrontEditLink';

const loadProduct = cache(fetchLiveProductResult);
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://charghadhejab.com';
const ADMIN_BYPASS_COOKIE = 'charghad_admin_bypass';

// Dynamic rendering allows conditional cookies() check for admin draft preview while
// readStorefront() still caches published product API responses for 60 seconds.
export const dynamic = 'force-dynamic';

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

function safeDecodeSlug(raw: string): string {
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const decodedSlug = safeDecodeSlug(slug);
  const [productResult, seo, directory] = await Promise.all([
    loadProduct(decodedSlug),
    fetchSiteSeo(),
    fetchCanonicalDirectory(),
  ]);
  if (productResult.status === 'unavailable') throw new Error('Product temporarily unavailable');
  if (productResult.status === 'missing') {
    return { title: 'محصول یافت نشد', robots: { index: false, follow: false } };
  }
  const product = productResult.product;
  const canonicalSettings = resolveCanonicalSettings(seo.canonical);
  const resolvedCanonical = resolveProductCanonical(product.slug, directory, canonicalSettings, SITE_URL);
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
    alternates: { canonical: resolvedCanonical.canonicalUrl },
    openGraph: {
      title: ogTitle,
      description: cleanDesc || product.title,
      url: resolvedCanonical.canonicalUrl,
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
  const decodedSlug = safeDecodeSlug(slug);
  const [productResult, seo] = await Promise.all([
    loadProduct(decodedSlug),
    fetchSiteSeo(),
  ]);

  if (productResult.status !== 'found') {
    if (productResult.status === 'missing') {
      const hasAdminCookie = Boolean((await cookies()).get(ADMIN_BYPASS_COOKIE)?.value);
      if (!hasAdminCookie) {
        notFound();
      }
    }
    return <ProductDetailLoader slug={decodedSlug} ssrUnavailable={productResult.status === 'unavailable'} />;
  }
  const product = productResult.product;

  const [allArticles, directory] = await Promise.all([
    Promise.race([
      fetchMagazineArticles().catch(() => []),
      new Promise<Awaited<ReturnType<typeof fetchMagazineArticles>>>((resolve) => setTimeout(() => resolve([]), 1500)),
    ]),
    fetchCanonicalDirectory(),
  ]);

  const canonicalSettings = resolveCanonicalSettings(seo.canonical);
  const siblingGroup = getSiblingProducts(product.slug, directory, canonicalSettings);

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

  const videoUploadDate = product.updatedAt || product.createdAt || null;
  const productVideoSchema =
    product.videoUrl && product.videoUrl.trim() && videoUploadDate
      ? {
          '@context': 'https://schema.org',
          '@type': 'VideoObject',
          name: `ویدئوی بررسی ${product.title}`,
          description: stripHtmlForSeo(product.shortDescription) || `مشاهده جزئیات و ریزش پارچه ${product.title}`,
          thumbnailUrl: /^https?:\/\//i.test(product.imageUrl)
            ? product.imageUrl
            : `${SITE_URL}${product.imageUrl.startsWith('/') ? '' : '/'}${product.imageUrl}`,
          contentUrl: /^https?:\/\//i.test(product.videoUrl)
            ? product.videoUrl
            : `${SITE_URL}${product.videoUrl.startsWith('/') ? '' : '/'}${product.videoUrl}`,
          uploadDate: videoUploadDate,
        }
      : null;

  // Product + Offer/AggregateOffer + AggregateRating JSON-LD Schema for Google Rich Snippets
  const offerSummary = productOfferSummary(product);
  const priceValidUntil = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const availability = offerSummary.inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock';
  const sharedOfferFields = {
    url: `${SITE_URL}/product/${product.slug}`,
    priceCurrency: 'IRR',
    availability,
    hasMerchantReturnPolicy: {
      '@type': 'MerchantReturnPolicy',
      applicableCountry: 'IR',
      returnPolicyCategory: 'https://schema.org/MerchantReturnNotPermitted',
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
  };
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
    offers: offerSummary.isAggregate
      ? {
          '@type': 'AggregateOffer',
          ...sharedOfferFields,
          lowPrice: offerSummary.lowPrice * 10,
          highPrice: offerSummary.highPrice * 10,
          offerCount: offerSummary.offerCount,
        }
      : {
          '@type': 'Offer',
          ...sharedOfferFields,
          ...(offerSummary.lowPrice > 0 ? { price: offerSummary.lowPrice * 10 } : {}),
          priceValidUntil,
          itemCondition: 'https://schema.org/NewCondition',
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
      {productVideoSchema && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(productVideoSchema).replace(/</g, '\\u003c') }}
        />
      )}
      <ProductDetailView key={product.id} product={product} />
      {siblingGroup && siblingGroup.siblings.length >= 2 && (
        <section className="store-container pb-5">
          <div className="rounded-3xl border border-stone-200/80 bg-white p-4 shadow-2xs sm:p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-sm font-black text-stone-900">
                <GitBranch className="h-4 w-4 text-[var(--brand-primary)]" />
                <span>سایر رنگ‌ها و قدهای مدل «{siblingGroup.baseTitle}»</span>
              </h2>
              <span className="text-[11px] font-bold text-stone-500">
                {siblingGroup.siblings.length.toLocaleString('fa-IR')} مدل هم‌خانواده
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {siblingGroup.siblings.map((sib) => (
                <Link
                  key={sib.slug}
                  href={`/product/${encodeURIComponent(sib.slug)}`}
                  aria-current={sib.isCurrent ? 'page' : undefined}
                  className={`inline-flex items-center gap-2 rounded-2xl border px-3 py-1.5 text-xs transition ${
                    sib.isCurrent
                      ? 'border-[var(--brand-primary)] bg-pink-50/70 font-black text-[var(--brand-primary)] ring-1 ring-pink-200'
                      : 'border-stone-200 bg-stone-50/60 font-bold text-stone-700 hover:border-[var(--brand-primary)] hover:bg-white'
                  } ${!sib.inStock ? 'opacity-60' : ''}`}
                >
                  {sib.imageUrl ? (
                    <img
                      src={sib.imageUrl}
                      alt={sib.title}
                      width={24}
                      height={30}
                      loading="lazy"
                      className="h-7 w-6 rounded-md object-cover"
                    />
                  ) : null}
                  <span>{sib.label}</span>
                  {sib.isMaster && (
                    <span className="rounded-full bg-emerald-100 px-1.5 py-0.5 text-[9px] font-black text-emerald-800">
                      اصلی
                    </span>
                  )}
                  {!sib.inStock && (
                    <span className="text-[10px] font-normal text-stone-400">ناموجود</span>
                  )}
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}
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
