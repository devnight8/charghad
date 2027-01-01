import type { Metadata } from 'next';
import Link from 'next/link';
import { Award, CheckCircle2, HeartHandshake, Scissors, ShieldCheck, Sparkles } from 'lucide-react';
import { StorefrontEditLink } from '@/components/admin/StorefrontEditLink';
import { fetchPageContent } from '@/lib/page-content-api';

export const revalidate = 3600;

export const metadata: Metadata = {
  title: 'درباره ما؛ داستان برند و کیفیت دوخت مزونی',
  description:
    'آشنایی با حجاب‌سرای چارقد؛ فروشگاه تخصصی چادر مشکی، عبا جده، مانتو عبایی و روسری با ضمانت اصالت پارچه و دوخت مزونی دقیق.',
  alternates: { canonical: '/about-us' },
};

const VALUES = [
  { icon: Scissors, title: 'tailoringTitle', text: 'tailoringText' },
  { icon: Sparkles, title: 'fabricTitle', text: 'fabricText' },
  { icon: HeartHandshake, title: 'exchangeTitle', text: 'exchangeText' },
  { icon: ShieldCheck, title: 'shippingTitle', text: 'shippingText' },
] as const;

export default async function AboutUsPage() {
  const content = await fetchPageContent('about-us');
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://charghadhejab.com').replace(/\/$/, '');
  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'خانه', item: `${siteUrl}/` },
      { '@type': 'ListItem', position: 2, name: 'درباره ما', item: `${siteUrl}/about-us` },
    ],
  };
  return (
    <div className="min-h-screen bg-[#FAFAF9] pb-20">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema).replace(/</g, '\\u003c') }}
      />
      <StorefrontEditLink kind="page" slug="about-us" />
      {/* Editorial Hero */}
      <section className="relative overflow-hidden bg-gradient-to-bl from-[#1C1917] via-[#2a1f24] to-[#141210] py-16 text-white">
        <div className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-[var(--brand-primary)]/25 blur-3xl" />
        <div className="store-container relative max-w-5xl text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-4 py-1.5 text-xs font-bold text-amber-300">
            <Award className="h-3.5 w-3.5" /> {content.eyebrow}
          </span>
          <h1 className="mt-4 text-3xl font-black leading-snug sm:text-4xl">
            {content.title}
          </h1>
          <p className="mx-auto mt-4 max-w-2xl whitespace-pre-line text-sm leading-8 text-stone-300">
            {content.intro}
          </p>
        </div>
      </section>

      <div className="store-container mt-12 max-w-6xl space-y-12">
        {/* Story Split Section */}
        <div className="grid grid-cols-1 items-center gap-8 rounded-3xl border border-stone-200/80 bg-white p-6 shadow-2xs sm:p-10 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            <h2 className="text-2xl font-black text-[#1C1917]">{content.storyTitle}</h2>
            <p className="whitespace-pre-line text-sm leading-8 text-stone-600">
              {content.story}
            </p>
            <ul className="space-y-2.5 pt-2 text-xs font-bold text-stone-800 sm:text-sm">
              {content.highlights.split('\n').filter((line) => line.trim()).map((line, index) => (
                <li key={index} className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--brand-primary)]" />
                  {line}
                </li>
              ))}
            </ul>
          </div>

          <div className="flex justify-center lg:col-span-5">
            <div className="relative overflow-hidden rounded-3xl bg-stone-100 p-3 shadow-lg">
              <img
                src="/images/products/laya-2.webp"
                alt="حجاب‌سرای چارقد"
                className="h-80 w-auto rounded-2xl object-cover"
              />
            </div>
          </div>
        </div>

        {/* Values Grid */}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {VALUES.map((v) => {
            const Icon = v.icon;
            return (
              <div key={v.title} className="rounded-3xl border border-stone-200/80 bg-white p-6 shadow-2xs transition hover:-translate-y-1 hover:shadow-md">
                <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-2xl bg-pink-50 text-[var(--brand-primary)]">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="text-sm font-black text-stone-900">{content[v.title]}</h3>
                <p className="mt-2 whitespace-pre-line text-xs leading-6 text-stone-500">{content[v.text]}</p>
              </div>
            );
          })}
        </div>

        {/* Bottom CTA */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-gradient-to-l from-pink-50 to-amber-50/70 p-7 border border-pink-100">
          <div>
            <h3 className="text-lg font-black text-[#1C1917]">{content.ctaTitle}</h3>
            <p className="mt-1 whitespace-pre-line text-xs text-stone-600">
              {content.ctaText}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/shop"
              className="rounded-2xl bg-[var(--brand-primary)] px-6 py-3 text-xs font-bold text-white shadow-md transition hover:bg-[var(--brand-primary-hover)]"
            >
              {content.shopLabel}
            </Link>
            <Link
              href="/contact-us"
              className="rounded-2xl border border-stone-300 bg-white px-6 py-3 text-xs font-bold text-stone-800 transition hover:border-[#1C1917]"
            >
              {content.contactLabel}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
