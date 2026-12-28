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
    return { title: 'مقاله یافت نشد | مجله چارقد' };
  }
  return {
    title: article.seoTitle || `${article.title} | مجله حجاب‌سرای چارقد`,
    description: article.seoDescription || article.excerpt,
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

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: article.title,
    description: article.excerpt,
    image: article.coverImage,
    author: {
      '@type': 'Person',
      name: article.author.name,
    },
    publisher: {
      '@type': 'Organization',
      name: 'حجاب‌سرای چارقد',
    },
  };

  return (
    <>
      <StorefrontEditLink kind="article" slug={article.slug} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />
      <ArticleDetailClient article={article} relatedArticles={relatedArticles} />
    </>
  );
}
