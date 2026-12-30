'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Image as ImageIcon,
  Link2,
  Loader2,
  RefreshCw,
  Save,
  Search,
  SearchCheck,
  Sparkles,
  Table2,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { CustomSelect } from '@/components/admin/CustomSelect';
import { AdminStickySaveBar } from '@/components/admin/AdminStickySaveBar';
import {
  buildSeoDescription,
  buildSeoTitle,
  DEFAULT_SEO_TEMPLATES,
  formatTitleWithGlobalTemplate,
  type SeoTemplatesConfig,
} from '@/lib/seo-templates';

function titleLenCls(len: number): string {
  if (len === 0) return 'text-stone-400';
  if (len > 65) return 'font-bold text-rose-600';
  if (len >= 45 && len <= 60) return 'font-bold text-emerald-700';
  return 'font-bold text-amber-600';
}

function descLenCls(len: number): string {
  if (len === 0) return 'text-stone-400';
  if (len > 165) return 'font-bold text-rose-600';
  if (len >= 110 && len <= 155) return 'font-bold text-emerald-700';
  return 'font-bold text-amber-600';
}

function titlePreviewCls(len: number): string {
  if (len > 65) return 'bg-rose-50 text-rose-700';
  if (len >= 45 && len <= 60) return 'bg-emerald-50 text-emerald-700';
  return 'bg-amber-50 text-amber-700';
}

const REDIRECT_CODE_OPTIONS = [
  { value: '301', label: '301 — ریدایرکت دائمی' },
  { value: '302', label: '302 — ریدایرکت موقت' },
  { value: '307', label: '307 — موقت (حفظ متد)' },
  { value: '308', label: '308 — دائمی (حفظ متد)' },
  { value: '410', label: '410 — حذف دائمی (Gone)' },
];

function safeDecodePath(raw: string): string {
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

interface AuditSummary {
  totalProducts: number;
  totalCategories: number;
  totalTags: number;
  missingTitleCount: number;
  missingDescCount: number;
  thinContentCount: number;
  missingAltImages: number;
  duplicateTitleGroups: number;
  noIndexItems: number;
  unresolved404: number;
}

interface AuditIssueItem {
  kind: 'product' | 'category' | 'tag';
  id: string;
  name: string;
  slug: string;
  wordCount: number;
  missingAltCount: number;
  issues: string[];
}

interface DuplicateTitleGroup {
  title: string;
  count: number;
  items: Array<{ kind: string; id: string; title: string; slug: string }>;
}

interface BulkProductRow {
  id: string;
  name: string;
  slug: string;
  seoTitle: string;
  seoDescription: string;
  primaryImageId: string | null;
  primaryImageUrl: string | null;
  primaryImageAlt: string;
  wordCount: number;
}

interface BulkCategoryRow {
  id: string;
  name: string;
  slug: string;
  seoTitle: string;
  seoDescription: string;
  seoNoIndex: boolean;
  wordCount: number;
}

interface NotFoundRow {
  id: number;
  path: string;
  referrer: string | null;
  hits: number;
  lastSeenAt: string | null;
}

const ISSUE_META: Record<string, { label: string; cls: string }> = {
  MISSING_TITLE: { label: 'بدون متا تایتل', cls: 'bg-rose-100 text-rose-800' },
  MISSING_DESC: { label: 'بدون متا دیسکریپشن', cls: 'bg-amber-100 text-amber-800' },
  THIN_CONTENT: { label: 'محتوای کوتاه', cls: 'bg-sky-100 text-sky-800' },
  MISSING_ALT: { label: 'تصویر بدون Alt', cls: 'bg-purple-100 text-purple-800' },
  NOINDEX: { label: 'Noindex', cls: 'bg-stone-200 text-stone-700' },
};

function kindLabel(kind: string): string {
  if (kind === 'product') return 'محصول';
  if (kind === 'category') return 'دسته‌بندی';
  if (kind === 'tag') return 'برچسب';
  return kind;
}

function publicHref(kind: string, slug: string): string {
  if (kind === 'product') return `/product/${slug}`;
  if (kind === 'tag') return `/tag/${slug}`;
  return `/${slug}`;
}

export function AdminSeoAuditSuite({
  apiBase,
  token,
  onRedirectsChanged,
  seoTemplates,
  titleTemplate,
}: {
  apiBase: string;
  token: string;
  onRedirectsChanged?: () => void;
  seoTemplates?: SeoTemplatesConfig;
  titleTemplate?: string;
}) {
  const activeTemplates = seoTemplates ?? DEFAULT_SEO_TEMPLATES;
  const [subTab, setSubTab] = useState<'audit' | 'bulk' | '404'>('audit');
  const [bulkMode, setBulkMode] = useState<'products' | 'categories'>('products');
  const [bulkSearch, setBulkSearch] = useState('');
  const [bulkOnlyMissing, setBulkOnlyMissing] = useState(false);
  const [issueFilter, setIssueFilter] = useState<string>('ALL');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [summary, setSummary] = useState<AuditSummary | null>(null);
  const [issues, setIssues] = useState<AuditIssueItem[]>([]);
  const [duplicates, setDuplicates] = useState<DuplicateTitleGroup[]>([]);
  const [bulkProducts, setBulkProducts] = useState<BulkProductRow[]>([]);
  const [bulkCategories, setBulkCategories] = useState<BulkCategoryRow[]>([]);
  const [dirtyProdIds, setDirtyProdIds] = useState<Set<string>>(new Set());
  const [dirtyCatIds, setDirtyCatIds] = useState<Set<string>>(new Set());
  const [savingBulk, setSavingBulk] = useState(false);

  const [notFoundItems, setNotFoundItems] = useState<NotFoundRow[]>([]);
  const [targets, setTargets] = useState<Record<number, string>>({});
  const [statusCodes, setStatusCodes] = useState<Record<number, string>>({});
  const [busy404Id, setBusy404Id] = useState<number | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [auditRes, nfRes] = await Promise.all([
        fetch(`${apiBase}/admin/seo/audit`, {
          headers: { Accept: 'application/json', Authorization: `Bearer ${token}` },
          cache: 'no-store',
        }),
        fetch(`${apiBase}/admin/seo/not-found`, {
          headers: { Accept: 'application/json', Authorization: `Bearer ${token}` },
          cache: 'no-store',
        }),
      ]);

      if (!auditRes.ok) {
        setError(
          auditRes.status === 404
            ? 'پچ بک‌اند v2.3.5 هنوز روی هاست آپلود نشده است. فایل charghad-api-v2.3.5-seo-suite.zip را روی cPanel اکسترکت کنید.'
            : 'بارگذاری گزارش سلامت سئو انجام نشد.',
        );
        return;
      }

      const auditData = await auditRes.json();
      setSummary(auditData.summary || null);
      setIssues(Array.isArray(auditData.issues) ? auditData.issues : []);
      setDuplicates(Array.isArray(auditData.duplicateTitles) ? auditData.duplicateTitles : []);
      setBulkProducts(Array.isArray(auditData.bulkProducts) ? auditData.bulkProducts : []);
      setBulkCategories(Array.isArray(auditData.bulkCategories) ? auditData.bulkCategories : []);
      setDirtyProdIds(new Set());
      setDirtyCatIds(new Set());

      if (nfRes.ok) {
        const nfData = await nfRes.json();
        setNotFoundItems(Array.isArray(nfData.items) ? nfData.items : []);
      }
    } catch {
      setError('خطا در ارتباط با سرور برای دریافت گزارش سئو.');
    } finally {
      setLoading(false);
    }
  }, [apiBase, token]);

  useEffect(() => {
    // Stagger heavy SEO audit after /admin/settings and /admin/products so cPanel stays responsive
    const t = window.setTimeout(() => {
      void loadAll();
    }, 550);
    return () => window.clearTimeout(t);
  }, [loadAll]);

  const handleSaveBulk = async () => {
    const prodPayload = bulkProducts
      .filter((r) => dirtyProdIds.has(r.id))
      .map((r) => ({
        id: r.id,
        seoTitle: r.seoTitle,
        seoDescription: r.seoDescription,
        primaryImageId: r.primaryImageId,
        primaryImageAlt: r.primaryImageAlt,
      }));
    const catPayload = bulkCategories
      .filter((r) => dirtyCatIds.has(r.id))
      .map((r) => ({
        id: r.id,
        seoTitle: r.seoTitle,
        seoDescription: r.seoDescription,
      }));

    if (prodPayload.length === 0 && catPayload.length === 0) {
      toast.info('تغییری برای ذخیره وجود ندارد.');
      return;
    }

    setSavingBulk(true);
    try {
      const res = await fetch(`${apiBase}/admin/seo/bulk-update`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ products: prodPayload, categories: catPayload }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.message || 'ذخیره گروهی انجام نشد.');
        return;
      }
      toast.success(data.message || 'متاهای سئو ذخیره شدند.');
      void loadAll();
    } catch {
      toast.error('خطا در ارتباط با سرور.');
    } finally {
      setSavingBulk(false);
    }
  };

  const handleCreateRedirect = async (row: NotFoundRow) => {
    const code = Number(statusCodes[row.id] || '301');
    const toPath = (targets[row.id] || '').trim();
    if (code !== 410 && !toPath) {
      toast.error('آدرس مقصد را وارد کنید (مثلاً /shop).');
      return;
    }
    setBusy404Id(row.id);
    try {
      const res = await fetch(`${apiBase}/admin/seo/not-found/${row.id}/redirect`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ toPath: code === 410 ? '' : toPath, statusCode: code }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.message || 'ثبت عملیات انجام نشد.');
        return;
      }
      toast.success(data.message || (code === 410 ? 'وضعیت ۴۱۰ ثبت شد.' : `ریدایرکت ${code} ثبت شد.`));
      setNotFoundItems((prev) => prev.filter((item) => item.id !== row.id));
      onRedirectsChanged?.();
    } catch {
      toast.error('خطا در ارتباط با سرور.');
    } finally {
      setBusy404Id(null);
    }
  };

  const handleDelete404 = async (id: number) => {
    setBusy404Id(id);
    try {
      const res = await fetch(`${apiBase}/admin/seo/not-found/${id}`, {
        method: 'DELETE',
        headers: { Accept: 'application/json', Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        toast.error(typeof data.message === 'string' ? data.message : 'حذف گزارش ۴۰۴ انجام نشد.');
        return;
      }
      setNotFoundItems((prev) => prev.filter((item) => item.id !== id));
    } catch {
      toast.error('خطا در ارتباط با سرور.');
    } finally {
      setBusy404Id(null);
    }
  };

  const filteredIssues =
    issueFilter === 'ALL' ? issues : issues.filter((item) => item.issues.includes(issueFilter));
  const totalDirty = dirtyProdIds.size + dirtyCatIds.size;

  return (
    <section className="space-y-4 rounded-3xl border border-stone-200/90 bg-white p-5 shadow-2xs sm:p-6">
      {/* Header & Sub-tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="flex items-center gap-2 text-sm font-black text-stone-900 sm:text-base">
            <SearchCheck className="h-5 w-5 text-[var(--brand-primary)]" />
            <span>دستیار حرفه‌ای سئو (Audit · ویرایش گروهی · گزارش ۴۰۴)</span>
          </h3>
          <p className="mt-0.5 text-[11px] text-stone-500">
            پایش خودکار متا، محتوای کوتاه، Alt تصاویر و لینک‌های شکسته پیش از فعال‌سازی ایندکس گوگل.
          </p>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={() => void loadAll()}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs font-bold text-stone-700 hover:bg-stone-100"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>اسکن مجدد</span>
        </button>
      </div>

      <div className="flex flex-wrap gap-1.5 rounded-2xl bg-stone-100 p-1">
        {[
          { id: 'audit', label: 'چک‌لیست سلامت سئو', count: issues.length, icon: <SearchCheck className="h-3.5 w-3.5" /> },
          { id: 'bulk', label: 'ویرایش گروهی متا و Alt', count: totalDirty > 0 ? totalDirty : undefined, icon: <Table2 className="h-3.5 w-3.5" /> },
          { id: '404', label: 'گزارش ۴۰۴ها و ریدایرکت', count: notFoundItems.length, icon: <Link2 className="h-3.5 w-3.5" /> },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSubTab(tab.id as 'audit' | 'bulk' | '404')}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
              subTab === tab.id ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-500 hover:text-stone-800'
            }`}
          >
            {tab.icon}
            <span>{tab.label}</span>
            {typeof tab.count === 'number' && (
              <span className="rounded-full bg-stone-200/80 px-2 py-0.5 text-[10px] font-black text-stone-700 tabular-nums">
                {tab.count.toLocaleString('fa-IR')}
              </span>
            )}
          </button>
        ))}
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-bold text-amber-800">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading && !summary ? (
        <div className="flex items-center justify-center gap-2 py-10 text-xs font-bold text-stone-500">
          <Loader2 className="h-4 w-4 animate-spin" />
          <span>در حال اسکن سئوی فروشگاه…</span>
        </div>
      ) : subTab === 'audit' && summary ? (
        <div className="space-y-4">
          {/* Global template coverage notice */}
          {(activeTemplates.products.titlePrefix.trim() ||
            activeTemplates.products.titleSuffix.trim() ||
            activeTemplates.categories.titlePrefix.trim() ||
            activeTemplates.categories.titleSuffix.trim()) && (
            <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50/80 px-4 py-3 text-xs text-emerald-900">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
              <span>
                <b>الگوی سراسری فعال است:</b> موارد بدون عنوان دستی در خروجی واقعی سایت به‌صورت خودکار با الگوی شما تولید می‌شوند (این چک‌لیست فقط فیلدهای خام دیتابیس را می‌شمارد).
                {activeTemplates.products.titlePrefix.trim() ? ` محصولات: «${activeTemplates.products.titlePrefix.trim()} {نام محصول}»` : ''}
                {activeTemplates.categories.titlePrefix.trim() ? ` · دسته‌بندی‌ها: «${activeTemplates.categories.titlePrefix.trim()} {نام دسته}»` : ''}
              </span>
            </div>
          )}

          {/* Summary KPI Grid */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
            {[
              { key: 'MISSING_TITLE', label: 'بدون متا تایتل', val: summary.missingTitleCount, cls: summary.missingTitleCount > 0 ? 'text-rose-700' : 'text-emerald-700' },
              { key: 'MISSING_DESC', label: 'بدون متا دیسکریپشن', val: summary.missingDescCount, cls: summary.missingDescCount > 0 ? 'text-amber-700' : 'text-emerald-700' },
              { key: 'THIN_CONTENT', label: 'محتوای کوتاه', val: summary.thinContentCount, cls: summary.thinContentCount > 0 ? 'text-sky-700' : 'text-emerald-700' },
              { key: 'MISSING_ALT', label: 'عکس بدون Alt', val: summary.missingAltImages, cls: summary.missingAltImages > 0 ? 'text-purple-700' : 'text-emerald-700' },
              { key: 'DUP', label: 'تایتل تکراری', val: summary.duplicateTitleGroups, cls: summary.duplicateTitleGroups > 0 ? 'text-rose-700' : 'text-emerald-700' },
              { key: 'NOINDEX', label: 'صفحات Noindex', val: summary.noIndexItems, cls: 'text-stone-700' },
            ].map((k) => (
              <button
                key={k.key}
                type="button"
                onClick={() => {
                  if (k.key !== 'DUP') setIssueFilter((prev) => (prev === k.key ? 'ALL' : k.key));
                }}
                className={`cursor-pointer rounded-2xl border p-3 text-right transition ${
                  issueFilter === k.key
                    ? 'border-[var(--brand-primary)] bg-pink-50/50'
                    : 'border-stone-200 bg-stone-50/50 hover:border-stone-300'
                }`}
              >
                <div className="text-[10px] font-semibold text-stone-500">{k.label}</div>
                <div className={`mt-1 text-xl font-black tabular-nums ${k.cls}`}>{k.val.toLocaleString('fa-IR')}</div>
              </button>
            ))}
          </div>

          {duplicates.length > 0 && (
            <div className="rounded-2xl border border-rose-200 bg-rose-50/70 p-4 text-xs">
              <div className="mb-2 font-black text-rose-800">عنوان‌های سئوی تکراری (Duplicate Meta Titles):</div>
              <div className="space-y-1.5">
                {duplicates.map((d) => (
                  <div key={d.title} className="text-rose-700">
                    <span className="font-bold">«{d.title}»</span> ({d.count.toLocaleString('fa-IR')} صفحه):{' '}
                    {d.items.map((it) => it.title).join('، ')}
                  </div>
                ))}
              </div>
            </div>
          )}

          {filteredIssues.length === 0 ? (
            <div className="flex items-center justify-center gap-2 rounded-2xl bg-emerald-50 py-8 text-xs font-bold text-emerald-800">
              <CheckCircle2 className="h-4 w-4" />
              <span>عالی! هیچ موردی با این فیلتر پیدا نشد.</span>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-right text-xs">
                <thead>
                  <tr className="border-b border-stone-100 text-[11px] text-stone-500">
                    <th className="py-2 pl-3 font-bold">نوع</th>
                    <th className="py-2 pl-3 font-bold">عنوان</th>
                    <th className="py-2 pl-3 font-bold">تعداد کلمات</th>
                    <th className="py-2 pl-3 font-bold">مشکلات</th>
                    <th className="py-2 font-bold">مشاهده</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredIssues.slice(0, 80).map((row) => (
                    <tr key={`${row.kind}-${row.id}`} className="border-b border-stone-50 last:border-0">
                      <td className="py-2.5 pl-3">
                        <span className="rounded-md bg-stone-100 px-2 py-0.5 text-[10px] font-bold text-stone-700">
                          {kindLabel(row.kind)}
                        </span>
                      </td>
                      <td className="py-2.5 pl-3 font-bold text-stone-900">{row.name}</td>
                      <td className="py-2.5 pl-3 text-stone-500 tabular-nums">{row.wordCount.toLocaleString('fa-IR')}</td>
                      <td className="py-2.5 pl-3">
                        <div className="flex flex-wrap gap-1">
                          {row.issues.map((code) => {
                            const meta = ISSUE_META[code] || { label: code, cls: 'bg-stone-100 text-stone-700' };
                            return (
                              <span key={code} className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${meta.cls}`}>
                                {meta.label}
                                {code === 'MISSING_ALT' && row.missingAltCount > 0
                                  ? ` (${row.missingAltCount.toLocaleString('fa-IR')})`
                                  : ''}
                              </span>
                            );
                          })}
                        </div>
                      </td>
                      <td className="py-2.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {(row.kind === 'product' || row.kind === 'category') &&
                            (row.issues.includes('MISSING_TITLE') || row.issues.includes('MISSING_DESC') || row.issues.includes('MISSING_ALT')) && (
                              <button
                                type="button"
                                onClick={() => {
                                  setBulkMode(row.kind === 'category' ? 'categories' : 'products');
                                  setSubTab('bulk');
                                }}
                                className="cursor-pointer rounded-lg bg-pink-50 px-2 py-1 text-[10px] font-bold text-[var(--brand-primary)] hover:bg-pink-100"
                              >
                                ویرایش سریع
                              </button>
                            )}
                          <a
                            href={publicHref(row.kind, row.slug)}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 rounded-lg bg-stone-100 px-2 py-1 text-[10px] font-bold text-stone-700 hover:bg-pink-50 hover:text-[var(--brand-primary)]"
                          >
                            <ExternalLink className="h-3 w-3" />
                            <span>باز کردن</span>
                          </a>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : subTab === 'bulk' ? (() => {
        const generateProductTitle = (name: string) => {
          const tpl = activeTemplates.products;
          const hasTpl = Boolean(tpl.titlePrefix.trim() || tpl.titleSuffix.trim());
          const effectiveTpl = hasTpl ? tpl : { ...tpl, titlePrefix: 'خرید و قیمت' };
          const resolved = buildSeoTitle({
            manualTitle: '',
            fallbackBase: name,
            template: effectiveTpl,
            vars: { title: name, brand: 'حجاب‌سرای چارقد' },
            titleTemplate,
          });
          return resolved.text;
        };

        const generateCategoryTitle = (name: string) => {
          const tpl = activeTemplates.categories;
          const hasTpl = Boolean(tpl.titlePrefix.trim() || tpl.titleSuffix.trim());
          const effectiveTpl = hasTpl ? tpl : { ...tpl, titlePrefix: 'خرید و قیمت انواع' };
          const resolved = buildSeoTitle({
            manualTitle: '',
            fallbackBase: name,
            template: effectiveTpl,
            vars: { title: name, brand: 'حجاب‌سرای چارقد' },
            titleTemplate,
          });
          return resolved.text;
        };

        const generateProductDesc = (name: string) =>
          buildSeoDescription({
            manualDesc: '',
            fallbackDesc: `خرید اینترنتی ${name} با ضمانت اصالت پارچه، دوخت مزونی و ارسال سریع سراسری از حجاب‌سرای چارقد.`,
            template: activeTemplates.products,
            vars: { title: name, brand: 'حجاب‌سرای چارقد' },
          });

        const generateCategoryDesc = (name: string) =>
          buildSeoDescription({
            manualDesc: '',
            fallbackDesc: `قیمت و خرید آنلاین انواع ${name}، مقایسه مدل‌ها و مشاهده رنگ‌های موجود در حجاب‌سرای چارقد با ضمانت اصالت کالا.`,
            template: activeTemplates.categories,
            vars: { title: name, brand: 'حجاب‌سرای چارقد' },
          });

        const autoFillEmptyTitles = () => {
          if (bulkMode === 'products') {
            const changedIds = bulkProducts.filter((r) => !r.seoTitle.trim()).map((r) => r.id);
            if (!changedIds.length) {
              toast.info('همه محصولات عنوان سئو دارند.');
              return;
            }
            const changedSet = new Set(changedIds);
            setBulkProducts((prev) =>
              prev.map((r) =>
                changedSet.has(r.id) && !r.seoTitle.trim()
                  ? { ...r, seoTitle: generateProductTitle(r.name) }
                  : r,
              ),
            );
            setDirtyProdIds((prev) => {
              const next = new Set(prev);
              changedIds.forEach((id) => next.add(id));
              return next;
            });
            toast.success(`${changedIds.length.toLocaleString('fa-IR')} عنوان محصول پر شد — پس از بررسی «ذخیره تغییرات» را بزنید.`);
          } else {
            const changedIds = bulkCategories.filter((r) => !r.seoTitle.trim()).map((r) => r.id);
            if (!changedIds.length) {
              toast.info('همه دسته‌بندی‌ها عنوان سئو دارند.');
              return;
            }
            const changedSet = new Set(changedIds);
            setBulkCategories((prev) =>
              prev.map((r) =>
                changedSet.has(r.id) && !r.seoTitle.trim()
                  ? { ...r, seoTitle: generateCategoryTitle(r.name) }
                  : r,
              ),
            );
            setDirtyCatIds((prev) => {
              const next = new Set(prev);
              changedIds.forEach((id) => next.add(id));
              return next;
            });
            toast.success(`${changedIds.length.toLocaleString('fa-IR')} عنوان دسته‌بندی پر شد — پس از بررسی «ذخیره تغییرات» را بزنید.`);
          }
        };

        const autoFillEmptyDescs = () => {
          if (bulkMode === 'products') {
            const changedIds = bulkProducts.filter((r) => !r.seoDescription.trim()).map((r) => r.id);
            if (!changedIds.length) {
              toast.info('همه محصولات Meta Description دارند.');
              return;
            }
            const changedSet = new Set(changedIds);
            setBulkProducts((prev) =>
              prev.map((r) =>
                changedSet.has(r.id) && !r.seoDescription.trim()
                  ? { ...r, seoDescription: generateProductDesc(r.name) }
                  : r,
              ),
            );
            setDirtyProdIds((prev) => {
              const next = new Set(prev);
              changedIds.forEach((id) => next.add(id));
              return next;
            });
            toast.success(`${changedIds.length.toLocaleString('fa-IR')} توضیحات متا پر شد — پس از بررسی ذخیره کنید.`);
          } else {
            const changedIds = bulkCategories.filter((r) => !r.seoDescription.trim()).map((r) => r.id);
            if (!changedIds.length) {
              toast.info('همه دسته‌بندی‌ها Meta Description دارند.');
              return;
            }
            const changedSet = new Set(changedIds);
            setBulkCategories((prev) =>
              prev.map((r) =>
                changedSet.has(r.id) && !r.seoDescription.trim()
                  ? { ...r, seoDescription: generateCategoryDesc(r.name) }
                  : r,
              ),
            );
            setDirtyCatIds((prev) => {
              const next = new Set(prev);
              changedIds.forEach((id) => next.add(id));
              return next;
            });
            toast.success(`${changedIds.length.toLocaleString('fa-IR')} توضیحات متا پر شد — پس از بررسی ذخیره کنید.`);
          }
        };

        const autoFillEmptyAlts = () => {
          const changedIds = bulkProducts
            .filter((r) => Boolean(r.primaryImageId) && !r.primaryImageAlt.trim())
            .map((r) => r.id);
          if (!changedIds.length) {
            toast.info('همه تصاویر اصلی Alt دارند.');
            return;
          }
          const changedSet = new Set(changedIds);
          setBulkProducts((prev) =>
            prev.map((r) =>
              changedSet.has(r.id) && r.primaryImageId && !r.primaryImageAlt.trim()
                ? { ...r, primaryImageAlt: r.name }
                : r,
            ),
          );
          setDirtyProdIds((prev) => {
            const next = new Set(prev);
            changedIds.forEach((id) => next.add(id));
            return next;
          });
          toast.success(`${changedIds.length.toLocaleString('fa-IR')} متن Alt پر شد — پس از بررسی ذخیره کنید.`);
        };

        const q = bulkSearch.trim().toLowerCase();
        const visibleProducts = bulkProducts.filter((r) => {
          if (q && !r.name.toLowerCase().includes(q) && !r.slug.toLowerCase().includes(q)) return false;
          if (bulkOnlyMissing) {
            const missingAlt = Boolean(r.primaryImageId && !r.primaryImageAlt.trim());
            return !r.seoTitle.trim() || !r.seoDescription.trim() || missingAlt;
          }
          return true;
        });
        const visibleCategories = bulkCategories.filter((r) => {
          if (q && !r.name.toLowerCase().includes(q) && !r.slug.toLowerCase().includes(q)) return false;
          if (bulkOnlyMissing) return !r.seoTitle.trim() || !r.seoDescription.trim();
          return true;
        });

        return (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex gap-1.5 rounded-xl bg-stone-100 p-1 text-xs font-bold">
              <button
                type="button"
                onClick={() => setBulkMode('products')}
                className={`cursor-pointer rounded-lg px-3 py-1.5 ${
                  bulkMode === 'products' ? 'bg-white text-stone-900 shadow-2xs' : 'text-stone-500'
                }`}
              >
                محصولات ({bulkProducts.length.toLocaleString('fa-IR')})
              </button>
              <button
                type="button"
                onClick={() => setBulkMode('categories')}
                className={`cursor-pointer rounded-lg px-3 py-1.5 ${
                  bulkMode === 'categories' ? 'bg-white text-stone-900 shadow-2xs' : 'text-stone-500'
                }`}
              >
                دسته‌بندی‌ها ({bulkCategories.length.toLocaleString('fa-IR')})
              </button>
            </div>

            <button
              type="button"
              disabled={savingBulk || totalDirty === 0}
              onClick={() => void handleSaveBulk()}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-l from-[var(--brand-primary)] to-[var(--brand-primary-hover)] px-4 py-2 text-xs font-bold text-white shadow-xs disabled:cursor-not-allowed disabled:opacity-50"
            >
              {savingBulk ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
              <span>ذخیره تغییرات ({totalDirty.toLocaleString('fa-IR')})</span>
            </button>
          </div>

          {/* Search, Filter & Auto-Fill Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-stone-200/80 bg-stone-50/70 p-3">
            <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
              <div className="relative w-full min-w-0 sm:w-52">
                <Search className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2 text-stone-400" />
                <input
                  type="search"
                  value={bulkSearch}
                  onChange={(e) => setBulkSearch(e.target.value)}
                  placeholder={bulkMode === 'products' ? 'جستجوی محصول…' : 'جستجوی دسته‌بندی…'}
                  className="h-10 w-full rounded-xl border border-stone-200 bg-white pr-8 pl-3 text-base outline-none focus:border-[var(--brand-primary)] sm:h-9 sm:text-xs"
                />
              </div>
              <label className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 text-[11px] font-bold text-stone-700">
                <input
                  type="checkbox"
                  checked={bulkOnlyMissing}
                  onChange={(e) => setBulkOnlyMissing(e.target.checked)}
                  className="h-3.5 w-3.5 accent-[var(--brand-primary)]"
                />
                <span>فقط موارد ناقص</span>
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={autoFillEmptyTitles}
                className="inline-flex h-9 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border border-pink-200 bg-pink-50 px-3 text-[11px] font-bold text-[var(--brand-primary)] transition hover:bg-pink-100"
              >
                <Sparkles className="h-3.5 w-3.5 shrink-0" />
                <span>پر کردن عنوان‌های خالی</span>
              </button>
              <button
                type="button"
                onClick={autoFillEmptyDescs}
                className="inline-flex h-9 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border border-stone-200 bg-white px-3 text-[11px] font-bold text-stone-700 transition hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)]"
              >
                <Sparkles className="h-3.5 w-3.5 shrink-0" />
                <span>پر کردن دیسکریپشن‌های خالی</span>
              </button>
              {bulkMode === 'products' && (
                <button
                  type="button"
                  onClick={autoFillEmptyAlts}
                  className="inline-flex h-9 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border border-stone-200 bg-white px-3 text-[11px] font-bold text-stone-700 transition hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)]"
                >
                  <ImageIcon className="h-3.5 w-3.5 shrink-0" />
                  <span>پر کردن Altهای خالی</span>
                </button>
              )}
            </div>
          </div>

          <div className="overflow-x-auto">
            {bulkMode === 'products' ? (
              <table className="w-full min-w-[780px] text-right text-xs">
                <thead>
                  <tr className="border-b border-stone-100 text-[11px] text-stone-500">
                    <th className="py-2 pl-3 font-bold">محصول</th>
                    <th className="py-2 pl-3 font-bold">Meta Title (۵۰–۶۰)</th>
                    <th className="py-2 pl-3 font-bold">Meta Description (۱۲۰–۱۵۵)</th>
                    <th className="py-2 font-bold">Alt تصویر اصلی</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleProducts.map((row) => (
                    <tr key={row.id} className={`border-b border-stone-50 align-top ${dirtyProdIds.has(row.id) ? 'bg-pink-50/30' : ''}`}>
                      <td className="py-2.5 pl-3">
                        <div className="flex items-center gap-2">
                          {row.primaryImageUrl ? (
                            <img src={row.primaryImageUrl} alt="" className="h-10 w-8 shrink-0 rounded-md object-cover ring-1 ring-stone-200" />
                          ) : (
                            <span className="flex h-10 w-8 shrink-0 items-center justify-center rounded-md bg-stone-100 text-stone-400">
                              <ImageIcon className="h-4 w-4" />
                            </span>
                          )}
                          <span className="line-clamp-2 max-w-[160px] font-bold text-stone-900">{row.name}</span>
                        </div>
                      </td>
                      <td className="py-2.5 pl-3">
                        <div className="flex items-center gap-1">
                          <input
                            type="text"
                            value={row.seoTitle}
                            onChange={(e) => {
                              const val = e.target.value;
                              setBulkProducts((prev) => prev.map((r) => (r.id === row.id ? { ...r, seoTitle: val } : r)));
                              setDirtyProdIds((prev) => new Set(prev).add(row.id));
                            }}
                            className="h-9 min-w-0 flex-1 rounded-lg border border-stone-200 bg-stone-50 px-2.5 text-[11px] outline-none focus:border-[var(--brand-primary)] focus:bg-white"
                          />
                          <button
                            type="button"
                            title="درج خودکار عنوان بر اساس الگو"
                            onClick={() => {
                              const generated = generateProductTitle(row.name);
                              setBulkProducts((prev) => prev.map((r) => (r.id === row.id ? { ...r, seoTitle: generated } : r)));
                              setDirtyProdIds((prev) => new Set(prev).add(row.id));
                            }}
                            className="flex h-9 shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-pink-200 bg-pink-50 px-2 text-[10px] font-bold text-[var(--brand-primary)] hover:bg-pink-100"
                          >
                            <Sparkles className="h-3 w-3" />
                            <span>درج</span>
                          </button>
                        </div>
                        <span className={`mt-0.5 block text-[10px] ${titleLenCls(row.seoTitle.length)}`}>
                          {row.seoTitle.length.toLocaleString('fa-IR')} کاراکتر
                        </span>
                        {(() => {
                          const hasRule = Boolean(
                            activeTemplates.products.titlePrefix.trim() || activeTemplates.products.titleSuffix.trim(),
                          );
                          if (!hasRule) return null;
                          const resolved = buildSeoTitle({
                            manualTitle: row.seoTitle,
                            fallbackBase: row.name,
                            template: activeTemplates.products,
                            vars: { title: row.name, brand: 'حجاب‌سرای چارقد' },
                            titleTemplate,
                          });
                          const preview = formatTitleWithGlobalTemplate(resolved, titleTemplate);
                          return (
                            <span className={`mt-1 block truncate rounded px-1.5 py-0.5 text-[10px] font-medium ${titlePreviewCls(preview.length)}`} title={preview}>
                              خروجی: {preview} ({preview.length.toLocaleString('fa-IR')})
                            </span>
                          );
                        })()}
                      </td>
                      <td className="py-2.5 pl-3">
                        <div className="flex items-center gap-1">
                          <input
                            type="text"
                            value={row.seoDescription}
                            onChange={(e) => {
                              const val = e.target.value;
                              setBulkProducts((prev) => prev.map((r) => (r.id === row.id ? { ...r, seoDescription: val } : r)));
                              setDirtyProdIds((prev) => new Set(prev).add(row.id));
                            }}
                            className="h-9 min-w-0 flex-1 rounded-lg border border-stone-200 bg-stone-50 px-2.5 text-[11px] outline-none focus:border-[var(--brand-primary)] focus:bg-white"
                          />
                          <button
                            type="button"
                            title="درج خودکار Meta Description"
                            onClick={() => {
                              const generated = generateProductDesc(row.name);
                              setBulkProducts((prev) => prev.map((r) => (r.id === row.id ? { ...r, seoDescription: generated } : r)));
                              setDirtyProdIds((prev) => new Set(prev).add(row.id));
                            }}
                            className="flex h-9 shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-stone-200 bg-white px-2 text-[10px] font-bold text-stone-600 hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)]"
                          >
                            <Sparkles className="h-3 w-3" />
                          </button>
                        </div>
                        <span className={`mt-0.5 block text-[10px] ${descLenCls(row.seoDescription.length)}`}>
                          {row.seoDescription.length.toLocaleString('fa-IR')} کاراکتر
                        </span>
                      </td>
                      <td className="py-2.5">
                        <div className="flex items-center gap-1">
                          <input
                            type="text"
                            disabled={!row.primaryImageId}
                            placeholder={row.primaryImageId ? 'توضیح تصویر…' : 'بدون تصویر'}
                            value={row.primaryImageAlt}
                            onChange={(e) => {
                              const val = e.target.value;
                              setBulkProducts((prev) => prev.map((r) => (r.id === row.id ? { ...r, primaryImageAlt: val } : r)));
                              setDirtyProdIds((prev) => new Set(prev).add(row.id));
                            }}
                            className="h-9 min-w-0 flex-1 rounded-lg border border-stone-200 bg-stone-50 px-2.5 text-[11px] outline-none focus:border-[var(--brand-primary)] focus:bg-white disabled:opacity-50"
                          />
                          {row.primaryImageId && (
                            <button
                              type="button"
                              title="درج نام محصول در Alt"
                              onClick={() => {
                                setBulkProducts((prev) => prev.map((r) => (r.id === row.id ? { ...r, primaryImageAlt: r.name } : r)));
                                setDirtyProdIds((prev) => new Set(prev).add(row.id));
                              }}
                              className="flex h-9 shrink-0 cursor-pointer items-center rounded-lg border border-stone-200 bg-white px-2 text-[10px] font-bold text-stone-600 hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)]"
                            >
                              <Sparkles className="h-3 w-3" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <table className="w-full min-w-[680px] text-right text-xs">
                <thead>
                  <tr className="border-b border-stone-100 text-[11px] text-stone-500">
                    <th className="py-2 pl-3 font-bold">دسته‌بندی</th>
                    <th className="py-2 pl-3 font-bold">Meta Title (۵۰–۶۰)</th>
                    <th className="py-2 font-bold">Meta Description (۱۲۰–۱۵۵)</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleCategories.map((row) => (
                    <tr key={row.id} className={`border-b border-stone-50 align-top ${dirtyCatIds.has(row.id) ? 'bg-pink-50/30' : ''}`}>
                      <td className="py-2.5 pl-3 font-bold text-stone-900">{row.name}</td>
                      <td className="py-2.5 pl-3">
                        <div className="flex items-center gap-1">
                          <input
                            type="text"
                            value={row.seoTitle}
                            onChange={(e) => {
                              const val = e.target.value;
                              setBulkCategories((prev) => prev.map((r) => (r.id === row.id ? { ...r, seoTitle: val } : r)));
                              setDirtyCatIds((prev) => new Set(prev).add(row.id));
                            }}
                            className="h-9 min-w-0 flex-1 rounded-lg border border-stone-200 bg-stone-50 px-2.5 text-[11px] outline-none focus:border-[var(--brand-primary)] focus:bg-white"
                          />
                          <button
                            type="button"
                            title="درج خودکار عنوان بر اساس الگو"
                            onClick={() => {
                              const generated = generateCategoryTitle(row.name);
                              setBulkCategories((prev) => prev.map((r) => (r.id === row.id ? { ...r, seoTitle: generated } : r)));
                              setDirtyCatIds((prev) => new Set(prev).add(row.id));
                            }}
                            className="flex h-9 shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-pink-200 bg-pink-50 px-2 text-[10px] font-bold text-[var(--brand-primary)] hover:bg-pink-100"
                          >
                            <Sparkles className="h-3 w-3" />
                            <span>درج</span>
                          </button>
                        </div>
                        <span className={`mt-0.5 block text-[10px] ${titleLenCls(row.seoTitle.length)}`}>
                          {row.seoTitle.length.toLocaleString('fa-IR')} کاراکتر
                        </span>
                        {(() => {
                          const hasRule = Boolean(
                            activeTemplates.categories.titlePrefix.trim() || activeTemplates.categories.titleSuffix.trim(),
                          );
                          if (!hasRule) return null;
                          const resolved = buildSeoTitle({
                            manualTitle: row.seoTitle,
                            fallbackBase: row.name,
                            template: activeTemplates.categories,
                            vars: { title: row.name, brand: 'حجاب‌سرای چارقد' },
                            titleTemplate,
                          });
                          const preview = formatTitleWithGlobalTemplate(resolved, titleTemplate);
                          return (
                            <span className={`mt-1 block truncate rounded px-1.5 py-0.5 text-[10px] font-medium ${titlePreviewCls(preview.length)}`} title={preview}>
                              خروجی: {preview} ({preview.length.toLocaleString('fa-IR')})
                            </span>
                          );
                        })()}
                      </td>
                      <td className="py-2.5">
                        <div className="flex items-center gap-1">
                          <input
                            type="text"
                            value={row.seoDescription}
                            onChange={(e) => {
                              const val = e.target.value;
                              setBulkCategories((prev) => prev.map((r) => (r.id === row.id ? { ...r, seoDescription: val } : r)));
                              setDirtyCatIds((prev) => new Set(prev).add(row.id));
                            }}
                            className="h-9 min-w-0 flex-1 rounded-lg border border-stone-200 bg-stone-50 px-2.5 text-[11px] outline-none focus:border-[var(--brand-primary)] focus:bg-white"
                          />
                          <button
                            type="button"
                            title="درج خودکار Meta Description"
                            onClick={() => {
                              const generated = generateCategoryDesc(row.name);
                              setBulkCategories((prev) => prev.map((r) => (r.id === row.id ? { ...r, seoDescription: generated } : r)));
                              setDirtyCatIds((prev) => new Set(prev).add(row.id));
                            }}
                            className="flex h-9 shrink-0 cursor-pointer items-center rounded-lg border border-stone-200 bg-white px-2 text-[10px] font-bold text-stone-600 hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)]"
                          >
                            <Sparkles className="h-3 w-3" />
                          </button>
                        </div>
                        <span className={`mt-0.5 block text-[10px] ${descLenCls(row.seoDescription.length)}`}>
                          {row.seoDescription.length.toLocaleString('fa-IR')} کاراکتر
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
          <AdminStickySaveBar
            hideWhenClean
            enableShortcut={false}
            isDirty={totalDirty > 0}
            saving={savingBulk}
            label={`ذخیره تغییرات سئو (${totalDirty.toLocaleString('fa-IR')})`}
            dirtyLabel={`${totalDirty.toLocaleString('fa-IR')} ردیف متا/Alt تغییر کرده است`}
            onSave={() => void handleSaveBulk()}
          />
        </div>
        );
      })() : (
        <div className="space-y-3">
          {notFoundItems.length === 0 ? (
            <p className="rounded-2xl bg-stone-50 py-8 text-center text-xs font-semibold text-stone-500">
              هنوز لینک ۴۰۴ حل‌نشده‌ای ثبت نشده است.
            </p>
          ) : (
            <div className="space-y-3">
              {notFoundItems.map((row) => {
                const selectedCode = statusCodes[row.id] || '301';
                const isGone = selectedCode === '410';
                const decoded = safeDecodePath(row.path);
                const btnCls = isGone
                  ? 'bg-rose-600 hover:bg-rose-700'
                  : selectedCode === '302' || selectedCode === '307'
                    ? 'bg-sky-600 hover:bg-sky-700'
                    : 'bg-emerald-600 hover:bg-emerald-700';
                return (
                  <div
                    key={row.id}
                    className="space-y-3 rounded-2xl border border-stone-200/80 bg-stone-50/50 p-4 transition hover:border-stone-300"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div
                          className="break-all font-mono text-xs font-bold text-rose-700"
                          dir="ltr"
                          title={row.path}
                        >
                          {decoded}
                        </div>
                        {row.referrer && (
                          <div className="mt-1 truncate text-[11px] text-stone-500" dir="ltr">
                            منبع: {safeDecodePath(row.referrer)}
                          </div>
                        )}
                      </div>
                      <span className="inline-flex shrink-0 items-center rounded-full bg-rose-100 px-2.5 py-0.5 text-[11px] font-black text-rose-800 tabular-nums">
                        {row.hits.toLocaleString('fa-IR')} بازدید
                      </span>
                    </div>

                    <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center">
                      <div className="w-full shrink-0 lg:w-52">
                        <CustomSelect
                          aria-label="نوع ریدایرکت یا وضعیت HTTP"
                          value={selectedCode}
                          onChange={(val) => setStatusCodes((prev) => ({ ...prev, [row.id]: val }))}
                          options={REDIRECT_CODE_OPTIONS}
                        />
                      </div>

                      {isGone ? (
                        <div className="flex-1 rounded-xl border border-rose-200 bg-rose-50/70 px-3.5 py-2 text-[11px] font-semibold text-rose-800">
                          بدون مقصد — به گوگل اعلام می‌شود این صفحه برای همیشه حذف شده است (۴۱۰).
                        </div>
                      ) : (
                        <input
                          type="text"
                          dir="ltr"
                          placeholder="/shop یا /product/..."
                          value={targets[row.id] ?? ''}
                          onChange={(e) => setTargets((prev) => ({ ...prev, [row.id]: e.target.value }))}
                          className="h-10 min-w-0 flex-1 rounded-xl border border-stone-200 bg-white px-3.5 font-mono text-xs outline-none focus:border-[var(--brand-primary)] focus:ring-2 focus:ring-pink-500/15"
                        />
                      )}

                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          disabled={busy404Id === row.id}
                          onClick={() => void handleCreateRedirect(row)}
                          className={`inline-flex h-10 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl px-4 text-xs font-bold text-white transition disabled:opacity-50 ${btnCls}`}
                        >
                          <Link2 className="h-3.5 w-3.5 shrink-0" />
                          <span>{isGone ? 'ثبت ۴۱۰' : `اعمال ${selectedCode}`}</span>
                        </button>
                        <button
                          type="button"
                          disabled={busy404Id === row.id}
                          onClick={() => void handleDelete404(row.id)}
                          aria-label="حذف"
                          title="حذف از گزارش ۴۰۴"
                          className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-rose-200 bg-white text-rose-500 transition hover:bg-rose-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
