import { cache } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { fetchLiveProductBySlug } from '@/lib/api';
import { ProductDetailView } from '@/components/shop/ProductDetailView';
import { ProductDetailLoader } from '@/components/shop/ProductDetailLoader';
import { StorefrontEditLink } from '@/components/admin/StorefrontEditLink';

const loadProduct = cache(fetchLiveProductBySlug);
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://charghadhejab.com';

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
  const product = await loadProduct(decodeURIComponent(slug));
  if (!product) {
    return { title: 'محصول یافت نشد' };
  }
  const cleanDesc =
    stripHtmlForSeo(product.seoDescription) ||
    stripHtmlForSeo(product.shortDescription) ||
    `خرید اینترنتی ${product.title} با ضمانت اصالت پارچه و دوخت مزونی از حجاب‌سرای چارقد.`;
  return {
    title: product.seoTitle || product.title,
    description: cleanDesc,
    openGraph: {
      title: product.seoTitle || product.title,
      description: cleanDesc || product.title,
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
  const product = await loadProduct(decodedSlug);

  if (!product) {
    return <ProductDetailLoader slug={decodedSlug} />;
  }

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
      availability:
        product.totalStock > 0 && product.basePrice > 0
          ? 'https://schema.org/InStock'
          : 'https://schema.org/OutOfStock',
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
      <ProductDetailView key={product.id} product={product} />
    </>
  );
}
