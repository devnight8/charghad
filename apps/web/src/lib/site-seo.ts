const API_BASE = process.env.SERVER_API_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

interface SiteSeoSettings {
  siteTitle?: string;
  titleTemplate?: string;
  metaDescription?: string;
  ogImage?: string;
  gscCode?: string;
  siteWideNoIndex?: boolean;
}

export async function fetchSiteSeo(): Promise<SiteSeoSettings> {
  try {
    const response = await fetch(`${API_BASE}/site-config`, { next: { revalidate: 30 } });
    if (response.ok) {
      const data = await response.json();
      return data?.settings?.seo ?? {};
    }
  } catch {
    // Keep using the normal SEO defaults when site configuration is unavailable.
  }
  return {};
}

export function isSiteNoIndex(seo: SiteSeoSettings): boolean {
  return process.env.NEXT_PUBLIC_PREVIEW === 'true' || seo.siteWideNoIndex === true;
}
