'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  BookOpen,
  Calendar,
  Clock,
  Search,
  Sparkles,
  User,
} from 'lucide-react';
import { toast } from 'sonner';
import { MAGAZINE_ARTICLES, MAGAZINE_CATEGORIES } from '@/data/magazine';
import { LUXURY_EASE } from '@/components/motion/MotionPrimitives';

export function MagazineClient() {
  const [selectedCategory, setSelectedCategory] = useState<string>('همه مقالات');
  const [searchQuery, setSearchQuery] = useState('');
  const [email, setEmail] = useState('');

  const featuredArticle = MAGAZINE_ARTICLES.find((a) => a.featured) || MAGAZINE_ARTICLES[0];

  const filteredArticles = useMemo(() => {
    return MAGAZINE_ARTICLES.filter((article) => {
      const matchCat =
        selectedCategory === 'همه مقالات' || article.category === selectedCategory;
      const q = searchQuery.trim();
      const matchQuery =
        !q ||
        article.title.includes(q) ||
        article.excerpt.includes(q) ||
        article.tags.some((t) => t.includes(q));
      return matchCat && matchQuery;
    });
  }, [selectedCategory, searchQuery]);

  const gridArticles =
    selectedCategory === 'همه مقالات' && !searchQuery.trim()
      ? filteredArticles.filter((a) => a.slug !== featuredArticle.slug)
      : filteredArticles;

  const handleNewsletter = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !email.includes('@')) {
      toast.error('لطفاً یک ایمیل معتبر وارد کنید.');
      return;
    }
    toast.success('عضویت شما در خبرنامه استایل و حجاب چارقد ثبت شد.');
    setEmail('');
  };

  return (
    <div className="min-h-screen bg-[#FAFAF9] pb-20">
      {/* Editorial Masthead Hero */}
      <section className="relative overflow-hidden border-b border-stone-200/80 bg-gradient-to-b from-white via-[#FAFAF9] to-pink-50/30 pt-10 pb-12">
        <div className="pointer-events-none absolute -left-24 top-0 h-72 w-72 rounded-full bg-[#e4097f]/8 blur-3xl" />
        <div className="pointer-events-none absolute -right-24 bottom-0 h-72 w-72 rounded-full bg-amber-400/10 blur-3xl" />

        <div className="store-container relative">
          <div className="mx-auto max-w-3xl text-center">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-pink-200/80 bg-white px-4 py-1.5 text-xs font-bold text-[#e4097f] shadow-2xs">
              <BookOpen className="h-3.5 w-3.5" />
              <span>مجله تخصصی مد، استایل و حجاب چارقد</span>
            </div>
            <h1 className="text-3xl font-black tracking-tight text-[#1C1917] sm:text-4xl">
              الهام‌بخش استایل باوقار و مدرن شما
            </h1>
            <p className="mt-3 text-sm leading-7 text-stone-600">
              راهنمای انتخاب قد چادر، شناخت پارچه‌های اصیل مشکی، اصول ست کردن عبا جده و جدیدترین ترندهای حجاب و عقد.
            </p>

            {/* Search Input */}
            <div className="mx-auto mt-6 max-w-lg">
              <div className="relative flex items-center">
                <Search className="pointer-events-none absolute right-4 h-4 w-4 text-stone-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="جستجو در مقالات (مثلاً کرپ ژرژت، قد چادر، شستشو)..."
                  className="w-full rounded-2xl border border-stone-200 bg-white py-3.5 pr-11 pl-4 text-xs font-medium text-stone-900 shadow-xs outline-none transition focus:border-[#e4097f] focus:ring-4 focus:ring-pink-500/10"
                />
              </div>
            </div>
          </div>

          {/* Category Filter Pills */}
          <div className="mt-8 flex flex-wrap items-center justify-center gap-2">
            {MAGAZINE_CATEGORIES.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`cursor-pointer rounded-full px-4 py-2 text-xs font-bold transition-all ${
                    active
                      ? 'bg-[#1C1917] text-white shadow-md'
                      : 'border border-stone-200 bg-white text-stone-600 hover:border-[#e4097f] hover:text-[#e4097f]'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <div className="store-container mt-10 space-y-12">
        {/* Featured Spotlight Article (Shown on All + empty search) */}
        {selectedCategory === 'همه مقالات' && !searchQuery.trim() && (
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: LUXURY_EASE }}
          >
            <Link
              href={`/mag/${featuredArticle.slug}`}
              className="group grid overflow-hidden rounded-[2rem] border border-stone-200/90 bg-white shadow-xl shadow-stone-200/50 transition hover:shadow-2xl lg:grid-cols-12"
            >
              <div className="relative flex items-center justify-center bg-gradient-to-br from-stone-100 to-pink-50/40 p-6 lg:col-span-5">
                <div className="aspect-[3/4] w-full max-w-[300px] overflow-hidden rounded-2xl bg-white shadow-lg">
                  <img
                    src={featuredArticle.coverImage}
                    alt={featuredArticle.title}
                    className="h-full w-full object-cover object-center transition duration-700 group-hover:scale-105"
                  />
                </div>
                <span className="absolute top-5 right-5 inline-flex items-center gap-1 rounded-full bg-[#e4097f] px-3.5 py-1 text-[11px] font-bold text-white shadow-md">
                  <Sparkles className="h-3 w-3" /> مقاله ویژه سردبیر
                </span>
              </div>

              <div className="flex flex-col justify-center p-7 sm:p-10 lg:col-span-7">
                <div className="mb-3 flex flex-wrap items-center gap-3 text-xs font-semibold text-stone-500">
                  <span className="rounded-lg bg-pink-50 px-3 py-1 font-bold text-[#e4097f]">
                    {featuredArticle.category}
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" /> {featuredArticle.readTime}
                  </span>
                  <span className="flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5" /> {featuredArticle.publishedAt}
                  </span>
                </div>

                <h2 className="text-2xl font-black leading-snug text-[#1C1917] transition group-hover:text-[#e4097f] sm:text-3xl">
                  {featuredArticle.title}
                </h2>
                <p className="mt-4 text-sm leading-8 text-stone-600">
                  {featuredArticle.excerpt}
                </p>

                <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-stone-100 pt-5">
                  <div className="flex items-center gap-2.5 text-xs">
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-stone-100 font-black text-[#1C1917]">
                      <User className="h-4 w-4" />
                    </div>
                    <div>
                      <div className="font-extrabold text-stone-900">{featuredArticle.author.name}</div>
                      <div className="text-[11px] text-stone-400">{featuredArticle.author.role}</div>
                    </div>
                  </div>

                  <span className="inline-flex items-center gap-2 rounded-full bg-[#1C1917] px-5 py-2.5 text-xs font-bold text-white transition group-hover:bg-[#e4097f]">
                    مطالعه مقاله کامل
                    <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" />
                  </span>
                </div>
              </div>
            </Link>
          </motion.div>
        )}

        {/* Articles Grid */}
        {gridArticles.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-stone-300 bg-white p-14 text-center">
            <BookOpen className="mx-auto mb-3 h-10 w-10 text-stone-300" />
            <p className="text-sm font-bold text-stone-600">مقاله‌ای با این جستجو پیدا نشد.</p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('همه مقالات');
                setSearchQuery('');
              }}
              className="mt-3 rounded-xl bg-[#e4097f] px-5 py-2 text-xs font-bold text-white"
            >
              نمایش همه مقالات
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {gridArticles.map((article, idx) => (
              <motion.article
                key={article.slug}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: idx * 0.05, ease: LUXURY_EASE }}
                className="group flex flex-col overflow-hidden rounded-3xl border border-stone-200/80 bg-white shadow-2xs transition hover:-translate-y-1 hover:shadow-xl"
              >
                <Link href={`/mag/${article.slug}`} className="relative flex aspect-[4/3] items-center justify-center overflow-hidden bg-stone-50 p-4">
                  <img
                    src={article.coverImage}
                    alt={article.title}
                    loading="lazy"
                    className="h-full w-auto rounded-xl object-contain shadow-sm transition duration-500 group-hover:scale-105"
                  />
                  <span className="absolute top-3.5 right-3.5 rounded-full bg-white/95 px-3 py-1 text-[11px] font-bold text-[#e4097f] shadow-xs backdrop-blur-xs">
                    {article.category}
                  </span>
                </Link>

                <div className="flex flex-1 flex-col p-5">
                  <div className="mb-2.5 flex items-center gap-3 text-[11px] text-stone-400">
                    <span className="flex items-center gap-1">
                      <Clock className="h-3 w-3" /> {article.readTime}
                    </span>
                    <span>•</span>
                    <span>{article.publishedAt}</span>
                  </div>

                  <Link href={`/mag/${article.slug}`}>
                    <h3 className="text-base font-black leading-7 text-stone-900 transition group-hover:text-[#e4097f]">
                      {article.title}
                    </h3>
                  </Link>
                  <p className="mt-2 line-clamp-3 flex-1 text-xs leading-6 text-stone-500">
                    {article.excerpt}
                  </p>

                  <div className="mt-4 flex items-center justify-between border-t border-stone-100 pt-3.5 text-xs">
                    <span className="font-bold text-stone-600">{article.author.name}</span>
                    <Link
                      href={`/mag/${article.slug}`}
                      className="inline-flex items-center gap-1 font-extrabold text-[#e4097f] transition group-hover:gap-2"
                    >
                      ادامه مطلب
                      <ArrowLeft className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              </motion.article>
            ))}
          </div>
        )}

        {/* Style Newsletter Strip */}
        <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-l from-[#1C1917] via-[#2a1d24] to-[#1C1917] p-8 text-white shadow-xl sm:p-10">
          <div className="pointer-events-none absolute -left-20 -top-20 h-56 w-56 rounded-full bg-[#e4097f]/25 blur-3xl" />
          <div className="relative flex flex-col items-center justify-between gap-6 lg:flex-row">
            <div className="max-w-xl text-center lg:text-right">
              <span className="text-xs font-bold text-amber-300">خبرنامه اختصاصی استایل چارقد</span>
              <h3 className="mt-1 text-xl font-black">
                راهنمای انتخاب پارچه و کد تخفیف کالکشن‌های جدید را زودتر از همه بگیرید
              </h3>
            </div>
            <form noValidate onSubmit={handleNewsletter} className="flex w-full max-w-md gap-2">
              <input
                type="email"
                dir="ltr"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="flex-1 rounded-2xl border border-white/15 bg-white/10 px-4 py-3 text-xs text-white placeholder:text-stone-400 outline-none focus:border-[#e4097f]"
              />
              <button
                type="submit"
                className="shrink-0 rounded-2xl bg-[#e4097f] px-5 py-3 text-xs font-bold text-white shadow-md transition hover:bg-[#c5076d]"
              >
                عضویت رایگان
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
