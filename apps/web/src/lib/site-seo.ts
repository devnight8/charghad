import { cache } from 'react';
import { readStorefront } from './storefront-read';
import type { SeoTemplatesConfig } from './seo-templates';
import type { LocalBusinessSettings } from './local-seo';
import type { ProductCanonicalSettings } from './product-canonicals';

interface SiteSeoSettings {
  siteTitle?: string;
  titleTemplate?: string;
  metaDescription?: string;
  ogImage?: string;
  gscCode?: string;
  gaId?: string;
  robotsTxt?: string;
  siteWideNoIndex?: boolean;
  templates?: Partial<SeoTemplatesConfig>;
  localBusiness?: Partial<LocalBusinessSettings>;
  canonical?: Partial<ProductCanonicalSettings>;
}

export const fetchSiteSettings = cache(async () => {
  const result = await readStorefront<{ settings?: Record<string, Record<string, unknown>> }>('settings', '/site-config', { revalidate: 120 });
  return result.ok ? result.data?.settings : undefined;
});

export async function fetchSiteSeo(): Promise<SiteSeoSettings> {
  const settings = await fetchSiteSettings();
  return (settings?.seo as SiteSeoSettings) ?? {};
}

export async function fetchSiteFavicon(): Promise<string> {
  const settings = await fetchSiteSettings();
  const raw = settings?.general?.faviconUrl;
  return typeof raw === 'string' && raw.trim().length > 0 ? raw.trim() : '';
}

export function isSiteNoIndex(seo: SiteSeoSettings): boolean {
  return process.env.NEXT_PUBLIC_PREVIEW === 'true' || seo.siteWideNoIndex === true;
}
