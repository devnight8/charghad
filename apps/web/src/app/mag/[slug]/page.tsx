import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ArticleDetailClient } from '@/components/magazine/ArticleDetailClient';
import { StorefrontEditLink } from '@/components/admin/StorefrontEditLink';
import { fetchMagazineArticle, fetchMagazineArticles } from '@/lib/magazine-api';

export const revalidate = 300;

export async function generateStaticParams() {
  return [];
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const article = await fetchMagazineArticle(slug);
  if (!article) {
    return { title: 'مقاله یافت نشد', robots: { index: false, follow: false } };
  }
  let metaTitle = (article.seoTitle || article.title).trim();
  if (!article.seoTitle && metaTitle.length > 62) {
    const stripped = metaTitle.replace(/\s*\([^)]*\)\s*$/, '').trim();
    if (stripped.length >= 25 && stripped.length <= 65) {
      metaTitle = stripped;
    }
  }
  return {
    title: metaTitle,
    description: article.seoDescription || article.excerpt,
    alternates: { canonical: `/mag/${encodeURIComponent(article.slug)}` },
    openGraph: {
      title: article.title,
      description: article.excerpt,
      type: 'article',
      images: [article.coverImage],
    },
  };
}

export default async function SingleArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const article = await fetchMagazineArticle(slug);
  if (!article) notFound();

  const relatedArticles = (await fetchMagazineArticles()).filter((a) => a.slug !== article.slug).slice(0, 3);

  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://charghadhejab.com').replace(/\/$/, '');
  const toAbs = (url: string) => (/^https?:\/\//i.test(url) ? url : `${siteUrl}${url.startsWith('/') ? '' : '/'}${url}`);
  const articleUrl = `${siteUrl}/mag/${encodeURIComponent(article.slug)}`;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': articleUrl,
    },
    url: articleUrl,
    inLanguage: 'fa-IR',
    headline: article.title,
    description: article.seoDescription || article.excerpt,
    image: [toAbs(article.coverImage || '/images/mag/chador-size-guide.webp')],
    ...(article.publishedAtIso ? { datePublished: article.publishedAtIso } : {}),
    ...(article.updatedAt ? { dateModified: article.updatedAt } : {}),
    author: {
      '@type': 'Person',
      name: article.author.name,
      ...(article.author.role ? { jobTitle: article.author.role } : {}),
    },
    publisher: {
      '@type': 'Organization',
      name: 'حجاب‌سرای چارقد',
      url: `${siteUrl}/`,
      logo: {
        '@type': 'ImageObject',
        url: `${siteUrl}/images/logo.png`,
      },
    },
  };

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'خانه', item: `${siteUrl}/` },
      { '@type': 'ListItem', position: 2, name: 'مجله مد و حجاب', item: `${siteUrl}/mag` },
      { '@type': 'ListItem', position: 3, name: article.title, item: articleUrl },
    ],
  };

  return (
    <>
      <StorefrontEditLink kind="article" slug={article.slug} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema).replace(/</g, '\\u003c') }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />
      <ArticleDetailClient article={article} relatedArticles={relatedArticles} />
    </>
  );
}
