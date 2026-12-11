import type { Metadata } from 'next';
import { MagazineClient } from '@/components/magazine/MagazineClient';
import { fetchMagazineArticles } from '@/lib/magazine-api';

export const metadata: Metadata = {
  title: 'مجله مد، استایل و حجاب چارقد | راهنمای خرید چادر و عبا',
  description:
    'مقالات تخصصی راهنمای انتخاب قد چادر، شناخت پارچه‌های کرپ و کن‌کن، اصول ست کردن عبا جده و نگهداری از لباس‌های مشکی در مجله حجاب‌سرای چارقد.',
};

export default async function MagazinePage() {
  return <MagazineClient articles={await fetchMagazineArticles()} />;
}
