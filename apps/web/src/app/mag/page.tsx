import type { Metadata } from 'next';
import { MagazineClient } from '@/components/magazine/MagazineClient';

export const metadata: Metadata = {
  title: 'مجله مد، استایل و حجاب چارقد | راهنمای خرید چادر و عبا',
  description:
    'مقالات تخصصی راهنمای انتخاب قد چادر، شناخت پارچه‌های کرپ و کن‌کن، اصول ست کردن عبا جده و نگهداری از لباس‌های مشکی در مجله حجاب‌سرای چارقد.',
};

export default function MagazinePage() {
  return <MagazineClient />;
}
