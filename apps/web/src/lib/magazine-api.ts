import sanitizeHtml from 'sanitize-html';
import { articleSectionsToHtml, getArticleBySlug, MAGAZINE_ARTICLES, type MagazineArticle } from '@/data/magazine';

const API_BASE = process.env.SERVER_API_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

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

export async function fetchMagazineArticles(): Promise<MagazineArticle[]> {
  try {
    const response = await fetch(`${API_BASE}/site-config/articles`, { cache: 'no-store' });
    if (!response.ok) return MAGAZINE_ARTICLES;
    const posts: PublicMagazineArticle[] = await response.json();
    return posts.map(mapArticle);
  } catch {
    return MAGAZINE_ARTICLES;
  }
}

export async function fetchMagazineArticle(slug: string): Promise<MagazineArticle | undefined> {
  const fallback = getArticleBySlug(slug);
  try {
    const response = await fetch(`${API_BASE}/site-config/articles/${encodeURIComponent(slug)}`, { cache: 'no-store' });
    if (response.status === 404) return undefined;
    if (!response.ok) return fallback;
    return mapArticle(await response.json());
  } catch {
    return fallback;
  }
}
