'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AdminSeoAuditSuite } from '@/components/admin/AdminSeoAuditSuite';
import { AdminSeoTemplatesSection } from '@/components/admin/AdminSeoTemplatesSection';
import { AdminLocalSeoSection } from '@/components/admin/AdminLocalSeoSection';
import { AdminSeoCanonicalsSection } from '@/components/admin/AdminSeoCanonicalsSection';
import { AdminStickySaveBar } from '@/components/admin/AdminStickySaveBar';
import { AdminSubTabs, useAdminSubTab } from '@/components/admin/AdminSubTabs';
import { DEFAULT_SEO_TEMPLATES, resolveSeoTemplates, type SeoTemplatesConfig } from '@/lib/seo-templates';
import { resolveLocalBusiness, type LocalBusinessSettings } from '@/lib/local-seo';
import { resolveCanonicalSettings, type ProductCanonicalSettings } from '@/lib/product-canonicals';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  Copy,
  Edit3,
  Eye,
  ExternalLink,
  FolderTree,
  Globe,
  GripVertical,
  Link2,
  Loader2,
  MapPin,
  Plus,
  RefreshCw,
  Save,
  Search,
  Sliders,
  Trash2,
  Video,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { CustomSelect } from '@/components/admin/CustomSelect';
import { FooterView } from '@/components/layout/FooterView';
import {
  DEFAULT_FOOTER_SERVICES,
  DEFAULT_FOOTER_SETTINGS,
  type FooterLayoutStyle,
  type LiveFooterLink,
  type LiveFooterServiceItem,
  type LiveFooterSettings,
  type LiveFooterSocialLink,
} from '@/context/SiteConfigContext';
import { useSiteConfig } from '@/context/SiteConfigContext';
import { FOOTER_SOCIAL_ICON_OPTIONS, FooterSocialIcon } from '@/components/shared/FooterSocialIcon';
import { AdminImageField } from './AdminImageField';
import { ProductRichTextEditor } from './ProductRichTextEditor';
import { SeoScoreAnalyzer } from './SeoScoreAnalyzer';

export interface AdminCategoryFaq {
  question: string;
  answer: string;
}

export interface AdminCategoryRow {
  id: string;
  name: string;
  slug: string;
  parentId?: string | null;
  imageUrl?: string | null;
  badgeText?: string | null;
  description?: string | null;
  seoTitle?: string | null;
  seoDescription?: string | null;
  seoH1?: string | null;
  seoFocusKeyword?: string | null;
  seoCanonical?: string | null;
  seoNoIndex?: boolean;
  seoFaqs?: AdminCategoryFaq[] | null;
  isFeatured: boolean;
  sortOrder: number;
  _count?: { products: number };
}

export interface AdminBlogPostRow {
  id: string;
  title: string;
  slug: string;
  excerpt?: string | null;
  content: string;
  coverImageUrl?: string | null;
  categoryName?: string | null;
  seoTitle?: string | null;
  seoDescription?: string | null;
  isPublished: boolean;
  createdAt: string;
}

export interface AdminVideoRow {
  id: string;
  title: string;
  customerName?: string;
  city?: string;
  quote?: string;
  duration?: string | null;
  videoUrl: string;
  posterUrl: string;
  productTitle?: string;
  productSlug?: string;
  rating?: number;
  sortOrder?: number;
  isActive?: boolean;
}

const FOOTER_COLOR_FIELDS: {
  key: Exclude<keyof LiveFooterSettings, 'guideLinks' | 'socialLinks'>;
  label: string;
}[] = [
  { key: 'contactBarBackgroundColor', label: 'پس‌زمینه نوار تماس و شبکه‌ها' },
  { key: 'contactBarTextColor', label: 'متن نوار تماس' },
  { key: 'contactBarBorderColor', label: 'خط دور نوار تماس' },
  { key: 'footerBackgroundColor', label: 'پس‌زمینه فوتر' },
  { key: 'footerTextColor', label: 'رنگ متن فوتر' },
  { key: 'footerHeadingColor', label: 'رنگ عنوان‌های فوتر' },
  { key: 'accentColor', label: 'رنگ تأکیدی آیکون‌ها' },
  { key: 'trustBadgeBackgroundColor', label: 'پس‌زمینه نشان اعتماد' },
  { key: 'trustBadgeBorderColor', label: 'خط دور نشان اعتماد' },
  { key: 'copyrightBackgroundColor', label: 'پس‌زمینه نوار کپی‌رایت' },
  { key: 'copyrightTextColor', label: 'متن نوار کپی‌رایت' },
];

export interface AdminRedirectItem {
  id: string;
  fromPath?: string;
  toPath?: string;
  statusCode?: number;
  from_path?: string;
  to_path?: string;
  status_code?: number;
}

function SerpPreviewCard({
  title,
  description,
  slugPath,
}: {
  title: string;
  description: string;
  slugPath: string;
}) {
  const titleLen = title.length;
  const descLen = description.length;
  return (
    <div className="rounded-2xl border border-stone-200 bg-[#FAFAF9] p-4">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold text-stone-500">
        <span className="flex items-center gap-1.5">
          <Search className="h-3.5 w-3.5 shrink-0 text-[var(--brand-primary)]" />
          پیش‌نمایش زنده نتیجه گوگل (Google SERP)
        </span>
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`rounded-md px-2 py-0.5 text-[10px] ${
              titleLen > 0 && titleLen <= 60
                ? 'bg-emerald-50 text-emerald-700'
                : 'bg-amber-50 text-amber-700'
            }`}
          >
            عنوان: {titleLen}/60
          </span>
          <span
            className={`rounded-md px-2 py-0.5 text-[10px] ${
              descLen > 0 && descLen <= 160
                ? 'bg-emerald-50 text-emerald-700'
                : 'bg-amber-50 text-amber-700'
            }`}
          >
            متا: {descLen}/160
          </span>
        </div>
      </div>

      <div className="rounded-xl border border-stone-200/70 bg-white p-3.5 sm:p-4">
        <div className="break-all text-[11px] text-stone-500" dir="ltr">
          https://charghadhejab.com{slugPath}
        </div>
        <div className="mt-1 text-base font-bold text-[#1a0dab]">
          {title || 'حجاب‌سرای چارقد | فروشگاه تخصصی چادر مشکی، عبا و روسری'}
        </div>
        <p className="mt-1 line-clamp-2 text-xs leading-6 text-[#4d5156]">
          {description ||
            'خرید اینترنتی انواع چادر مشکی مجلسی، عبا جده، مانتو عبایی و شال و روسری با ضمانت اصالت پارچه و ارسال سریع به سراسر ایران.'}
        </p>
      </div>
    </div>
  );
}

/* ==========================================
   1. GLOBAL SEO STUDIO TAB
========================================== */
export function AdminSeoStudioTab({
  settings,
  settingsStatus = 'ready',
  onRetrySettings,
  redirects,
  apiBase,
  token,
  onRefresh,
  onSaved,
}: {
  settings: Record<string, Record<string, unknown>>;
  settingsStatus?: 'loading' | 'ready' | 'error';
  onRetrySettings?: () => void;
  redirects: AdminRedirectItem[];
  apiBase: string;
  token: string;
  onRefresh: () => void;
  onSaved?: (key: string, value: Record<string, unknown>) => void;
}) {
  const initialSeo = (settings.seo || {}) as Record<string, unknown>;
  const hydratedFromServerRef = useRef(false);
  const [siteTitle, setSiteTitle] = useState(
    String(initialSeo.siteTitle || 'حجاب‌سرای چارقد | فروشگاه تخصصی چادر، عبا و روسری'),
  );
  const [titleTemplate, setTitleTemplate] = useState(
    String(initialSeo.titleTemplate || '%s | حجاب‌سرای چارقد'),
  );
  const [metaDescription, setMetaDescription] = useState(
    String(
      initialSeo.metaDescription ||
        'خرید اینترنتی چادر مشکی، عبا جده، مانتو عبایی و روسری ابریشم با ضمانت اصالت پارچه، دوخت مزونی و ارسال سریع به سراسر ایران.',
    ),
  );
  const [gscCode, setGscCode] = useState(String(initialSeo.gscCode || ''));
  const [gaId, setGaId] = useState(String(initialSeo.gaId || ''));
  const [ogImage, setOgImage] = useState(String(initialSeo.ogImage || '/images/mag/chador-size-guide.webp'));
  const [siteWideNoIndex, setSiteWideNoIndex] = useState(initialSeo.siteWideNoIndex === true);
  const [robotsTxt, setRobotsTxt] = useState(
    String(
      initialSeo.robotsTxt ||
        'User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /my-account\nSitemap: https://charghadhejab.com/sitemap.xml',
    ),
  );
  const [seoTemplates, setSeoTemplates] = useState<SeoTemplatesConfig>(() =>
    resolveSeoTemplates(initialSeo.templates),
  );
  const [localBusiness, setLocalBusiness] = useState<LocalBusinessSettings>(() =>
    resolveLocalBusiness(initialSeo.localBusiness),
  );
  const [canonicalSettings, setCanonicalSettings] = useState<ProductCanonicalSettings>(() =>
    resolveCanonicalSettings(initialSeo.canonical),
  );
  const [saving, setSaving] = useState(false);

  const buildSeoPayloadSnapshot = (src: {
    siteTitle: string;
    titleTemplate: string;
    metaDescription: string;
    gscCode: string;
    gaId: string;
    ogImage: string;
    robotsTxt: string;
    siteWideNoIndex: boolean;
    templates: SeoTemplatesConfig;
    localBusiness: LocalBusinessSettings;
    canonical: ProductCanonicalSettings;
  }) => JSON.stringify(src);

  const [savedSeoSnapshot, setSavedSeoSnapshot] = useState<string>(() =>
    buildSeoPayloadSnapshot({
      siteTitle: String(initialSeo.siteTitle || 'حجاب‌سرای چارقد | فروشگاه تخصصی چادر، عبا و روسری'),
      titleTemplate: String(initialSeo.titleTemplate || '%s | حجاب‌سرای چارقد'),
      metaDescription: String(
        initialSeo.metaDescription ||
          'خرید اینترنتی چادر مشکی، عبا جده، مانتو عبایی و روسری ابریشم با ضمانت اصالت پارچه، دوخت مزونی و ارسال سریع به سراسر ایران.',
      ),
      gscCode: String(initialSeo.gscCode || ''),
      gaId: String(initialSeo.gaId || ''),
      ogImage: String(initialSeo.ogImage || '/images/mag/chador-size-guide.webp'),
      robotsTxt: String(
        initialSeo.robotsTxt ||
          'User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /my-account\nSitemap: https://charghadhejab.com/sitemap.xml',
      ),
      siteWideNoIndex: initialSeo.siteWideNoIndex === true,
      templates: resolveSeoTemplates(initialSeo.templates),
      localBusiness: resolveLocalBusiness(initialSeo.localBusiness),
      canonical: resolveCanonicalSettings(initialSeo.canonical),
    }),
  );

  const currentSeoSnapshot = buildSeoPayloadSnapshot({
    siteTitle,
    titleTemplate,
    metaDescription,
    gscCode,
    gaId,
    ogImage,
    robotsTxt,
    siteWideNoIndex,
    templates: seoTemplates,
    localBusiness,
    canonical: canonicalSettings,
  });
  const isSeoDirty = currentSeoSnapshot !== savedSeoSnapshot;
  const settingsReady = settingsStatus === 'ready';

  // Redirects (301 / 302 / 307 / 308 / 410)
  const [fromPath, setFromPath] = useState('');
  const [toPath, setToPath] = useState('');
  const [statusCode, setStatusCode] = useState('301');

  // Sub-tab navigation (persisted in ?seoTab=... + lazy mount for heavy tabs)
  type SeoSubTab = 'general' | 'templates' | 'local' | 'canonicals' | 'redirects' | 'audit';
  const VALID_SEO_SUB_TABS: SeoSubTab[] = ['general', 'templates', 'local', 'canonicals', 'redirects', 'audit'];
  const [seoSubTab, setSeoSubTab] = useState<SeoSubTab>('general');
  const [visitedSeoTabs, setVisitedSeoTabs] = useState<Set<SeoSubTab>>(() => new Set<SeoSubTab>(['general']));

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const raw = params.get('seoTab') as SeoSubTab | null;
      if (raw && VALID_SEO_SUB_TABS.includes(raw)) {
        setSeoSubTab(raw);
        setVisitedSeoTabs((prev) => {
          if (prev.has(raw)) return prev;
          const next = new Set(prev);
          next.add(raw);
          return next;
        });
      }
    } catch {
      // ignore URL parsing issues
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const switchSeoSubTab = useCallback((nextTab: SeoSubTab) => {
    setSeoSubTab(nextTab);
    setVisitedSeoTabs((prev) => {
      if (prev.has(nextTab)) return prev;
      const next = new Set(prev);
      next.add(nextTab);
      return next;
    });
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('seoTab', nextTab);
      window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash);
    } catch {
      // ignore history errors
    }
  }, []);

  const dirtyByTab = useMemo(() => {
    let saved: Record<string, unknown> = {};
    try {
      saved = JSON.parse(savedSeoSnapshot) as Record<string, unknown>;
    } catch {
      saved = {};
    }
    const generalDirty =
      siteTitle !== saved.siteTitle ||
      titleTemplate !== saved.titleTemplate ||
      metaDescription !== saved.metaDescription ||
      gscCode !== saved.gscCode ||
      gaId !== saved.gaId ||
      ogImage !== saved.ogImage ||
      robotsTxt !== saved.robotsTxt ||
      siteWideNoIndex !== saved.siteWideNoIndex;
    const templatesDirty = JSON.stringify(seoTemplates) !== JSON.stringify(saved.templates);
    const localDirty = JSON.stringify(localBusiness) !== JSON.stringify(saved.localBusiness);
    const canonicalsDirty = JSON.stringify(canonicalSettings) !== JSON.stringify(saved.canonical);
    return { general: generalDirty, templates: templatesDirty, local: localDirty, canonicals: canonicalsDirty };
  }, [
    savedSeoSnapshot,
    siteTitle,
    titleTemplate,
    metaDescription,
    gscCode,
    gaId,
    ogImage,
    robotsTxt,
    siteWideNoIndex,
    seoTemplates,
    localBusiness,
    canonicalSettings,
  ]);

  const dirtyTabLabels = [
    dirtyByTab.general ? 'عمومی و گوگل' : null,
    dirtyByTab.templates ? 'الگوهای خودکار' : null,
    dirtyByTab.local ? 'سئوی محلی' : null,
    dirtyByTab.canonicals ? 'کنونیکال محصولات' : null,
  ].filter(Boolean) as string[];

  useEffect(() => {
    if (settingsStatus !== 'ready') return;
    // Never overwrite unsaved user edits during background revalidation once hydrated
    if (hydratedFromServerRef.current && isSeoDirty) return;

    const s = (settings.seo || {}) as Record<string, unknown>;
    const nextSiteTitle =
      typeof s.siteTitle === 'string' && s.siteTitle.trim()
        ? s.siteTitle
        : 'حجاب‌سرای چارقد | فروشگاه تخصصی چادر، عبا و روسری';
    const nextTitleTemplate =
      typeof s.titleTemplate === 'string' && s.titleTemplate.trim()
        ? s.titleTemplate
        : '%s | حجاب‌سرای چارقد';
    const nextMetaDescription =
      typeof s.metaDescription === 'string' && s.metaDescription.trim()
        ? s.metaDescription
        : 'خرید اینترنتی چادر مشکی، عبا جده، مانتو عبایی و روسری ابریشم با ضمانت اصالت پارچه، دوخت مزونی و ارسال سریع به سراسر ایران.';
    const nextGscCode = typeof s.gscCode === 'string' ? s.gscCode : '';
    const nextGaId = typeof s.gaId === 'string' ? s.gaId : '';
    const nextOgImage =
      typeof s.ogImage === 'string' && s.ogImage.trim()
        ? s.ogImage
        : '/images/mag/chador-size-guide.webp';
    const nextRobotsTxt =
      typeof s.robotsTxt === 'string' && s.robotsTxt.trim()
        ? s.robotsTxt
        : 'User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /my-account\nSitemap: https://charghadhejab.com/sitemap.xml';
    const nextSiteWideNoIndex = s.siteWideNoIndex === true;
    const nextTemplates = resolveSeoTemplates(s.templates);
    const nextLocal = resolveLocalBusiness(s.localBusiness);
    const nextCanonical = resolveCanonicalSettings(s.canonical);

    setSiteTitle(nextSiteTitle);
    setTitleTemplate(nextTitleTemplate);
    setMetaDescription(nextMetaDescription);
    setGscCode(nextGscCode);
    setGaId(nextGaId);
    setOgImage(nextOgImage);
    setRobotsTxt(nextRobotsTxt);
    setSiteWideNoIndex(nextSiteWideNoIndex);
    setSeoTemplates(nextTemplates);
    setLocalBusiness(nextLocal);
    setCanonicalSettings(nextCanonical);

    setSavedSeoSnapshot(
      buildSeoPayloadSnapshot({
        siteTitle: nextSiteTitle,
        titleTemplate: nextTitleTemplate,
        metaDescription: nextMetaDescription,
        gscCode: nextGscCode,
        gaId: nextGaId,
        ogImage: nextOgImage,
        robotsTxt: nextRobotsTxt,
        siteWideNoIndex: nextSiteWideNoIndex,
        templates: nextTemplates,
        localBusiness: nextLocal,
        canonical: nextCanonical,
      }),
    );
    hydratedFromServerRef.current = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings.seo, settingsStatus]);

  const persistSeo = async (overrideTemplates?: SeoTemplatesConfig, overrideCanonical?: ProductCanonicalSettings) => {
    if (!settingsReady) {
      toast.error('تنظیمات سئو هنوز از سرور دریافت نشده است؛ لطفاً چند لحظه صبر کنید یا بروزرسانی را بزنید.');
      return;
    }
    const wasNoIndex = settings.seo?.siteWideNoIndex === true;
    if (siteWideNoIndex && !wasNoIndex) {
      const ok = window.confirm(
        '⚠️ هشدار جدی سئو:\nبا فعال کردن حالت «نوایندکس (Noindex)»، کل صفحات فروشگاه از نتایج گوگل خارج می‌شوند!\n\nآیا مطمئن هستید می‌خواهید کل سایت را Noindex کنید؟',
      );
      if (!ok) {
        setSiteWideNoIndex(false);
        return;
      }
    }

    setSaving(true);
    try {
      const nextSeo: Record<string, unknown> = {
        ...settings.seo,
        siteTitle: siteTitle.trim(),
        titleTemplate: titleTemplate.trim() || '%s | حجاب‌سرای چارقد',
        metaDescription: metaDescription.trim(),
        gscCode: gscCode.trim(),
        gaId: gaId.trim(),
        ogImage: ogImage.trim(),
        robotsTxt,
        siteWideNoIndex,
        templates: overrideTemplates ?? seoTemplates,
        localBusiness,
        canonical: overrideCanonical ?? canonicalSettings,
      };
      const res = await fetch(`${apiBase}/admin/settings`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
        body: JSON.stringify({
          key: 'seo',
          value: nextSeo,
        }),
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(typeof payload?.message === 'string' ? payload.message : 'ذخیره انجام نشد.');
      }
      const persisted = (payload?.value && typeof payload.value === 'object' ? payload.value : nextSeo) as Record<
        string,
        unknown
      >;
      setSavedSeoSnapshot(
        buildSeoPayloadSnapshot({
          siteTitle: siteTitle.trim(),
          titleTemplate: titleTemplate.trim() || '%s | حجاب‌سرای چارقد',
          metaDescription: metaDescription.trim(),
          gscCode: gscCode.trim(),
          gaId: gaId.trim(),
          ogImage: ogImage.trim(),
          robotsTxt,
          siteWideNoIndex,
          templates: overrideTemplates ?? seoTemplates,
          localBusiness,
          canonical: overrideCanonical ?? canonicalSettings,
        }),
      );
      onSaved?.('seo', persisted);
      // Clear Next.js ISR cache immediately so title/meta changes appear right away
      void fetch('/api/revalidate', {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + token },
      }).catch(() => {});
      window.dispatchEvent(new Event('site-config:refresh'));
      toast.success('تنظیمات سئو ذخیره و کش صفحات فوراً به‌روزرسانی شد.');
    } catch (err) {
      toast.error(err instanceof Error && err.message ? err.message : 'خطا در ذخیره تنظیمات سئو.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveSeo = async (e: React.FormEvent) => {
    e.preventDefault();
    await persistSeo();
  };

  const addRedirect = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = Number(statusCode) || 301;
    if (!fromPath.trim() || (code !== 410 && !toPath.trim())) {
      toast.error(code === 410 ? 'مسیر مبدأ را وارد کنید.' : 'مسیر قدیم و جدید را وارد کنید.');
      return;
    }
    const res = await fetch(`${apiBase}/admin/redirects`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
      body: JSON.stringify({ fromPath: fromPath.trim(), toPath: code === 410 ? '' : toPath.trim(), statusCode: code }),
    });
    if (res.ok) {
      toast.success(code === 410 ? 'وضعیت ۴۱۰ (حذف دائمی) ثبت شد.' : `ریدایرکت ${code} ثبت شد.`);
      setFromPath('');
      setToPath('');
      onRefresh();
    } else {
      const err = await res.json().catch(() => null);
      toast.error(typeof err?.message === 'string' ? err.message : 'ثبت ریدایرکت انجام نشد.');
    }
  };

  const deleteRedirect = async (id: string) => {
    try {
      const res = await fetch(`${apiBase}/admin/redirects/${id}`, {
        method: 'DELETE',
        headers: { Authorization: 'Bearer ' + token },
      });
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        toast.error(typeof err?.message === 'string' ? err.message : 'حذف ریدایرکت انجام نشد.');
        return;
      }
      toast.success('ریدایرکت حذف شد.');
      onRefresh();
    } catch {
      toast.error('خطا در ارتباط با سرور هنگام حذف ریدایرکت.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Live Server Sync Guard Banner */}
      {settingsStatus === 'loading' && (
        <div className="flex items-center gap-2.5 rounded-2xl border border-sky-200 bg-sky-50 px-5 py-3.5 text-xs font-bold text-sky-900">
          <Loader2 className="h-4 w-4 shrink-0 animate-spin text-sky-600" />
          در حال دریافت آخرین تنظیمات سئو از سرور... تا تکمیل بارگذاری، دکمه ذخیره برای جلوگیری از بازنویسی اطلاعات غیرفعال است.
        </div>
      )}
      {settingsStatus === 'error' && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-5 py-3.5 text-xs font-bold text-rose-900">
          <span className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600" />
            دریافت تنظیمات سئو از سرور با خطا روبه‌رو شد. برای جلوگیری از پاک شدن تنظیمات، ابتدا دوباره بارگذاری کنید.
          </span>
          {onRetrySettings && (
            <button
              type="button"
              onClick={onRetrySettings}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-rose-700"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              تلاش مجدد
            </button>
          )}
        </div>
      )}
      {settingsReady && siteWideNoIndex && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-amber-400 bg-amber-50 px-5 py-3.5 text-xs font-black text-amber-950">
          <span className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
            هشدار فعال بودن Noindex: کل صفحات فروشگاه در حالت «عدم ایندکس گوگل» قرار دارند!
          </span>
          <button
            type="button"
            onClick={() => setSiteWideNoIndex(false)}
            className="cursor-pointer rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
          >
            تغییر به ایندکس (Index)
          </button>
        </div>
      )}

      {/* 6-Tab Navigation Bar for SEO Studio */}
      <nav
        aria-label="بخش‌های سئو و متاتگ‌ها"
        className="flex items-center gap-1.5 overflow-x-auto rounded-3xl border border-stone-200/90 bg-white p-2 shadow-2xs"
      >
        {([
          { id: 'general', label: 'عمومی و گوگل', icon: Globe, dirty: dirtyByTab.general, warnNoIndex: settingsReady && siteWideNoIndex, count: undefined },
          { id: 'templates', label: 'الگوهای خودکار', icon: Sliders, dirty: dirtyByTab.templates, warnNoIndex: false, count: undefined },
          { id: 'local', label: 'سئوی محلی', icon: MapPin, dirty: dirtyByTab.local, warnNoIndex: false, count: undefined },
          { id: 'canonicals', label: 'کنونیکال محصولات', icon: FolderTree, dirty: dirtyByTab.canonicals, warnNoIndex: false, count: undefined },
          { id: 'redirects', label: 'ریدایرکت‌ها', icon: Link2, dirty: false, warnNoIndex: false, count: redirects.length },
          { id: 'audit', label: 'بررسی و ویرایش گروهی', icon: Search, dirty: false, warnNoIndex: false, count: undefined },
        ] as Array<{
          id: SeoSubTab;
          label: string;
          icon: React.ComponentType<{ className?: string }>;
          dirty: boolean;
          warnNoIndex: boolean;
          count?: number;
        }>).map((tab) => {
          const Icon = tab.icon;
          const active = seoSubTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => switchSeoSubTab(tab.id)}
              className={`relative inline-flex min-h-10 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-2xl px-3.5 py-2 text-xs font-bold transition ${
                active
                  ? 'bg-[var(--brand-primary)] text-white shadow-sm shadow-pink-500/20'
                  : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900'
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span>{tab.label}</span>
              {typeof tab.count === 'number' && tab.count > 0 && (
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-black tabular-nums leading-none ${
                    active ? 'bg-white/25 text-white' : 'bg-stone-100 text-stone-700'
                  }`}
                >
                  {tab.count.toLocaleString('fa-IR')}
                </span>
              )}
              {tab.warnNoIndex && (
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[9px] font-black leading-none ${
                    active ? 'bg-amber-300 text-amber-950' : 'bg-rose-100 text-rose-700'
                  }`}
                >
                  noindex
                </span>
              )}
              {settingsReady && tab.dirty && (
                <span
                  title="تغییر ذخیره‌نشده در این تب"
                  className={`h-2 w-2 shrink-0 rounded-full ${active ? 'bg-amber-200' : 'bg-amber-500'}`}
                />
              )}
            </button>
          );
        })}
      </nav>

      {/* TAB 1: General & Google (Sitemap/Robots strip + Global SEO Form) */}
      <div className={seoSubTab === 'general' ? 'space-y-6' : 'hidden'}>
      {/* Live Sitemap & Robots Status Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 px-5 py-3.5 text-xs">
        <div className="flex items-center gap-2 font-bold text-emerald-900">
          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          نقشه سایت خودکار (sitemap.xml) و robots.txt فعال هستند
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <a
            href="/sitemap.xml"
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-9 items-center gap-1 rounded-xl bg-white px-3 py-1.5 font-bold text-stone-800 shadow-2xs transition hover:text-[var(--brand-primary)]"
          >
            مشاهده sitemap.xml <ExternalLink className="h-3 w-3" />
          </a>
          <a
            href="/robots.txt"
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-9 items-center gap-1 rounded-xl bg-white px-3 py-1.5 font-bold text-stone-800 shadow-2xs transition hover:text-[var(--brand-primary)]"
          >
            مشاهده robots.txt <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      </div>

      {/* Main Global SEO Form */}
      <form
        noValidate
        onSubmit={handleSaveSeo}
        className="space-y-5 rounded-3xl border border-stone-200/90 bg-white p-6 shadow-2xs"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-4">
          <div>
            <h2 className="flex items-center gap-2 text-base font-black text-stone-900">
              <Globe className="h-5 w-5 text-[var(--brand-primary)]" />
              تنظیمات جامع سئو و متاتگ‌های کل سایت
            </h2>
            <p className="mt-0.5 text-xs text-stone-500">
              تغییرات شما مستقیماً در عنوان صفحات، متای گوگل، الگوها، سئوی محلی، کنونیکال و فایل robots.txt ذخیره می‌شود (با دکمه شناور پایین صفحه یا Ctrl+S).
            </p>
          </div>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <SerpPreviewCard title={siteTitle} description={metaDescription} slugPath="/" />
          {/* Open Graph / Telegram / WhatsApp Share Preview */}
          <div className="overflow-hidden rounded-2xl border border-stone-200 bg-stone-50">
            <div className="border-b border-stone-200/80 px-3 py-1.5 text-[10px] font-bold text-stone-500">
              پیش‌نمایش اشتراک‌گذاری (تلگرام / واتساپ / Open Graph)
            </div>
            <div className="flex gap-3 p-3">
              {ogImage ? (
                <img
                  src={ogImage}
                  alt="OG"
                  className="h-20 w-28 shrink-0 rounded-xl border border-stone-200 bg-white object-cover"
                />
              ) : (
                <div className="flex h-20 w-28 shrink-0 items-center justify-center rounded-xl bg-stone-200 text-[10px] font-bold text-stone-500">
                  بدون تصویر
                </div>
              )}
              <div className="min-w-0 space-y-1">
                <div className="text-[10px] font-bold text-sky-600" dir="ltr">charghadhejab.com</div>
                <div className="line-clamp-1 text-xs font-black text-stone-900">{siteTitle || 'حجاب‌سرای چارقد'}</div>
                <p className="line-clamp-2 text-[11px] leading-4 text-stone-500">
                  {metaDescription || 'توضیحات متا در اینجا نمایش داده می‌شود.'}
                </p>
              </div>
            </div>
          </div>
        </div>

        <fieldset className="space-y-3 rounded-2xl border border-stone-200 p-4">
          <legend className="px-2 text-sm font-black text-stone-900">وضعیت ایندکس کل سایت</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 ${!siteWideNoIndex ? 'border-emerald-500 bg-emerald-50' : 'border-stone-200'}`}>
              <input type="radio" name="site-indexing" checked={!siteWideNoIndex} onChange={() => setSiteWideNoIndex(false)} className="mt-1 accent-emerald-600" />
              <span className="space-y-1">
                <span className="block text-xs font-bold text-stone-900">ایندکس (Index)</span>
                <span className="block text-[11px] text-stone-600">اجازه نمایش صفحات عمومی در نتایج جستجو</span>
              </span>
            </label>
            <label className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 ${siteWideNoIndex ? 'border-amber-500 bg-amber-50' : 'border-stone-200'}`}>
              <input
                type="radio"
                name="site-indexing"
                checked={siteWideNoIndex}
                onChange={() => {
                  if (
                    window.confirm(
                      '⚠️ آیا مطمئن هستید؟ با ذخیره در حالت نوایندکس (Noindex)، تمام صفحات سایت از گوگل خارج می‌شوند.',
                    )
                  ) {
                    setSiteWideNoIndex(true);
                  }
                }}
                className="mt-1 accent-amber-600"
              />
              <span className="space-y-1">
                <span className="block text-xs font-bold text-stone-900">نوایندکس (Noindex)</span>
                <span className="block text-[11px] text-stone-600">درخواست حذف همه صفحات عمومی از نتایج جستجو پس از خزش مجدد</span>
              </span>
            </label>
          </div>
          <p className="text-[11px] text-stone-500">تغییر وضعیت پس از ذخیره و به‌روزرسانی کش سایت اعمال می‌شود.</p>
        </fieldset>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-bold text-stone-800">عنوان سئوی صفحه اصلی (Meta Title)</label>
            <input
              type="text"
              value={siteTitle}
              onChange={(e) => setSiteTitle(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-xs text-stone-900 outline-none focus:border-[var(--brand-primary)] focus:bg-white focus:ring-2 focus:ring-pink-500/15"
            />
            <p className="mt-1 text-[11px] text-stone-400">بهترین طول برای نمایش کامل در گوگل: ۵۰ تا ۶۰ کاراکتر</p>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-stone-800">الگوی عنوان سایر صفحات</label>
            <input
              type="text"
              value={titleTemplate}
              onChange={(e) => setTitleTemplate(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-xs text-stone-900 outline-none focus:border-[var(--brand-primary)] focus:bg-white"
            />
            <p className="mt-1 text-[11px] text-stone-400">نمونه: %s | حجاب‌سرای چارقد</p>
          </div>

          <div className="md:col-span-2">
            <label className="mb-1.5 block text-xs font-bold text-stone-800">توضیحات متای صفحه اصلی (Meta Description)</label>
            <textarea
              rows={2}
              value={metaDescription}
              onChange={(e) => setMetaDescription(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-xs leading-6 text-stone-900 outline-none focus:border-[var(--brand-primary)] focus:bg-white"
            />
            <p className="mt-1 text-[11px] text-stone-400">بهترین طول: ۱۲۰ تا ۱۵۵ کاراکتر شامل کلمات کلیدی اصلی</p>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-stone-800">کد تایید سرچ کنسول گوگل (Google Verification)</label>
            <input
              type="text"
              dir="ltr"
              value={gscCode}
              onChange={(e) => setGscCode(e.target.value)}
              placeholder="فقط مقدار داخل content=&quot;...&quot; (بدون google-site-verification=)"
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 font-mono text-xs text-stone-900 outline-none focus:border-[var(--brand-primary)] focus:bg-white"
            />
            <p className="mt-1 text-[11px] text-stone-400">مثال: فقط کد داخل <span dir="ltr" className="font-mono">content=&quot;...&quot;</span> را وارد کنید.</p>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-stone-800">شناسه Google Analytics / Tag Manager</label>
            <input
              type="text"
              dir="ltr"
              value={gaId}
              onChange={(e) => setGaId(e.target.value)}
              placeholder="G-XXXXXXXXXX یا GTM-XXXX"
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 font-mono text-xs text-stone-900 outline-none focus:border-[var(--brand-primary)] focus:bg-white"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-stone-800">تصویر پیش‌فرض اشتراک‌گذاری (OpenGraph Image)</label>
            <input
              type="text"
              dir="ltr"
              value={ogImage}
              onChange={(e) => setOgImage(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 font-mono text-xs text-stone-900 outline-none focus:border-[var(--brand-primary)] focus:bg-white"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-stone-800">قوانین فایل robots.txt</label>
            <textarea
              rows={3}
              dir="ltr"
              value={robotsTxt}
              onChange={(e) => setRobotsTxt(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2 font-mono text-[11px] text-stone-900 outline-none focus:border-[var(--brand-primary)] focus:bg-white"
            />
            <p className="mt-1 text-[10px] leading-4 text-stone-500">
              قفل ایمنی: مسیرهای <span dir="ltr" className="font-mono">/checkout, /cart, /track-order, /wishlist, /retry</span> همیشه به‌صورت خودکار مسدود می‌مانند.
            </p>
            <div className="mt-2 rounded-xl border border-stone-200/80 bg-stone-50 p-2.5">
              <div className="mb-1 flex items-center justify-between text-[10px] font-bold text-stone-500">
                <span>پیش‌نمایش خروجی زنده robots.txt</span>
                <a
                  href="https://charghadhejab.com/robots.txt"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[var(--brand-primary)] hover:underline"
                >
                  <ExternalLink className="h-3 w-3" />
                  <span>مشاهده فایل زنده</span>
                </a>
              </div>
              <pre dir="ltr" className="overflow-x-auto font-mono text-[10px] leading-4 text-stone-700">
                {(() => {
                  const protectedPaths = ['/admin', '/my-account', '/checkout', '/cart', '/track-order', '/wishlist', '/retry'];
                  const lines = robotsTxt.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
                  const disallows = new Set<string>();
                  let sitemapLine = 'Sitemap: https://charghadhejab.com/sitemap.xml';
                  for (const line of lines) {
                    const lower = line.toLowerCase();
                    if (lower.startsWith('disallow:')) disallows.add(line.slice(9).trim());
                    else if (lower.startsWith('sitemap:')) sitemapLine = line;
                  }
                  for (const p of protectedPaths) disallows.add(p);
                  return ['User-Agent: *', 'Allow: /', ...Array.from(disallows).filter(Boolean).map((p) => `Disallow: ${p}`), '', sitemapLine].join('\n');
                })()}
              </pre>
            </div>
          </div>
        </div>
      </form>
      </div>

      {/* TAB 5: Redirects & HTTP Status Manager (301 / 302 / 307 / 308 / 410) */}
      <div className={seoSubTab === 'redirects' ? '' : 'hidden'}>
      <div className="rounded-3xl border border-stone-200/90 bg-white p-6 shadow-2xs">
        <h3 className="mb-3 flex items-center gap-2 text-sm font-black text-stone-900">
          <Link2 className="h-4 w-4 text-[var(--brand-primary)]" />
          مدیریت ریدایرکت‌ها (301 / 302 / 307 / 308) و حذف دائمی (410)
        </h3>
        <form noValidate onSubmit={addRedirect} className="mb-4 grid grid-cols-1 gap-2.5 lg:grid-cols-12">
          <div className="lg:col-span-3">
            <CustomSelect
              aria-label="نوع ریدایرکت"
              value={statusCode}
              onChange={setStatusCode}
              options={[
                { value: '301', label: '301 — دائمی' },
                { value: '302', label: '302 — موقت' },
                { value: '307', label: '307 — موقت (متد)' },
                { value: '308', label: '308 — دائمی (متد)' },
                { value: '410', label: '410 — حذف دائمی' },
              ]}
            />
          </div>
          <input
            type="text"
            dir="ltr"
            value={fromPath}
            onChange={(e) => setFromPath(e.target.value)}
            placeholder="/product/old-url"
            className="h-10 rounded-xl border border-stone-200 bg-stone-50 px-3.5 font-mono text-xs outline-none focus:border-[var(--brand-primary)] focus:bg-white lg:col-span-4"
          />
          {statusCode === '410' ? (
            <div className="flex h-10 items-center rounded-xl border border-rose-200 bg-rose-50/70 px-3 text-[11px] font-semibold text-rose-800 lg:col-span-3">
              بدون نیاز به مقصد (حذف دائمی)
            </div>
          ) : (
            <input
              type="text"
              dir="ltr"
              value={toPath}
              onChange={(e) => setToPath(e.target.value)}
              placeholder="/product/new-url"
              className="h-10 rounded-xl border border-stone-200 bg-stone-50 px-3.5 font-mono text-xs outline-none focus:border-[var(--brand-primary)] focus:bg-white lg:col-span-3"
            />
          )}
          <button
            type="submit"
            className="inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-[var(--brand-primary)] px-4 text-xs font-bold text-white hover:bg-[var(--brand-primary-hover)] lg:col-span-2"
          >
            <Plus className="h-4 w-4 shrink-0" /> ثبت {statusCode}
          </button>
        </form>
        <div className="space-y-2">
          {redirects.length === 0 ? (
            <p className="text-xs text-stone-400">هنوز ریدایرکتی ثبت نشده است.</p>
          ) : (
            redirects.map((r) => {
              const rawFrom = String(r.fromPath ?? r.from_path ?? '');
              const rawTo = String(r.toPath ?? r.to_path ?? '');
              let decodedFrom = rawFrom;
              let decodedTo = rawTo;
              try { decodedFrom = decodeURIComponent(rawFrom); } catch {}
              try { decodedTo = decodeURIComponent(rawTo); } catch {}
              const code = Number(r.statusCode ?? r.status_code ?? 301) || 301;
              const badgeCls =
                code === 410
                  ? 'bg-rose-100 text-rose-800'
                  : code === 302 || code === 307
                    ? 'bg-sky-100 text-sky-800'
                    : code === 308
                      ? 'bg-indigo-100 text-indigo-800'
                      : 'bg-emerald-100 text-emerald-800';
              return (
                <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-stone-100 bg-stone-50/70 px-4 py-2.5 text-xs">
                  <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
                    <span className={`shrink-0 rounded-md px-2 py-0.5 font-mono text-[10px] font-black ${badgeCls}`}>
                      {code}
                    </span>
                    <div className="break-all font-mono text-[11px]" dir="ltr" title={rawFrom}>
                      <span className="text-stone-600">{decodedFrom}</span>
                      {code === 410 ? (
                        <span className="mr-2 font-sans text-[10px] font-bold text-rose-600"> (حذف دائمی)</span>
                      ) : (
                        <>
                          {' '}→ <b className="text-emerald-700">{decodedTo}</b>
                        </>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteRedirect(r.id)}
                    aria-label="حذف ریدایرکت"
                    className="shrink-0 cursor-pointer rounded-lg p-1.5 text-rose-500 hover:bg-rose-50"
                  >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              );
            })
          )}
        </div>
      </div>
      </div>

      {/* TAB 2: Global Prefix/Suffix Templates for Products, Categories & Tags */}
      <div className={seoSubTab === 'templates' ? '' : 'hidden'}>
        <AdminSeoTemplatesSection
          templates={seoTemplates ?? DEFAULT_SEO_TEMPLATES}
          titleTemplate={titleTemplate}
          saving={saving}
          onChange={setSeoTemplates}
          onSave={() => void persistSeo()}
        />
      </div>

      {/* TAB 3: Local SEO (ClothingStore / LocalBusiness Schema) */}
      <div className={seoSubTab === 'local' ? '' : 'hidden'}>
        <AdminLocalSeoSection
          value={localBusiness}
          saving={saving}
          onChange={setLocalBusiness}
          onSave={() => void persistSeo()}
        />
      </div>

      {/* TAB 4: Product Canonicals (Lazy-mounted on first visit) */}
      {visitedSeoTabs.has('canonicals') && (
        <div className={seoSubTab === 'canonicals' ? '' : 'hidden'}>
          <AdminSeoCanonicalsSection
            apiBase={apiBase}
            token={token}
            value={canonicalSettings}
            saving={saving}
            onChange={setCanonicalSettings}
            onSave={(override) => void persistSeo(undefined, override)}
          />
        </div>
      )}

      {/* TAB 6: SEO Audit, Bulk Meta/Alt Editor & 404 Tracker (Lazy-mounted on first visit) */}
      {visitedSeoTabs.has('audit') && (
        <div className={seoSubTab === 'audit' ? '' : 'hidden'}>
          <AdminSeoAuditSuite
            apiBase={apiBase}
            token={token}
            onRedirectsChanged={onRefresh}
            seoTemplates={seoTemplates}
            titleTemplate={titleTemplate}
          />
        </div>
      )}

      {/* Unified Sticky Save Bar for ALL SEO settings tabs (hidden on audit tab which has its own save bar) */}
      {seoSubTab !== 'audit' && (seoSubTab !== 'redirects' || isSeoDirty) && (
        <AdminStickySaveBar
          saving={saving}
          disabled={!settingsReady}
          isDirty={settingsReady ? isSeoDirty : false}
          label="ذخیره همه تنظیمات سئو"
          dirtyLabel={
            dirtyTabLabels.length > 0
              ? `تغییرات ذخیره‌نشده در: ${dirtyTabLabels.join('، ')}`
              : 'تغییرات سئو ذخیره‌نشده دارید'
          }
          cleanLabel={settingsReady ? 'همه تنظیمات سئو ذخیره شده‌اند' : 'در حال همگام‌سازی با سرور...'}
          onSave={() => void persistSeo()}
        />
      )}
    </div>
  );
}

/* ==========================================
   2. CATEGORIES & CATEGORY SEO MANAGER
========================================== */
export function AdminCategoriesSeoTab({
  categories,
  canDelete = true,
  apiBase,
  token,
  onRefresh,
  categoryToOpen,
  onCategoryOpened,
}: {
  categories: AdminCategoryRow[];
  canDelete?: boolean;
  apiBase: string;
  token: string;
  onRefresh: () => void;
  categoryToOpen: AdminCategoryRow | null;
  onCategoryOpened: () => void;
}) {
  const [editing, setEditing] = useState<AdminCategoryRow | null>(null);
  const [creating, setCreating] = useState(false);
  const [uploadingCategoryImage, setUploadingCategoryImage] = useState(false);
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dropTargetId, setDropTargetId] = useState<string | null>(null);
  const [movingId, setMovingId] = useState<string | null>(null);

  const toggleCollapse = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const expandAll = () => {
    const next: Record<string, boolean> = {};
    for (const c of categories) next[c.id] = true;
    setExpandedIds(next);
  };
  const collapseAll = () => setExpandedIds({});

  const isDescendant = (candidateId: string, ancestorId: string): boolean => {
    const byId = new Map(categories.map((c) => [c.id, c]));
    let cur = byId.get(candidateId);
    let guard = 0;
    while (cur && cur.parentId && guard < 20) {
      if (cur.parentId === ancestorId) return true;
      cur = byId.get(cur.parentId);
      guard += 1;
    }
    return false;
  };

  const patchCategoryOrder = async (cat: AdminCategoryRow, sortOrder: number) => {
    const res = await fetch(`${apiBase}/admin/categories/${encodeURIComponent(cat.id)}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        name: cat.name,
        slug: cat.slug,
        parentId: cat.parentId ?? null,
        badgeText: cat.badgeText ?? null,
        imageUrl: cat.imageUrl ?? null,
        description: cat.description ?? null,
        seoTitle: cat.seoTitle ?? null,
        seoDescription: cat.seoDescription ?? null,
        seoH1: cat.seoH1 ?? null,
        seoFocusKeyword: cat.seoFocusKeyword ?? null,
        seoCanonical: cat.seoCanonical ?? null,
        seoNoIndex: Boolean(cat.seoNoIndex),
        seoFaqs: cat.seoFaqs ?? [],
        isFeatured: cat.isFeatured ?? true,
        sortOrder,
      }),
    });
    return res.ok;
  };

  const reorderSibling = async (cat: AdminCategoryRow, direction: 'up' | 'down', siblings: AdminCategoryRow[]) => {
    if (movingId) return;
    const idx = siblings.findIndex((s) => s.id === cat.id);
    const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (idx < 0 || swapIdx < 0 || swapIdx >= siblings.length) return;

    const other = siblings[swapIdx];
    // Assign deterministic sequential sortOrders before swapping so identical defaults still move cleanly
    const targetOrderA = swapIdx + 1;
    const targetOrderB = idx + 1;

    setMovingId(cat.id);
    try {
      const okA = await patchCategoryOrder(cat, targetOrderA);
      const okB = await patchCategoryOrder(other, targetOrderB);
      if (!okA || !okB) {
        toast.error('تغییر ترتیب دسته‌بندی انجام نشد.');
        return;
      }
      toast.success(`ترتیب «${cat.name}» به‌روزرسانی شد.`);
      onRefresh();
    } catch {
      toast.error('ارتباط با سرور برای تغییر ترتیب برقرار نشد.');
    } finally {
      setMovingId(null);
    }
  };

  const moveCategory = async (catId: string, newParentId: string | null) => {
    if (movingId) return;
    if (newParentId === catId) return;
    const cat = categories.find((c) => c.id === catId);
    if (!cat) return;
    if ((cat.parentId ?? null) === newParentId) return;
    if (newParentId && isDescendant(newParentId, catId)) {
      toast.error('نمی‌توانید یک دسته‌بندی را داخل زیردسته خودش منتقل کنید.');
      return;
    }

    setMovingId(catId);
    try {
      const res = await fetch(`${apiBase}/admin/categories/${encodeURIComponent(catId)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: cat.name,
          slug: cat.slug,
          parentId: newParentId,
          badgeText: cat.badgeText ?? null,
          imageUrl: cat.imageUrl ?? null,
          description: cat.description ?? null,
          seoTitle: cat.seoTitle ?? null,
          seoDescription: cat.seoDescription ?? null,
          seoH1: cat.seoH1 ?? null,
          seoFocusKeyword: cat.seoFocusKeyword ?? null,
          seoCanonical: cat.seoCanonical ?? null,
          seoNoIndex: Boolean(cat.seoNoIndex),
          seoFaqs: cat.seoFaqs ?? [],
          isFeatured: cat.isFeatured ?? true,
          sortOrder: cat.sortOrder ?? 0,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        toast.error(typeof err.message === 'string' ? err.message : 'جابه‌جایی دسته‌بندی انجام نشد.');
        return;
      }
      if (newParentId) {
        setExpandedIds((prev) => ({ ...prev, [newParentId]: true }));
      }
      toast.success(
        newParentId
          ? `«${cat.name}» با موفقیت به‌عنوان زیردسته منتقل شد.`
          : `«${cat.name}» به دسته اصلی تبدیل شد.`,
      );
      onRefresh();
    } catch {
      toast.error('ارتباط با سرور برای جابه‌جایی دسته‌بندی برقرار نشد.');
    } finally {
      setMovingId(null);
      setDraggingId(null);
      setDropTargetId(null);
    }
  };
  const [form, setForm] = useState({
    name: '',
    slug: '',
    parentId: '',
    badgeText: '',
    imageUrl: '',
    description: '',
    seoTitle: '',
    seoDescription: '',
    seoH1: '',
    seoFocusKeyword: '',
    seoCanonical: '',
    seoNoIndex: false,
    seoFaqs: [] as AdminCategoryFaq[],
    isFeatured: true,
    sortOrder: 0,
  });

  const openNew = () => {
    setEditing(null);
    setCreating(true);
    setForm({
      name: '',
      slug: '',
      parentId: '',
      badgeText: 'بیش از ۳۰ مدل جدید',
      imageUrl: '',
      description: '',
      seoTitle: '',
      seoDescription: '',
      seoH1: '',
      seoFocusKeyword: '',
      seoCanonical: '',
      seoNoIndex: false,
      seoFaqs: [],
      isFeatured: true,
      sortOrder: categories.length + 1,
    });
  };

  const openEdit = useCallback((cat: AdminCategoryRow) => {
    setCreating(false);
    setEditing(cat);
    setForm({
      name: cat.name,
      slug: cat.slug,
      parentId: cat.parentId || '',
      badgeText: cat.badgeText || '',
      imageUrl: cat.imageUrl || '',
      description: cat.description || '',
      seoTitle: cat.seoTitle || '',
      seoDescription: cat.seoDescription || '',
      seoH1: cat.seoH1 || '',
      seoFocusKeyword: cat.seoFocusKeyword || '',
      seoCanonical: cat.seoCanonical || '',
      seoNoIndex: Boolean(cat.seoNoIndex),
      seoFaqs: Array.isArray(cat.seoFaqs) ? cat.seoFaqs : [],
      isFeatured: cat.isFeatured,
      sortOrder: cat.sortOrder,
    });
  }, []);

  useEffect(() => {
    if (!categoryToOpen) return;
    openEdit(categoryToOpen);
    onCategoryOpened();
  }, [categoryToOpen, onCategoryOpened, openEdit]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (uploadingCategoryImage) return;
    if (!form.name.trim() || !form.slug.trim()) {
      toast.error('نام و نامک انگلیسی دسته‌بندی الزامی است.');
      return;
    }
    const url = editing ? `${apiBase}/admin/categories/${editing.id}` : `${apiBase}/admin/categories`;
    const method = editing ? 'PATCH' : 'POST';
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
      body: JSON.stringify({
        ...form,
        imageUrl: form.imageUrl.trim(),
        seoFaqs: form.seoFaqs.filter((f) => f.question.trim() && f.answer.trim()),
        sortOrder: Number(form.sortOrder) || 0,
      }),
    });
    if (res.ok) {
      toast.success(editing ? 'دسته‌بندی و سئو بروزرسانی شد.' : 'دسته‌بندی جدید ساخته شد.');
      setEditing(null);
      setCreating(false);
      onRefresh();
    } else {
      toast.error('خطا در ذخیره دسته‌بندی (نامک نباید تکراری باشد).');
    }
  };

  const handleDelete = async (id: string) => {
    const res = await fetch(`${apiBase}/admin/categories/${id}`, {
      method: 'DELETE',
      headers: { Authorization: 'Bearer ' + token },
    });
    if (res.ok) {
      toast.success('دسته‌بندی حذف شد.');
      onRefresh();
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200/90 bg-white p-4 shadow-2xs">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-black text-stone-900">
            <FolderTree className="h-4 w-4 text-[var(--brand-primary)]" />
            مدیریت دسته‌بندی‌های فروشگاه و سئو هر دسته
          </h2>
          <p className="text-[11px] text-stone-500">{categories.length} دسته‌بندی ثبت‌شده در MySQL</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={expandAll}
            className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-stone-200 bg-white px-3 py-2 text-[11px] font-bold text-stone-600 transition hover:border-stone-300 hover:text-stone-900"
          >
            <ChevronDown className="h-3.5 w-3.5" /> باز کردن همه
          </button>
          <button
            type="button"
            onClick={collapseAll}
            className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-stone-200 bg-white px-3 py-2 text-[11px] font-bold text-stone-600 transition hover:border-stone-300 hover:text-stone-900"
          >
            <ChevronLeft className="h-3.5 w-3.5" /> بستن همه
          </button>
          <button
            type="button"
            onClick={openNew}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[var(--brand-primary)] px-4 py-2 text-xs font-bold text-white hover:bg-[var(--brand-primary-hover)]"
          >
            <Plus className="h-4 w-4" /> افزودن دسته‌بندی جدید
          </button>
        </div>
      </div>

      {draggingId && (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDropTargetId('__ROOT__');
          }}
          onDragLeave={() => {
            if (dropTargetId === '__ROOT__') setDropTargetId(null);
          }}
          onDrop={(e) => {
            e.preventDefault();
            const sourceId = e.dataTransfer.getData('text/plain') || draggingId;
            if (sourceId) void moveCategory(sourceId, null);
          }}
          className={`flex items-center justify-center rounded-2xl border-2 border-dashed px-4 py-3 text-xs font-bold transition ${
            dropTargetId === '__ROOT__'
              ? 'border-[var(--brand-primary)] bg-pink-50 text-[var(--brand-primary)]'
              : 'border-stone-300 bg-stone-50 text-stone-500'
          }`}
        >
          برای تبدیل به <span className="mx-1 font-black">دسته اصلی (بدون والد)</span> اینجا رها کنید
        </div>
      )}

      <div className="overflow-hidden rounded-3xl border border-stone-200/90 bg-white shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="border-b border-stone-100 bg-stone-50 text-stone-500">
              <tr>
                <th className="px-5 py-3.5">دسته‌بندی (با درگ‌ودراپ جابه‌جا کنید)</th>
                <th className="px-5 py-3.5">نامک (URL)</th>
                <th className="px-5 py-3.5">وضعیت سئو</th>
                <th className="px-5 py-3.5">محصولات</th>
                <th className="px-5 py-3.5 text-left">عملیات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {(() => {
                const byId = new Map(categories.map((c) => [c.id, c]));
                const bySort = (a: AdminCategoryRow, b: AdminCategoryRow) =>
                  (a.sortOrder ?? 0) - (b.sortOrder ?? 0) || a.name.localeCompare(b.name, 'fa');
                const childrenMap = new Map<string, AdminCategoryRow[]>();
                const roots: AdminCategoryRow[] = [];
                for (const c of categories) {
                  if (c.parentId && byId.has(c.parentId)) {
                    const list = childrenMap.get(c.parentId) ?? [];
                    list.push(c);
                    childrenMap.set(c.parentId, list);
                  } else {
                    roots.push(c);
                  }
                }
                roots.sort(bySort);
                for (const list of childrenMap.values()) list.sort(bySort);
                const ordered: {
                  cat: AdminCategoryRow;
                  depth: number;
                  parentName: string | null;
                  childCount: number;
                  siblings: AdminCategoryRow[];
                  siblingIdx: number;
                }[] = [];
                const visit = (
                  node: AdminCategoryRow,
                  depth: number,
                  parentName: string | null,
                  siblings: AdminCategoryRow[],
                  siblingIdx: number,
                ) => {
                  const kids = childrenMap.get(node.id) ?? [];
                  ordered.push({ cat: node, depth, parentName, childCount: kids.length, siblings, siblingIdx });
                  if (!expandedIds[node.id]) return;
                  kids.forEach((kid, idx) => {
                    visit(kid, Math.min(depth + 1, 3), node.name, kids, idx);
                  });
                };
                roots.forEach((root, idx) => visit(root, 0, null, roots, idx));
                return ordered.map(({ cat, depth, parentName, childCount, siblings, siblingIdx }) => {
                  const isCollapsed = !expandedIds[cat.id];
                  const isDragging = draggingId === cat.id;
                  const isDropTarget = dropTargetId === cat.id && draggingId !== cat.id;
                  const canMoveUp = siblingIdx > 0 && !movingId;
                  const canMoveDown = siblingIdx < siblings.length - 1 && !movingId;
                  return (
                    <tr
                      key={cat.id}
                      draggable={!movingId}
                      onDragStart={(e) => {
                        setDraggingId(cat.id);
                        e.dataTransfer.setData('text/plain', cat.id);
                        e.dataTransfer.effectAllowed = 'move';
                      }}
                      onDragEnd={() => {
                        setDraggingId(null);
                        setDropTargetId(null);
                      }}
                      onDragOver={(e) => {
                        if (!draggingId || draggingId === cat.id) return;
                        e.preventDefault();
                        e.dataTransfer.dropEffect = 'move';
                        if (dropTargetId !== cat.id) setDropTargetId(cat.id);
                      }}
                      onDragLeave={() => {
                        if (dropTargetId === cat.id) setDropTargetId(null);
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        const sourceId = e.dataTransfer.getData('text/plain') || draggingId;
                        if (sourceId && sourceId !== cat.id) {
                          void moveCategory(sourceId, cat.id);
                        }
                      }}
                      className={`transition ${
                        isDropTarget
                          ? 'bg-pink-50 ring-2 ring-inset ring-[var(--brand-primary)]'
                          : isDragging
                            ? 'opacity-45'
                            : depth > 0
                              ? 'bg-stone-50/40 hover:bg-pink-50/30'
                              : 'hover:bg-stone-50/70'
                      }`}
                    >
                      <td className="px-5 py-3.5">
                        <div
                          className="flex flex-wrap items-center gap-2"
                          style={depth > 0 ? { paddingRight: `${depth * 20}px` } : undefined}
                        >
                          <span
                            title="بکشید و روی دسته دیگر رها کنید"
                            className="inline-flex cursor-grab items-center text-stone-300 hover:text-stone-600 active:cursor-grabbing"
                          >
                            <GripVertical className="h-4 w-4" />
                          </span>

                          {childCount > 0 ? (
                            <button
                              type="button"
                              onClick={() => toggleCollapse(cat.id)}
                              aria-label={isCollapsed ? `باز کردن زیردسته‌های ${cat.name}` : `بستن زیردسته‌های ${cat.name}`}
                              className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-lg border border-stone-200 bg-white text-stone-600 transition hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)]"
                            >
                              {isCollapsed ? (
                                <ChevronLeft className="h-3.5 w-3.5" />
                              ) : (
                                <ChevronDown className="h-3.5 w-3.5" />
                              )}
                            </button>
                          ) : (
                            <span className="inline-block w-6 text-center text-sm font-bold text-[var(--brand-primary)]/65" aria-hidden="true">
                              {depth > 0 ? '↳' : ''}
                            </span>
                          )}

                          <span className={`whitespace-nowrap ${depth > 0 ? 'font-bold text-stone-800' : 'font-extrabold text-stone-900'}`}>
                            {cat.name}
                          </span>

                          {childCount > 0 && (
                            <span className="whitespace-nowrap rounded-full bg-stone-100 px-2 py-0.5 text-[10px] font-bold text-stone-600">
                              {childCount.toLocaleString('fa-IR')} زیردسته
                            </span>
                          )}

                          {parentName ? (
                            <span className="whitespace-nowrap rounded-lg bg-pink-50 px-2 py-0.5 text-[10px] font-bold text-[var(--brand-primary)]">
                              زیردسته از: {parentName}
                            </span>
                          ) : (
                            <span className="whitespace-nowrap rounded-lg bg-stone-100 px-2 py-0.5 text-[10px] font-bold text-stone-500">
                              دسته اصلی
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 font-mono text-[11px] text-stone-500" dir="ltr">
                        <a
                          href={`/${encodeURIComponent(cat.slug)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="hover:text-[var(--brand-primary)] hover:underline"
                        >
                          /{cat.slug}
                        </a>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5">
                        <span
                          className={`inline-flex whitespace-nowrap rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                            cat.seoTitle ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                          }`}
                        >
                          {cat.seoTitle ? 'سئو تنظیم‌شده ✓' : 'نیاز به متاتگ'}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 font-bold text-stone-700">{cat._count?.products ?? 0}</td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-left">
                        <div className="inline-flex flex-nowrap items-center gap-1.5">
                          <button
                            type="button"
                            disabled={!canMoveUp}
                            onClick={() => void reorderSibling(cat, 'up', siblings)}
                            aria-label={`بالا بردن ${cat.name}`}
                            title="انتقال به بالا"
                            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-stone-200 bg-white text-stone-600 transition hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)] disabled:cursor-not-allowed disabled:opacity-30"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={!canMoveDown}
                            onClick={() => void reorderSibling(cat, 'down', siblings)}
                            aria-label={`پایین آوردن ${cat.name}`}
                            title="انتقال به پایین"
                            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-stone-200 bg-white text-stone-600 transition hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)] disabled:cursor-not-allowed disabled:opacity-30"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEdit(cat)}
                            className="inline-flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-xl border border-stone-200 px-3 py-1.5 text-xs font-bold text-stone-700 hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)]"
                          >
                            <Edit3 className="h-3.5 w-3.5" /> ویرایش و سئو
                          </button>
                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => handleDelete(cat.id)}
                              aria-label="حذف دسته‌بندی"
                              className="cursor-pointer rounded-xl bg-rose-50 p-1.5 text-rose-600 hover:bg-rose-100"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                });
              })()}
            </tbody>
          </table>
        </div>
      </div>

      {(editing || creating) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 backdrop-blur-xs sm:p-4">
          <form
            noValidate
            onSubmit={handleSave}
            className="max-h-[92dvh] w-full max-w-4xl space-y-5 overflow-y-auto rounded-3xl bg-white p-4 shadow-2xl sm:p-6"
          >
            <div className="flex items-center justify-between gap-2 border-b border-stone-100 pb-3">
              <h3 className="min-w-0 truncate text-sm font-black text-stone-900 sm:text-base">
                {editing ? `ویرایش دسته‌بندی: ${editing.name}` : 'ایجاد دسته‌بندی جدید'}
              </h3>
              <button
                type="button"
                aria-label="بستن"
                onClick={() => {
                  setEditing(null);
                  setCreating(false);
                }}
                className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl hover:bg-stone-100"
              >
                <X className="h-5 w-5 text-stone-500" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold text-stone-700">نام دسته‌بندی</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full rounded-xl border border-stone-200 px-3 py-2 text-xs outline-none focus:border-[var(--brand-primary)]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-stone-700">نامک انگلیسی (Slug)</label>
                <input
                  type="text"
                  dir="ltr"
                  value={form.slug}
                  onChange={(e) => setForm({ ...form, slug: e.target.value })}
                  className="w-full rounded-xl border border-stone-200 px-3 py-2 font-mono text-xs outline-none focus:border-[var(--brand-primary)]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-stone-700">دسته والد (اختیاری برای زیردسته)</label>
                <CustomSelect
                  value={form.parentId}
                  onChange={(val) => setForm({ ...form, parentId: val })}
                  buttonClassName="rounded-xl bg-white py-2 text-xs"
                  options={[
                    { value: '', label: 'دسته اصلی (بدون والد)' },
                    ...categories
                      .filter((c) => c.id !== editing?.id)
                      .map((c) => ({ value: c.id, label: c.name })),
                  ]}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-stone-700">برچسب زیرعنوان (Badge)</label>
                <input
                  type="text"
                  value={form.badgeText}
                  onChange={(e) => setForm({ ...form, badgeText: e.target.value })}
                  className="w-full rounded-xl border border-stone-200 px-3 py-2 text-xs outline-none focus:border-[var(--brand-primary)]"
                />
              </div>
              <AdminImageField label="تصویر دسته‌بندی" value={form.imageUrl} apiBase={apiBase} token={token}
                onChange={(imageUrl) => setForm((current) => ({ ...current, imageUrl }))}
                onBusyChange={setUploadingCategoryImage} removable />
            </div>

            <SerpPreviewCard
              title={form.seoTitle || `خرید ${form.name} | حجاب‌سرای چارقد`}
              description={form.seoDescription}
              slugPath={`/${form.slug || 'category'}`}
            />

            {/* Live On-Page SEO Score & Checklist */}
            {(() => {
              const kw = form.seoFocusKeyword.trim().toLowerCase();
              const plainText = form.description.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
              const words = plainText ? plainText.split(' ').filter(Boolean).length : 0;
              const titleText = (form.seoTitle || `خرید ${form.name} | حجاب‌سرای چارقد`).trim();
              const h1Text = (form.seoH1 || form.name).trim();
              const hasH2 = /<h2\b/i.test(form.description);
              const hasLink = /<a\b[^>]*href=/i.test(form.description);
              const validFaqs = form.seoFaqs.filter((f) => f.question.trim() && f.answer.trim()).length;
              const checks = [
                { ok: titleText.length >= 30 && titleText.length <= 65, label: `طول عنوان سئو (${titleText.length} کاراکتر — بهینه ۳۰ تا ۶۵)` },
                { ok: form.seoDescription.trim().length >= 110 && form.seoDescription.trim().length <= 165, label: `طول توضیحات متا (${form.seoDescription.trim().length} کاراکتر — بهینه ۱۱۰ تا ۱۶۵)` },
                { ok: Boolean(kw) && (titleText.toLowerCase().includes(kw) || h1Text.toLowerCase().includes(kw)), label: 'وجود کلمه کلیدی کانونی در عنوان سئو یا H1' },
                { ok: Boolean(kw) && form.seoDescription.toLowerCase().includes(kw), label: 'وجود کلمه کلیدی کانونی در توضیحات متا' },
                { ok: Boolean(kw) && plainText.toLowerCase().includes(kw), label: 'وجود کلمه کلیدی کانونی در متن محتوای دسته‌بندی' },
                { ok: words >= 300, label: `تعداد کلمات محتوا (${words.toLocaleString('fa-IR')} کلمه — توصیه حداقل ۳۰۰ کلمه)` },
                { ok: hasH2, label: 'استفاده از زیرتیتر H2 در محتوای دسته‌بندی' },
                { ok: hasLink || validFaqs > 0, label: 'وجود لینک داخلی در متن یا سوالات متداول (FAQ Schema)' },
              ];
              const score = Math.round((checks.filter((c) => c.ok).length / checks.length) * 100);
              return (
                <div className="rounded-2xl border border-stone-200 bg-stone-50/80 p-4">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-black text-stone-800">آنالیز زنده سئو دسته‌بندی</span>
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-black ${
                        score >= 75
                          ? 'bg-emerald-100 text-emerald-700'
                          : score >= 50
                            ? 'bg-amber-100 text-amber-700'
                            : 'bg-red-100 text-red-700'
                      }`}
                    >
                      امتیاز سئو: {score.toLocaleString('fa-IR')}٪
                    </span>
                  </div>
                  <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                    {checks.map((c) => (
                      <div key={c.label} className="flex items-center gap-1.5 text-[11px]">
                        <span className={c.ok ? 'font-black text-emerald-600' : 'text-amber-600'}>
                          {c.ok ? '✓' : '○'}
                        </span>
                        <span className={c.ok ? 'text-stone-700' : 'text-stone-500'}>{c.label}</span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })()}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold text-stone-700">کلمه کلیدی کانونی (Focus Keyword)</label>
                <input
                  type="text"
                  placeholder="مثلاً: خرید چادر مجلسی"
                  value={form.seoFocusKeyword}
                  onChange={(e) => setForm({ ...form, seoFocusKeyword: e.target.value })}
                  className="w-full rounded-xl border border-stone-200 px-3 py-2 text-xs outline-none focus:border-[var(--brand-primary)]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-stone-700">عنوان H1 سفارشی صفحه (اختیاری)</label>
                <input
                  type="text"
                  placeholder={form.name ? `پیش‌فرض: ${form.name}` : 'مثلاً: خرید چادر مجلسی شیک و جدید'}
                  value={form.seoH1}
                  onChange={(e) => setForm({ ...form, seoH1: e.target.value })}
                  className="w-full rounded-xl border border-stone-200 px-3 py-2 text-xs outline-none focus:border-[var(--brand-primary)]"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-stone-700">عنوان سئو دسته‌بندی (Meta Title)</label>
              <input
                type="text"
                value={form.seoTitle}
                onChange={(e) => setForm({ ...form, seoTitle: e.target.value })}
                className="w-full rounded-xl border border-stone-200 px-3 py-2 text-xs outline-none focus:border-[var(--brand-primary)]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-stone-700">توضیحات متا دسته‌بندی (Meta Description)</label>
              <textarea
                rows={2}
                value={form.seoDescription}
                onChange={(e) => setForm({ ...form, seoDescription: e.target.value })}
                className="w-full rounded-xl border border-stone-200 px-3 py-2 text-xs outline-none focus:border-[var(--brand-primary)]"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold text-stone-700">لینک Canonical سفارشی (اختیاری)</label>
                <input
                  type="text"
                  dir="ltr"
                  placeholder={`/${form.slug || 'category'}`}
                  value={form.seoCanonical}
                  onChange={(e) => setForm({ ...form, seoCanonical: e.target.value })}
                  className="w-full rounded-xl border border-stone-200 px-3 py-2 font-mono text-xs outline-none focus:border-[var(--brand-primary)]"
                />
              </div>
              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2 text-xs font-bold text-stone-700 sm:mt-5">
                <span>عدم ایندکس در گوگل (noindex)</span>
                <input
                  type="checkbox"
                  checked={form.seoNoIndex}
                  onChange={(e) => setForm({ ...form, seoNoIndex: e.target.checked })}
                  className="h-4 w-4 accent-[var(--brand-primary)]"
                />
              </label>
            </div>

            {/* Rich HTML SEO Content Editor */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-black text-stone-800">
                  محتوای کامل سئو (نمایش در پایین صفحه دسته‌بندی)
                </label>
                <button
                  type="button"
                  onClick={() => {
                    const catName = form.name.trim() || 'این دسته‌بندی';
                    const template = `<h2>راهنمای خرید ${catName} در حجاب‌سرای چارقد</h2><p>در این صفحه می‌توانید جدیدترین مدل‌های ${catName} را با ضمانت اصالت پارچه، دوخت مزونی دقیق و امکان تعویض سایز بررسی و مقایسه کنید.</p><h3>نکات مهم هنگام انتخاب ${catName}</h3><ul><li><strong>جنس پارچه:</strong> انتخاب پارچه متناسب با فصل و موقعیت استفاده (مجلسی یا روزمره).</li><li><strong>سایز و قدبندی دقیق:</strong> استفاده از سایزیاب هوشمند چارقد برای انتخاب قد استاندارد.</li><li><strong>نگهداری و شستشو:</strong> شستشو با آب سرد و شوینده ملایم برای حفظ مشکی بودن و ریزش پارچه.</li></ul><h2>قیمت و خرید اینترنتی ${catName}</h2><p>تمامی محصولات با بسته‌بندی شیک و ارسال سریع به سراسر ایران تقدیم شما می‌شوند.</p>`;
                    setForm((prev) => ({ ...prev, description: prev.description ? prev.description + template : template }));
                  }}
                  className="cursor-pointer rounded-lg border border-pink-200 bg-pink-50 px-2.5 py-1 text-[11px] font-bold text-[var(--brand-primary)] hover:bg-[var(--brand-primary)] hover:text-white"
                >
                  + درج ساختار آماده سئو (H2/H3)
                </button>
              </div>
              <ProductRichTextEditor
                value={form.description}
                onChange={(description) => setForm((prev) => ({ ...prev, description }))}
              />
            </div>

            {/* Category FAQ Builder (Generates FAQPage Schema) */}
            <div className="space-y-3 rounded-2xl border border-stone-200 bg-stone-50/70 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="text-xs font-black text-stone-800">سوالات متداول دسته‌بندی (FAQPage Schema)</h4>
                  <p className="text-[11px] text-stone-500">هم در پایین صفحه دسته‌بندی نمایش داده می‌شود و هم اسکیمای رسمی گوگل می‌سازد</p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setForm((prev) => ({ ...prev, seoFaqs: [...prev.seoFaqs, { question: '', answer: '' }] }))
                  }
                  className="min-h-9 shrink-0 cursor-pointer rounded-lg bg-stone-900 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-[var(--brand-primary)]"
                >
                  + افزودن سوال
                </button>
              </div>
              {form.seoFaqs.map((faq, idx) => (
                <div key={idx} className="space-y-2 rounded-xl border border-stone-200 bg-white p-3">
                  <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
                    <input
                      type="text"
                      placeholder="متن سوال (مثلاً: بهترین پارچه برای این مدل چیست؟)"
                      value={faq.question}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          seoFaqs: prev.seoFaqs.map((item, i) => (i === idx ? { ...item, question: e.target.value } : item)),
                        }))
                      }
                      className="min-h-10 min-w-0 flex-1 rounded-lg border border-stone-200 px-2.5 py-1.5 text-base font-bold outline-none focus:border-[var(--brand-primary)] sm:text-xs"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({ ...prev, seoFaqs: prev.seoFaqs.filter((_, i) => i !== idx) }))
                      }
                      className="min-h-9 shrink-0 cursor-pointer rounded-lg px-2.5 py-1 text-xs font-bold text-red-600 hover:bg-red-50"
                    >
                      حذف
                    </button>
                  </div>
                  <textarea
                    rows={2}
                    placeholder="پاسخ کامل و دقیق..."
                    value={faq.answer}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        seoFaqs: prev.seoFaqs.map((item, i) => (i === idx ? { ...item, answer: e.target.value } : item)),
                      }))
                    }
                    className="w-full rounded-lg border border-stone-200 p-2.5 text-xs outline-none focus:border-[var(--brand-primary)]"
                  />
                </div>
              ))}
            </div>

            <button
              type="submit"
              disabled={uploadingCategoryImage}
              className="w-full cursor-pointer rounded-xl bg-[#1C1917] py-3 text-xs font-bold text-white hover:bg-[var(--brand-primary)] disabled:opacity-50"
            >
              ذخیره دسته‌بندی و سئو
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

/* ==========================================
   3. MAGAZINE CMS & ARTICLE SEO MANAGER
========================================== */
export function AdminMagazineCmsTab({
  posts,
  canDelete = true,
  apiBase,
  token,
  onRefresh,
  articleToOpen,
  onArticleOpened,
}: {
  posts: AdminBlogPostRow[];
  canDelete?: boolean;
  apiBase: string;
  token: string;
  onRefresh: () => void;
  articleToOpen: AdminBlogPostRow | null;
  onArticleOpened: () => void;
}) {
  const [openModal, setOpenModal] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const { ux } = useSiteConfig();
  const [editing, setEditing] = useState<AdminBlogPostRow | null>(null);
  const [form, setForm] = useState({
    title: '',
    slug: '',
    categoryName: 'راهنمای خرید',
    coverImageUrl: '/images/mag/chador-size-guide.webp',
    excerpt: '',
    content: '',
    seoTitle: '',
    seoDescription: '',
    isPublished: true,
  });

  const startNew = () => {
    setEditing(null);
    setForm({
      title: '',
      slug: '',
      categoryName: 'راهنمای خرید',
      coverImageUrl: '/images/mag/chador-size-guide.webp',
      excerpt: '',
      content: '',
      seoTitle: '',
      seoDescription: '',
      isPublished: true,
    });
    setOpenModal(true);
  };

  const startEdit = useCallback((p: AdminBlogPostRow) => {
    setEditing(p);
    setForm({
      title: p.title,
      slug: p.slug,
      categoryName: p.categoryName || 'راهنمای خرید',
      coverImageUrl: p.coverImageUrl || '/images/mag/chador-size-guide.webp',
      excerpt: (p.excerpt || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(),
      content: p.content,
      seoTitle: p.seoTitle || '',
      seoDescription: p.seoDescription || '',
      isPublished: p.isPublished,
    });
    setOpenModal(true);
  }, []);

  useEffect(() => {
    if (!articleToOpen) return;
    startEdit(articleToOpen);
    onArticleOpened();
  }, [articleToOpen, onArticleOpened, startEdit]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (uploadingCover) return;
    if (!form.title.trim() || !form.slug.trim() || !form.content.trim()) {
      toast.error('عنوان، نامک و متن مقاله الزامی است.');
      return;
    }
    const url = editing ? `${apiBase}/admin/posts/${editing.id}` : `${apiBase}/admin/posts`;
    const method = editing ? 'PATCH' : 'POST';
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
      body: JSON.stringify(form),
    });
    if (res.ok) {
      toast.success(editing ? 'مقاله بروزرسانی شد.' : 'مقاله جدید در مجله ثبت شد.');
      setOpenModal(false);
      onRefresh();
    } else {
      toast.error('خطا در ذخیره مقاله (نامک تکراری است).');
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('آیا از حذف این مقاله مطمئن هستید؟ این عملیات قابل بازگشت نیست.')) return;
    try {
      const res = await fetch(`${apiBase}/admin/posts/${id}`, {
        method: 'DELETE',
        headers: { Authorization: 'Bearer ' + token },
      });
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        toast.error(typeof err?.message === 'string' ? err.message : 'حذف مقاله انجام نشد.');
        return;
      }
      toast.success('مقاله حذف شد.');
      onRefresh();
    } catch {
      toast.error('خطا در ارتباط با سرور هنگام حذف مقاله.');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200/90 bg-white p-4 shadow-2xs">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-black text-stone-900">
            <BookOpen className="h-4 w-4 text-[var(--brand-primary)]" />
            مدیریت مقالات مجله چارقد و سئو بلاگ
          </h2>
          <p className="text-[11px] text-stone-500">انتشار، ویرایش و بهینه‌سازی سئو مقالات مجله</p>
        </div>
        <button
          type="button"
          onClick={startNew}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[var(--brand-primary)] px-4 py-2 text-xs font-bold text-white hover:bg-[var(--brand-primary-hover)]"
        >
          <Plus className="h-4 w-4" /> نوشتن مقاله جدید
        </button>
      </div>

      {posts.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-stone-300 bg-white p-12 text-center">
          <BookOpen className="mx-auto mb-2 h-10 w-10 text-stone-300" />
          <p className="text-xs font-bold text-stone-500">
            هنوز مقاله‌ای در دیتابیس ثبت نشده است (۶ مقاله پیش‌فرض روی /mag فعال هستند). می‌توانید مقاله جدید منتشر کنید.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {posts.map((p) => (
            <div key={p.id} className="flex flex-col justify-between gap-3 rounded-3xl border border-stone-200/90 bg-white p-4 shadow-2xs sm:flex-row sm:items-start">
              <div className="flex min-w-0 items-start gap-3">
                <img
                  src={p.coverImageUrl || '/images/mag/chador-size-guide.webp'}
                  alt={p.title}
                  className="h-16 w-20 shrink-0 rounded-xl object-cover sm:w-24"
                />
                <div className="min-w-0">
                  <span className="rounded-md bg-pink-50 px-2 py-0.5 text-[10px] font-bold text-[var(--brand-primary)]">
                    {p.categoryName || 'مجله'}
                  </span>
                  <div className="mt-1 break-words text-xs font-extrabold text-stone-900">{p.title}</div>
                  <div dir="ltr" className="mt-0.5 truncate text-right font-mono text-[10px] text-stone-400">/mag/{p.slug}</div>
                </div>
              </div>
              <div className="flex shrink-0 items-center justify-end gap-1.5">
                <button
                  type="button"
                  aria-label={`ویرایش ${p.title}`}
                  onClick={() => startEdit(p)}
                  className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-stone-200 text-stone-600 hover:text-[var(--brand-primary)]"
                >
                  <Edit3 className="h-4 w-4" />
                </button>
                {canDelete && <button
                  type="button"
                  aria-label={`حذف ${p.title}`}
                  onClick={() => handleDelete(p.id)}
                  className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl bg-rose-50 text-rose-600 hover:bg-rose-100"
                >
                  <Trash2 className="h-4 w-4" />
                </button>}
              </div>
            </div>
          ))}
        </div>
      )}

      {openModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 backdrop-blur-xs sm:p-4">
          <form
            noValidate
            onSubmit={handleSave}
            className="max-h-[92dvh] w-full max-w-2xl space-y-4 overflow-y-auto rounded-3xl bg-white p-4 shadow-2xl sm:p-6"
          >
            <div className="flex items-center justify-between gap-2 border-b border-stone-100 pb-3">
              <h3 className="min-w-0 truncate text-sm font-black text-stone-900 sm:text-base">
                {editing ? 'ویرایش مقاله مجله' : 'انتشار مقاله جدید سئو‌شده'}
              </h3>
              <button type="button" aria-label="بستن" onClick={() => setOpenModal(false)} className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl hover:bg-stone-100">
                <X className="h-5 w-5 text-stone-500" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-bold text-stone-700">عنوان مقاله (H1)</label>
                <input
                  type="text"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="w-full rounded-xl border border-stone-200 px-3.5 py-2 text-xs outline-none focus:border-[var(--brand-primary)]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-stone-700">نامک انگلیسی (Slug)</label>
                <input
                  type="text"
                  dir="ltr"
                  value={form.slug}
                  onChange={(e) => setForm({ ...form, slug: e.target.value })}
                  placeholder="best-black-chador-1405"
                  className="w-full rounded-xl border border-stone-200 px-3.5 py-2 font-mono text-xs outline-none focus:border-[var(--brand-primary)]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-stone-700">دسته‌بندی مقاله</label>
                <CustomSelect
                  value={form.categoryName}
                  onChange={(val) => setForm({ ...form, categoryName: val })}
                  buttonClassName="rounded-xl bg-white py-2 text-xs"
                  options={[
                    { value: 'راهنمای خرید', label: 'راهنمای خرید' },
                    { value: 'شناخت پارچه', label: 'شناخت پارچه' },
                    { value: 'استایل حجاب', label: 'استایل حجاب' },
                    { value: 'نگهداری و مراقبت', label: 'نگهداری و مراقبت' },
                    { value: 'عقد و عروسی', label: 'عقد و عروسی' },
                  ]}
                />
              </div>
              <div className="sm:col-span-2">
                <AdminImageField label="تصویر کاور مقاله" value={form.coverImageUrl} apiBase={apiBase} token={token}
                  onChange={(coverImageUrl) => setForm((current) => ({ ...current, coverImageUrl }))}
                  onBusyChange={setUploadingCover} />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-bold text-stone-700">خلاصه مقاله (متن ساده و سئویی)</label>
                <textarea
                  rows={2}
                  value={form.excerpt}
                  onChange={(e) => setForm({ ...form, excerpt: e.target.value })}
                  placeholder="خلاصه کوتاه ۲ خطی مقاله بدون تگ HTML..."
                  className="w-full rounded-xl border border-stone-200 px-3.5 py-2 text-xs leading-6 outline-none focus:border-[var(--brand-primary)]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-xs font-bold text-stone-700">
                  متن کامل مقاله (ویرایشگر بصری سئو — بدون نیاز به کد HTML)
                </label>
                <ProductRichTextEditor
                  value={form.content}
                  onChange={(content) => setForm((current) => ({ ...current, content }))}
                />
              </div>
            </div>

            <SerpPreviewCard
              title={form.seoTitle || form.title}
              description={(form.seoDescription || form.excerpt || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()}
              slugPath={`/mag/${form.slug || 'article'}`}
            />

            <SeoScoreAnalyzer
              entityLabel="مقاله مجله"
              title={form.title}
              seoTitle={form.seoTitle}
              seoDescription={form.seoDescription || form.excerpt}
              htmlContent={form.content}
              minWords={ux.seoMinArticleWords}
            />

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold text-stone-700">عنوان سئو مقاله (Meta Title)</label>
                <input
                  type="text"
                  value={form.seoTitle}
                  onChange={(e) => setForm({ ...form, seoTitle: e.target.value })}
                  className="w-full rounded-xl border border-stone-200 px-3 py-2 text-xs outline-none focus:border-[var(--brand-primary)]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-stone-700">توضیحات متا (Meta Description)</label>
                <input
                  type="text"
                  value={form.seoDescription}
                  onChange={(e) => setForm({ ...form, seoDescription: e.target.value })}
                  className="w-full rounded-xl border border-stone-200 px-3 py-2 text-xs outline-none focus:border-[var(--brand-primary)]"
                />
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs font-bold text-stone-700">
              <input
                type="checkbox"
                checked={form.isPublished}
                onChange={(e) => setForm({ ...form, isPublished: e.target.checked })}
                className="accent-[var(--brand-primary)]"
              />
              نمایش مقاله در مجله
            </label>
            <button
              type="submit"
              disabled={uploadingCover}
              className="w-full cursor-pointer rounded-xl bg-gradient-to-l from-[var(--brand-primary)] to-[var(--brand-primary-hover)] py-3 text-xs font-bold text-white shadow-md disabled:opacity-50"
            >
              {form.isPublished ? 'ذخیره و انتشار مقاله' : 'ذخیرهٔ پیش‌نویس'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

/* ==========================================
   4. FULL SITE SETTINGS & VIDEOS MANAGER
========================================== */
function AdminFooterLivePreview({
  settings,
  brandName,
  phonePrimary,
  phoneSecondary,
}: {
  settings: LiveFooterSettings;
  brandName: string;
  phonePrimary: string;
  phoneSecondary: string;
}) {
  const [open, setOpen] = useState(true);

  return (
    <section className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 px-4 py-3.5 sm:px-5">
        <div className="flex items-center gap-2">
          <Eye className="h-4 w-4 text-pink-600" />
          <div>
            <h3 className="text-sm font-black text-stone-800">پیش‌نمایش زنده فوتر</h3>
            <p className="mt-0.5 text-[11px] text-stone-500">با تغییر طرح، متن یا رنگ بلافاصله به‌روزرسانی می‌شود.</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="cursor-pointer rounded-xl border border-stone-200 bg-stone-50 px-3 py-1.5 text-[11px] font-bold text-stone-600 transition hover:border-stone-300 hover:bg-stone-100"
        >
          {open ? 'جمع کردن' : 'نمایش پیش‌نمایش'}
        </button>
      </div>

      {open && (
        <div className="bg-stone-100/70 p-4 sm:p-5">
          <FooterView
            preview
            general={{ brandName, phonePrimary, phoneSecondary }}
            footer={settings}
          />
        </div>
      )}
    </section>
  );
}

export function AdminSiteSettingsTab({
  settings,
  settingsStatus = 'ready',
  videos,
  apiBase,
  token,
  onRefresh,
  mode = 'settings',
}: {
  settings: Record<string, Record<string, unknown>>;
  settingsStatus?: 'loading' | 'ready' | 'error';
  videos: AdminVideoRow[];
  apiBase: string;
  token: string;
  onRefresh: () => void;
  mode?: 'settings' | 'videos' | 'footer';
}) {
  const gen = (settings.general || {}) as Record<string, string | number>;
  const FOOTER_SUB_TABS = ['brand', 'links', 'style', 'trust'] as const;
  type FooterSubTab = (typeof FOOTER_SUB_TABS)[number];
  const { activeTab: footerSubTab, setActiveTab: setFooterSubTab } = useAdminSubTab<FooterSubTab>(
    'footerTab',
    FOOTER_SUB_TABS,
    'brand',
  );
  const [footerDraft, setFooterDraft] = useState<LiveFooterSettings>(DEFAULT_FOOTER_SETTINGS);
  const [savingFooter, setSavingFooter] = useState(false);
  const [brandName, setBrandName] = useState(String(gen.brandName || 'حجاب‌سرای چارقد'));
  const [phonePrimary, setPhonePrimary] = useState(String(gen.phonePrimary || ''));
  const [phoneSecondary, setPhoneSecondary] = useState(String(gen.phoneSecondary || '06132221234'));
  const [faviconUrl, setFaviconUrl] = useState(String(gen.faviconUrl || ''));
  const [uploadingFavicon, setUploadingFavicon] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const g = (settings.general || {}) as Record<string, string | number>;
    if (Object.keys(g).length === 0) return;
    if (typeof g.brandName === 'string') setBrandName(g.brandName);
    if (typeof g.phonePrimary === 'string') setPhonePrimary(g.phonePrimary);
    if (typeof g.phoneSecondary === 'string') setPhoneSecondary(g.phoneSecondary);
    if (typeof g.faviconUrl === 'string') setFaviconUrl(g.faviconUrl);
  }, [settings.general]);

  const handleUploadFavicon = async (file: File) => {
    setUploadingFavicon(true);
    try {
      const fd = new FormData();
      fd.append('image', file);
      fd.append('alt', 'فاوآیکون سایت');
      fd.append('title', 'فاوآیکون');
      const res = await fetch(`${apiBase}/media`, {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + token },
        body: fd,
      });
      const data = await res.json().catch(() => ({}));
      const uploadedUrl = data?.url || data?.data?.url;
      if (!res.ok || !uploadedUrl) {
        toast.error(data?.message || 'آپلود فاوآیکون ناموفق بود.');
        return;
      }
      setFaviconUrl(String(uploadedUrl));
      toast.success('فاوآیکون آپلود شد — برای اعمال روی سایت، دکمه ذخیره را بزنید.');
    } catch {
      toast.error('خطا در ارتباط با سرور برای آپلود فاوآیکون.');
    } finally {
      setUploadingFavicon(false);
    }
  };

  // Videos
  const [vidTitle, setVidTitle] = useState('');
  const [vidCustomer, setVidCustomer] = useState('');
  const [vidCity, setVidCity] = useState('');
  const [vidQuote, setVidQuote] = useState('');
  const [vidDuration, setVidDuration] = useState('00:30');
  const [vidUrl, setVidUrl] = useState('/videos/testimonial-1.mp4');
  const [vidPoster, setVidPoster] = useState('/images/products/laya-2.webp');
  const [vidProductTitle, setVidProductTitle] = useState('');
  const [vidProductSlug, setVidProductSlug] = useState('');
  const [vidRating, setVidRating] = useState(5);
  const [editingVideo, setEditingVideo] = useState<AdminVideoRow | null>(null);
  const [savingVideoId, setSavingVideoId] = useState<string | null>(null);

  useEffect(() => {
    const saved = settings.footer as Partial<LiveFooterSettings> | undefined;
    if (!saved) return;
    const guideLinks = Array.isArray(saved.guideLinks)
      ? saved.guideLinks.filter(
          (link): link is LiveFooterLink =>
            Boolean(link) &&
            typeof link === 'object' &&
            typeof (link as LiveFooterLink).label === 'string' &&
            typeof (link as LiveFooterLink).href === 'string',
        )
      : DEFAULT_FOOTER_SETTINGS.guideLinks;
    const socialLinks = Array.isArray(saved.socialLinks)
      ? saved.socialLinks.filter(
          (social): social is LiveFooterSocialLink =>
            Boolean(social) &&
            typeof social === 'object' &&
            typeof (social as LiveFooterSocialLink).id === 'string' &&
            typeof (social as LiveFooterSocialLink).name === 'string' &&
            typeof (social as LiveFooterSocialLink).url === 'string' &&
            typeof (social as LiveFooterSocialLink).icon === 'string' &&
            typeof (social as LiveFooterSocialLink).color === 'string' &&
            typeof (social as LiveFooterSocialLink).isActive === 'boolean',
        )
      : DEFAULT_FOOTER_SETTINGS.socialLinks;
    setFooterDraft({
      ...DEFAULT_FOOTER_SETTINGS,
      ...saved,
      guideLinks,
      socialLinks,
    });
  }, [settings.footer]);

  const updateFooterSetting = (
    key: Exclude<keyof LiveFooterSettings, 'guideLinks' | 'socialLinks' | 'serviceItems'>,
    value: string | number | boolean,
  ) => {
    setFooterDraft((current) => ({ ...current, [key]: value }));
  };

  const updateFooterLink = (index: number, key: keyof LiveFooterLink, value: string) => {
    setFooterDraft((current) => ({
      ...current,
      guideLinks: current.guideLinks.map((link, linkIndex) =>
        linkIndex === index ? { ...link, [key]: value } : link,
      ),
    }));
  };

  const updateFooterSocialLink = (
    index: number,
    patch: Partial<LiveFooterSocialLink>,
  ) => {
    setFooterDraft((current) => ({
      ...current,
      socialLinks: current.socialLinks.map((social, socialIndex) =>
        socialIndex === index ? { ...social, ...patch } : social,
      ),
    }));
  };

  const handleSaveFooter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (settingsStatus !== 'ready') {
      toast.error('تنظیمات فوتر هنوز از سرور بارگذاری نشده است؛ لطفاً چند لحظه صبر کنید.');
      return;
    }
    if (footerDraft.guideLinks.some((link) => !link.label.trim() || !link.href.trim())) {
      toast.error('متن و نشانی همه پیوندهای فوتر را تکمیل کنید یا ردیف خالی را حذف کنید.');
      return;
    }
    if (
      footerDraft.socialLinks.some(
        (social) =>
          !social.name.trim() ||
          (social.isActive && !/^https?:\/\/\S+$/i.test(social.url.trim())) ||
          !/^#[0-9a-f]{6}$/i.test(social.color),
      )
    ) {
      toast.error('برای هر شبکه، نام و رنگ معتبر وارد کنید؛ لینک شبکه فعال باید با http:// یا https:// شروع شود.');
      return;
    }

    setSavingFooter(true);
    try {
      const res = await fetch(`${apiBase}/admin/settings`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
        body: JSON.stringify({ key: 'footer', value: footerDraft }),
      });
      if (!res.ok) {
        const error = await res.json().catch(() => ({}));
        throw new Error(error.message || `ذخیره تنظیمات فوتر انجام نشد (کد ${res.status}).`);
      }
      toast.success('تنظیمات فوتر ذخیره شد.');
      onRefresh();
      window.dispatchEvent(new Event('site-config:refresh'));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'ارتباط با سرور برقرار نشد.');
    } finally {
      setSavingFooter(false);
    }
  };

  const handleSaveGeneral = async (e: React.FormEvent) => {
    e.preventDefault();
    if (settingsStatus !== 'ready') {
      toast.error('تنظیمات عمومی هنوز از سرور بارگذاری نشده است؛ لطفاً چند لحظه صبر کنید.');
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(`${apiBase}/admin/settings`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
        body: JSON.stringify({
          key: 'general',
          value: {
            ...gen,
            brandName,
            phonePrimary,
            phoneSecondary,
            faviconUrl: faviconUrl.trim(),
          },
        }),
      });
      if (!res.ok) throw new Error();
      if (typeof window !== 'undefined') window.dispatchEvent(new Event('site-config:refresh'));
      toast.success('تنظیمات عمومی و تماس فروشگاه ذخیره شد.');
      onRefresh();
    } catch {
      toast.error('خطا در ذخیره تنظیمات.');
    } finally {
      setSaving(false);
    }
  };

  const addVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!vidTitle.trim()) {
      toast.error('عنوان ویدیو را وارد کنید.');
      return;
    }
    if (!vidUrl.trim()) {
      toast.error('آدرس ویدیو را وارد کنید.');
      return;
    }
    try {
      const res = await fetch(`${apiBase}/admin/videos`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
        body: JSON.stringify({
          title: vidTitle,
          customerName: vidCustomer,
          city: vidCity,
          quote: vidQuote,
          videoUrl: vidUrl,
          posterUrl: vidPoster,
          duration: vidDuration,
          productTitle: vidProductTitle,
          productSlug: vidProductSlug,
          rating: vidRating,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        toast.error(err?.message || 'ذخیره ویدیو انجام نشد.');
        return;
      }
      toast.success('ویدیو تجربه خریدار جدید اضافه شد.');
      setVidTitle('');
      setVidCustomer('');
      setVidCity('');
      setVidQuote('');
      setVidDuration('00:30');
      setVidProductTitle('');
      setVidProductSlug('');
      setVidRating(5);
      onRefresh();
      window.dispatchEvent(new Event('site-config:refresh'));
    } catch {
      toast.error('خطای ارتباط با سرور در ثبت ویدیو.');
    }
  };

  const updateVideo = async (
    video: AdminVideoRow,
    patch: Partial<Omit<AdminVideoRow, 'id'>>,
  ): Promise<boolean> => {
    try {
      const res = await fetch(`${apiBase}/admin/videos/${video.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
        body: JSON.stringify(patch),
      });
      if (!res.ok) {
        toast.error(`به‌روزرسانی ویدیو انجام نشد (کد ${res.status}).`);
        return false;
      }
      toast.success('ویدیو به‌روزرسانی شد');
      onRefresh();
      window.dispatchEvent(new Event('site-config:refresh'));
      return true;
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'ارتباط با سرور برقرار نشد.');
      return false;
    }
  };

  const updateVideoDraft = <K extends keyof AdminVideoRow,>(
    key: K,
    value: AdminVideoRow[K],
  ) => {
    setEditingVideo((current) => (current ? { ...current, [key]: value } : current));
  };

  const saveVideoEdits = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingVideo) return;
    if (!editingVideo.title.trim() || !editingVideo.videoUrl.trim() || !editingVideo.posterUrl.trim()) {
      toast.error('عنوان و آدرس ویدیو و تصویر کاور الزامی است.');
      return;
    }

    setSavingVideoId(editingVideo.id);
    const saved = await updateVideo(editingVideo, {
      title: editingVideo.title,
      customerName: editingVideo.customerName,
      city: editingVideo.city,
      quote: editingVideo.quote,
      duration: editingVideo.duration,
      videoUrl: editingVideo.videoUrl,
      posterUrl: editingVideo.posterUrl,
      productTitle: editingVideo.productTitle,
      productSlug: editingVideo.productSlug,
      rating: editingVideo.rating,
      sortOrder: editingVideo.sortOrder,
      isActive: editingVideo.isActive,
    });
    if (saved) setEditingVideo((current) => current?.id === editingVideo.id ? null : current);
    setSavingVideoId(null);
  };

  const copyVideoUrl = async (videoUrl: string) => {
    try {
      await navigator.clipboard.writeText(videoUrl);
      toast.success('لینک ویدیو کپی شد');
    } catch {
      toast.error('کپی لینک با مرورگر امکان‌پذیر نبود');
    }
  };

  const duplicateVideo = async (id: string) => {
    const res = await fetch(`${apiBase}/admin/videos/${id}/copy`, {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + token },
    });
    if (!res.ok) {
      toast.error('کپی ویدیو انجام نشد');
      return;
    }
    toast.success('کپی ویدیو به حالت غیرفعال اضافه شد');
    onRefresh();
    window.dispatchEvent(new Event('site-config:refresh'));
  };

  const deleteVideo = async (id: string) => {
    const res = await fetch(`${apiBase}/admin/videos/${id}`, {
      method: 'DELETE',
      headers: { Authorization: 'Bearer ' + token },
    });
    if (!res.ok) {
      toast.error(`حذف ویدیو انجام نشد (کد ${res.status}).`);
      return;
    }
    toast.success('ویدیو حذف شد.');
    onRefresh();
    window.dispatchEvent(new Event('site-config:refresh'));
  };

  return (
    <div className="space-y-6">
      {mode === 'settings' && (
      <form
        id="admin-general-settings-form"
        noValidate
        onSubmit={handleSaveGeneral}
        className="space-y-5 rounded-3xl border border-stone-200/90 bg-white p-6 shadow-2xs"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-4">
          <h2 className="flex items-center gap-2 text-base font-black text-stone-900">
            <Sliders className="h-5 w-5 text-[var(--brand-primary)]" />
            تنظیمات عمومی سایت (تماس و شبکه‌های اجتماعی)
          </h2>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#1C1917] px-5 py-2.5 text-xs font-bold text-white hover:bg-[var(--brand-primary)]"
          >
            <Save className="h-4 w-4" />
            {saving ? 'در حال ذخیره...' : 'ذخیره تنظیمات سایت'}
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-bold text-stone-700">نام برند / فروشگاه</label>
            <input
              type="text"
              value={brandName}
              onChange={(e) => setBrandName(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-xs outline-none focus:border-[var(--brand-primary)] focus:bg-white"
            />
          </div>
          <div className="flex items-center rounded-xl border border-pink-100 bg-pink-50/60 px-4 py-3 text-xs leading-6 text-pink-800">
            متن و رنگ نوار اطلاع‌رسانی از بخش «سربرگ و منوها» مدیریت می‌شود.
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-bold text-stone-700">شماره تماس اصلی پشتیبانی</label>
            <input
              type="text"
              dir="ltr"
              value={phonePrimary}
              onChange={(e) => setPhonePrimary(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 font-mono text-xs outline-none focus:border-[var(--brand-primary)] focus:bg-white"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-bold text-stone-700">شماره تماس دوم</label>
            <input
              type="text"
              dir="ltr"
              value={phoneSecondary}
              onChange={(e) => setPhoneSecondary(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 font-mono text-xs outline-none focus:border-[var(--brand-primary)] focus:bg-white"
            />
          </div>
          <div className="rounded-2xl border border-stone-200 bg-stone-50/60 p-4 md:col-span-2">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <label className="block text-xs font-extrabold text-stone-800">فاوآیکون سایت (آیکن تب مرورگر)</label>
                <p className="mt-0.5 text-[11px] text-stone-500">
                  تصویر مربعی با پس‌زمینه شفاف (PNG، SVG، ICO یا WebP — پیشنهادی: ۶۴×۶۴ یا ۵۱۲×۵۱۲ پیکسل).
                </p>
              </div>
              <div className="inline-flex items-center gap-2 rounded-xl border border-stone-200 bg-white px-3 py-1.5 shadow-2xs">
                {faviconUrl.trim() ? (
                  <img
                    src={faviconUrl.trim()}
                    alt="پیش‌نمایش فاوآیکون"
                    className="h-4 w-4 rounded-sm object-contain"
                  />
                ) : (
                  <span className="h-4 w-4 rounded-sm bg-pink-100 ring-1 ring-pink-200" />
                )}
                <span className="text-[11px] font-bold text-stone-700">{brandName || 'حجاب‌سرای چارقد'}</span>
                <span className="text-[10px] text-stone-400">پیش‌نمایش تب</span>
              </div>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <input
                type="text"
                dir="ltr"
                value={faviconUrl}
                onChange={(e) => setFaviconUrl(e.target.value)}
                placeholder="https://... یا /api/v1/media/..."
                className="flex-1 rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 font-mono text-xs outline-none focus:border-[var(--brand-primary)]"
              />
              <label className={`inline-flex cursor-pointer items-center justify-center rounded-xl bg-stone-900 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-stone-800 ${uploadingFavicon ? 'pointer-events-none opacity-60' : ''}`}>
                <span>{uploadingFavicon ? 'در حال آپلود...' : 'آپلود تصویر'}</span>
                <input
                  type="file"
                  accept=".ico,.png,.svg,.webp,image/png,image/svg+xml,image/webp,image/x-icon"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void handleUploadFavicon(f);
                    e.currentTarget.value = '';
                  }}
                />
              </label>
              {faviconUrl.trim() && (
                <button
                  type="button"
                  onClick={() => setFaviconUrl('')}
                  className="cursor-pointer rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-xs font-bold text-stone-600 transition hover:bg-rose-50 hover:text-rose-600"
                >
                  حذف
                </button>
              )}
            </div>
          </div>
          <div className="flex items-center rounded-xl border border-pink-100 bg-pink-50/60 px-4 py-3 text-xs leading-6 text-pink-800 md:col-span-2">
            شبکه‌های اجتماعی را از بخش «فوتر و پانوشت» اضافه و مدیریت کنید.
          </div>
        </div>
        <AdminStickySaveBar
          saving={saving}
          formId="admin-general-settings-form"
          label="ذخیره تنظیمات سایت"
          onSave={() => {
            const el = document.getElementById('admin-general-settings-form') as HTMLFormElement | null;
            el?.requestSubmit();
          }}
        />
      </form>
      )}

      {mode === 'footer' && (
        <form
          id="admin-footer-settings-form"
          noValidate
          onSubmit={handleSaveFooter}
          className="space-y-5 rounded-3xl border border-stone-200/90 bg-white p-6 shadow-2xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-4">
            <div>
              <h2 className="text-base font-black text-stone-900">مدیریت کامل فوتر</h2>
              <p className="mt-1 text-[11px] text-stone-500">
                رنگ‌ها، متن‌ها، پیوندها و اطلاعات تماس فوتر هر دو نسخه سایت را ویرایش کنید.
              </p>
            </div>
            <button
              type="submit"
              disabled={savingFooter}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#1C1917] px-5 py-2.5 text-xs font-bold text-white hover:bg-[var(--brand-primary)] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Save className="h-4 w-4" />
              {savingFooter ? 'در حال ذخیره...' : 'ذخیره تنظیمات فوتر'}
            </button>
          </div>

          <AdminFooterLivePreview
            settings={footerDraft}
            brandName={brandName}
            phonePrimary={phonePrimary}
            phoneSecondary={phoneSecondary}
          />

          <AdminSubTabs<FooterSubTab>
            ariaLabel="بخش‌های تنظیمات فوتر"
            activeTab={footerSubTab}
            onChange={setFooterSubTab}
            tabs={[
              { id: 'brand', label: 'اطلاعات و درباره', icon: Globe },
              {
                id: 'links',
                label: 'ستون‌ها و لینک‌ها',
                icon: Link2,
                badge: footerDraft.guideLinks.length > 0 ? footerDraft.guideLinks.length : undefined,
              },
              { id: 'style', label: 'رنگ‌ها و فاصله‌گذاری', icon: Sliders },
              {
                id: 'trust',
                label: 'نماد اعتماد و شبکه‌ها',
                icon: CheckCircle2,
                badge: footerDraft.socialLinks.length > 0 ? footerDraft.socialLinks.length : undefined,
              },
            ]}
          />

          <section className={footerSubTab === 'style' ? '' : 'hidden'}>
            <h3 className="mb-3 text-sm font-extrabold text-stone-800">رنگ‌بندی</h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {FOOTER_COLOR_FIELDS.map(({ key, label }) => (
                <label
                  key={key}
                  className="flex items-center justify-between gap-3 rounded-xl border border-stone-200 px-3 py-2.5 text-xs font-semibold text-stone-700"
                >
                  <span>{label}</span>
                  <input
                    type="color"
                    value={String(footerDraft[key] || '#ffffff')}
                    onChange={(e) =>
                      updateFooterSetting(
                        key as Exclude<keyof LiveFooterSettings, 'guideLinks' | 'socialLinks' | 'serviceItems'>,
                        e.target.value,
                      )
                    }
                    aria-label={label}
                    className="h-8 w-12 cursor-pointer rounded border-0 bg-transparent p-0"
                  />
                </label>
              ))}
            </div>
          </section>

          <section className={footerSubTab === 'brand' ? '' : 'hidden'}>
            <h3 className="mb-3 text-sm font-extrabold text-stone-800">لوگو و درباره فروشگاه</h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input
                type="text"
                dir="ltr"
                value={footerDraft.logoUrl}
                onChange={(e) => updateFooterSetting('logoUrl', e.target.value)}
                placeholder="آدرس لوگو (مثلاً /images/logo.png)"
                aria-label="آدرس لوگوی فوتر"
                className="rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 font-mono text-xs outline-none focus:border-[var(--brand-primary)] focus:bg-white"
              />
              <input
                type="text"
                value={footerDraft.aboutTitle}
                onChange={(e) => updateFooterSetting('aboutTitle', e.target.value)}
                placeholder="عنوان بخش درباره (از {brandName} برای نام برند استفاده کنید)"
                aria-label="عنوان درباره فروشگاه"
                className="rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-xs outline-none focus:border-[var(--brand-primary)] focus:bg-white"
              />
              <textarea
                rows={3}
                value={footerDraft.aboutDescription}
                onChange={(e) => updateFooterSetting('aboutDescription', e.target.value)}
                placeholder="متن درباره فروشگاه"
                aria-label="متن درباره فروشگاه"
                className="rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-xs outline-none focus:border-[var(--brand-primary)] focus:bg-white sm:col-span-2"
              />
            </div>
          </section>

          <section className={footerSubTab === 'links' ? '' : 'hidden'}>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-extrabold text-stone-800">عنوان و پیوندهای فوتر</h3>
              <button
                type="button"
                onClick={() =>
                  setFooterDraft((current) => ({
                    ...current,
                    guideLinks: [...current.guideLinks, { label: '', href: '' }],
                  }))
                }
                className="inline-flex items-center gap-1 rounded-lg bg-pink-50 px-3 py-2 text-[11px] font-bold text-[var(--brand-primary)] hover:bg-pink-100"
              >
                <Plus className="h-3.5 w-3.5" />
                افزودن پیوند
              </button>
            </div>
            <input
              type="text"
              value={footerDraft.guideTitle}
              onChange={(e) => updateFooterSetting('guideTitle', e.target.value)}
              placeholder="عنوان ستون پیوندها"
              aria-label="عنوان ستون پیوندها"
              className="mb-3 w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-xs outline-none focus:border-[var(--brand-primary)] focus:bg-white sm:max-w-md"
            />
            <div className="space-y-2">
              {footerDraft.guideLinks.map((link, index) => (
                <div key={index} className="grid grid-cols-1 items-center gap-2 sm:grid-cols-[1fr_1.5fr_auto]">
                  <input
                    type="text"
                    value={link.label}
                    onChange={(e) => updateFooterLink(index, 'label', e.target.value)}
                    placeholder="متن پیوند"
                    aria-label={`متن پیوند ${index + 1}`}
                    className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2.5 text-xs outline-none focus:border-[var(--brand-primary)] focus:bg-white"
                  />
                  <input
                    type="text"
                    dir="ltr"
                    value={link.href}
                    onChange={(e) => updateFooterLink(index, 'href', e.target.value)}
                    placeholder="/shop یا https://example.com"
                    aria-label={`نشانی پیوند ${index + 1}`}
                    className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2.5 font-mono text-xs outline-none focus:border-[var(--brand-primary)] focus:bg-white"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setFooterDraft((current) => ({
                        ...current,
                        guideLinks: current.guideLinks.filter((_, linkIndex) => linkIndex !== index),
                      }))
                    }
                    aria-label={`حذف پیوند ${index + 1}`}
                    className="justify-self-start rounded-lg p-2 text-rose-500 hover:bg-rose-50 sm:justify-self-center"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </section>

          <section className={footerSubTab === 'brand' ? 'border-t border-stone-100 pt-4' : 'hidden'}>
            <h3 className="mb-3 text-sm font-extrabold text-stone-800">اطلاعات تماس و نماد اعتماد</h3>
            <p className="mb-3 text-[11px] text-stone-500">
              شماره تماس از تنظیمات عمومی سایت خوانده می‌شود؛ شبکه‌های اجتماعی را در بخش جداگانهٔ پایین مدیریت کنید.
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input
                type="text"
                value={footerDraft.contactTitle}
                onChange={(e) => updateFooterSetting('contactTitle', e.target.value)}
                placeholder="عنوان بخش تماس"
                aria-label="عنوان بخش تماس"
                className="rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-xs outline-none focus:border-[var(--brand-primary)] focus:bg-white"
              />
              <input
                type="text"
                value={footerDraft.contactAddress}
                onChange={(e) => updateFooterSetting('contactAddress', e.target.value)}
                placeholder="نشانی و توضیحات تماس"
                aria-label="نشانی فوتر"
                className="rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-xs outline-none focus:border-[var(--brand-primary)] focus:bg-white"
              />
              <input
                type="text"
                value={footerDraft.supportHours}
                onChange={(e) => updateFooterSetting('supportHours', e.target.value)}
                placeholder="ساعت پاسخگویی"
                aria-label="ساعت پاسخگویی"
                className="rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-xs outline-none focus:border-[var(--brand-primary)] focus:bg-white"
              />
              <input
                type="text"
                value={footerDraft.trustTitle}
                onChange={(e) => updateFooterSetting('trustTitle', e.target.value)}
                placeholder="عنوان نماد اعتماد"
                aria-label="عنوان نماد اعتماد"
                className="rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-xs outline-none focus:border-[var(--brand-primary)] focus:bg-white"
              />
              <input
                type="text"
                value={footerDraft.trustLabel}
                onChange={(e) => updateFooterSetting('trustLabel', e.target.value)}
                placeholder="متن داخل نشان اعتماد"
                aria-label="متن نشان اعتماد"
                className="rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-xs outline-none focus:border-[var(--brand-primary)] focus:bg-white"
              />
              <input
                type="text"
                value={footerDraft.trustDescription}
                onChange={(e) => updateFooterSetting('trustDescription', e.target.value)}
                placeholder="توضیح تکمیلی نشان اعتماد"
                aria-label="توضیح نشان اعتماد"
                className="rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-xs outline-none focus:border-[var(--brand-primary)] focus:bg-white"
              />
              <textarea
                rows={2}
                value={footerDraft.copyrightText}
                onChange={(e) => updateFooterSetting('copyrightText', e.target.value)}
                placeholder="متن کپی‌رایت؛ {brandName} با نام برند جایگزین می‌شود"
                aria-label="متن کپی‌رایت"
                className="rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-xs outline-none focus:border-[var(--brand-primary)] focus:bg-white sm:col-span-2"
              />
            </div>
          </section>

            {/* Footer Spacing & Height Controls */}
          <section className={footerSubTab === 'style' ? 'border-t border-stone-100 pt-4' : 'hidden'}>
            <h3 className="text-sm font-extrabold text-stone-800">ارتفاع و فاصله‌گذاری بخش مشکی فوتر</h3>
            <p className="mt-1 text-[11px] text-stone-500">
              ارتفاع بخش مشکی و اندازه لوگو را مستقیماً تنظیم و در پیش‌نمایش زنده بالا ببینید.
            </p>
            <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border border-stone-200 bg-stone-50/70 p-3.5">
                <div className="mb-2 flex items-center justify-between text-xs font-bold text-stone-700">
                  <span>فاصله از بالا</span>
                  <span className="font-mono text-[var(--brand-primary)]">{Number(footerDraft.footerPaddingTop) || 64}px</span>
                </div>
                <input
                  type="range"
                  min={24}
                  max={180}
                  step={4}
                  value={Number(footerDraft.footerPaddingTop) || 64}
                  onChange={(e) => updateFooterSetting('footerPaddingTop', Number(e.target.value))}
                  className="w-full cursor-pointer accent-[var(--brand-primary)]"
                />
              </div>
              <div className="rounded-2xl border border-stone-200 bg-stone-50/70 p-3.5">
                <div className="mb-2 flex items-center justify-between text-xs font-bold text-stone-700">
                  <span>فاصله از پایین</span>
                  <span className="font-mono text-[var(--brand-primary)]">{Number(footerDraft.footerPaddingBottom) || 40}px</span>
                </div>
                <input
                  type="range"
                  min={16}
                  max={180}
                  step={4}
                  value={Number(footerDraft.footerPaddingBottom) || 40}
                  onChange={(e) => updateFooterSetting('footerPaddingBottom', Number(e.target.value))}
                  className="w-full cursor-pointer accent-[var(--brand-primary)]"
                />
              </div>
              <div className="rounded-2xl border border-stone-200 bg-stone-50/70 p-3.5">
                <div className="mb-2 flex items-center justify-between text-xs font-bold text-stone-700">
                  <span>حداقل ارتفاع بخش مشکی</span>
                  <span className="font-mono text-[var(--brand-primary)]">
                    {Number(footerDraft.footerMinHeight) > 0 ? `${footerDraft.footerMinHeight}px` : 'خودکار'}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={480}
                  step={10}
                  value={Number(footerDraft.footerMinHeight) || 0}
                  onChange={(e) => updateFooterSetting('footerMinHeight', Number(e.target.value))}
                  className="w-full cursor-pointer accent-[var(--brand-primary)]"
                />
              </div>
              <div className="rounded-2xl border border-stone-200 bg-stone-50/70 p-3.5">
                <div className="mb-2 flex items-center justify-between text-xs font-bold text-stone-700">
                  <span>ارتفاع لوگو</span>
                  <span className="font-mono text-[var(--brand-primary)]">{Number(footerDraft.logoHeight) || 48}px</span>
                </div>
                <input
                  type="range"
                  min={28}
                  max={96}
                  step={2}
                  value={Number(footerDraft.logoHeight) || 48}
                  onChange={(e) => updateFooterSetting('logoHeight', Number(e.target.value))}
                  className="w-full cursor-pointer accent-[var(--brand-primary)]"
                />
              </div>
            </div>
          </section>

          {/* Trust Badge Image / Link / HTML Embed */}
          <section className={footerSubTab === 'trust' ? '' : 'hidden'}>
            <h3 className="text-sm font-extrabold text-stone-800">تصویر یا کد HTML نماد اعتماد (اینماد / ساماندهی)</h3>
            <p className="mt-1 text-[11px] text-stone-500">
              اولویت نمایش در فوتر: <strong className="text-stone-700">کد HTML اختصاصی</strong> ←{' '}
              <strong className="text-stone-700">تصویر نماد</strong> ← <strong className="text-stone-700">باکس پیش‌فرض</strong>.
            </p>
            <div className="mt-3 grid gap-4 sm:grid-cols-2">
              <div className="space-y-3">
                <AdminImageField
                  label="تصویر نماد اعتماد"
                  value={footerDraft.trustImageUrl || ''}
                  apiBase={apiBase}
                  token={token}
                  onChange={(url) => updateFooterSetting('trustImageUrl', url)}
                  onBusyChange={() => {}}
                />
                <input
                  type="url"
                  dir="ltr"
                  value={footerDraft.trustLinkUrl || ''}
                  onChange={(e) => updateFooterSetting('trustLinkUrl', e.target.value)}
                  placeholder="https://trustseal.enamad.ir/?id=..."
                  aria-label="لینک نماد اعتماد"
                  className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-xs outline-none focus:border-[var(--brand-primary)] focus:bg-white"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-bold text-stone-700">
                  کد HTML اختصاصی نماد (اختیاری — برای کد رسمی اینماد)
                </label>
                <textarea
                  rows={5}
                  dir="ltr"
                  value={footerDraft.trustHtml || ''}
                  onChange={(e) => updateFooterSetting('trustHtml', e.target.value)}
                  placeholder={'<a referrerpolicy="origin" target="_blank" href="..."><img src="..." alt="enamad" /></a>'}
                  aria-label="کد HTML نماد اعتماد"
                  className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 font-mono text-[11px] outline-none focus:border-[var(--brand-primary)] focus:bg-white"
                />
              </div>
            </div>
          </section>

          <section className={footerSubTab === 'trust' ? 'border-t border-stone-100 pt-4' : 'hidden'}>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-extrabold text-stone-800">شبکه‌های اجتماعی فوتر</h3>
                <p className="mt-1 text-[11px] text-stone-500">
                  هر تعداد لینک خواستید اضافه کنید؛ نام، نشانی، آیکن، رنگ و وضعیت نمایش هرکدام جداگانه تنظیم می‌شود.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setFooterDraft((current) => ({
                    ...current,
                    socialLinks: [
                      ...current.socialLinks,
                      {
                        id: `social-${Date.now()}-${current.socialLinks.length}`,
                        name: 'شبکه اجتماعی جدید',
                        url: '',
                        icon: 'Link2',
                        color: current.accentColor,
                        isActive: true,
                      },
                    ],
                  }))
                }
                className="inline-flex items-center gap-1.5 rounded-lg bg-pink-50 px-3 py-2 text-[11px] font-bold text-[var(--brand-primary)] hover:bg-pink-100"
              >
                <Plus className="h-3.5 w-3.5" />
                افزودن شبکه اجتماعی
              </button>
            </div>

            <div className="mb-3 grid gap-3 rounded-xl border border-stone-200 bg-white p-3 sm:grid-cols-3">
              <label className="flex items-center justify-between gap-2 text-xs font-bold text-stone-700">
                <span>پس‌زمینه پیش‌فرض آیکن‌ها</span>
                <input
                  type="color"
                  value={/^#[0-9a-f]{6}$/i.test(String(footerDraft.socialIconBgColor || '')) ? String(footerDraft.socialIconBgColor) : '#000000'}
                  onChange={(e) => updateFooterSetting('socialIconBgColor', e.target.value)}
                  className="h-8 w-12 cursor-pointer rounded border border-stone-200 bg-transparent p-0.5"
                />
              </label>
              <label className="flex items-center justify-between gap-2 text-xs font-bold text-stone-700">
                <span>رنگ پیش‌فرض آیکن‌ها</span>
                <input
                  type="color"
                  value={/^#[0-9a-f]{6}$/i.test(String(footerDraft.socialIconColor || '')) ? String(footerDraft.socialIconColor) : '#ffffff'}
                  onChange={(e) => updateFooterSetting('socialIconColor', e.target.value)}
                  className="h-8 w-12 cursor-pointer rounded border border-stone-200 bg-transparent p-0.5"
                />
              </label>
              <div className="flex items-center justify-between gap-2 text-xs font-bold text-stone-700">
                <span>شکل باکس آیکن</span>
                <CustomSelect
                  value={footerDraft.socialIconRadius || 'rounded'}
                  onChange={(val) => updateFooterSetting('socialIconRadius', val)}
                  className="w-32"
                  buttonClassName="rounded-xl py-1.5 text-xs"
                  options={[
                    { value: 'rounded', label: 'مربع گرد' },
                    { value: 'circle', label: 'دایره' },
                    { value: 'square', label: 'مربع تیز' },
                  ]}
                />
              </div>
            </div>
            <div className="space-y-3">
              {footerDraft.socialLinks.map((social, index) => (
                <div
                  key={social.id}
                  className="grid items-end gap-3 rounded-xl border border-stone-200 bg-stone-50/60 p-3 sm:grid-cols-2 xl:grid-cols-[1fr_1.5fr_170px_110px_auto]"
                >
                  <label className="block space-y-1.5">
                    <span className="text-[11px] font-bold text-stone-600">نام شبکه</span>
                    <input
                      type="text"
                      value={social.name}
                      onChange={(event) => updateFooterSocialLink(index, { name: event.target.value })}
                      placeholder="مثلاً اینستاگرام"
                      aria-label={`نام شبکه اجتماعی ${index + 1}`}
                      className="w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs outline-none focus:border-[var(--brand-primary)]"
                    />
                  </label>
                  <label className="block space-y-1.5">
                    <span className="text-[11px] font-bold text-stone-600">لینک شبکه</span>
                    <input
                      type="url"
                      dir="ltr"
                      value={social.url}
                      onChange={(event) => updateFooterSocialLink(index, { url: event.target.value })}
                      placeholder="https://..."
                      aria-label={`لینک شبکه اجتماعی ${index + 1}`}
                      className="w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-left text-xs outline-none focus:border-[var(--brand-primary)]"
                    />
                  </label>
                  <label className="block space-y-1.5">
                    <span className="text-[11px] font-bold text-stone-600">آیکن</span>
                    <span className="flex items-center gap-2 rounded-lg border border-stone-200 bg-white px-2">
                      <FooterSocialIcon
                        icon={social.icon}
                        name={social.name}
                        url={social.url}
                        customIconUrl={social.customIconUrl}
                        className="h-4 w-4 shrink-0 text-stone-600"
                      />
                      <CustomSelect
                        value={social.icon}
                        onChange={(val) => updateFooterSocialLink(index, { icon: val })}
                        aria-label={`آیکن شبکه اجتماعی ${index + 1}`}
                        className="min-w-0 flex-1"
                        buttonClassName="rounded-xl border-transparent bg-transparent py-1.5 text-xs hover:bg-stone-50"
                        options={FOOTER_SOCIAL_ICON_OPTIONS.map((option) => ({
                          value: option.value,
                          label: option.label,
                        }))}
                      />
                    </span>
                  </label>
                  <label className="block space-y-1.5">
                    <span className="text-[11px] font-bold text-stone-600">پس‌زمینه اختصاصی</span>
                    <input
                      type="color"
                      value={/^#[0-9a-f]{6}$/i.test(social.bgColor || '') ? String(social.bgColor) : (footerDraft.socialIconBgColor || '#000000')}
                      onChange={(event) => updateFooterSocialLink(index, { bgColor: event.target.value })}
                      aria-label={`رنگ پس‌زمینه شبکه اجتماعی ${index + 1}`}
                      className="h-9 w-full cursor-pointer rounded-lg border border-stone-200 bg-white p-1"
                    />
                  </label>
                  <div className="flex items-center justify-between gap-2">
                    <label className="flex items-center gap-1.5 whitespace-nowrap text-[10px] font-bold text-stone-600">
                      <input
                        type="checkbox"
                        checked={social.isActive}
                        onChange={(event) => updateFooterSocialLink(index, { isActive: event.target.checked })}
                        className="h-4 w-4 accent-[var(--brand-primary)]"
                      />
                      نمایش
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setFooterDraft((current) => ({
                          ...current,
                          socialLinks: current.socialLinks.filter((_, socialIndex) => socialIndex !== index),
                        }))
                      }
                      aria-label={`حذف شبکه اجتماعی ${index + 1}`}
                      className="rounded-lg p-2 text-rose-500 hover:bg-rose-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="sm:col-span-2 lg:col-span-5">
                    <AdminImageField
                      label="آیکن سفارشی (SVG / PNG — اختیاری؛ اگر خالی باشد آیکن برند خودکار نمایش داده می‌شود)"
                      value={social.customIconUrl || ''}
                      apiBase={apiBase}
                      token={token}
                      onChange={(url) => updateFooterSocialLink(index, { customIconUrl: url })}
                      onBusyChange={() => {}}
                    />
                  </div>
                </div>
              ))}
              {footerDraft.socialLinks.length === 0 && (
                <p className="rounded-xl border border-dashed border-stone-300 p-5 text-center text-xs text-stone-500">
                  هنوز شبکه‌ای اضافه نشده است.
                </p>
              )}
            </div>
          </section>

          <AdminStickySaveBar
            saving={savingFooter}
            formId="admin-footer-settings-form"
            label="ذخیره و انتشار فوتر"
            onSave={() => {
              const el = document.getElementById('admin-footer-settings-form') as HTMLFormElement | null;
              el?.requestSubmit();
            }}
          />
        </form>
      )}

      {/* Video Testimonials CMS */}
      {mode === 'videos' && (
      <div className="rounded-3xl border border-stone-200/90 bg-white p-6 shadow-2xs">
        <h3 className="mb-4 flex items-center gap-2 text-sm font-black text-stone-900">
          <Video className="h-4 w-4 text-[var(--brand-primary)]" />
          مدیریت ویدیوهای تجربه خریداران (صفحه اول)
        </h3>
        <form noValidate onSubmit={addVideo} className="mb-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          <input
            type="text"
            value={vidTitle}
            onChange={(e) => setVidTitle(e.target.value)}
            placeholder="عنوان (مثلاً رضایت خانم احمدی)"
            className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs outline-none focus:border-[var(--brand-primary)] focus:bg-white"
          />
          <input
            type="text"
            value={vidCustomer}
            onChange={(e) => setVidCustomer(e.target.value)}
            placeholder="نام خریدار"
            className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs outline-none focus:border-[var(--brand-primary)] focus:bg-white"
          />
          <input
            type="text"
            value={vidCity}
            onChange={(e) => setVidCity(e.target.value)}
            placeholder="شهر"
            className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs outline-none focus:border-[var(--brand-primary)] focus:bg-white"
          />
          <input
            type="text"
            dir="ltr"
            value={vidDuration}
            onChange={(e) => setVidDuration(e.target.value)}
            placeholder="00:30"
            className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 font-mono text-xs outline-none focus:border-[var(--brand-primary)] focus:bg-white"
          />
          <input
            type="text"
            dir="ltr"
            value={vidUrl}
            onChange={(e) => setVidUrl(e.target.value)}
            placeholder="/videos/testimonial-1.mp4"
            className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 font-mono text-xs outline-none focus:border-[var(--brand-primary)] focus:bg-white"
          />
          <div className="sm:col-span-2 lg:col-span-4">
            <AdminImageField
              label="تصویر کاور ویدئو (Poster)"
              value={vidPoster}
              apiBase={apiBase}
              token={token}
              onChange={(url) => setVidPoster(url)}
              onBusyChange={() => {}}
              removable
            />
          </div>
          <input
            type="text"
            value={vidProductTitle}
            onChange={(e) => setVidProductTitle(e.target.value)}
            placeholder="عنوان محصول مرتبط"
            className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs outline-none focus:border-[var(--brand-primary)] focus:bg-white"
          />
          <input
            type="text"
            dir="ltr"
            value={vidProductSlug}
            onChange={(e) => setVidProductSlug(e.target.value)}
            placeholder="product-slug"
            className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 font-mono text-xs outline-none focus:border-[var(--brand-primary)] focus:bg-white"
          />
          <textarea
            rows={2}
            value={vidQuote}
            onChange={(e) => setVidQuote(e.target.value)}
            placeholder="نظر یا نقل‌قول خریدار"
            className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs outline-none focus:border-[var(--brand-primary)] focus:bg-white sm:col-span-2 lg:col-span-3"
          />
          <CustomSelect
            value={String(vidRating)}
            onChange={(val) => setVidRating(Number(val))}
            buttonClassName="rounded-xl py-2 text-xs"
            options={[5, 4, 3, 2, 1].map((rating) => ({
              value: String(rating),
              label: `${rating} ستاره`,
            }))}
          />
          <button
            type="submit"
            className="inline-flex cursor-pointer items-center justify-center gap-1 rounded-xl bg-[var(--brand-primary)] px-4 py-2 text-xs font-bold text-white hover:bg-[var(--brand-primary-hover)]"
          >
            <Plus className="h-4 w-4" /> افزودن ویدیو
          </button>
        </form>
        <div className="space-y-2">
          {videos.length === 0 ? (
            <p className="text-xs text-stone-400">ویدیوی سفارشی ثبت نشده است (۶ ویدیوی پیش‌فرض فعال هستند).</p>
          ) : (
            videos.map((v) => (
              <div key={v.id} className="rounded-xl border border-stone-100 p-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <img src={v.posterUrl} alt={v.title} className="h-10 w-10 rounded-lg object-cover" />
                    <div className="min-w-0">
                      <div className="font-bold text-stone-900">{v.title}</div>
                      <div className="mt-0.5 truncate font-mono text-[10px] text-stone-400">{v.videoUrl}</div>
                      {v.customerName && (
                        <div className="mt-0.5 text-[10px] text-stone-500">
                          {v.customerName}{v.city ? ` • ${v.city}` : ''}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="flex items-center gap-1.5 text-[11px] text-stone-600">
                      <input
                        type="checkbox"
                        checked={v.isActive !== false}
                        onChange={(e) => updateVideo(v, { isActive: e.target.checked })}
                        className="h-4 w-4 accent-[var(--brand-primary)]"
                      />
                      فعال
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={v.sortOrder ?? 0}
                      onChange={(e) => updateVideo(v, { sortOrder: Number(e.target.value) })}
                      title="ترتیب نمایش"
                      className="h-9 w-16 rounded-lg border border-stone-200 px-2 text-center text-base sm:h-8 sm:text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => setEditingVideo(editingVideo?.id === v.id ? null : { ...v })}
                      title={editingVideo?.id === v.id ? 'بستن ویرایش' : 'ویرایش ویدیو'}
                      aria-label={editingVideo?.id === v.id ? 'بستن ویرایش' : `ویرایش ${v.title}`}
                      className="cursor-pointer rounded-lg p-2 text-stone-500 hover:bg-pink-50 hover:text-brand"
                    >
                      {editingVideo?.id === v.id ? <X className="h-4 w-4" /> : <Edit3 className="h-4 w-4" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => copyVideoUrl(v.videoUrl)}
                      title="کپی لینک ویدیو"
                      className="cursor-pointer rounded-lg p-2 text-stone-500 hover:bg-stone-100 hover:text-brand"
                    >
                      <Link2 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => duplicateVideo(v.id)}
                      title="ساخت کپی ویدیو"
                      className="cursor-pointer rounded-lg p-2 text-stone-500 hover:bg-sky-50 hover:text-sky-600"
                    >
                      <Copy className="h-4 w-4" />
                    </button>
                    <button type="button" onClick={() => deleteVideo(v.id)} className="cursor-pointer rounded-lg p-2 text-rose-500 hover:bg-rose-50">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                {editingVideo?.id === v.id && (
                  <form onSubmit={saveVideoEdits} className="mt-4 grid grid-cols-1 gap-2.5 border-t border-stone-100 pt-4 sm:grid-cols-2 lg:grid-cols-4">
                    <input
                      required
                      value={editingVideo.title}
                      onChange={(e) => updateVideoDraft('title', e.target.value)}
                      placeholder="عنوان ویدیو"
                      aria-label="عنوان ویدیو"
                      className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs outline-none focus:border-[var(--brand-primary)] focus:bg-white"
                    />
                    <input
                      value={editingVideo.customerName || ''}
                      onChange={(e) => updateVideoDraft('customerName', e.target.value)}
                      placeholder="نام خریدار"
                      aria-label="نام خریدار"
                      className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs outline-none focus:border-[var(--brand-primary)] focus:bg-white"
                    />
                    <input
                      value={editingVideo.city || ''}
                      onChange={(e) => updateVideoDraft('city', e.target.value)}
                      placeholder="شهر"
                      aria-label="شهر"
                      className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs outline-none focus:border-[var(--brand-primary)] focus:bg-white"
                    />
                    <input
                      dir="ltr"
                      value={editingVideo.duration || ''}
                      onChange={(e) => updateVideoDraft('duration', e.target.value)}
                      placeholder="مدت ویدیو (مثلاً 00:30)"
                      aria-label="مدت ویدیو"
                      className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 font-mono text-xs outline-none focus:border-[var(--brand-primary)] focus:bg-white"
                    />
                    <input
                      required
                      dir="ltr"
                      value={editingVideo.videoUrl}
                      onChange={(e) => updateVideoDraft('videoUrl', e.target.value)}
                      placeholder="آدرس فایل ویدیو"
                      aria-label="آدرس فایل ویدیو"
                      className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 font-mono text-xs outline-none focus:border-[var(--brand-primary)] focus:bg-white"
                    />
                    <div className="sm:col-span-2">
                      <AdminImageField
                        label="تصویر کاور ویدئو (Poster)"
                        value={editingVideo.posterUrl}
                        apiBase={apiBase}
                        token={token}
                        onChange={(url) => updateVideoDraft('posterUrl', url)}
                        onBusyChange={() => {}}
                        removable
                      />
                    </div>
                    <input
                      value={editingVideo.productTitle || ''}
                      onChange={(e) => updateVideoDraft('productTitle', e.target.value)}
                      placeholder="عنوان محصول مرتبط"
                      aria-label="عنوان محصول مرتبط"
                      className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs outline-none focus:border-[var(--brand-primary)] focus:bg-white"
                    />
                    <input
                      dir="ltr"
                      value={editingVideo.productSlug || ''}
                      onChange={(e) => updateVideoDraft('productSlug', e.target.value)}
                      placeholder="شناسه محصول"
                      aria-label="شناسه محصول"
                      className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 font-mono text-xs outline-none focus:border-[var(--brand-primary)] focus:bg-white"
                    />
                    <textarea
                      rows={2}
                      value={editingVideo.quote || ''}
                      onChange={(e) => updateVideoDraft('quote', e.target.value)}
                      placeholder="نظر یا نقل‌قول خریدار"
                      aria-label="نظر یا نقل‌قول خریدار"
                      className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs outline-none focus:border-[var(--brand-primary)] focus:bg-white sm:col-span-2 lg:col-span-3"
                    />
                    <CustomSelect
                      value={String(editingVideo.rating ?? 5)}
                      onChange={(val) => updateVideoDraft('rating', Number(val))}
                      aria-label="امتیاز"
                      buttonClassName="rounded-xl py-2 text-xs"
                      options={[5, 4, 3, 2, 1].map((rating) => ({
                        value: String(rating),
                        label: `${rating} ستاره`,
                      }))}
                    />
                    <label className="flex items-center gap-2 rounded-xl border border-stone-200 px-3 py-2 text-xs text-stone-700">
                      <input
                        type="checkbox"
                        checked={editingVideo.isActive !== false}
                        onChange={(e) => updateVideoDraft('isActive', e.target.checked)}
                        className="h-4 w-4 accent-[var(--brand-primary)]"
                      />
                      نمایش در سایت
                    </label>
                    <label className="flex items-center gap-2 rounded-xl border border-stone-200 px-3 py-2 text-xs text-stone-700">
                      ترتیب نمایش
                      <input
                        type="number"
                        min={0}
                        value={editingVideo.sortOrder ?? 0}
                        onChange={(e) => updateVideoDraft('sortOrder', Number(e.target.value))}
                        className="w-16 rounded-lg border border-stone-200 px-2 py-1 text-center"
                      />
                    </label>
                    <button
                      type="submit"
                      disabled={savingVideoId === v.id}
                      className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[var(--brand-primary)] px-4 py-2 text-xs font-bold text-white hover:bg-[var(--brand-primary-hover)] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <Save className="h-4 w-4" />
                      {savingVideoId === v.id ? 'در حال ذخیره...' : 'ذخیره تغییرات'}
                    </button>
                  </form>
                )}
              </div>
            ))
          )}
        </div>
      </div>
      )}
    </div>
  );
}
