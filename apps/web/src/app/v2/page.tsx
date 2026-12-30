import type { Metadata } from 'next';
import { V2HomeClient } from '@/components/v2/V2HomeClient';
import { fetchMagazineArticles } from '@/lib/magazine-api';
import { fetchPageContent } from '@/lib/page-content-api';
import { StorefrontEditLink } from '@/components/admin/StorefrontEditLink';
import { fetchHomeCatalog } from '@/lib/home-catalog';

export const metadata: Metadata = {
  alternates: { canonical: '/' },
  robots: { index: false, follow: false },
};

export default async function V2HomePage() {
  const [articles, content, catalog] = await Promise.all([fetchMagazineArticles(), fetchPageContent('home'), fetchHomeCatalog()]);
  return (
    <>
      <StorefrontEditLink kind="page" slug="home" />
      <V2HomeClient articles={articles.slice(0, 4)} content={content} catalog={catalog} />
    </>
  );
}
