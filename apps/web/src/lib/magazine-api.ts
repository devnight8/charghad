import sanitizeHtml from 'sanitize-html';
import { articleSectionsToHtml, getArticleBySlug, MAGAZINE_ARTICLES, type MagazineArticle } from '@/data/magazine';

import { cache } from 'react';
import { readStorefront } from './storefront-read';

interface PublicMagazineArticle {
  slug: string;
  title: string;
  excerpt: string | null;
  coverImageUrl: string | null;
  categoryName: string | null;
  publishedAt: string | null;
  updatedAt: string;
  content?: string;
  seoTitle?: string | null;
  seoDescription?: string | null;
}

const ARTICLE_SANITIZE_OPTIONS: sanitizeHtml.IOptions = {
  allowedTags: [
    'p', 'br', 'hr', 'h2', 'h3', 'h4', 'strong', 'b', 'em', 'i', 'u',
    'ul', 'ol', 'li', 'blockquote', 'a', 'img', 'figure', 'figcaption',
    'table', 'thead', 'tbody', 'tr', 'th', 'td', 'code', 'pre',
  ],
  allowedAttributes: {
    a: ['href', 'title', 'target', 'rel'],
    img: ['src', 'alt', 'title', 'width', 'height', 'loading'],
    th: ['colspan', 'rowspan'],
    td: ['colspan', 'rowspan'],
  },
  allowedSchemes: ['http', 'https', 'mailto'],
  transformTags: {
    a: sanitizeHtml.simpleTransform('a', { rel: 'noopener noreferrer' }, true),
  },
};

function mapArticle(post: PublicMagazineArticle): MagazineArticle {
  const legacy = getArticleBySlug(post.slug);
  const content = post.content;
  const originalContent = legacy && content === articleSectionsToHtml(legacy.sections);
  const contentHtml = content && !originalContent ? sanitizeHtml(content, ARTICLE_SANITIZE_OPTIONS) : undefined;
  const cleanExcerpt = sanitizeHtml(post.excerpt || '', { allowedTags: [] }).replace(/\s+/g, ' ').trim();
  const minutes = contentHtml ? Math.max(1, Math.ceil(sanitizeHtml(contentHtml, { allowedTags: [] }).split(/\s+/).length / 200)) : 1;
  const date = post.publishedAt ? new Date(post.publishedAt) : null;

  return {
    slug: post.slug,
    title: post.title,
    excerpt: cleanExcerpt,
    category: post.categoryName || 'راهنمای خرید',
    readTime: legacy?.readTime || `${minutes.toLocaleString('fa-IR')} دقیقه مطالعه`,
    publishedAt: legacy?.publishedAt || (date ? date.toLocaleDateString('fa-IR', { dateStyle: 'long' }) : ''),
    publishedAtIso: date && !Number.isNaN(date.getTime()) ? date.toISOString() : null,
    updatedAt: post.updatedAt,
    views: legacy?.views || '۰',
    initialLikes: legacy?.initialLikes || 0,
    author: legacy?.author || { name: 'مجله چارقد', role: 'تحریریه' },
    coverImage: post.coverImageUrl || '/images/mag/chador-size-guide.webp',
    coverCaption: legacy?.coverCaption || '',
    tags: legacy?.tags || [],
    relatedProductSlugs: legacy?.relatedProductSlugs || [],
    sections: originalContent ? legacy.sections : [],
    faqs: legacy?.faqs || [],
    comments: legacy?.comments || [],
    contentHtml,
    seoTitle: post.seoTitle,
    seoDescription: post.seoDescription,
  };
}

export async function fetchMagazineArticles(strict = false): Promise<MagazineArticle[]> {
  const isProd = process.env.NODE_ENV === 'production';
  try {
    const result = await readStorefront<PublicMagazineArticle[]>('articles', '/site-config/articles', { revalidate: 300 });
    if (result.ok && Array.isArray(result.data)) return result.data.map(mapArticle);
    if (strict) throw new Error('Article directory unavailable');
    return isProd ? [] : MAGAZINE_ARTICLES;
  } catch (error) {
    if (strict) throw error;
    return isProd ? [] : MAGAZINE_ARTICLES;
  }
}

export const fetchMagazineArticle = cache(async function fetchMagazineArticle(slug: string): Promise<MagazineArticle | undefined> {
  const isProd = process.env.NODE_ENV === 'production';
  const fallback = isProd ? undefined : getArticleBySlug(slug);
  try {
    const result = await readStorefront<PublicMagazineArticle>('article', '/site-config/articles/' + encodeURIComponent(slug), { revalidate: 300 });
    if (!result.ok) {
      if (result.missing) return undefined;
      throw new Error('Article temporarily unavailable');
    }
    if (!result.data?.slug) throw new Error('Invalid article response');
    return mapArticle(result.data);
  } catch (error) {
    if (!fallback) throw error;
    return fallback;
  }
});
