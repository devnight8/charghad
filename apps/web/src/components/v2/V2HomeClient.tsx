'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ChevronLeft,
  Play,
  Sparkles,
  X,
} from 'lucide-react';
import {
  formatToman,
} from '@/lib/catalog';
import type { StoreProduct } from '@/lib/catalog';
import { fetchLiveProducts } from '@/lib/api';
import { V2Header } from './V2Header';
import { V2Footer } from './V2Footer';
import { QuickAddProductCard } from './QuickAddProductCard';
import { SmartSizeFinder } from './SmartSizeFinder';
import { VideoTestimonialsSection } from '@/components/shared/VideoTestimonialsSection';
import { EmblaHeroSlider } from '@/components/shared/EmblaHeroSlider';
import { useSiteConfig } from '@/context/SiteConfigContext';
import type { MagazineArticle } from '@/data/magazine';
import type { PageContent } from '@/lib/page-content';
import type { HomeCatalog } from '@/lib/home-catalog';
import {
  LUXURY_EASE,
  Reveal,
  StaggerContainer,
  StaggerItem,
} from '@/components/motion/MotionPrimitives';

const BENTO_MAIN = [
  {
    title: 'chadorTitle',
    text: 'chadorText',
    slug: 'chador',
    imageUrl: 'https://charghadhejab.com/wp-content/uploads/2026/11/chador-1.webp',
  },
  {
    title: 'abayaTitle',
    text: 'abayaText',
    slug: 'abaya-manto',
    imageUrl: 'https://charghadhejab.com/wp-content/uploads/2026/11/abaya-manteau-1.webp',
  },
  {
    title: 'scarfTitle',
    text: 'scarfText',
    slug: 'scarves-and-shawls',
    imageUrl: 'https://charghadhejab.com/wp-content/uploads/2026/11/scarves-and-shawls.webp',
  },
  {
    title: 'weddingTitle',
    text: 'weddingText',
    slug: 'wedding-chador',
    imageUrl: 'https://charghadhejab.com/wp-content/uploads/2026/11/wedding.webp',
  },
] as const;

export function V2HomeClient({ articles, content, catalog }: { articles: MagazineArticle[]; content: PageContent<'home'>; catalog: HomeCatalog }) {
  const { ux } = useSiteConfig();
  const productTabs = ux.homeProductTabs.filter((tab) => tab.enabled);
  const [activeTab, setActiveTab] = useState('all');
  const [tabProducts, setTabProducts] = useState<Record<string, StoreProduct[]>>(() => ({
    all: catalog.latest.all,
    chador: catalog.latest.chador,
    manto: catalog.latest.manto,
    scarf: catalog.latest.scarf,
  }));
  const [activeVideo, setActiveVideo] = useState<string | null>(null);

  useEffect(() => {
    if (!productTabs.some((tab) => tab.id === activeTab)) setActiveTab(productTabs[0]?.id || 'all');
  }, [activeTab, productTabs]);

  useEffect(() => {
    const tab = productTabs.find((item) => item.id === activeTab);
    if (!tab || Object.prototype.hasOwnProperty.call(tabProducts, tab.id)) return;
    let active = true;
    fetchLiveProducts(
      tab.categorySlug
        ? { category: tab.categorySlug, includeDescendants: true, sort: 'newest', limit: 4 }
        : { sort: 'newest', limit: 4 },
      [],
    ).then((products) => {
      if (active) setTabProducts((current) => ({ ...current, [tab.id]: products }));
    });
    return () => {
      active = false;
    };
  }, [activeTab, productTabs, tabProducts]);

  const activeProductTab = productTabs.find((tab) => tab.id === activeTab) || productTabs[0];
  const filteredProducts = tabProducts[activeTab] || [];
  const specialProducts = catalog.offers;
  const [featuredPost, ...sidePosts] = articles;

  return (
    <div className="min-h-screen bg-[#FAFAF9]">
      <V2Header />

      <div className="space-y-20 pt-6 pb-8">
        {/* 1. Embla Carousel Fade Hero Slider */}
        <EmblaHeroSlider />

        {/* 2. Luxury Bento Category Showcase + All 12 Category Pills */}
        <section className="store-container space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="text-xs font-bold text-[#A16207]">{content.categoriesLabel}</span>
              <h2 className="mt-1 text-2xl font-black text-[#1C1917]">
                {content.categoriesTitle}
              </h2>
            </div>
            <Link
              href="/shop"
              className="flex items-center gap-1 text-xs font-bold text-[#1C1917] hover:text-brand"
            >
              <span>{content.categoriesLink}</span>
              <ChevronLeft className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {BENTO_MAIN.map((item) => ({
              ...item,
              imageUrl: catalog.categories.find((category) => category.slug === item.slug)?.imageUrl ?? item.imageUrl,
            })).map((item) => (
              <Link
                key={item.slug}
                href={`/${item.slug}`}
                className="group flex flex-col overflow-hidden rounded-3xl border border-stone-200/90 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl"
              >
                <div className="aspect-square w-full overflow-hidden bg-[#FAF8F6]">
                  {item.imageUrl && <img
                    src={item.imageUrl}
                    alt={content[item.title]}
                    loading="lazy"
                    className="h-full w-full object-cover object-center transition duration-700 group-hover:scale-105"
                  />}
                </div>
                <div className="flex items-center justify-between gap-2 px-4 py-4">
                  <div>
                    <h3 className="text-sm font-black text-[#1C1917] transition group-hover:text-brand">
                      {content[item.title]}
                    </h3>
                    <p className="mt-0.5 text-[11px] text-stone-500">{content[item.text]}</p>
                  </div>
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-stone-100 text-[#1C1917] transition group-hover:bg-brand group-hover:text-white">
                    <ChevronLeft className="h-4 w-4" />
                  </span>
                </div>
              </Link>
            ))}
          </div>

          {/* Sleek Pill Rail for Remaining Categories */}
          <div className="flex flex-wrap items-center gap-2 pt-2">
            {catalog.categories.map((cat) => (
              <Link
                key={cat.slug}
                href={`/${cat.slug}`}
                className="flex items-center gap-2 rounded-full border border-stone-200 bg-white px-4 py-2 text-xs font-bold text-stone-700 transition hover:border-[#1C1917] hover:bg-[#1C1917] hover:text-white"
              >
                {cat.imageUrl && <img
                  src={cat.imageUrl}
                  alt={cat.name}
                  className="h-5 w-5 rounded-full object-cover"
                />}
                <span>{cat.name}</span>
              </Link>
            ))}
          </div>
        </section>

        {/* 3. Quick-Add Curated Collection */}
        <section className="store-container space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="whitespace-pre-line text-xs font-bold text-brand">{content.modernProductsText}</span>
              <h2 className="mt-1 text-2xl font-black text-[#1C1917]">{content.modernProductsTitle}</h2>
            </div>

            <div className="flex flex-wrap gap-2">
              {productTabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  aria-pressed={activeTab === tab.id}
                  className={`cursor-pointer rounded-full px-4 py-2 text-xs font-bold transition ${
                    activeTab === tab.id
                      ? 'bg-[#1C1917] text-white'
                      : 'border border-stone-200 bg-white text-stone-700 hover:border-stone-400'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: LUXURY_EASE }}
            className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4"
          >
            {filteredProducts.length > 0 ? filteredProducts.map((product) => (
              <QuickAddProductCard key={product.id} product={product} />
            )) : (
              <div className="col-span-full rounded-2xl border border-dashed border-stone-300 bg-white px-6 py-10 text-center">
                <p className="text-sm font-bold text-stone-700">{ux.homeProductsEmptyText}</p>
                {activeProductTab?.categorySlug && (
                  <Link href={`/${activeProductTab.categorySlug}`} className="mt-3 inline-flex rounded-full bg-brand px-4 py-2 text-xs font-bold text-white">
                    مشاهده دسته‌بندی
                  </Link>
                )}
              </div>
            )}
          </motion.div>
        </section>

        {/* 4. Interactive Smart Size Finder */}
        <div id="smart-size-finder">
          <SmartSizeFinder copy={content} />
        </div>

        {/* 5. Obsidian Luxury Special Offers Campaign */}
        <section className="bg-[#1C1917] py-16 text-white">
          <div className="store-container space-y-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-brand/20 px-3 py-1 text-xs font-bold text-pink-300">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>{content.modernOffersLabel}</span>
                </span>
                <h2 className="mt-2 text-2xl font-black text-white">
                  {content.modernOffersTitle}
                </h2>
              </div>
              <Link
                href="/shop?specialOffer=true"
                className="rounded-full border border-stone-700 px-5 py-2.5 text-xs font-bold text-stone-200 transition hover:border-brand hover:bg-brand hover:text-white"
              >
                {content.modernOffersLink}
              </Link>
            </div>

            <StaggerContainer className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {specialProducts.map((product) => (
                <StaggerItem key={product.id}>
                  <Link
                    href={`/product/${product.slug}`}
                    className="group flex h-full flex-col overflow-hidden rounded-2xl border border-stone-800 bg-stone-900/70 p-3 transition hover:border-brand/60"
                  >
                    <div className="relative aspect-[3/4] overflow-hidden rounded-xl bg-stone-800">
                      <img
                        src={product.imageUrl}
                        alt={product.title}
                        loading="lazy"
                        className="h-full w-full object-cover object-center transition duration-700 group-hover:scale-105"
                      />
                      <span className="absolute top-3 right-3 rounded-full bg-brand px-2.5 py-1 text-[10px] font-bold text-white">
                        تخفیف ویژه
                      </span>
                    </div>

                    <div className="mt-3 flex flex-1 flex-col px-1">
                      <h3 className="line-clamp-1 text-sm font-bold text-white group-hover:text-pink-300">
                        {product.title}
                      </h3>
                      <div className="mt-2 flex items-baseline justify-between">
                        {product.compareAtPrice ? (
                          <span className="text-xs text-stone-500 line-through">
                            {formatToman(product.compareAtPrice)}
                          </span>
                        ) : (
                          <span />
                        )}
                        <span className="text-sm font-black text-amber-400">
                          {formatToman(product.basePrice)}{' '}
                          <span className="text-[10px] font-normal text-stone-400">تومان</span>
                        </span>
                      </div>
                    </div>
                  </Link>
                </StaggerItem>
              ))}
            </StaggerContainer>
          </div>
        </section>

        {/* 6. Shoppable Reels Video Testimonials */}
        <VideoTestimonialsSection variant="luxury" copy={content} />

        {/* 7. Editorial Magazine Layout (Featured + Side List) */}
        {featuredPost && <section className="store-container space-y-6">
          <div className="flex items-end justify-between">
            <div>
              <span className="whitespace-pre-line text-xs font-bold text-[#A16207]">{content.modernMagazineText}</span>
              <h2 className="mt-1 text-2xl font-black text-[#1C1917]">{content.magazineTitle}</h2>
            </div>
            <Link href="/mag" className="flex items-center gap-1 text-xs font-bold text-[#1C1917] hover:text-brand">
              <span>{content.modernMagazineLink}</span>
              <ChevronLeft className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Featured Large Article */}
            <Link href={`/mag/${featuredPost.slug}`} className="group block overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-sm lg:col-span-6">
              <div className="relative h-64 overflow-hidden bg-stone-100">
                <img
                  src={featuredPost.coverImage}
                  alt={featuredPost.title}
                  loading="lazy"
                  className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                />
                <span className="absolute top-4 right-4 rounded-full bg-[#1C1917] px-3 py-1 text-[10px] font-bold text-white">
                  {featuredPost.category}
                </span>
              </div>
              <div className="p-6">
                <span className="text-[11px] text-stone-400">{featuredPost.publishedAt}</span>
                <h3 className="mt-2 text-lg font-black leading-8 text-[#1C1917] group-hover:text-brand">
                  {featuredPost.title}
                </h3>
                <p className="mt-2 text-xs leading-7 text-stone-600">{featuredPost.excerpt}</p>
              </div>
            </Link>

            {/* 3 Compact Editorial Articles */}
            <div className="flex flex-col justify-between gap-4 lg:col-span-6">
              {sidePosts.map((post) => (
                <Link
                  key={post.slug}
                  href={`/mag/${post.slug}`}
                  className="group flex items-center gap-4 overflow-hidden rounded-2xl border border-stone-200 bg-white p-3 shadow-sm transition hover:border-stone-300"
                >
                  <img
                    src={post.coverImage}
                    alt={post.title}
                    loading="lazy"
                    className="h-24 w-28 shrink-0 rounded-xl object-cover transition duration-500 group-hover:scale-105"
                  />
                  <div className="flex-1">
                    <div className="flex items-center gap-2 text-[10px] font-bold text-[#A16207]">
                      <span>{post.category}</span>
                      <span className="text-stone-300">•</span>
                      <span className="text-stone-400">{post.publishedAt}</span>
                    </div>
                    <h3 className="mt-1 line-clamp-2 text-sm font-bold leading-6 text-[#1C1917] group-hover:text-brand">
                      {post.title}
                    </h3>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>}
      </div>

      <V2Footer />

      {/* Video Modal */}
      <AnimatePresence>
        {activeVideo && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
            onClick={() => setActiveVideo(null)}
          >
            <button
              type="button"
              aria-label="بستن ویدیو"
              onClick={() => setActiveVideo(null)}
              className="absolute top-5 left-5 cursor-pointer rounded-full bg-white/15 p-2 text-white hover:bg-brand"
            >
              <X className="h-6 w-6" />
            </button>
            <motion.video
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.92, opacity: 0 }}
              src={activeVideo}
              controls
              autoPlay
              className="max-h-[85vh] max-w-[90vw] rounded-2xl shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
