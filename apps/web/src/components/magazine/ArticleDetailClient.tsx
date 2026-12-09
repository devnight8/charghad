'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  CheckCircle2,
  ChevronDown,
  Clock,
  List,
  Ruler,
  Share2,
  ShoppingBag,
  Sparkles,
  Tag,
  User,
} from 'lucide-react';
import { toast } from 'sonner';
import { MagazineArticle } from '@/data/magazine';
import { FALLBACK_PRODUCTS, formatToman } from '@/lib/catalog';
import { LUXURY_EASE } from '@/components/motion/MotionPrimitives';

export function ArticleDetailClient({
  article,
  relatedArticles,
}: {
  article: MagazineArticle;
  relatedArticles: MagazineArticle[];
}) {
  const [readProgress, setReadProgress] = useState(0);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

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

  const relatedProducts = FALLBACK_PRODUCTS.filter((p) =>
    article.relatedProductSlugs.includes(p.slug),
  );

  const handleShare = () => {
    if (typeof window !== 'undefined') {
      navigator.clipboard.writeText(window.location.href);
      toast.success('لینک مقاله کپی شد؛ می‌توانید آن را به اشتراک بگذارید.');
    }
  };

  return (
    <div className="min-h-screen bg-[#FAFAF9] pb-20">
      {/* Sticky Top Reading Progress Bar */}
      <div className="fixed inset-x-0 top-0 z-50 h-1 bg-transparent">
        <div
          style={{ width: `${readProgress}%` }}
          className="h-full bg-gradient-to-l from-[#e4097f] to-amber-500 transition-[width] duration-150"
        />
      </div>

      {/* Article Header */}
      <header className="border-b border-stone-200/80 bg-white pt-8 pb-10">
        <div className="store-container max-w-5xl">
          {/* Breadcrumb */}
          <nav className="mb-5 flex flex-wrap items-center gap-2 text-xs text-stone-400">
            <Link href="/" className="hover:text-[#e4097f]">
              صفحه اصلی
            </Link>
            <span>/</span>
            <Link href="/mag" className="hover:text-[#e4097f]">
              مجله چارقد
            </Link>
            <span>/</span>
            <span className="font-bold text-[#e4097f]">{article.category}</span>
          </nav>

          <h1 className="text-2xl font-black leading-snug text-[#1C1917] sm:text-3xl lg:text-4xl">
            {article.title}
          </h1>
          <p className="mt-4 max-w-3xl text-sm leading-8 text-stone-600">{article.excerpt}</p>

          {/* Meta Bar */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-stone-100 pt-5">
            <div className="flex flex-wrap items-center gap-4 text-xs text-stone-500">
              <div className="flex items-center gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-pink-50 text-[#e4097f]">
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
                {article.publishedAt}
              </span>
              <span className="flex items-center gap-1 font-semibold">
                <Clock className="h-3.5 w-3.5 text-stone-400" />
                {article.readTime}
              </span>
            </div>

            <button
              type="button"
              onClick={handleShare}
              className="flex cursor-pointer items-center gap-1.5 rounded-full border border-stone-200 bg-stone-50 px-4 py-2 text-xs font-bold text-stone-700 transition hover:border-[#e4097f] hover:bg-pink-50 hover:text-[#e4097f]"
            >
              <Share2 className="h-3.5 w-3.5" />
              اشتراک‌گذاری مقاله
            </button>
          </div>
        </div>
      </header>

      {/* Main 2-Column Editorial Layout */}
      <div className="store-container mt-10 max-w-6xl">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Article Body */}
          <article className="space-y-8 lg:col-span-8">
            {/* Framed Editorial Cover */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, ease: LUXURY_EASE }}
              className="flex items-center justify-center overflow-hidden rounded-3xl border border-stone-200/80 bg-gradient-to-br from-stone-100 via-white to-pink-50/40 p-6 shadow-xs"
            >
              <img
                src={article.coverImage}
                alt={article.title}
                className="max-h-[440px] w-auto rounded-2xl object-contain shadow-lg"
              />
            </motion.div>

            {/* Structured Content Sections */}
            <div className="space-y-8 rounded-3xl border border-stone-200/80 bg-white p-6 shadow-2xs sm:p-9">
              {article.sections.map((section) => (
                <section key={section.id} id={section.id} className="scroll-mt-28 space-y-4">
                  <h2 className="flex items-center gap-2.5 text-xl font-black text-[#1C1917]">
                    <span className="h-6 w-1.5 rounded-full bg-[#e4097f]" />
                    {section.heading}
                  </h2>

                  {section.paragraphs.map((p, idx) => (
                    <p key={idx} className="text-[14.5px] leading-8 text-stone-700">
                      {p}
                    </p>
                  ))}

                  {section.bullets && (
                    <ul className="space-y-2.5 rounded-2xl bg-stone-50 p-5">
                      {section.bullets.map((b, idx) => (
                        <li key={idx} className="flex items-start gap-2.5 text-xs leading-7 font-semibold text-stone-800 sm:text-sm">
                          <CheckCircle2 className="mt-1.5 h-4 w-4 shrink-0 text-[#e4097f]" />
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
                              className={`h-4 w-4 shrink-0 text-[#e4097f] transition-transform ${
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

              {/* Tags + Back to Magazine */}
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
                  className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#e4097f] hover:underline"
                >
                  <ArrowRight className="h-3.5 w-3.5" />
                  بازگشت به همه مقالات
                </Link>
              </div>
            </div>
          </article>

          {/* Sticky Sidebar: TOC + Shop the Look + Smart Size CTA */}
          <aside className="space-y-6 lg:col-span-4">
            <div className="sticky top-24 space-y-6">
              {/* Table of Contents */}
              <div className="rounded-3xl border border-stone-200/80 bg-white p-5 shadow-2xs">
                <h3 className="mb-3 flex items-center gap-2 text-sm font-black text-[#1C1917]">
                  <List className="h-4 w-4 text-[#e4097f]" />
                  فهرست مطالب این مقاله
                </h3>
                <ul className="space-y-1.5">
                  {article.sections.map((sec, idx) => (
                    <li key={sec.id}>
                      <a
                        href={`#${sec.id}`}
                        className="flex items-start gap-2 rounded-xl px-3 py-2 text-xs font-bold text-stone-600 transition hover:bg-pink-50 hover:text-[#e4097f]"
                      >
                        <span className="font-mono text-[11px] text-[#e4097f]">
                          {(idx + 1).toLocaleString('fa-IR')}.
                        </span>
                        <span>{sec.heading}</span>
                      </a>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Shop the Look Related Products */}
              {relatedProducts.length > 0 && (
                <div className="rounded-3xl border border-stone-200/80 bg-white p-5 shadow-2xs">
                  <h3 className="mb-4 flex items-center gap-2 text-sm font-black text-[#1C1917]">
                    <ShoppingBag className="h-4 w-4 text-[#e4097f]" />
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
                          <div className="truncate text-xs font-extrabold text-stone-900 group-hover:text-[#e4097f]">
                            {prod.title}
                          </div>
                          <div className="mt-1 text-xs font-black text-[#e4097f]">
                            {formatToman(prod.basePrice)} تومان
                          </div>
                        </div>
                        <ArrowLeft className="h-4 w-4 shrink-0 text-stone-300 transition group-hover:-translate-x-0.5 group-hover:text-[#e4097f]" />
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
                  className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#e4097f] py-2.5 text-xs font-bold text-white transition hover:bg-[#c5076d]"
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
            <h2 className="text-xl font-black text-[#1C1917]">مقالات مرتبط در مجله چارقد</h2>
            <Link href="/mag" className="text-xs font-extrabold text-[#e4097f] hover:underline">
              مشاهده همه مقالات
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {relatedArticles.map((rel) => (
              <Link
                key={rel.slug}
                href={`/mag/${rel.slug}`}
                className="group overflow-hidden rounded-3xl border border-stone-200/80 bg-white p-4 shadow-2xs transition hover:-translate-y-1 hover:shadow-lg"
              >
                <div className="mb-3 flex aspect-[4/3] items-center justify-center overflow-hidden rounded-2xl bg-stone-50 p-3">
                  <img
                    src={rel.coverImage}
                    alt={rel.title}
                    className="h-full w-auto rounded-xl object-contain transition duration-500 group-hover:scale-105"
                  />
                </div>
                <span className="text-[11px] font-bold text-[#e4097f]">{rel.category}</span>
                <h3 className="mt-1 text-sm font-black leading-6 text-stone-900 group-hover:text-[#e4097f]">
                  {rel.title}
                </h3>
                <div className="mt-2 text-[11px] text-stone-400">
                  {rel.readTime} • {rel.publishedAt}
                </div>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
