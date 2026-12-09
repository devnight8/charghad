'use client';

import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Copy,
  Edit3,
  ExternalLink,
  FolderTree,
  Globe,
  Link2,
  Plus,
  Save,
  Search,
  Sliders,
  Trash2,
  Video,
  X,
} from 'lucide-react';
import { toast } from 'sonner';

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

export interface AdminRedirectItem {
  id: string;
  fromPath: string;
  toPath: string;
  statusCode: number;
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
      <div className="mb-2 flex items-center justify-between text-[11px] font-bold text-stone-500">
        <span className="flex items-center gap-1.5">
          <Search className="h-3.5 w-3.5 text-[#e4097f]" />
          پیش‌نمایش زنده نتیجه گوگل (Google SERP)
        </span>
        <div className="flex items-center gap-2">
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

      <div className="rounded-xl border border-stone-200/70 bg-white p-4">
        <div className="text-[11px] text-stone-500" dir="ltr">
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
  redirects,
  apiBase,
  token,
  onRefresh,
}: {
  settings: Record<string, Record<string, unknown>>;
  redirects: AdminRedirectItem[];
  apiBase: string;
  token: string;
  onRefresh: () => void;
}) {
  const initialSeo = (settings.seo || {}) as Record<string, string | boolean>;
  const [siteTitle, setSiteTitle] = useState(
    String(initialSeo.siteTitle || 'حجاب‌سرای چارقد | فروشگاه تخصصی چادر، عبا و روسری'),
  );
  const [titleTemplate, setTitleTemplate] = useState(
    String(initialSeo.titleTemplate || '%s | حجاب‌سرای چارقد'),
  );
  const [metaDescription, setMetaDescription] = useState(
    String(
      initialSeo.metaDescription ||
        'خرید اینترنتی چادر مشکی، عبا جده، مانتو عبایی و روسری ابریشم با ضمانت کیفیت پارچه، دوخت مزونی و ۷ روز ضمانت تعویض سایز.',
    ),
  );
  const [gscCode, setGscCode] = useState(String(initialSeo.gscCode || ''));
  const [gaId, setGaId] = useState(String(initialSeo.gaId || ''));
  const [ogImage, setOgImage] = useState(String(initialSeo.ogImage || '/images/mag/chador-size-guide.webp'));
  const [robotsTxt, setRobotsTxt] = useState(
    String(
      initialSeo.robotsTxt ||
        'User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /my-account\nSitemap: https://charghadhejab.com/sitemap.xml',
    ),
  );
  const [saving, setSaving] = useState(false);

  // 301 Redirects
  const [fromPath, setFromPath] = useState('');
  const [toPath, setToPath] = useState('');

  useEffect(() => {
    const s = (settings.seo || {}) as Record<string, string>;
    if (s.siteTitle) setSiteTitle(s.siteTitle);
    if (s.titleTemplate) setTitleTemplate(s.titleTemplate);
    if (s.metaDescription) setMetaDescription(s.metaDescription);
    if (s.gscCode !== undefined) setGscCode(s.gscCode);
    if (s.gaId !== undefined) setGaId(s.gaId);
    if (s.ogImage) setOgImage(s.ogImage);
    if (s.robotsTxt) setRobotsTxt(s.robotsTxt);
  }, [settings.seo]);

  const handleSaveSeo = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch(`${apiBase}/admin/settings`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
        body: JSON.stringify({
          key: 'seo',
          value: { siteTitle, titleTemplate, metaDescription, gscCode, gaId, ogImage, robotsTxt },
        }),
      });
      if (!res.ok) throw new Error();
      toast.success('تنظیمات استودیو سئو در دیتابیس ذخیره شد.');
      onRefresh();
    } catch {
      toast.error('خطا در ذخیره تنظیمات سئو.');
    } finally {
      setSaving(false);
    }
  };

  const addRedirect = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fromPath.trim() || !toPath.trim()) {
      toast.error('مسیر قدیم و جدید را وارد کنید.');
      return;
    }
    const res = await fetch(`${apiBase}/admin/redirects`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
      body: JSON.stringify({ fromPath: fromPath.trim(), toPath: toPath.trim(), statusCode: 301 }),
    });
    if (res.ok) {
      toast.success('ریدایرکت ۳۰۱ ثبت شد.');
      setFromPath('');
      setToPath('');
      onRefresh();
    } else {
      toast.error('مسیر مبدا تکراری است.');
    }
  };

  const deleteRedirect = async (id: string) => {
    await fetch(`${apiBase}/admin/redirects/${id}`, {
      method: 'DELETE',
      headers: { Authorization: 'Bearer ' + token },
    });
    toast.success('ریدایرکت حذف شد.');
    onRefresh();
  };

  return (
    <div className="space-y-6">
      {/* Live Sitemap & Robots Status Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 px-5 py-3.5 text-xs">
        <div className="flex items-center gap-2 font-bold text-emerald-900">
          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          نقشه سایت خودکار (sitemap.xml) و robots.txt فعال هستند
        </div>
        <div className="flex items-center gap-2">
          <a
            href="/sitemap.xml"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 rounded-xl bg-white px-3 py-1.5 font-bold text-stone-800 shadow-2xs transition hover:text-[#e4097f]"
          >
            مشاهده sitemap.xml <ExternalLink className="h-3 w-3" />
          </a>
          <a
            href="/robots.txt"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 rounded-xl bg-white px-3 py-1.5 font-bold text-stone-800 shadow-2xs transition hover:text-[#e4097f]"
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
              <Globe className="h-5 w-5 text-[#e4097f]" />
              تنظیمات جامع سئو و متاتگ‌های کل سایت
            </h2>
            <p className="mt-0.5 text-xs text-stone-500">
              تغییرات شما مستقیماً در عنوان صفحات، متای گوگل و فایل robots.txt ذخیره می‌شود
            </p>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-xl bg-[#1C1917] px-5 py-2 text-xs font-bold text-white transition hover:bg-[#e4097f] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e4097f] disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            {saving ? 'در حال ذخیره...' : 'ذخیره تنظیمات سئو'}
          </button>
        </div>

        <SerpPreviewCard title={siteTitle} description={metaDescription} slugPath="/" />

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-bold text-stone-800">عنوان سئوی صفحه اصلی (Meta Title)</label>
            <input
              type="text"
              value={siteTitle}
              onChange={(e) => setSiteTitle(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-xs text-stone-900 outline-none focus:border-[#e4097f] focus:bg-white focus:ring-2 focus:ring-pink-500/15"
            />
            <p className="mt-1 text-[11px] text-stone-400">بهترین طول برای نمایش کامل در گوگل: ۵۰ تا ۶۰ کاراکتر</p>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-stone-800">الگوی عنوان سایر صفحات</label>
            <input
              type="text"
              value={titleTemplate}
              onChange={(e) => setTitleTemplate(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-xs text-stone-900 outline-none focus:border-[#e4097f] focus:bg-white"
            />
            <p className="mt-1 text-[11px] text-stone-400">نمونه: %s | حجاب‌سرای چارقد</p>
          </div>

          <div className="md:col-span-2">
            <label className="mb-1.5 block text-xs font-bold text-stone-800">توضیحات متای صفحه اصلی (Meta Description)</label>
            <textarea
              rows={2}
              value={metaDescription}
              onChange={(e) => setMetaDescription(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-xs leading-6 text-stone-900 outline-none focus:border-[#e4097f] focus:bg-white"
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
              placeholder="google-site-verification=..."
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 font-mono text-xs text-stone-900 outline-none focus:border-[#e4097f] focus:bg-white"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-stone-800">شناسه Google Analytics / Tag Manager</label>
            <input
              type="text"
              dir="ltr"
              value={gaId}
              onChange={(e) => setGaId(e.target.value)}
              placeholder="G-XXXXXXXXXX یا GTM-XXXX"
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 font-mono text-xs text-stone-900 outline-none focus:border-[#e4097f] focus:bg-white"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-stone-800">تصویر پیش‌فرض اشتراک‌گذاری (OpenGraph Image)</label>
            <input
              type="text"
              dir="ltr"
              value={ogImage}
              onChange={(e) => setOgImage(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 font-mono text-xs text-stone-900 outline-none focus:border-[#e4097f] focus:bg-white"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-stone-800">قوانین فایل robots.txt</label>
            <textarea
              rows={3}
              dir="ltr"
              value={robotsTxt}
              onChange={(e) => setRobotsTxt(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2 font-mono text-[11px] text-stone-900 outline-none focus:border-[#e4097f] focus:bg-white"
            />
          </div>
        </div>
      </form>

      {/* 301 Redirects Manager */}
      <div className="rounded-3xl border border-stone-200/90 bg-white p-6 shadow-2xs">
        <h3 className="mb-3 flex items-center gap-2 text-sm font-black text-stone-900">
          <Link2 className="h-4 w-4 text-[#e4097f]" />
          مدیریت ریدایرکت‌های ۳۰۱ (حفظ رتبه‌های گوگل پس از مهاجرت)
        </h3>
        <form noValidate onSubmit={addRedirect} className="mb-4 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          <input
            type="text"
            dir="ltr"
            value={fromPath}
            onChange={(e) => setFromPath(e.target.value)}
            placeholder="/product/old-url"
            className="rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 font-mono text-xs outline-none focus:border-[#e4097f] focus:bg-white"
          />
          <input
            type="text"
            dir="ltr"
            value={toPath}
            onChange={(e) => setToPath(e.target.value)}
            placeholder="/product/new-url"
            className="rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 font-mono text-xs outline-none focus:border-[#e4097f] focus:bg-white"
          />
          <button
            type="submit"
            className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#e4097f] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#c5076d]"
          >
            <Plus className="h-4 w-4" /> افزودن ریدایرکت ۳۰۱
          </button>
        </form>
        <div className="space-y-2">
          {redirects.length === 0 ? (
            <p className="text-xs text-stone-400">هنوز ریدایرکتی ثبت نشده است.</p>
          ) : (
            redirects.map((r) => (
              <div key={r.id} className="flex items-center justify-between rounded-xl border border-stone-100 bg-stone-50/70 px-4 py-2.5 text-xs">
                <div className="font-mono text-[11px]" dir="ltr">
                  <span className="text-stone-500">{r.fromPath}</span> → <b className="text-emerald-700">{r.toPath}</b>
                </div>
                <button
                  type="button"
                  onClick={() => deleteRedirect(r.id)}
                  aria-label="حذف ریدایرکت"
                  className="cursor-pointer rounded-lg p-1.5 text-rose-500 hover:bg-rose-50"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

/* ==========================================
   2. CATEGORIES & CATEGORY SEO MANAGER
========================================== */
export function AdminCategoriesSeoTab({
  categories,
  apiBase,
  token,
  onRefresh,
}: {
  categories: AdminCategoryRow[];
  apiBase: string;
  token: string;
  onRefresh: () => void;
}) {
  const [editing, setEditing] = useState<AdminCategoryRow | null>(null);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({
    name: '',
    slug: '',
    parentId: '',
    badgeText: '',
    imageUrl: '',
    seoTitle: '',
    seoDescription: '',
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
      imageUrl: '/images/products/laya-2.webp',
      seoTitle: '',
      seoDescription: '',
      isFeatured: true,
      sortOrder: categories.length + 1,
    });
  };

  const openEdit = (cat: AdminCategoryRow) => {
    setCreating(false);
    setEditing(cat);
    setForm({
      name: cat.name,
      slug: cat.slug,
      parentId: cat.parentId || '',
      badgeText: cat.badgeText || '',
      imageUrl: cat.imageUrl || '',
      seoTitle: cat.seoTitle || '',
      seoDescription: cat.seoDescription || '',
      isFeatured: cat.isFeatured,
      sortOrder: cat.sortOrder,
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.slug.trim()) {
      toast.error('نام و نامک انگلیسی دسته‌بندی الزامی است.');
      return;
    }
    const url = editing ? `${apiBase}/admin/categories/${editing.id}` : `${apiBase}/admin/categories`;
    const method = editing ? 'PATCH' : 'POST';
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
      body: JSON.stringify({ ...form, sortOrder: Number(form.sortOrder) || 0 }),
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
            <FolderTree className="h-4 w-4 text-[#e4097f]" />
            مدیریت دسته‌بندی‌های فروشگاه و سئو هر دسته
          </h2>
          <p className="text-[11px] text-stone-500">{categories.length} دسته‌بندی ثبت‌شده در PostgreSQL</p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#e4097f] px-4 py-2 text-xs font-bold text-white hover:bg-[#c5076d]"
        >
          <Plus className="h-4 w-4" /> افزودن دسته‌بندی جدید
        </button>
      </div>

      <div className="overflow-hidden rounded-3xl border border-stone-200/90 bg-white shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="border-b border-stone-100 bg-stone-50 text-stone-500">
              <tr>
                <th className="px-5 py-3.5">دسته‌بندی</th>
                <th className="px-5 py-3.5">نامک (URL)</th>
                <th className="px-5 py-3.5">وضعیت سئو</th>
                <th className="px-5 py-3.5">محصولات</th>
                <th className="px-5 py-3.5 text-left">عملیات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {categories.map((cat) => (
                <tr key={cat.id} className="hover:bg-stone-50/70">
                  <td className="px-5 py-3.5 font-extrabold text-stone-900">{cat.name}</td>
                  <td className="px-5 py-3.5 font-mono text-[11px] text-stone-500" dir="ltr">
                    /{cat.slug}
                  </td>
                  <td className="px-5 py-3.5">
                    <span
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                        cat.seoTitle ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      {cat.seoTitle ? 'سئو تنظیم‌شده ✓' : 'نیاز به متاتگ'}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 font-bold text-stone-700">{cat._count?.products ?? 0}</td>
                  <td className="px-5 py-3.5 text-left">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEdit(cat)}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-stone-200 px-3 py-1.5 text-xs font-bold text-stone-700 hover:border-[#e4097f] hover:text-[#e4097f]"
                      >
                        <Edit3 className="h-3.5 w-3.5" /> ویرایش و سئو
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(cat.id)}
                        aria-label="حذف دسته‌بندی"
                        className="cursor-pointer rounded-xl bg-rose-50 p-1.5 text-rose-600 hover:bg-rose-100"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {(editing || creating) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <form
            noValidate
            onSubmit={handleSave}
            className="max-h-[90vh] w-full max-w-xl space-y-4 overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <h3 className="text-base font-black text-stone-900">
                {editing ? `ویرایش دسته‌بندی: ${editing.name}` : 'ایجاد دسته‌بندی جدید'}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setEditing(null);
                  setCreating(false);
                }}
                className="cursor-pointer rounded-lg p-1 hover:bg-stone-100"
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
                  className="w-full rounded-xl border border-stone-200 px-3 py-2 text-xs outline-none focus:border-[#e4097f]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-stone-700">نامک انگلیسی (Slug)</label>
                <input
                  type="text"
                  dir="ltr"
                  value={form.slug}
                  onChange={(e) => setForm({ ...form, slug: e.target.value })}
                  className="w-full rounded-xl border border-stone-200 px-3 py-2 font-mono text-xs outline-none focus:border-[#e4097f]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-stone-700">دسته والد (اختیاری برای زیردسته)</label>
                <select
                  value={form.parentId}
                  onChange={(e) => setForm({ ...form, parentId: e.target.value })}
                  className="w-full rounded-xl border border-stone-200 px-3 py-2 text-xs font-bold outline-none focus:border-[#e4097f]"
                >
                  <option value="">دسته اصلی (بدون والد)</option>
                  {categories
                    .filter((c) => c.id !== editing?.id)
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-stone-700">برچسب زیرعنوان (Badge)</label>
                <input
                  type="text"
                  value={form.badgeText}
                  onChange={(e) => setForm({ ...form, badgeText: e.target.value })}
                  className="w-full rounded-xl border border-stone-200 px-3 py-2 text-xs outline-none focus:border-[#e4097f]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-stone-700">آدرس تصویر</label>
                <input
                  type="text"
                  dir="ltr"
                  value={form.imageUrl}
                  onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                  className="w-full rounded-xl border border-stone-200 px-3 py-2 font-mono text-xs outline-none focus:border-[#e4097f]"
                />
              </div>
            </div>

            <SerpPreviewCard
              title={form.seoTitle || `خرید ${form.name} | حجاب‌سرای چارقد`}
              description={form.seoDescription}
              slugPath={`/${form.slug || 'category'}`}
            />

            <div>
              <label className="mb-1 block text-xs font-bold text-stone-700">عنوان سئو دسته‌بندی (Meta Title)</label>
              <input
                type="text"
                value={form.seoTitle}
                onChange={(e) => setForm({ ...form, seoTitle: e.target.value })}
                className="w-full rounded-xl border border-stone-200 px-3 py-2 text-xs outline-none focus:border-[#e4097f]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-stone-700">توضیحات متا دسته‌بندی (Meta Description)</label>
              <textarea
                rows={2}
                value={form.seoDescription}
                onChange={(e) => setForm({ ...form, seoDescription: e.target.value })}
                className="w-full rounded-xl border border-stone-200 px-3 py-2 text-xs outline-none focus:border-[#e4097f]"
              />
            </div>

            <button
              type="submit"
              className="w-full cursor-pointer rounded-xl bg-[#1C1917] py-3 text-xs font-bold text-white hover:bg-[#e4097f]"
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
  apiBase,
  token,
  onRefresh,
}: {
  posts: AdminBlogPostRow[];
  apiBase: string;
  token: string;
  onRefresh: () => void;
}) {
  const [openModal, setOpenModal] = useState(false);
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

  const startEdit = (p: AdminBlogPostRow) => {
    setEditing(p);
    setForm({
      title: p.title,
      slug: p.slug,
      categoryName: p.categoryName || 'راهنمای خرید',
      coverImageUrl: p.coverImageUrl || '/images/mag/chador-size-guide.webp',
      excerpt: p.excerpt || '',
      content: p.content,
      seoTitle: p.seoTitle || '',
      seoDescription: p.seoDescription || '',
      isPublished: p.isPublished,
    });
    setOpenModal(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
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
    await fetch(`${apiBase}/admin/posts/${id}`, {
      method: 'DELETE',
      headers: { Authorization: 'Bearer ' + token },
    });
    toast.success('مقاله حذف شد.');
    onRefresh();
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200/90 bg-white p-4 shadow-2xs">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-black text-stone-900">
            <BookOpen className="h-4 w-4 text-[#e4097f]" />
            مدیریت مقالات مجله چارقد و سئو بلاگ
          </h2>
          <p className="text-[11px] text-stone-500">انتشار، ویرایش و بهینه‌سازی سئو مقالات مجله</p>
        </div>
        <button
          type="button"
          onClick={startNew}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#e4097f] px-4 py-2 text-xs font-bold text-white hover:bg-[#c5076d]"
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
            <div key={p.id} className="flex items-start justify-between gap-3 rounded-3xl border border-stone-200/90 bg-white p-4 shadow-2xs">
              <div className="flex items-start gap-3">
                <img
                  src={p.coverImageUrl || '/images/mag/chador-size-guide.webp'}
                  alt={p.title}
                  className="h-16 w-24 shrink-0 rounded-xl object-cover"
                />
                <div>
                  <span className="rounded-md bg-pink-50 px-2 py-0.5 text-[10px] font-bold text-[#e4097f]">
                    {p.categoryName || 'مجله'}
                  </span>
                  <div className="mt-1 text-xs font-extrabold text-stone-900">{p.title}</div>
                  <div className="mt-0.5 font-mono text-[10px] text-stone-400">/mag/{p.slug}</div>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => startEdit(p)}
                  className="cursor-pointer rounded-xl border border-stone-200 p-2 text-stone-600 hover:text-[#e4097f]"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(p.id)}
                  className="cursor-pointer rounded-xl bg-rose-50 p-2 text-rose-600 hover:bg-rose-100"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {openModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <form
            noValidate
            onSubmit={handleSave}
            className="max-h-[92vh] w-full max-w-2xl space-y-4 overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <h3 className="text-base font-black text-stone-900">
                {editing ? 'ویرایش مقاله مجله' : 'انتشار مقاله جدید سئو‌شده'}
              </h3>
              <button type="button" onClick={() => setOpenModal(false)} className="cursor-pointer rounded-lg p-1 hover:bg-stone-100">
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
                  className="w-full rounded-xl border border-stone-200 px-3.5 py-2 text-xs outline-none focus:border-[#e4097f]"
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
                  className="w-full rounded-xl border border-stone-200 px-3.5 py-2 font-mono text-xs outline-none focus:border-[#e4097f]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-stone-700">دسته‌بندی مقاله</label>
                <select
                  value={form.categoryName}
                  onChange={(e) => setForm({ ...form, categoryName: e.target.value })}
                  className="w-full rounded-xl border border-stone-200 px-3.5 py-2 text-xs font-bold"
                >
                  <option value="راهنمای خرید">راهنمای خرید</option>
                  <option value="شناخت پارچه">شناخت پارچه</option>
                  <option value="استایل حجاب">استایل حجاب</option>
                  <option value="نگهداری و مراقبت">نگهداری و مراقبت</option>
                  <option value="عقد و عروسی">عقد و عروسی</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-bold text-stone-700">مسیر تصویر کاور</label>
                <input
                  type="text"
                  dir="ltr"
                  value={form.coverImageUrl}
                  onChange={(e) => setForm({ ...form, coverImageUrl: e.target.value })}
                  className="w-full rounded-xl border border-stone-200 px-3.5 py-2 font-mono text-xs outline-none focus:border-[#e4097f]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-bold text-stone-700">خلاصه مقاله</label>
                <textarea
                  rows={2}
                  value={form.excerpt}
                  onChange={(e) => setForm({ ...form, excerpt: e.target.value })}
                  className="w-full rounded-xl border border-stone-200 px-3.5 py-2 text-xs outline-none focus:border-[#e4097f]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-bold text-stone-700">متن کامل مقاله (پشتیبانی از HTML / هدینگ‌ها)</label>
                <textarea
                  rows={5}
                  value={form.content}
                  onChange={(e) => setForm({ ...form, content: e.target.value })}
                  className="w-full rounded-xl border border-stone-200 px-3.5 py-2 text-xs leading-6 outline-none focus:border-[#e4097f]"
                />
              </div>
            </div>

            <SerpPreviewCard
              title={form.seoTitle || form.title}
              description={form.seoDescription || form.excerpt}
              slugPath={`/mag/${form.slug || 'article'}`}
            />

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold text-stone-700">عنوان سئو مقاله (Meta Title)</label>
                <input
                  type="text"
                  value={form.seoTitle}
                  onChange={(e) => setForm({ ...form, seoTitle: e.target.value })}
                  className="w-full rounded-xl border border-stone-200 px-3 py-2 text-xs outline-none focus:border-[#e4097f]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-stone-700">توضیحات متا (Meta Description)</label>
                <input
                  type="text"
                  value={form.seoDescription}
                  onChange={(e) => setForm({ ...form, seoDescription: e.target.value })}
                  className="w-full rounded-xl border border-stone-200 px-3 py-2 text-xs outline-none focus:border-[#e4097f]"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full cursor-pointer rounded-xl bg-gradient-to-l from-[#e4097f] to-[#c5076d] py-3 text-xs font-bold text-white shadow-md"
            >
              ذخیره و انتشار مقاله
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
export function AdminSiteSettingsTab({
  settings,
  videos,
  apiBase,
  token,
  onRefresh,
  mode = 'settings',
}: {
  settings: Record<string, Record<string, unknown>>;
  videos: AdminVideoRow[];
  apiBase: string;
  token: string;
  onRefresh: () => void;
  mode?: 'settings' | 'videos';
}) {
  const gen = (settings.general || {}) as Record<string, string | number>;
  const [brandName, setBrandName] = useState(String(gen.brandName || 'حجاب‌سرای چارقد'));
  const [promoText, setPromoText] = useState(
    String(gen.promoText || 'ارسال رایگان برای سفارش‌های بالای ۲ میلیون تومان به سراسر ایران'),
  );
  const [phonePrimary, setPhonePrimary] = useState(String(gen.phonePrimary || '09162913501'));
  const [phoneSecondary, setPhoneSecondary] = useState(String(gen.phoneSecondary || '06132221234'));
  const [instagram, setInstagram] = useState(String(gen.instagram || 'https://instagram.com/charghadhejab'));
  const [telegram, setTelegram] = useState(String(gen.telegram || 'https://t.me/charghadhejab'));
  const [eitaa, setEitaa] = useState(String(gen.eitaa || 'https://eitaa.com/charghadhejab'));
  const [rubika, setRubika] = useState(String(gen.rubika || 'https://rubika.ir/charghadhejab'));
  const [freeShippingMin, setFreeShippingMin] = useState(String(gen.freeShippingMin || '2000000'));
  const [pishtazCost, setPishtazCost] = useState(String(gen.pishtazCost || '65000'));
  const [saving, setSaving] = useState(false);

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

  const handleSaveGeneral = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch(`${apiBase}/admin/settings`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
        body: JSON.stringify({
          key: 'general',
          value: {
            brandName,
            promoText,
            phonePrimary,
            phoneSecondary,
            instagram,
            telegram,
            eitaa,
            rubika,
            freeShippingMin: Number(freeShippingMin) || 2000000,
            pishtazCost: Number(pishtazCost) || 65000,
          },
        }),
      });
      if (!res.ok) throw new Error();
      toast.success('تنظیمات عمومی، تماس و ارسال فروشگاه ذخیره شد.');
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
    if (res.ok) {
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
    }
  };

  const updateVideo = async (video: AdminVideoRow, patch: Partial<AdminVideoRow>) => {
    try {
      const res = await fetch(`${apiBase}/admin/videos/${video.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
        body: JSON.stringify(patch),
      });
      if (!res.ok) {
        toast.error(`به‌روزرسانی ویدیو انجام نشد (کد ${res.status}).`);
        return;
      }
      toast.success('ویدیو به‌روزرسانی شد');
      onRefresh();
      window.dispatchEvent(new Event('site-config:refresh'));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'ارتباط با سرور برقرار نشد.');
    }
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
        noValidate
        onSubmit={handleSaveGeneral}
        className="space-y-5 rounded-3xl border border-stone-200/90 bg-white p-6 shadow-2xs"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-4">
          <h2 className="flex items-center gap-2 text-base font-black text-stone-900">
            <Sliders className="h-5 w-5 text-[#e4097f]" />
            تنظیمات کامل وب‌سایت (هدر، تماس، شبکه‌های اجتماعی و ارسال)
          </h2>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#1C1917] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#e4097f]"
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
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-xs outline-none focus:border-[#e4097f] focus:bg-white"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-bold text-stone-700">متن نوار اعلانات بالای هدر (Promo Bar)</label>
            <input
              type="text"
              value={promoText}
              onChange={(e) => setPromoText(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-xs outline-none focus:border-[#e4097f] focus:bg-white"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-bold text-stone-700">شماره تماس اصلی پشتیبانی</label>
            <input
              type="text"
              dir="ltr"
              value={phonePrimary}
              onChange={(e) => setPhonePrimary(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 font-mono text-xs outline-none focus:border-[#e4097f] focus:bg-white"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-bold text-stone-700">شماره تماس دوم</label>
            <input
              type="text"
              dir="ltr"
              value={phoneSecondary}
              onChange={(e) => setPhoneSecondary(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 font-mono text-xs outline-none focus:border-[#e4097f] focus:bg-white"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-bold text-stone-700">هزینه پست پیشتاز (تومان)</label>
            <input
              type="number"
              value={pishtazCost}
              onChange={(e) => setPishtazCost(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-xs outline-none focus:border-[#e4097f] focus:bg-white"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-bold text-stone-700">سقف ارسال رایگان (تومان)</label>
            <input
              type="number"
              value={freeShippingMin}
              onChange={(e) => setFreeShippingMin(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-xs outline-none focus:border-[#e4097f] focus:bg-white"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-bold text-stone-700">لینک اینستاگرام</label>
            <input
              type="text"
              dir="ltr"
              value={instagram}
              onChange={(e) => setInstagram(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 font-mono text-xs outline-none focus:border-[#e4097f] focus:bg-white"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-bold text-stone-700">لینک تلگرام</label>
            <input
              type="text"
              dir="ltr"
              value={telegram}
              onChange={(e) => setTelegram(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 font-mono text-xs outline-none focus:border-[#e4097f] focus:bg-white"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-bold text-stone-700">لینک کانال ایتا</label>
            <input
              type="text"
              dir="ltr"
              value={eitaa}
              onChange={(e) => setEitaa(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 font-mono text-xs outline-none focus:border-[#e4097f] focus:bg-white"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-bold text-stone-700">لینک روبیکا</label>
            <input
              type="text"
              dir="ltr"
              value={rubika}
              onChange={(e) => setRubika(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 font-mono text-xs outline-none focus:border-[#e4097f] focus:bg-white"
            />
          </div>
        </div>
      </form>
      )}

      {/* Video Testimonials CMS */}
      {mode === 'videos' && (
      <div className="rounded-3xl border border-stone-200/90 bg-white p-6 shadow-2xs">
        <h3 className="mb-4 flex items-center gap-2 text-sm font-black text-stone-900">
          <Video className="h-4 w-4 text-[#e4097f]" />
          مدیریت ویدیوهای تجربه خریداران (صفحه اول)
        </h3>
        <form noValidate onSubmit={addVideo} className="mb-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          <input
            type="text"
            value={vidTitle}
            onChange={(e) => setVidTitle(e.target.value)}
            placeholder="عنوان (مثلاً رضایت خانم احمدی)"
            className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs outline-none focus:border-[#e4097f] focus:bg-white"
          />
          <input
            type="text"
            value={vidCustomer}
            onChange={(e) => setVidCustomer(e.target.value)}
            placeholder="نام خریدار"
            className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs outline-none focus:border-[#e4097f] focus:bg-white"
          />
          <input
            type="text"
            value={vidCity}
            onChange={(e) => setVidCity(e.target.value)}
            placeholder="شهر"
            className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs outline-none focus:border-[#e4097f] focus:bg-white"
          />
          <input
            type="text"
            dir="ltr"
            value={vidDuration}
            onChange={(e) => setVidDuration(e.target.value)}
            placeholder="00:30"
            className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 font-mono text-xs outline-none focus:border-[#e4097f] focus:bg-white"
          />
          <input
            type="text"
            dir="ltr"
            value={vidUrl}
            onChange={(e) => setVidUrl(e.target.value)}
            placeholder="/videos/testimonial-1.mp4"
            className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 font-mono text-xs outline-none focus:border-[#e4097f] focus:bg-white"
          />
          <input
            type="text"
            dir="ltr"
            value={vidPoster}
            onChange={(e) => setVidPoster(e.target.value)}
            placeholder="/images/products/laya-2.webp"
            className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 font-mono text-xs outline-none focus:border-[#e4097f] focus:bg-white"
          />
          <input
            type="text"
            value={vidProductTitle}
            onChange={(e) => setVidProductTitle(e.target.value)}
            placeholder="عنوان محصول مرتبط"
            className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs outline-none focus:border-[#e4097f] focus:bg-white"
          />
          <input
            type="text"
            dir="ltr"
            value={vidProductSlug}
            onChange={(e) => setVidProductSlug(e.target.value)}
            placeholder="product-slug"
            className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 font-mono text-xs outline-none focus:border-[#e4097f] focus:bg-white"
          />
          <textarea
            rows={2}
            value={vidQuote}
            onChange={(e) => setVidQuote(e.target.value)}
            placeholder="نظر یا نقل‌قول خریدار"
            className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs outline-none focus:border-[#e4097f] focus:bg-white sm:col-span-2 lg:col-span-3"
          />
          <select
            value={vidRating}
            onChange={(e) => setVidRating(Number(e.target.value))}
            className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs outline-none focus:border-[#e4097f] focus:bg-white"
          >
            {[5, 4, 3, 2, 1].map((rating) => (
              <option key={rating} value={rating}>{rating} ستاره</option>
            ))}
          </select>
          <button
            type="submit"
            className="inline-flex cursor-pointer items-center justify-center gap-1 rounded-xl bg-[#e4097f] px-4 py-2 text-xs font-bold text-white hover:bg-[#c5076d]"
          >
            <Plus className="h-4 w-4" /> افزودن ویدیو
          </button>
        </form>
        <div className="space-y-2">
          {videos.length === 0 ? (
            <p className="text-xs text-stone-400">ویدیوی سفارشی ثبت نشده است (۶ ویدیوی پیش‌فرض فعال هستند).</p>
          ) : (
            videos.map((v) => (
              <div key={v.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-stone-100 p-3 text-xs">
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
                <div className="flex items-center gap-2">
                  <label className="flex items-center gap-1.5 text-[11px] text-stone-600">
                    <input
                      type="checkbox"
                      checked={v.isActive !== false}
                      onChange={(e) => updateVideo(v, { isActive: e.target.checked })}
                      className="h-4 w-4 accent-[#e4097f]"
                    />
                    فعال
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={v.sortOrder ?? 0}
                    onChange={(e) => updateVideo(v, { sortOrder: Number(e.target.value) })}
                    title="ترتیب نمایش"
                    className="h-8 w-16 rounded-lg border border-stone-200 px-2 text-center text-xs"
                  />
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
            ))
          )}
        </div>
      </div>
      )}
    </div>
  );
}
