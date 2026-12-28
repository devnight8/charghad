import type { Metadata } from 'next';
import { MagazineClient } from '@/components/magazine/MagazineClient';
import { fetchLiveProducts } from '@/lib/api';
import { FALLBACK_PRODUCTS } from '@/lib/catalog';
import { fetchMagazineArticles } from '@/lib/magazine-api';

export const revalidate = 300;

export const metadata: Metadata = {
  title: 'مجله مد، استایل و حجاب چارقد | راهنمای خرید چادر و عبا',
  description:
    'مقالات تخصصی راهنمای انتخاب قد چادر، شناخت پارچه‌های کرپ و کن‌کن، اصول ست کردن عبا جده و نگهداری از لباس‌های مشکی در مجله حجاب‌سرای چارقد.',
  alternates: { canonical: '/mag' },
};

export default async function MagazinePage() {
  const [articles, featuredProducts] = await Promise.all([
    fetchMagazineArticles(),
    fetchLiveProducts({ sort: 'popular', limit: 3 }, FALLBACK_PRODUCTS.slice(0, 3), 300).catch(
      () => FALLBACK_PRODUCTS.slice(0, 3),
    ),
  ]);

  return <MagazineClient articles={articles} featuredProducts={featuredProducts.slice(0, 3)} />;
}
