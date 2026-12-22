import { cache } from 'react';
import { readStorefront } from './storefront-read';

interface SiteSeoSettings {
  siteTitle?: string;
  titleTemplate?: string;
  metaDescription?: string;
  ogImage?: string;
  gscCode?: string;
  siteWideNoIndex?: boolean;
}

export const fetchSiteSettings = cache(async () => {
  const result = await readStorefront<{ settings?: Record<string, Record<string, unknown>> }>('settings', '/site-config', { revalidate: 30 });
  return result.ok ? result.data?.settings : undefined;
});

export async function fetchSiteSeo(): Promise<SiteSeoSettings> {
  const settings = await fetchSiteSettings();
  return (settings?.seo as SiteSeoSettings) ?? {};
}

export function isSiteNoIndex(seo: SiteSeoSettings): boolean {
  return process.env.NEXT_PUBLIC_PREVIEW === 'true' || seo.siteWideNoIndex === true;
}
