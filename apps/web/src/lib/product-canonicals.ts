export interface ProductCanonicalSettings {
  /** When true, un-ignored auto-detected sibling groups canonicalize to their master automatically. */
  autoDetectEnabled: boolean;
  /** When true, sibling color/height chips appear on product pages inside a canonical group. */
  showSiblingLinks: boolean;
  /** When true, products whose canonical points elsewhere are omitted from sitemap.xml. */
  excludeFromSitemap: boolean;
  /** Explicit per-product canonical target: key = child slug, value = master slug OR path/URL. */
  overrides: Record<string, string>;
  /** Preferred master slug for a detected base-title group key. */
  groupMasters: Record<string, string>;
  /** Detected base-title group keys ignored by the admin. */
  ignoredGroups: string[];
}

export const DEFAULT_CANONICAL_SETTINGS: ProductCanonicalSettings = {
  autoDetectEnabled: false,
  showSiblingLinks: true,
  excludeFromSitemap: true,
  overrides: {},
  groupMasters: {},
  ignoredGroups: [],
};

export interface CanonicalProductLite {
  slug: string;
  title: string;
  status?: string;
  totalStock?: number;
  basePrice?: number;
  seoTitle?: string | null;
  seoDescription?: string | null;
  imageUrl?: string | null;
}

export interface DetectedCanonicalGroup {
  baseKey: string;
  baseTitle: string;
  suggestedMasterSlug: string;
  masterSlug: string;
  ignored: boolean;
  members: Array<CanonicalProductLite & { variantLabel: string; isMaster: boolean; score: number }>;
}

export interface ResolvedCanonical {
  canonicalPath: string;
  canonicalUrl: string;
  targetSlug: string | null;
  source: 'self' | 'manual' | 'auto' | 'custom';
  isSelf: boolean;
  warning?: string;
}

export interface SiblingProductLink {
  slug: string;
  title: string;
  label: string;
  isMaster: boolean;
  isCurrent: boolean;
  inStock: boolean;
  imageUrl?: string | null;
}

function normalizeStringMap(raw: unknown): Record<string, string> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    const key = String(k || '').trim();
    const val = typeof v === 'string' ? v.trim() : '';
    if (key && val) out[key] = val;
  }
  return out;
}

export function resolveCanonicalSettings(raw?: unknown): ProductCanonicalSettings {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {
      ...DEFAULT_CANONICAL_SETTINGS,
      overrides: {},
      groupMasters: {},
      ignoredGroups: [],
    };
  }
  const src = raw as Partial<ProductCanonicalSettings>;
  return {
    autoDetectEnabled: src.autoDetectEnabled === true,
    showSiblingLinks: src.showSiblingLinks !== false,
    excludeFromSitemap: src.excludeFromSitemap !== false,
    overrides: normalizeStringMap(src.overrides),
    groupMasters: normalizeStringMap(src.groupMasters),
    ignoredGroups: Array.isArray(src.ignoredGroups)
      ? Array.from(new Set(src.ignoredGroups.map((x) => String(x || '').trim()).filter(Boolean)))
      : [],
  };
}

function normalizePersianText(input: string): string {
  return input
    .replace(/ي/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/ة/g, 'ه')
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[\u200c\u200e\u200f]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

// Longest-first so compound color names match cleanly before shorter roots.
const COLOR_TERMS = [
  'آبی کاربنی',
  'آبی آسمانی',
  'آبی فیروزه ای',
  'آبی فیروزه‌ای',
  'آبی نفتی',
  'سبز یشمی',
  'سبز سدری',
  'سبز زیتونی',
  'سبز آبی',
  'مشکی جت',
  'مشکی پرکلاغی',
  'مشکی مات',
  'سرمه ای',
  'سورمه ای',
  'قهوه ای',
  'نسکافه ای',
  'نقره ای',
  'فیروزه ای',
  'پسته ای',
  'ذغالی',
  'زغالی',
  'شکلاتی',
  'کالباسی',
  'بادمجانی',
  'آلبالویی',
  'ارغوانی',
  'نارنجی',
  'خاکستری',
  'استخوانی',
  'صورتی',
  'سرخابی',
  'زرشکی',
  'طلایی',
  'خردلی',
  'رزگلد',
  'گلبهی',
  'هلویی',
  'نباتی',
  'عنابی',
  'عسلی',
  'بنفش',
  'یاسی',
  'آجری',
  'طوسی',
  'شیری',
  'سفید',
  'مشکی',
  'قرمز',
  'خاکی',
  'دودی',
  'کاربنی',
  'یشمی',
  'سدری',
  'زیتونی',
  'مسی',
  'کرم',
  'بژ',
  'سبز',
  'آبی',
  'زرد',
].sort((a, b) => b.length - a.length);

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const COLOR_PATTERN = new RegExp(
  `(?:^|[\\s(\\-–—،,/]+)(?:رنگ\\s+)?(${COLOR_TERMS.map((c) => escapeRegex(normalizePersianText(c))).join('|')})(?=$|[\\s)\\-–—،,/]+)`,
  'g',
);

const HEIGHT_SIZE_PATTERN =
  /(?:^|[\s(\-–—،,/]+)((?:قد|سایز)\s*(?:فری\s*سایز|\d{1,3}(?:\s*سانت(?:ی\s*متر)?)?)|فری\s*سایز|قد\s*(?:کوتاه|بلند|متوسط)|سایز\s*(?:بزرگ|کوچک|مناسب|[XSML]{1,3}))(?=$|[\s)\-–—،,/]+)/gi;

const TRAILING_HEIGHT_NUM_PATTERN = /(?:[\s(\-–—،,/]+)(1[4-9][0-9])(?=$|[\s)\-–—،,/]*$)/;

export interface ParsedBaseTitle {
  baseKey: string;
  baseTitle: string;
  variantLabel: string;
}

export function extractBaseTitle(title: string): ParsedBaseTitle {
  const normalized = normalizePersianText(title);
  const extracted: string[] = [];

  let stripped = normalized.replace(HEIGHT_SIZE_PATTERN, (_m, tok: string) => {
    extracted.push(tok.trim());
    return ' ';
  });

  stripped = stripped.replace(COLOR_PATTERN, (_m, tok: string) => {
    extracted.push(`رنگ ${tok.trim()}`);
    return ' ';
  });

  const numMatch = stripped.match(TRAILING_HEIGHT_NUM_PATTERN);
  if (numMatch && numMatch[1]) {
    extracted.push(`قد ${numMatch[1]}`);
    stripped = stripped.replace(TRAILING_HEIGHT_NUM_PATTERN, ' ');
  }

  // Clean empty parens & dangling punctuation
  const cleaned = stripped
    .replace(/\(\s*\)/g, ' ')
    .replace(/\[\s*\]/g, ' ')
    .replace(/[|،,]+/g, ' ')
    .replace(/[\-–—]+\s*$/g, ' ')
    .replace(/^\s*[\-–—]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const baseKey = cleaned
    .toLowerCase()
    .replace(/[^\u0600-\u06FFa-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  return {
    baseKey,
    baseTitle: cleaned || normalized,
    variantLabel: Array.from(new Set(extracted)).join(' · '),
  };
}

function productMasterScore(p: CanonicalProductLite): number {
  let score = 0;
  if ((p.totalStock ?? 0) > 0) score += 100;
  if ((p.basePrice ?? 0) > 0) score += 20;
  if (p.seoTitle && p.seoTitle.trim()) score += 20;
  if (p.seoDescription && p.seoDescription.trim()) score += 20;
  score += Math.min(30, p.totalStock ?? 0);
  // Slightly prefer shorter, cleaner canonical slugs on ties
  score += Math.max(0, 10 - Math.floor(p.slug.length / 8));
  return score;
}

function isPublished(p: CanonicalProductLite): boolean {
  return !p.status || p.status === 'PUBLISHED';
}

export function detectCanonicalGroups(
  products: CanonicalProductLite[],
  settings: ProductCanonicalSettings,
): DetectedCanonicalGroup[] {
  const buckets = new Map<
    string,
    { baseTitle: string; members: Array<CanonicalProductLite & { variantLabel: string; score: number }> }
  >();

  for (const prod of products) {
    if (!prod.slug || !prod.title || !isPublished(prod)) continue;
    const parsed = extractBaseTitle(prod.title);
    // Only group when stripping actually identified a color/size/height token
    // OR when two titles normalize identically.
    if (!parsed.baseKey || parsed.baseKey.length < 4) continue;
    const bucket = buckets.get(parsed.baseKey) ?? { baseTitle: parsed.baseTitle, members: [] };
    bucket.members.push({
      ...prod,
      variantLabel: parsed.variantLabel,
      score: productMasterScore(prod),
    });
    buckets.set(parsed.baseKey, bucket);
  }

  const ignoredSet = new Set(settings.ignoredGroups);
  const groups: DetectedCanonicalGroup[] = [];

  for (const [baseKey, bucket] of buckets.entries()) {
    if (bucket.members.length < 2) continue;
    const sorted = [...bucket.members].sort((a, b) => b.score - a.score || a.slug.localeCompare(b.slug));
    const suggestedMasterSlug = sorted[0].slug;
    const preferred = settings.groupMasters[baseKey];
    const validPreferred = preferred && sorted.some((m) => m.slug === preferred);
    const masterSlug = validPreferred ? preferred : suggestedMasterSlug;

    groups.push({
      baseKey,
      baseTitle: bucket.baseTitle,
      suggestedMasterSlug,
      masterSlug,
      ignored: ignoredSet.has(baseKey),
      members: sorted.map((m) => ({
        ...m,
        isMaster: m.slug === masterSlug,
      })),
    });
  }

  return groups.sort((a, b) => b.members.length - a.members.length || a.baseTitle.localeCompare(b.baseTitle, 'fa'));
}

function parseTargetSlug(target: string, siteUrl: string): { slug: string | null; isCustomUrl: boolean } {
  const clean = target.trim();
  if (!clean) return { slug: null, isCustomUrl: false };

  // Bare slug
  if (!clean.includes('/') && !/^https?:\/\//i.test(clean)) {
    return { slug: clean, isCustomUrl: false };
  }

  // Relative /product/<slug>
  const relMatch = clean.match(/^\/product\/([^/?#]+)\/?$/i);
  if (relMatch?.[1]) {
    try {
      return { slug: decodeURIComponent(relMatch[1]), isCustomUrl: false };
    } catch {
      return { slug: relMatch[1], isCustomUrl: false };
    }
  }

  // Absolute URL pointing to our own /product/<slug>
  const normalizedSite = siteUrl.replace(/\/+$/, '');
  if (/^https?:\/\//i.test(clean) && clean.toLowerCase().startsWith(normalizedSite.toLowerCase() + '/product/')) {
    const rest = clean.slice(normalizedSite.length);
    const absMatch = rest.match(/^\/product\/([^/?#]+)\/?$/i);
    if (absMatch?.[1]) {
      try {
        return { slug: decodeURIComponent(absMatch[1]), isCustomUrl: false };
      } catch {
        return { slug: absMatch[1], isCustomUrl: false };
      }
    }
  }

  return { slug: null, isCustomUrl: true };
}

export function resolveProductCanonical(
  productSlug: string,
  allProducts: CanonicalProductLite[],
  settings: ProductCanonicalSettings,
  siteUrl = 'https://charghadhejab.com',
): ResolvedCanonical {
  const base = siteUrl.replace(/\/+$/, '');
  const selfPath = `/product/${productSlug}`;
  const selfResult = (warning?: string): ResolvedCanonical => ({
    canonicalPath: selfPath,
    canonicalUrl: `${base}${selfPath}`,
    targetSlug: null,
    source: 'self',
    isSelf: true,
    ...(warning ? { warning } : {}),
  });

  const bySlug = new Map<string, CanonicalProductLite>();
  for (const p of allProducts) {
    if (p.slug) bySlug.set(p.slug, p);
  }
  const hasDirectory = bySlug.size > 0;

  // 1) Explicit manual override (with chain/loop/draft safety)
  const rawManual = settings.overrides[productSlug];
  if (rawManual && rawManual.trim()) {
    const parsed = parseTargetSlug(rawManual, base);
    if (parsed.isCustomUrl) {
      const normalizedUrl = /^https?:\/\//i.test(rawManual.trim())
        ? rawManual.trim()
        : `${base}${rawManual.trim().startsWith('/') ? '' : '/'}${rawManual.trim()}`;
      return {
        canonicalPath: rawManual.trim().startsWith('/') ? rawManual.trim() : normalizedUrl,
        canonicalUrl: normalizedUrl,
        targetSlug: null,
        source: 'custom',
        isSelf: normalizedUrl.replace(/\/+$/, '') === `${base}${selfPath}`,
      };
    }

    if (parsed.slug) {
      if (parsed.slug === productSlug) {
        return selfResult();
      }
      // Follow chain up to 6 hops to prevent A -> B -> C or loops A -> B -> A
      const visited = new Set<string>([productSlug]);
      let currentTarget = parsed.slug;
      let hops = 0;
      let chained = false;
      while (hops < 6) {
        if (visited.has(currentTarget)) {
          return selfResult('حلقه کنونیکال شناسایی شد؛ به‌صورت خودکار به خود محصول برگشت.');
        }
        visited.add(currentTarget);
        const nextRaw = settings.overrides[currentTarget];
        if (!nextRaw) break;
        const nextParsed = parseTargetSlug(nextRaw, base);
        if (!nextParsed.slug || nextParsed.slug === currentTarget) break;
        currentTarget = nextParsed.slug;
        chained = true;
        hops += 1;
      }
      if (hasDirectory) {
        const targetProd = bySlug.get(currentTarget);
        if (!targetProd || !isPublished(targetProd)) {
          return selfResult('محصول مقصد منتشر نشده یا حذف شده است؛ به‌صورت امن به خود محصول برگشت.');
        }
      }
      const path = `/product/${currentTarget}`;
      return {
        canonicalPath: path,
        canonicalUrl: `${base}${path}`,
        targetSlug: currentTarget,
        source: 'manual',
        isSelf: false,
        ...(chained ? { warning: 'زنجیره کنونیکال شناسایی و به مقصد نهایی صاف شد.' } : {}),
      };
    }
  }

  // 2) Auto-detection mode (only when enabled explicitly by admin)
  if (settings.autoDetectEnabled && hasDirectory) {
    const groups = detectCanonicalGroups(allProducts, settings);
    for (const g of groups) {
      if (g.ignored) continue;
      if (g.members.some((m) => m.slug === productSlug)) {
        if (g.masterSlug === productSlug) return selfResult();
        const targetProd = bySlug.get(g.masterSlug);
        if (!targetProd || !isPublished(targetProd)) return selfResult();
        const path = `/product/${g.masterSlug}`;
        return {
          canonicalPath: path,
          canonicalUrl: `${base}${path}`,
          targetSlug: g.masterSlug,
          source: 'auto',
          isSelf: false,
        };
      }
    }
  }

  return selfResult();
}

/**
 * Returns a clean sibling group for UX navigation chips ("سایر رنگ‌ها / قدهای این مدل")
 * using either an explicit manual cluster (sharing the same master) or an un-ignored auto group.
 */
export function getSiblingProducts(
  productSlug: string,
  allProducts: CanonicalProductLite[],
  settings: ProductCanonicalSettings,
): { baseTitle: string; siblings: SiblingProductLink[] } | null {
  if (!settings.showSiblingLinks || allProducts.length < 2) return null;

  const bySlug = new Map<string, CanonicalProductLite>();
  for (const p of allProducts) {
    if (p.slug && isPublished(p)) bySlug.set(p.slug, p);
  }
  const current = bySlug.get(productSlug);
  if (!current) return null;

  // Resolve cluster root via manual overrides first
  const myResolved = resolveProductCanonical(productSlug, allProducts, { ...settings, autoDetectEnabled: false });
  const manualRootSlug = !myResolved.isSelf && myResolved.targetSlug ? myResolved.targetSlug : productSlug;

  const manualFamily = new Set<string>([manualRootSlug]);
  for (const [childSlug, rawTarget] of Object.entries(settings.overrides)) {
    if (!bySlug.has(childSlug)) continue;
    const childResolved = resolveProductCanonical(childSlug, allProducts, { ...settings, autoDetectEnabled: false });
    if (childResolved.targetSlug === manualRootSlug) {
      manualFamily.add(childSlug);
    }
  }

  if (manualFamily.size >= 2 && bySlug.has(manualRootSlug)) {
    const masterProd = bySlug.get(manualRootSlug)!;
    const masterBase = extractBaseTitle(masterProd.title).baseTitle;
    const siblings: SiblingProductLink[] = Array.from(manualFamily)
      .map((slug) => {
        const p = bySlug.get(slug)!;
        const parsed = extractBaseTitle(p.title);
        return {
          slug: p.slug,
          title: p.title,
          label: parsed.variantLabel || p.title,
          isMaster: p.slug === manualRootSlug,
          isCurrent: p.slug === productSlug,
          inStock: (p.totalStock ?? 0) > 0,
          imageUrl: p.imageUrl ?? null,
        };
      })
      .sort((a, b) => Number(b.isMaster) - Number(a.isMaster) || a.label.localeCompare(b.label, 'fa'));
    return { baseTitle: masterBase, siblings };
  }

  // Fall back to un-ignored auto-detected groups when auto-detect is enabled
  if (settings.autoDetectEnabled) {
    const groups = detectCanonicalGroups(allProducts, settings);
    const match = groups.find((g) => !g.ignored && g.members.some((m) => m.slug === productSlug));
    if (match && match.members.length >= 2) {
      return {
        baseTitle: match.baseTitle,
        siblings: match.members
          .map((m) => ({
            slug: m.slug,
            title: m.title,
            label: m.variantLabel || m.title,
            isMaster: m.slug === match.masterSlug,
            isCurrent: m.slug === productSlug,
            inStock: (m.totalStock ?? 0) > 0,
            imageUrl: m.imageUrl ?? null,
          }))
          .sort((a, b) => Number(b.isMaster) - Number(a.isMaster) || a.label.localeCompare(b.label, 'fa')),
      };
    }
  }

  return null;
}

/** Checks if adding override childSlug -> targetSlug would introduce a loop. */
export function wouldCreateCanonicalLoop(
  childSlug: string,
  targetRaw: string,
  overrides: Record<string, string>,
  siteUrl = 'https://charghadhejab.com',
): boolean {
  if (!childSlug || !targetRaw) return false;
  const start = parseTargetSlug(targetRaw, siteUrl);
  if (!start.slug) return false;
  if (childSlug === start.slug) return true;
  const visited = new Set<string>([childSlug]);
  let cur: string | null = start.slug;
  let hops = 0;
  while (cur && hops < 10) {
    if (visited.has(cur)) return true;
    visited.add(cur);
    const next = overrides[cur];
    if (!next) break;
    const parsed = parseTargetSlug(next, siteUrl);
    cur = parsed.slug;
    hops += 1;
  }
  return false;
}
