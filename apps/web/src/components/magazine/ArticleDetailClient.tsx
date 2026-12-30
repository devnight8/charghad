'use client';

import React, { useEffect, useMemo, useState } from 'react';
import sanitizeHtml from 'sanitize-html';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Calendar,
  CheckCircle2,
  ChevronDown,
  Clock,
  Eye,
  Heart,
  List,
  MessageSquare,
  Ruler,
  Send,
  Share2,
  ShoppingBag,
  Sparkles,
  Tag,
  ThumbsDown,
  ThumbsUp,
  User,
} from 'lucide-react';
import { toast } from 'sonner';
import { ArticleComment, MagazineArticle } from '@/data/magazine';
import { FALLBACK_PRODUCTS, formatToman, StoreProduct } from '@/lib/catalog';
import { fetchLiveProducts } from '@/lib/api';
import { useCart } from '@/context/CartContext';
import { useSiteConfig } from '@/context/SiteConfigContext';
import { LUXURY_EASE } from '@/components/motion/MotionPrimitives';

interface ArticleTocItem {
  id: string;
  heading: string;
  level: 2 | 3;
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&nbsp;/gi, ' ')
    .replace(/&zwnj;/gi, '\u200c')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&laquo;/gi, '«')
    .replace(/&raquo;/gi, '»')
    .replace(/&ndash;/gi, '–')
    .replace(/&mdash;/gi, '—')
    .replace(/&#(\d+);/g, (_, num: string) => {
      const code = Number.parseInt(num, 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : '';
    })
    .replace(/&#x([0-9a-f]+);/gi, (_, hex: string) => {
      const code = Number.parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : '';
    });
}

function sanitizeAndExtractArticleToc(rawHtml: string): { html: string; toc: ArticleTocItem[] } {
  if (!rawHtml.trim()) return { html: '', toc: [] };

  const cleanHtml = sanitizeHtml(rawHtml, {
    allowedTags: [
      'p', 'br', 'hr', 'h2', 'h3', 'h4', 'strong', 'b', 'em', 'i', 'u',
      'ul', 'ol', 'li', 'blockquote', 'a', 'img', 'figure', 'figcaption',
      'table', 'thead', 'tbody', 'tr', 'th', 'td', 'code', 'pre',
    ],
    allowedAttributes: {
      a: ['href', 'title', 'target', 'rel'],
      img: ['src', 'alt', 'title', 'width', 'height', 'loading'],
      h2: ['id'],
      h3: ['id'],
      h4: ['id'],
      th: ['colspan', 'rowspan'],
      td: ['colspan', 'rowspan'],
    },
    allowedSchemes: ['http', 'https', 'mailto'],
    transformTags: {
      a: sanitizeHtml.simpleTransform('a', { rel: 'noopener noreferrer' }, true),
    },
  });

  const usedIds = new Set<string>();
  const collectHeadings = (tagPattern: RegExp) => {
    const items: ArticleTocItem[] = [];
    let counter = 0;
    const processed = cleanHtml.replace(
      tagPattern,
      (fullMatch, tagName: string, rawAttrs: string, innerHtml: string) => {
        const plainText = decodeHtmlEntities(innerHtml.replace(/<[^>]+>/g, ' '))
          .replace(/\s+/g, ' ')
          .trim();
        if (!plainText) return fullMatch;

        counter += 1;
        const existingIdMatch = /\bid\s*=\s*["']([^"']+)["']/i.exec(rawAttrs || '');
        let headingId = existingIdMatch?.[1]?.trim() || `article-section-${counter}`;
        if (usedIds.has(headingId)) {
          headingId = `article-section-${counter}`;
          while (usedIds.has(headingId)) {
            counter += 1;
            headingId = `article-section-${counter}`;
          }
        }
        usedIds.add(headingId);

        const level: 2 | 3 = tagName.toLowerCase() === 'h2' ? 2 : 3;
        items.push({ id: headingId, heading: plainText, level });

        const attrsWithoutId = (rawAttrs || '').replace(/\s*\bid\s*=\s*["'][^"']*["']/gi, '');
        return `<${tagName}${attrsWithoutId} id="${headingId}">${innerHtml}</${tagName}>`;
      },
    );
    return { processed, items };
  };

  // Primary scan: H2 and H3 headings (standard SEO hierarchy)
  const primary = collectHeadings(/<(h[23])(\b[^>]*)>([\s\S]*?)<\/\1>/gi);
  if (primary.items.length > 0) {
    return { html: primary.processed, toc: primary.items };
  }

  // Fallback: if an article was authored with H4 headings only, still populate TOC cleanly
  usedIds.clear();
  const fallback = collectHeadings(/<(h4)(\b[^>]*)>([\s\S]*?)<\/\1>/gi);
  return { html: fallback.processed, toc: fallback.items };
}

export function ArticleDetailClient({
  article,
  relatedArticles,
}: {
  article: MagazineArticle;
  relatedArticles: MagazineArticle[];
}) {
  const [readProgress, setReadProgress] = useState(0);
  const [tocOpen, setTocOpen] = useState(true);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [liked, setLiked] = useState(false);
  const [bookmarked, setBookmarked] = useState(false);
  const [helpfulVote, setHelpfulVote] = useState<'yes' | 'no' | null>(null);

  // Interactive Persian Comments
  const [comments, setComments] = useState<ArticleComment[]>(article.comments || []);
  const [commentAuthor, setCommentAuthor] = useState('');
  const [commentBody, setCommentBody] = useState('');

  // Parse rich HTML headings (H2/H3/fallback H4) and merge with legacy structured sections for TOC
  const { processedHtml, tocItems } = useMemo(() => {
    const parsed = sanitizeAndExtractArticleToc(article.contentHtml || '');
    const merged: ArticleTocItem[] = [...parsed.toc];
    const seen = new Set(merged.map((item) => item.id));
    for (const sec of article.sections || []) {
      const heading = (sec.heading || '').trim();
      if (!heading || seen.has(sec.id)) continue;
      seen.add(sec.id);
      merged.push({ id: sec.id, heading, level: 2 });
    }
    return { processedHtml: parsed.html, tocItems: merged };
  }, [article.contentHtml, article.sections]);

  const scrollToHeading = (e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    const target = document.getElementById(id);
    if (!target) return;
    e.preventDefault();
    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (typeof window !== 'undefined' && window.history?.replaceState) {
      window.history.replaceState(null, '', `#${id}`);
    }
  };

  useEffect(() => {
    const onScroll = () => {
      const scrollTop = window.scrollY;
      const docHeight =
        document.documentElement.scrollHeight - document.documentElement.clientHeight;
      if (docHeight <= 0) return;
      setReadProgress(Math.min(100, Math.round((scrollTop / docHeight) * 100)));
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const { addItem } = useCart();
  const { ux } = useSiteConfig();
  const [liveProducts, setLiveProducts] = useState<StoreProduct[]>([]);

  useEffect(() => {
    let active = true;
    fetchLiveProducts({ limit: 16 }, FALLBACK_PRODUCTS).then((items) => {
      if (!active) return;
      const inStock = items.filter((p) => p.totalStock > 0 && p.variants.some((v) => v.stock > 0));
      const matched = inStock.filter(
        (p) =>
          article.relatedProductSlugs.includes(p.slug) ||
          (article.category && p.categoryName.includes(article.category)) ||
          article.title.includes(p.categoryName),
      );
      setLiveProducts((matched.length >= 2 ? matched : inStock).slice(0, ux.articleProductsCount));
    });
    return () => { active = false; };
  }, [article.slug, article.category, article.title, article.relatedProductSlugs, ux.articleProductsCount]);

  const relatedProducts = liveProducts.length > 0
    ? liveProducts
    : FALLBACK_PRODUCTS.filter((p) => article.relatedProductSlugs.includes(p.slug));
  const inlineProduct = relatedProducts[0];

  const handleQuickBuy = (p: StoreProduct) => {
    const v = p.variants.find((item) => item.stock > 0 && item.price > 0);
    if (!v) return;
    const variantLabel = v.attributes.map((a) => `${a.attributeName}: ${a.label}`).join(' | ');
    addItem({
      productId: p.id,
      slug: p.slug,
      title: p.title,
      imageUrl: p.imageUrl,
      variantId: v.id,
      variantLabel,
      unitPrice: v.price,
      quantity: 1,
      maxStock: v.stock,
    });
  };

  const handleShare = () => {
    if (typeof window !== 'undefined') {
      navigator.clipboard.writeText(window.location.href);
      toast.success('لینک مقاله کپی شد؛ می‌توانید آن را به اشتراک بگذارید.');
    }
  };

  const handleAddComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentAuthor.trim() || !commentBody.trim()) {
      toast.error('لطفاً نام و متن دیدگاه خود را وارد کنید.');
      return;
    }
    const newItem: ArticleComment = {
      id: `c-${Date.now()}`,
      author: commentAuthor.trim(),
      date: new Date().toLocaleDateString('fa-IR', { day: 'numeric', month: 'long', year: 'numeric' }),
      body: commentBody.trim(),
    };
    setComments((prev) => [newItem, ...prev]);
    setCommentAuthor('');
    setCommentBody('');
    toast.success('دیدگاه شما با موفقیت ثبت شد.');
  };

  return (
    <div className="min-h-screen bg-[#F9F8F6] pb-20">
      {/* Sticky Top Reading Progress Bar */}
      <div className="fixed inset-x-0 top-0 z-50 h-1 bg-transparent">
        <div
          style={{ width: `${readProgress}%` }}
          className="h-full bg-gradient-to-l from-[var(--brand-primary)] to-amber-500 transition-[width] duration-150"
        />
      </div>

      {/* Centered Iranian Editorial Header */}
      <header className="border-b border-stone-200/80 bg-white pt-8 pb-10">
        <div className="store-container max-w-4xl">
          <nav className="mb-4 flex flex-wrap items-center gap-2 text-xs text-stone-400">
            <Link href="/" className="hover:text-[var(--brand-primary)]">
              صفحه اصلی
            </Link>
            <span>/</span>
            <Link href="/mag" className="hover:text-[var(--brand-primary)]">
              مجله چارقد
            </Link>
            <span>/</span>
            <span className="font-bold text-[var(--brand-primary)]">{article.category}</span>
          </nav>

          <h1 className="text-2xl font-black leading-snug text-[#1C1917] sm:text-3xl lg:text-[34px]">
            {article.title}
          </h1>
          {article.excerpt && (
            <div className="mt-4 rounded-2xl border border-pink-100 bg-pink-50/40 p-4 text-sm leading-8 text-stone-700">
              <div className="mb-1 flex items-center gap-1.5 text-xs font-black text-[var(--brand-primary)]">
                <Sparkles className="h-3.5 w-3.5" />
                <span>خلاصه سریع این راهنما</span>
              </div>
              <p>{article.excerpt}</p>
            </div>
          )}

          {/* Meta & Quick Interaction Bar */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-stone-100 pt-5">
            <div className="flex flex-wrap items-center gap-4 text-xs text-stone-500">
              <div className="flex items-center gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-pink-50 text-[var(--brand-primary)]">
                  <User className="h-4 w-4" />
                </div>
                <div>
                  <div className="font-extrabold text-stone-900">{article.author.name}</div>
                  <div className="text-[11px] text-stone-400">{article.author.role}</div>
                </div>
              </div>
              <span className="hidden text-stone-200 sm:inline">|</span>
              <span className="flex items-center gap-1 font-semibold">
                <Calendar className="h-3.5 w-3.5 text-stone-400" />
                <time dateTime={article.publishedAtIso || undefined}>{article.publishedAt}</time>
              </span>
              <span className="flex items-center gap-1 font-semibold">
                <Clock className="h-3.5 w-3.5 text-stone-400" />
                {article.readTime}
              </span>
              <span className="flex items-center gap-1 font-semibold">
                <Eye className="h-3.5 w-3.5 text-stone-400" />
                {article.views} بازدید
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setLiked((v) => !v);
                  if (!liked) toast.success('به این مقاله امتیاز مثبت دادید.');
                }}
                className={`flex cursor-pointer items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-bold transition ${
                  liked
                    ? 'border-pink-200 bg-pink-50 text-[var(--brand-primary)]'
                    : 'border-stone-200 bg-white text-stone-600 hover:border-pink-200'
                }`}
              >
                <Heart className={`h-3.5 w-3.5 ${liked ? 'fill-current' : ''}`} />
                {(article.initialLikes + (liked ? 1 : 0)).toLocaleString('fa-IR')}
              </button>
              <button
                type="button"
                onClick={() => {
                  setBookmarked((v) => !v);
                  toast.info(bookmarked ? 'از نشان‌شده‌ها حذف شد' : 'مقاله برای مطالعه بعدی ذخیره شد');
                }}
                aria-label="ذخیره مقاله"
                className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border transition ${
                  bookmarked
                    ? 'border-amber-300 bg-amber-50 text-amber-600'
                    : 'border-stone-200 bg-white text-stone-600 hover:border-stone-300'
                }`}
              >
                <Bookmark className={`h-3.5 w-3.5 ${bookmarked ? 'fill-current' : ''}`} />
              </button>
              <button
                type="button"
                onClick={handleShare}
                aria-label="اشتراک‌گذاری"
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-stone-200 bg-white text-stone-600 transition hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)]"
              >
                <Share2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main 2-Column Editorial Layout */}
      <div className="store-container mt-8 max-w-6xl">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Article Body (8 cols) */}
          <article className="space-y-7 lg:col-span-8">
            {/* Full-Bleed 16:9 Editorial Hero Image */}
            <motion.figure
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, ease: LUXURY_EASE }}
              className="overflow-hidden rounded-3xl border border-stone-200/80 bg-white shadow-sm"
            >
              <div className="aspect-[16/9] w-full overflow-hidden bg-stone-100">
                <img
                  src={article.coverImage}
                  alt={article.title}
                  loading="eager"
                  fetchPriority="high"
                  className="h-full w-full object-cover"
                />
              </div>
              <figcaption className="border-t border-stone-100 bg-stone-50/70 px-5 py-3 text-center text-[11px] font-medium text-stone-500">
                {article.coverCaption}
              </figcaption>
            </motion.figure>

            {/* Collapsible "آنچه در این مقاله می‌خوانید" Box (auto-generated from HTML headings + sections) */}
            {tocItems.length > 0 && (
              <nav
                aria-label="فهرست مطالب مقاله"
                className="overflow-hidden rounded-2xl border border-pink-100 bg-white shadow-2xs"
              >
                <button
                  type="button"
                  onClick={() => setTocOpen((v) => !v)}
                  aria-expanded={tocOpen}
                  className="flex w-full cursor-pointer items-center justify-between bg-pink-50/50 px-5 py-3.5 text-xs font-black text-[#1C1917]"
                >
                  <span className="flex items-center gap-2">
                    <List className="h-4 w-4 text-[var(--brand-primary)]" />
                    آنچه در این مقاله می‌خوانید
                    <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-stone-500 ring-1 ring-pink-100">
                      {tocItems.length.toLocaleString('fa-IR')} بخش
                    </span>
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 text-[var(--brand-primary)] transition-transform ${tocOpen ? 'rotate-180' : ''}`}
                  />
                </button>
                {tocOpen && (
                  <ol className="space-y-1.5 px-5 py-4">
                    {(() => {
                      let h2Num = 0;
                      return tocItems.map((sec) => {
                        if (sec.level === 2) h2Num += 1;
                        return (
                          <li key={sec.id} className={sec.level === 3 ? 'pr-5' : ''}>
                            <a
                              href={`#${sec.id}`}
                              onClick={(e) => scrollToHeading(e, sec.id)}
                              className={`flex items-center gap-2 rounded-lg py-1 transition hover:text-[var(--brand-primary)] ${
                                sec.level === 3
                                  ? 'text-[11.5px] font-semibold text-stone-500'
                                  : 'text-xs font-bold text-stone-700'
                              }`}
                            >
                              {sec.level === 2 ? (
                                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-pink-50 text-[10px] font-black text-[var(--brand-primary)]">
                                  {h2Num.toLocaleString('fa-IR')}
                                </span>
                              ) : (
                                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-pink-300" />
                              )}
                              <span className="leading-6">{sec.heading}</span>
                            </a>
                          </li>
                        );
                      });
                    })()}
                  </ol>
                )}
              </nav>
            )}

            {/* Structured Content Sections + In-Article Shop Banner */}
            <div className="space-y-8 rounded-3xl border border-stone-200/80 bg-white p-6 shadow-2xs sm:p-9">
              {processedHtml && (
                <div
                  className={[
                    'article-prose text-[15.5px] leading-[2.05] text-stone-700',
                    '[&_p]:mb-5 [&_p:last-child]:mb-0',
                    '[&_h2]:mt-10 [&_h2]:mb-4 [&_h2]:scroll-mt-28 [&_h2]:flex [&_h2]:items-center [&_h2]:gap-2.5 [&_h2]:border-r-4 [&_h2]:border-[var(--brand-primary)] [&_h2]:pr-3.5 [&_h2]:text-xl [&_h2]:font-black [&_h2]:leading-snug [&_h2]:text-[#1C1917] sm:[&_h2]:text-2xl',
                    '[&_h3]:mt-7 [&_h3]:mb-3 [&_h3]:scroll-mt-28 [&_h3]:text-lg [&_h3]:font-black [&_h3]:text-stone-900',
                    '[&_h4]:mt-5 [&_h4]:mb-2 [&_h4]:scroll-mt-28 [&_h4]:text-base [&_h4]:font-bold [&_h4]:text-stone-800',
                    '[&_strong]:font-black [&_strong]:text-stone-900',
                    '[&_a]:font-bold [&_a]:text-[var(--brand-primary)] [&_a]:underline [&_a]:decoration-pink-200 [&_a]:underline-offset-4 hover:[&_a]:decoration-[var(--brand-primary)]',
                    '[&_ul]:my-5 [&_ul]:space-y-2.5 [&_ul]:pr-6 [&_ul]:list-disc [&_ul]:marker:text-[var(--brand-primary)]',
                    '[&_ol]:my-5 [&_ol]:space-y-2.5 [&_ol]:pr-6 [&_ol]:list-decimal [&_ol]:marker:font-bold [&_ol]:marker:text-[var(--brand-primary)]',
                    '[&_li]:leading-8',
                    '[&_blockquote]:my-7 [&_blockquote]:rounded-2xl [&_blockquote]:border-r-4 [&_blockquote]:border-amber-400 [&_blockquote]:bg-amber-50/70 [&_blockquote]:px-5 [&_blockquote]:py-4 [&_blockquote]:text-[15px] [&_blockquote]:font-medium [&_blockquote]:leading-8 [&_blockquote]:text-stone-800',
                    '[&_img]:my-7 [&_img]:mx-auto [&_img]:max-w-full [&_img]:rounded-2xl [&_img]:border [&_img]:border-stone-200/80 [&_img]:shadow-md',
                    '[&_figure]:my-7 [&_figcaption]:mt-2 [&_figcaption]:text-center [&_figcaption]:text-xs [&_figcaption]:text-stone-500',
                    '[&_table]:my-7 [&_table]:w-full [&_table]:overflow-hidden [&_table]:rounded-2xl [&_table]:border [&_table]:border-stone-200 [&_table]:text-sm',
                    '[&_th]:bg-stone-100 [&_th]:px-4 [&_th]:py-3 [&_th]:text-right [&_th]:font-black [&_th]:text-stone-900',
                    '[&_td]:border-t [&_td]:border-stone-200 [&_td]:px-4 [&_td]:py-2.5 [&_td]:text-stone-700',
                    '[&_hr]:my-8 [&_hr]:border-stone-200',
                  ].join(' ')}
                  dangerouslySetInnerHTML={{ __html: processedHtml }}
                />
              )}

              {/* Live Shoppable Products Strip Inside Article */}
              {ux.showArticleProducts && relatedProducts.length > 0 && (
                <div className="rounded-2xl border border-pink-100 bg-gradient-to-l from-stone-50 to-pink-50/40 p-4 sm:p-5">
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <ShoppingBag className="h-4 w-4 text-brand" />
                      <h3 className="text-xs font-black text-[#1C1917] sm:text-sm">
                        {ux.articleProductsTitle}
                      </h3>
                    </div>
                    <Link href="/shop" className="text-[11px] font-bold text-brand hover:underline">
                      همه محصولات
                    </Link>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    {relatedProducts.slice(0, ux.articleProductsCount).map((p) => {
                      const v = p.variants.find((item) => item.stock > 0 && item.price > 0);
                      const displayPrice = v?.price ?? p.basePrice;
                      const canBuy = Boolean(v && displayPrice > 0);
                      return (
                        <div key={p.id} className="flex flex-col justify-between rounded-xl border border-stone-200/80 bg-white p-3 shadow-2xs">
                          <Link href={`/product/${p.slug}`} className="flex items-center gap-2.5">
                            <img src={p.imageUrl} alt={p.title} className="h-14 w-14 shrink-0 rounded-lg object-cover object-top" />
                            <div className="min-w-0 flex-1">
                              <div className="line-clamp-2 text-xs font-bold text-[#1C1917] hover:text-brand">{p.title}</div>
                              <div className="mt-1 text-xs font-black text-brand">
                                {displayPrice > 0 ? `${formatToman(displayPrice)} تومان` : 'استعلام قیمت'}
                              </div>
                            </div>
                          </Link>
                          <div className="mt-2.5 flex items-center gap-1.5">
                            {canBuy && (
                              <button
                                type="button"
                                onClick={() => handleQuickBuy(p)}
                                className="flex-1 cursor-pointer rounded-lg bg-[#1C1917] py-1.5 text-[11px] font-bold text-white transition hover:bg-brand"
                              >
                                افزودن به سبد
                              </button>
                            )}
                            <Link
                              href={`/product/${p.slug}`}
                              className={`rounded-lg border border-stone-200 px-2.5 py-1.5 text-center text-[11px] font-bold text-stone-600 hover:border-brand hover:text-brand ${canBuy ? '' : 'flex-1'}`}
                            >
                              مشاهده
                            </Link>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
              {article.sections.map((section, secIndex) => (
                <React.Fragment key={section.id}>
                  <section id={section.id} className="scroll-mt-28 space-y-4">
                    <h2 className="flex items-center gap-2.5 text-xl font-black text-[#1C1917]">
                      <span className="h-6 w-1.5 rounded-full bg-[var(--brand-primary)]" />
                      {section.heading}
                    </h2>

                    {section.paragraphs.map((p, idx) => (
                      <p key={idx} className="text-[15px] leading-9 text-stone-700">
                        {p}
                      </p>
                    ))}

                    {section.bullets && (
                      <ul className="space-y-2.5 rounded-2xl bg-stone-50 p-5">
                        {section.bullets.map((b, idx) => (
                          <li
                            key={idx}
                            className="flex items-start gap-2.5 text-xs leading-7 font-semibold text-stone-800 sm:text-sm"
                          >
                            <CheckCircle2 className="mt-1.5 h-4 w-4 shrink-0 text-[var(--brand-primary)]" />
                            <span>{b}</span>
                          </li>
                        ))}
                      </ul>
                    )}

                    {section.tip && (
                      <div className="rounded-2xl border border-amber-200/90 bg-gradient-to-l from-amber-50 to-orange-50/40 p-5">
                        <div className="mb-1.5 flex items-center gap-2 text-xs font-black text-amber-900">
                          <Sparkles className="h-4 w-4 text-amber-600" />
                          {section.tip.title}
                        </div>
                        <p className="text-xs leading-7 text-amber-950/90 sm:text-[13px]">
                          {section.tip.body}
                        </p>
                      </div>
                    )}
                  </section>

                  {/* Embedded In-Article Product Recommendation Card after Section 1 */}
                  {secIndex === 0 && inlineProduct && (
                    <div className="flex flex-col items-center justify-between gap-4 rounded-2xl border border-stone-200 bg-gradient-to-l from-[#FAFAF9] to-pink-50/40 p-4 sm:flex-row sm:p-5">
                      <div className="flex items-center gap-4">
                        <img
                          src={inlineProduct.imageUrl}
                          alt={inlineProduct.title}
                          className="h-24 w-18 shrink-0 rounded-xl object-cover shadow-sm"
                        />
                        <div>
                          <span className="inline-block rounded-full bg-pink-100 px-2.5 py-0.5 text-[10px] font-black text-[var(--brand-primary)]">
                            پیشنهاد خرید مرتبط با این بخش
                          </span>
                          <div className="mt-1 text-sm font-black text-stone-900">
                            {inlineProduct.title}
                          </div>
                          <div className="mt-1 text-sm font-black text-[var(--brand-primary)]">
                            {formatToman(inlineProduct.basePrice)}{' '}
                            <span className="text-[11px] font-normal">تومان</span>
                          </div>
                        </div>
                      </div>
                      <Link
                        href={`/product/${inlineProduct.slug}`}
                        className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#1C1917] px-5 py-2.5 text-xs font-bold text-white transition hover:bg-[var(--brand-primary)]"
                      >
                        <ShoppingBag className="h-4 w-4" />
                        مشاهده و خرید
                      </Link>
                    </div>
                  )}
                </React.Fragment>
              ))}

              {/* FAQ Accordion */}
              {article.faqs.length > 0 && (
                <div className="border-t border-stone-100 pt-8">
                  <h2 className="mb-4 text-lg font-black text-[#1C1917]">سوالات متداول این مقاله</h2>
                  <div className="space-y-2.5">
                    {article.faqs.map((faq, idx) => {
                      const isOpen = openFaq === idx;
                      return (
                        <div key={idx} className="overflow-hidden rounded-2xl border border-stone-200/80 bg-stone-50/50">
                          <button
                            type="button"
                            onClick={() => setOpenFaq(isOpen ? null : idx)}
                            className="flex w-full cursor-pointer items-center justify-between px-5 py-4 text-right text-xs font-extrabold text-stone-900 sm:text-sm"
                          >
                            <span>{faq.question}</span>
                            <ChevronDown
                              className={`h-4 w-4 shrink-0 text-[var(--brand-primary)] transition-transform ${
                                isOpen ? 'rotate-180' : ''
                              }`}
                            />
                          </button>
                          {isOpen && (
                            <div className="border-t border-stone-200/60 bg-white px-5 py-4 text-xs leading-7 text-stone-600">
                              {faq.answer}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Helpful Feedback Box (Iranian Mag UX) */}
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-stone-200/80 bg-stone-50 p-5">
                <div>
                  <div className="text-sm font-black text-stone-900">آیا این مقاله برایتان مفید بود؟</div>
                  <div className="mt-0.5 text-xs text-stone-500">
                    بازخورد شما به ما کمک می‌کند مقالات دقیق‌تری بنویسیم
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setHelpfulVote('yes');
                      toast.success('ممنون از ثبت نظر شما!');
                    }}
                    className={`flex cursor-pointer items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
                      helpfulVote === 'yes'
                        ? 'bg-emerald-600 text-white'
                        : 'border border-stone-200 bg-white text-stone-700 hover:border-emerald-500 hover:text-emerald-700'
                    }`}
                  >
                    <ThumbsUp className="h-3.5 w-3.5" /> بله، مفید بود
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setHelpfulVote('no');
                      toast.info('بازخورد شما ثبت شد؛ سعی می‌کنیم این راهنما را کامل‌تر کنیم.');
                    }}
                    className={`flex cursor-pointer items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
                      helpfulVote === 'no'
                        ? 'bg-rose-600 text-white'
                        : 'border border-stone-200 bg-white text-stone-700 hover:border-rose-400 hover:text-rose-600'
                    }`}
                  >
                    <ThumbsDown className="h-3.5 w-3.5" /> نه چندان
                  </button>
                </div>
              </div>

              {/* E-E-A-T Author Bio & Editorial Standards Card */}
              <div className="flex flex-wrap items-start gap-3.5 rounded-2xl border border-stone-200/80 bg-white p-5">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-pink-50 text-[var(--brand-primary)]">
                  <User className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-black text-stone-900">{article.author.name}</span>
                    <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-[10px] font-bold text-stone-600">
                      {article.author.role}
                    </span>
                  </div>
                  <p className="text-xs leading-6 text-stone-600">
                    این راهنما توسط تیم تحریریه و متخصصان دوخت و پارچه حجاب‌سرای چارقد بر اساس تجربه عملی الگوسازی و بازخورد خریداران تهیه و بازبینی شده است.
                  </p>
                </div>
              </div>

              {/* Tags + Back Link */}
              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-stone-100 pt-6">
                <div className="flex flex-wrap items-center gap-2">
                  <Tag className="h-4 w-4 text-stone-400" />
                  {article.tags.map((t) => (
                    <span
                      key={t}
                      className="rounded-full bg-stone-100 px-3 py-1 text-[11px] font-bold text-stone-600"
                    >
                      #{t}
                    </span>
                  ))}
                </div>

                <Link
                  href="/mag"
                  className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[var(--brand-primary)] hover:underline"
                >
                  <ArrowRight className="h-3.5 w-3.5" />
                  بازگشت به مجله چارقد
                </Link>
              </div>
            </div>

            {/* Article Comments Section (دیدگاه کاربران) */}
            <section className="rounded-3xl border border-stone-200/80 bg-white p-6 shadow-2xs sm:p-8">
              <h2 className="mb-5 flex items-center gap-2 text-lg font-black text-[#1C1917]">
                <MessageSquare className="h-5 w-5 text-[var(--brand-primary)]" />
                دیدگاه و پرسش کاربران ({comments.length.toLocaleString('fa-IR')})
              </h2>

              <form noValidate onSubmit={handleAddComment} className="mb-6 space-y-3 rounded-2xl bg-stone-50 p-4">
                <input
                  type="text"
                  value={commentAuthor}
                  onChange={(e) => setCommentAuthor(e.target.value)}
                  placeholder="نام و نام خانوادگی شما"
                  className="w-full rounded-xl border border-stone-200 bg-white px-4 py-2.5 text-xs outline-none focus:border-[var(--brand-primary)]"
                />
                <textarea
                  rows={3}
                  value={commentBody}
                  onChange={(e) => setCommentBody(e.target.value)}
                  placeholder="سوال یا تجربه خود را درباره این مقاله بنویسید..."
                  className="w-full rounded-xl border border-stone-200 bg-white px-4 py-2.5 text-xs outline-none focus:border-[var(--brand-primary)]"
                />
                <button
                  type="submit"
                  className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[var(--brand-primary)] px-5 py-2.5 text-xs font-bold text-white transition hover:bg-[var(--brand-primary-hover)]"
                >
                  <Send className="h-3.5 w-3.5" />
                  ارسال دیدگاه
                </button>
              </form>

              <div className="space-y-4">
                {comments.length === 0 ? (
                  <p className="text-center text-xs text-stone-400">
                    اولین نفری باشید که درباره این مقاله دیدگاه می‌نویسد.
                  </p>
                ) : (
                  comments.map((c) => (
                    <div key={c.id} className="rounded-2xl border border-stone-100 p-4 text-xs">
                      <div className="mb-1.5 flex items-center justify-between">
                        <span className="font-extrabold text-stone-900">{c.author}</span>
                        <span className="text-[11px] text-stone-400">{c.date}</span>
                      </div>
                      <p className="leading-7 text-stone-600">{c.body}</p>
                      {c.reply && (
                        <div className="mt-3 rounded-xl bg-pink-50/70 p-3 text-[11px] font-bold text-[var(--brand-primary)]">
                          پاسخ تحریریه چارقد: {c.reply}
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </section>
          </article>

          {/* Sticky Sidebar (4 cols) */}
          <aside className="space-y-6 lg:col-span-4">
            <div className="sticky top-24 space-y-6">
              {/* Shop the Look Related Products */}
              {relatedProducts.length > 0 && (
                <div className="rounded-3xl border border-stone-200/80 bg-white p-5 shadow-2xs">
                  <h3 className="mb-4 flex items-center gap-2 text-sm font-black text-[#1C1917]">
                    <ShoppingBag className="h-4 w-4 text-[var(--brand-primary)]" />
                    محصولات پیشنهادی این مقاله
                  </h3>
                  <div className="space-y-3">
                    {relatedProducts.map((prod) => (
                      <Link
                        key={prod.id}
                        href={`/product/${prod.slug}`}
                        className="group flex items-center gap-3 rounded-2xl border border-stone-100 p-2.5 transition hover:border-pink-200 hover:bg-pink-50/30"
                      >
                        <img
                          src={prod.imageUrl}
                          alt={prod.title}
                          className="h-16 w-12 shrink-0 rounded-xl object-cover"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-xs font-extrabold text-stone-900 group-hover:text-[var(--brand-primary)]">
                            {prod.title}
                          </div>
                          <div className="mt-1 text-xs font-black text-[var(--brand-primary)]">
                            {formatToman(prod.basePrice)} تومان
                          </div>
                        </div>
                        <ArrowLeft className="h-4 w-4 shrink-0 text-stone-300 group-hover:text-[var(--brand-primary)]" />
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {/* Smart Size Profile Promo Card */}
              <div className="rounded-3xl bg-gradient-to-br from-[#1C1917] to-[#2e1e26] p-5 text-white shadow-lg">
                <div className="flex items-center gap-2 text-xs font-bold text-amber-300">
                  <Ruler className="h-4 w-4" />
                  دستیار انتخاب قد چارقد
                </div>
                <p className="mt-2 text-xs leading-6 text-stone-300">
                  قد خود را یک‌بار در حساب کاربری ذخیره کنید تا در همه چادرها و عباها سایز دقیق شما پیشنهاد شود.
                </p>
                <Link
                  href="/my-account"
                  className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-xl bg-[var(--brand-primary)] py-2.5 text-xs font-bold text-white transition hover:bg-[var(--brand-primary-hover)]"
                >
                  تنظیم پروفایل سایز
                </Link>
              </div>
            </div>
          </aside>
        </div>

        {/* Related Articles Section */}
        <section className="mt-14">
          <div className="mb-6 flex items-center justify-between">
            <h2 className="text-xl font-black text-[#1C1917]">مطالب پیشنهادی مجله چارقد</h2>
            <Link href="/mag" className="text-xs font-extrabold text-[var(--brand-primary)] hover:underline">
              مشاهده همه مقالات
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {relatedArticles.map((rel) => (
              <Link
                key={rel.slug}
                href={`/mag/${rel.slug}`}
                className="group overflow-hidden rounded-3xl border border-stone-200/80 bg-white shadow-2xs transition hover:-translate-y-1 hover:shadow-lg"
              >
                <div className="aspect-[16/10] w-full overflow-hidden bg-stone-100">
                  <img
                    src={rel.coverImage}
                    alt={rel.title}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                </div>
                <div className="p-4">
                  <span className="text-[11px] font-bold text-[var(--brand-primary)]">{rel.category}</span>
                  <h3 className="mt-1 text-sm font-black leading-6 text-stone-900 group-hover:text-[var(--brand-primary)]">
                    {rel.title}
                  </h3>
                  <div className="mt-2 text-[11px] text-stone-400">
                    {rel.readTime} • {rel.publishedAt}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
