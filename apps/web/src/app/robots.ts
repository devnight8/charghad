import type { MetadataRoute } from 'next';
import { fetchSiteSeo } from '@/lib/site-seo';

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://charghadhejab.com').replace(/\/$/, '');
const DEFAULT_DISALLOW = ['/admin', '/my-account', '/checkout', '/cart', '/track-order', '/wishlist', '/retry'];

function parseRobotsTxt(raw: string): { allow: string[]; disallow: string[]; sitemap?: string } {
  const allow: string[] = [];
  const disallow: string[] = [];
  let sitemap: string | undefined;

  for (const rawLine of raw.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const colon = line.indexOf(':');
    if (colon === -1) continue;
    const key = line.slice(0, colon).trim().toLowerCase();
    const val = line.slice(colon + 1).trim();
    if (!val) continue;
    if (key === 'allow') allow.push(val);
    else if (key === 'disallow') disallow.push(val);
    else if (key === 'sitemap') sitemap = val;
  }

  return { allow, disallow, sitemap };
}

export default async function robots(): Promise<MetadataRoute.Robots> {
  if (process.env.NEXT_PUBLIC_PREVIEW === 'true') {
    return { rules: { userAgent: '*', disallow: '/' } };
  }

  const seo = await fetchSiteSeo().catch(() => null);
  const customRaw = typeof seo?.robotsTxt === 'string' ? seo.robotsTxt.trim() : '';

  if (customRaw) {
    const parsed = parseRobotsTxt(customRaw);
    const mergedDisallow = Array.from(new Set([...parsed.disallow, ...DEFAULT_DISALLOW]));
    return {
      rules: [
        {
          userAgent: '*',
          allow: parsed.allow.length > 0 ? parsed.allow : ['/'],
          disallow: mergedDisallow,
        },
      ],
      sitemap: parsed.sitemap || `${SITE_URL}/sitemap.xml`,
    };
  }

  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: DEFAULT_DISALLOW,
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
