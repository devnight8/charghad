import type { Metadata } from 'next';
import { StorefrontEditLink } from '@/components/admin/StorefrontEditLink';
import { fetchPageContent } from '@/lib/page-content-api';
import { fetchSiteSettings } from '@/lib/site-seo';
import { buildLocalBusinessJsonLd, resolveLocalBusiness } from '@/lib/local-seo';
import { ContactUsClient } from './ContactUsClient';

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://charghadhejab.com').replace(/\/$/, '');

export const revalidate = 3600;

export const metadata: Metadata = {
  title: 'تماس با ما و پشتیبانی',
  description:
    'راه‌های ارتباط با حجاب‌سرای چارقد؛ آدرس فروشگاه حضوری در اهواز، شماره تماس پشتیبانی، ساعات پاسخگویی و مشاوره انتخاب قد و سایز چادر و عبا.',
  alternates: { canonical: '/contact-us' },
};

export default async function ContactUsPage() {
  const [content, settings] = await Promise.all([
    fetchPageContent('contact-us'),
    fetchSiteSettings(),
  ]);
  const general = settings?.general ?? {};
  const phone =
    typeof general.phonePrimary === 'string' && general.phonePrimary.trim()
      ? general.phonePrimary.trim()
      : typeof general.phone === 'string' && general.phone.trim()
        ? general.phone.trim()
        : undefined;
  const logoRaw = typeof general.logoUrl === 'string' && general.logoUrl.trim() ? general.logoUrl.trim() : '/images/logo.png';
  const logoUrl = /^https?:\/\//i.test(logoRaw) ? logoRaw : `${SITE_URL}${logoRaw.startsWith('/') ? '' : '/'}${logoRaw}`;
  const localBusinessSchema = buildLocalBusinessJsonLd({
    local: resolveLocalBusiness(settings?.seo?.localBusiness),
    siteUrl: SITE_URL,
    logoUrl,
    fallbackPhone: phone,
  });

  return (
    <>
      {localBusinessSchema && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(localBusinessSchema).replace(/</g, '\\u003c') }}
        />
      )}
      <StorefrontEditLink kind="page" slug="contact-us" />
      <ContactUsClient content={content} />
    </>
  );
}
