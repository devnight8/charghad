import type { MetadataRoute } from 'next';
import { fetchSiteSeo } from '@/lib/site-seo';

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://charghadhejab.com').replace(/\/$/, '');
const DEFAULT_DISALLOW = ['/admin', '/my-account', '/checkout', '/cart', '/track-order', '/wishlist', '/retry'];

type RobotRuleGroup = {
  userAgent: string[];
  allow: string[];
  disallow: string[];
};

function parseRobotsTxt(raw: string): { groups: RobotRuleGroup[]; sitemap?: string } {
  const groups: RobotRuleGroup[] = [];
  let current: RobotRuleGroup | null = null;
  let lastWasAgent = false;
  let sitemap: string | undefined;

  for (const rawLine of raw.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const colon = line.indexOf(':');
    if (colon === -1) continue;
    const key = line.slice(0, colon).trim().toLowerCase();
    const val = line.slice(colon + 1).trim();
    if (!val) continue;

    if (key === 'sitemap') {
      sitemap = val;
      lastWasAgent = false;
      continue;
    }

    if (key === 'user-agent') {
      if (!current || !lastWasAgent) {
        current = { userAgent: [], allow: [], disallow: [] };
        groups.push(current);
      }
      current.userAgent.push(val);
      lastWasAgent = true;
      continue;
    }

    if (key === 'allow' || key === 'disallow') {
      if (!current) {
        current = { userAgent: ['*'], allow: [], disallow: [] };
        groups.push(current);
      }
      if (key === 'allow') current.allow.push(val);
      else current.disallow.push(val);
      lastWasAgent = false;
    }
  }

  return { groups, sitemap };
}

export const revalidate = 3600;

export default async function robots(): Promise<MetadataRoute.Robots> {
  if (process.env.NEXT_PUBLIC_PREVIEW === 'true') {
    return { rules: { userAgent: '*', disallow: '/' } };
  }

  const seo = await fetchSiteSeo().catch(() => null);
  const customRaw = typeof seo?.robotsTxt === 'string' ? seo.robotsTxt.trim() : '';

  if (customRaw) {
    const parsed = parseRobotsTxt(customRaw);
    if (parsed.groups.length > 0) {
      let hasWildcard = false;
      const rules: Array<{ userAgent: string | string[]; allow?: string[]; disallow?: string[] }> =
        parsed.groups.map((g) => {
          const isWild = g.userAgent.includes('*');
          if (isWild) hasWildcard = true;
          return {
            userAgent: g.userAgent.length === 1 ? g.userAgent[0] : g.userAgent,
            ...(g.allow.length > 0 ? { allow: g.allow } : {}),
            disallow: isWild
              ? Array.from(new Set([...g.disallow, ...DEFAULT_DISALLOW]))
              : g.disallow,
          };
        });

      if (!hasWildcard) {
        rules.unshift({
          userAgent: '*',
          allow: ['/'],
          disallow: DEFAULT_DISALLOW,
        });
      }

      return {
        rules,
        sitemap: parsed.sitemap || `${SITE_URL}/sitemap.xml`,
      };
    }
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
