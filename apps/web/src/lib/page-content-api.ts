import { pageContentKey, resolvePageContent, type PageContentSlug } from './page-content';

const API_BASE = process.env.SERVER_API_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

export async function fetchPageContent<S extends PageContentSlug>(slug: S) {
  try {
    const response = await fetch(`${API_BASE}/site-config`, { cache: 'no-store' });
    if (response.ok) {
      const { settings } = await response.json();
      return resolvePageContent(slug, settings?.[pageContentKey(slug)]);
    }
  } catch {
    // Keep the built-in page text available when the API is offline.
  }
  return resolvePageContent(slug);
}
