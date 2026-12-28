export type SeoTemplateApplyMode = 'fallback' | 'all';

export interface SeoEntityTemplate {
  titlePrefix: string;
  titleSuffix: string;
  descPrefix: string;
  descSuffix: string;
  applyMode: SeoTemplateApplyMode;
  dedupe: boolean;
}

export interface SeoTemplatesConfig {
  products: SeoEntityTemplate;
  categories: SeoEntityTemplate;
  tags: SeoEntityTemplate;
}

export interface SeoTemplateVars {
  title: string;
  category?: string;
  brand?: string;
}

const DEFAULT_ENTITY_TEMPLATE: SeoEntityTemplate = {
  titlePrefix: '',
  titleSuffix: '',
  descPrefix: '',
  descSuffix: '',
  applyMode: 'fallback',
  dedupe: true,
};

export const DEFAULT_SEO_TEMPLATES: SeoTemplatesConfig = {
  products: { ...DEFAULT_ENTITY_TEMPLATE },
  categories: { ...DEFAULT_ENTITY_TEMPLATE },
  tags: { ...DEFAULT_ENTITY_TEMPLATE },
};

function parseEntityTemplate(raw: unknown): SeoEntityTemplate {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_ENTITY_TEMPLATE };
  const obj = raw as Record<string, unknown>;
  return {
    titlePrefix: typeof obj.titlePrefix === 'string' ? obj.titlePrefix : '',
    titleSuffix: typeof obj.titleSuffix === 'string' ? obj.titleSuffix : '',
    descPrefix: typeof obj.descPrefix === 'string' ? obj.descPrefix : '',
    descSuffix: typeof obj.descSuffix === 'string' ? obj.descSuffix : '',
    applyMode: obj.applyMode === 'all' ? 'all' : 'fallback',
    dedupe: obj.dedupe !== false,
  };
}

export function resolveSeoTemplates(raw: unknown): SeoTemplatesConfig {
  if (!raw || typeof raw !== 'object') {
    return {
      products: { ...DEFAULT_ENTITY_TEMPLATE },
      categories: { ...DEFAULT_ENTITY_TEMPLATE },
      tags: { ...DEFAULT_ENTITY_TEMPLATE },
    };
  }
  const obj = raw as Record<string, unknown>;
  return {
    products: parseEntityTemplate(obj.products),
    categories: parseEntityTemplate(obj.categories),
    tags: parseEntityTemplate(obj.tags),
  };
}

function normalizeWs(input: string): string {
  return input.replace(/\s+/g, ' ').trim();
}

export function replaceSeoVars(input: string, vars: SeoTemplateVars): string {
  const brand = (vars.brand ?? 'حجاب‌سرای چارقد').trim();
  return normalizeWs(
    input
      .replace(/\{title\}/g, vars.title.trim())
      .replace(/\{category\}/g, (vars.category ?? '').trim())
      .replace(/\{brand\}/g, brand),
  );
}

function stripLeadingSeparators(s: string): string {
  return s.replace(/^[\s|،,\-–—:]+/, '').trim();
}

function stripTrailingSeparators(s: string): string {
  return s.replace(/[\s|،,\-–—:]+$/, '').trim();
}

function alreadyHasPrefix(base: string, prefix: string): boolean {
  const b = normalizeWs(base).toLowerCase();
  const p = stripTrailingSeparators(normalizeWs(prefix)).toLowerCase();
  if (!p) return true;
  if (b.startsWith(p)) return true;
  // Common Persian e-commerce phrase swap: "خرید و قیمت" <-> "قیمت و خرید"
  if (p === 'خرید و قیمت' && b.startsWith('قیمت و خرید')) return true;
  if (p === 'قیمت و خرید' && b.startsWith('خرید و قیمت')) return true;
  return false;
}

function alreadyHasSuffix(base: string, suffix: string): boolean {
  const b = normalizeWs(base).toLowerCase();
  const s = stripLeadingSeparators(normalizeWs(suffix)).toLowerCase();
  if (!s) return true;
  if (b.endsWith(s)) return true;
  // Avoid duplicating brand if title already ends with brand name
  const bare = s.replace(/^\|?\s*/, '');
  if (bare && b.includes(bare)) return true;
  return false;
}

function joinPrefix(prefix: string, base: string): string {
  const p = prefix.trim();
  const b = base.trim();
  if (!p) return b;
  if (!b) return p;
  if (/[|\-–—:,،]$/.test(p)) return `${p} ${b}`;
  return `${p} ${b}`;
}

function joinSuffix(base: string, suffix: string): string {
  const b = base.trim();
  const s = suffix.trim();
  if (!s) return b;
  if (!b) return s;
  if (/^[|\-–—:,،]/.test(s)) return `${b} ${s}`;
  return `${b} ${s}`;
}

export function hasBrandInTitle(title: string, brand = 'حجاب‌سرای چارقد'): boolean {
  const normTitle = normalizeWs(title).toLowerCase();
  const normBrand = normalizeWs(brand).toLowerCase();
  if (normBrand && normTitle.includes(normBrand)) return true;
  if (normTitle.includes('| چارقد') || normTitle.includes('- چارقد')) return true;
  return false;
}

export function buildSeoTitle({
  manualTitle,
  fallbackBase,
  template,
  vars,
  titleTemplate,
}: {
  manualTitle?: string | null;
  fallbackBase: string;
  template: SeoEntityTemplate;
  vars: SeoTemplateVars;
  titleTemplate?: string;
}): { text: string; absolute: boolean } {
  const brand = (vars.brand ?? 'حجاب‌سرای چارقد').trim();
  const hasManual = Boolean(manualTitle && manualTitle.trim());
  let base = hasManual ? normalizeWs(manualTitle!) : normalizeWs(fallbackBase);

  const shouldApplyAffixes = hasManual ? template.applyMode === 'all' : true;
  const prefix = shouldApplyAffixes ? replaceSeoVars(template.titlePrefix, vars) : '';
  const suffix = shouldApplyAffixes ? replaceSeoVars(template.titleSuffix, vars) : '';

  if (prefix && (!template.dedupe || !alreadyHasPrefix(base, prefix))) {
    base = joinPrefix(prefix, base);
  }
  if (suffix && (!template.dedupe || !alreadyHasSuffix(base, suffix))) {
    base = joinSuffix(base, suffix);
  }

  const brandAlreadyPresent = hasBrandInTitle(base, brand);
  const suffixHasSep = Boolean(suffix && /^[|\-–—]/.test(suffix));
  const absolute = brandAlreadyPresent || suffixHasSep || Boolean(!titleTemplate?.includes('%s'));

  return { text: base, absolute };
}

export function formatTitleWithGlobalTemplate(
  resolved: { text: string; absolute: boolean },
  titleTemplate?: string,
): string {
  if (resolved.absolute || !titleTemplate || !titleTemplate.includes('%s')) return resolved.text;
  return titleTemplate.replace('%s', resolved.text);
}

export function buildSeoDescription({
  manualDesc,
  fallbackDesc,
  template,
  vars,
}: {
  manualDesc?: string | null;
  fallbackDesc: string;
  template: SeoEntityTemplate;
  vars: SeoTemplateVars;
}): string {
  const hasManual = Boolean(manualDesc && manualDesc.trim());
  let base = hasManual ? normalizeWs(manualDesc!) : normalizeWs(fallbackDesc);

  const shouldApplyAffixes = hasManual ? template.applyMode === 'all' : true;
  const prefix = shouldApplyAffixes ? replaceSeoVars(template.descPrefix, vars) : '';
  const suffix = shouldApplyAffixes ? replaceSeoVars(template.descSuffix, vars) : '';

  if (prefix && (!template.dedupe || !alreadyHasPrefix(base, prefix))) {
    base = joinPrefix(prefix, base);
  }
  if (suffix && (!template.dedupe || !alreadyHasSuffix(base, suffix))) {
    base = joinSuffix(base, suffix);
  }

  return normalizeWs(base);
}
