import { pageContentKey, resolvePageContent, type PageContentSlug } from './page-content';

import { fetchSiteSettings } from './site-seo';

export async function fetchPageContent<S extends PageContentSlug>(slug: S) {
  const settings = await fetchSiteSettings();
  return resolvePageContent(slug, settings?.[pageContentKey(slug)]);
}
