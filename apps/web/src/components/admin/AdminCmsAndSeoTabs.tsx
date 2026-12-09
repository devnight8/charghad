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
          Ù¾ÛŒØ´â€ŒÙ†Ù…Ø§ÛŒØ´ Ø²Ù†Ø¯Ù‡ Ù†ØªÛŒØ¬Ù‡ Ú¯ÙˆÚ¯Ù„ (Google SERP)
        </span>
        <div className="flex items-center gap-2">
          <span
            className={`rounded-md px-2 py-0.5 text-[10px] ${
              titleLen > 0 && titleLen <= 60
                ? 'bg-emerald-50 text-emerald-700'
                : 'bg-amber-50 text-amber-700'
            }`}
          >
            Ø¹Ù†ÙˆØ§Ù†: {titleLen}/60
          </span>
          <span
            className={`rounded-md px-2 py-0.5 text-[10px] ${
              descLen > 0 && descLen <= 160
                ? 'bg-emerald-50 text-emerald-700'
                : 'bg-amber-50 text-amber-700'
            }`}
          >
            Ù…ØªØ§: {descLen}/160
          </span>
        </div>
      </div>

      <div className="rounded-xl border border-stone-200/70 bg-white p-4">
        <div className="text-[11px] text-stone-500" dir="ltr">
          https://charghadhejab.com{slugPath}
        </div>
        <div className="mt-1 text-base font-bold text-[#1a0dab]">
          {title || 'Ø­Ø¬Ø§Ø¨â€ŒØ³Ø±Ø§ÛŒ Ú†Ø§Ø±Ù‚Ø¯ | ÙØ±ÙˆØ´Ú¯Ø§Ù‡ ØªØ®ØµØµÛŒ Ú†Ø§Ø¯Ø± Ù…Ø´Ú©ÛŒØŒ Ø¹Ø¨Ø§ Ùˆ Ø±ÙˆØ³Ø±ÛŒ'}
        </div>
        <p className="mt-1 line-clamp-2 text-xs leading-6 text-[#4d5156]">
          {description ||
            'Ø®Ø±ÛŒØ¯ Ø§ÛŒÙ†ØªØ±Ù†ØªÛŒ Ø§Ù†ÙˆØ§Ø¹ Ú†Ø§Ø¯Ø± Ù…Ø´Ú©ÛŒ Ù…Ø¬Ù„Ø³ÛŒØŒ Ø¹Ø¨Ø§ Ø¬Ø¯Ù‡ØŒ Ù…Ø§Ù†ØªÙˆ Ø¹Ø¨Ø§ÛŒÛŒ Ùˆ Ø´Ø§Ù„ Ùˆ Ø±ÙˆØ³Ø±ÛŒ Ø¨Ø§ Ø¶Ù…Ø§Ù†Øª Ø§ØµØ§Ù„Øª Ù¾Ø§Ø±Ú†Ù‡ Ùˆ Ø§Ø±Ø³Ø§Ù„ Ø³Ø±ÛŒØ¹ Ø¨Ù‡ Ø³Ø±Ø§Ø³Ø± Ø§ÛŒØ±Ø§Ù†.'}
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
    String(initialSeo.siteTitle || 'Ø­Ø¬Ø§Ø¨â€ŒØ³Ø±Ø§ÛŒ Ú†Ø§Ø±Ù‚Ø¯ | ÙØ±ÙˆØ´Ú¯Ø§Ù‡ ØªØ®ØµØµÛŒ Ú†Ø§Ø¯Ø±ØŒ Ø¹Ø¨Ø§ Ùˆ Ø±ÙˆØ³Ø±ÛŒ'),
  );
  const [titleTemplate, setTitleTemplate] = useState(
    String(initialSeo.titleTemplate || '%s | Ø­Ø¬Ø§Ø¨â€ŒØ³Ø±Ø§ÛŒ Ú†Ø§Ø±Ù‚Ø¯'),
  );
  const [metaDescription, setMetaDescription] = useState(
    String(
      initialSeo.metaDescription ||
        'Ø®Ø±ÛŒØ¯ Ø§ÛŒÙ†ØªØ±Ù†ØªÛŒ Ú†Ø§Ø¯Ø± Ù…Ø´Ú©ÛŒØŒ Ø¹Ø¨Ø§ Ø¬Ø¯Ù‡ØŒ Ù…Ø§Ù†ØªÙˆ Ø¹Ø¨Ø§ÛŒÛŒ Ùˆ Ø±ÙˆØ³Ø±ÛŒ Ø§Ø¨Ø±ÛŒØ´Ù… Ø¨Ø§ Ø¶Ù…Ø§Ù†Øª Ú©ÛŒÙÛŒØª Ù¾Ø§Ø±Ú†Ù‡ØŒ Ø¯ÙˆØ®Øª Ù…Ø²ÙˆÙ†ÛŒ Ùˆ Û· Ø±ÙˆØ² Ø¶Ù…Ø§Ù†Øª ØªØ¹ÙˆÛŒØ¶ Ø³Ø§ÛŒØ².',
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
      toast.success('ØªÙ†Ø¸ÛŒÙ…Ø§Øª Ø§Ø³ØªÙˆØ¯ÛŒÙˆ Ø³Ø¦Ùˆ Ø¯Ø± Ø¯ÛŒØªØ§Ø¨ÛŒØ³ Ø°Ø®ÛŒØ±Ù‡ Ø´Ø¯.');
      onRefresh();
    } catch {
      toast.error('Ø®Ø·Ø§ Ø¯Ø± Ø°Ø®ÛŒØ±Ù‡ ØªÙ†Ø¸ÛŒÙ…Ø§Øª Ø³Ø¦Ùˆ.');
    } finally {
      setSaving(false);
    }
  };

  const addRedirect = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fromPath.trim() || !toPath.trim()) {
      toast.error('Ù…Ø³ÛŒØ± Ù‚Ø¯ÛŒÙ… Ùˆ Ø¬Ø¯ÛŒØ¯ Ø±Ø§ ÙˆØ§Ø±Ø¯ Ú©Ù†ÛŒØ¯.');
      return;
    }
    const res = await fetch(`${apiBase}/admin/redirects`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
      body: JSON.stringify({ fromPath: fromPath.trim(), toPath: toPath.trim(), statusCode: 301 }),
    });
    if (res.ok) {
      toast.success('Ø±ÛŒØ¯Ø§ÛŒØ±Ú©Øª Û³Û°Û± Ø«Ø¨Øª Ø´Ø¯.');
      setFromPath('');
      setToPath('');
      onRefresh();
    } else {
      toast.error('Ù…Ø³ÛŒØ± Ù…Ø¨Ø¯Ø§ ØªÚ©Ø±Ø§Ø±ÛŒ Ø§Ø³Øª.');
    }
  };

  const deleteRedirect = async (id: string) => {
    await fetch(`${apiBase}/admin/redirects/${id}`, {
      method: 'DELETE',
      headers: { Authorization: 'Bearer ' + token },
    });
    toast.success('Ø±ÛŒØ¯Ø§ÛŒØ±Ú©Øª Ø­Ø°Ù Ø´Ø¯.');
    onRefresh();
  };

  return (
    <div className="space-y-6">
      {/* Live Sitemap & Robots Status Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 px-5 py-3.5 text-xs">
        <div className="flex items-center gap-2 font-bold text-emerald-900">
          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          Ù†Ù‚Ø´Ù‡ Ø³Ø§ÛŒØª Ø®ÙˆØ¯Ú©Ø§Ø± (sitemap.xml) Ùˆ robots.txt ÙØ¹Ø§Ù„ Ù‡Ø³ØªÙ†Ø¯
        </div>
        <div className="flex items-center gap-2">
          <a
            href="/sitemap.xml"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 rounded-xl bg-white px-3 py-1.5 font-bold text-stone-800 shadow-2xs transition hover:text-[#e4097f]"
          >
            Ù…Ø´Ø§Ù‡Ø¯Ù‡ sitemap.xml <ExternalLink className="h-3 w-3" />
          </a>
          <a
            href="/robots.txt"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 rounded-xl bg-white px-3 py-1.5 font-bold text-stone-800 shadow-2xs transition hover:text-[#e4097f]"
          >
            Ù…Ø´Ø§Ù‡Ø¯Ù‡ robots.txt <ExternalLink className="h-3 w-3" />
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
              ØªÙ†Ø¸ÛŒÙ…Ø§Øª Ø¬Ø§Ù…Ø¹ Ø³Ø¦Ùˆ Ùˆ Ù…ØªØ§ØªÚ¯â€ŒÙ‡Ø§ÛŒ Ú©Ù„ Ø³Ø§ÛŒØª
            </h2>
            <p className="mt-0.5 text-xs text-stone-500">
              ØªØºÛŒÛŒØ±Ø§Øª Ø´Ù…Ø§ Ù…Ø³ØªÙ‚ÛŒÙ…Ø§Ù‹ Ø¯Ø± Ø¹Ù†ÙˆØ§Ù† ØµÙØ­Ø§ØªØŒ Ù…ØªØ§ÛŒ Ú¯ÙˆÚ¯Ù„ Ùˆ ÙØ§ÛŒÙ„ robots.txt Ø°Ø®ÛŒØ±Ù‡ Ù…ÛŒâ€ŒØ´ÙˆØ¯
            </p>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-xl bg-[#1C1917] px-5 py-2 text-xs font-bold text-white transition hover:bg-[#e4097f] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e4097f] disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            {saving ? 'Ø¯Ø± Ø­Ø§Ù„ Ø°Ø®ÛŒØ±Ù‡...' : 'Ø°Ø®ÛŒØ±Ù‡ ØªÙ†Ø¸ÛŒÙ…Ø§Øª Ø³Ø¦Ùˆ'}
          </button>
        </div>

        <SerpPreviewCard title={siteTitle} description={metaDescription} slugPath="/" />

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-bold text-stone-800">Ø¹Ù†ÙˆØ§Ù† Ø³Ø¦ÙˆÛŒ ØµÙØ­Ù‡ Ø§ØµÙ„ÛŒ (Meta Title)</label>
            <input
              type="text"
              value={siteTitle}
              onChange={(e) => setSiteTitle(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-xs text-stone-900 outline-none focus:border-[#e4097f] focus:bg-white focus:ring-2 focus:ring-pink-500/15"
            />
            <p className="mt-1 text-[11px] text-stone-400">Ø¨Ù‡ØªØ±ÛŒÙ† Ø·ÙˆÙ„ Ø¨Ø±Ø§ÛŒ Ù†Ù…Ø§ÛŒØ´ Ú©Ø§Ù…Ù„ Ø¯Ø± Ú¯ÙˆÚ¯Ù„: ÛµÛ° ØªØ§ Û¶Û° Ú©Ø§Ø±Ø§Ú©ØªØ±</p>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-stone-800">Ø§Ù„Ú¯ÙˆÛŒ Ø¹Ù†ÙˆØ§Ù† Ø³Ø§ÛŒØ± ØµÙØ­Ø§Øª</label>
            <input
              type="text"
              value={titleTemplate}
              onChange={(e) => setTitleTemplate(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-xs text-stone-900 outline-none focus:border-[#e4097f] focus:bg-white"
            />
            <p className="mt-1 text-[11px] text-stone-400">Ù†Ù…ÙˆÙ†Ù‡: %s | Ø­Ø¬Ø§Ø¨â€ŒØ³Ø±Ø§ÛŒ Ú†Ø§Ø±Ù‚Ø¯</p>
          </div>

          <div className="md:col-span-2">
            <label className="mb-1.5 block text-xs font-bold text-stone-800">ØªÙˆØ¶ÛŒØ­Ø§Øª Ù…ØªØ§ÛŒ ØµÙØ­Ù‡ Ø§ØµÙ„ÛŒ (Meta Description)</label>
            <textarea
              rows={2}
              value={metaDescription}
              onChange={(e) => setMetaDescription(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-xs leading-6 text-stone-900 outline-none focus:border-[#e4097f] focus:bg-white"
            />
            <p className="mt-1 text-[11px] text-stone-400">Ø¨Ù‡ØªØ±ÛŒÙ† Ø·ÙˆÙ„: Û±Û²Û° ØªØ§ Û±ÛµÛµ Ú©Ø§Ø±Ø§Ú©ØªØ± Ø´Ø§Ù…Ù„ Ú©Ù„Ù…Ø§Øª Ú©Ù„ÛŒØ¯ÛŒ Ø§ØµÙ„ÛŒ</p>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-stone-800">Ú©Ø¯ ØªØ§ÛŒÛŒØ¯ Ø³Ø±Ú† Ú©Ù†Ø³ÙˆÙ„ Ú¯ÙˆÚ¯Ù„ (Google Verification)</label>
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
            <label className="mb-1.5 block text-xs font-bold text-stone-800">Ø´Ù†Ø§Ø³Ù‡ Google Analytics / Tag Manager</label>
            <input
              type="text"
              dir="ltr"
              value={gaId}
              onChange={(e) => setGaId(e.target.value)}
              placeholder="G-XXXXXXXXXX ÛŒØ§ GTM-XXXX"
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 font-mono text-xs text-stone-900 outline-none focus:border-[#e4097f] focus:bg-white"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-stone-800">ØªØµÙˆÛŒØ± Ù¾ÛŒØ´â€ŒÙØ±Ø¶ Ø§Ø´ØªØ±Ø§Ú©â€ŒÚ¯Ø°Ø§Ø±ÛŒ (OpenGraph Image)</label>
            <input
              type="text"
              dir="ltr"
              value={ogImage}
              onChange={(e) => setOgImage(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 font-mono text-xs text-stone-900 outline-none focus:border-[#e4097f] focus:bg-white"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-stone-800">Ù‚ÙˆØ§Ù†ÛŒÙ† ÙØ§ÛŒÙ„ robots.txt</label>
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
          Ù…Ø¯ÛŒØ±ÛŒØª Ø±ÛŒØ¯Ø§ÛŒØ±Ú©Øªâ€ŒÙ‡Ø§ÛŒ Û³Û°Û± (Ø­ÙØ¸ Ø±ØªØ¨Ù‡â€ŒÙ‡Ø§ÛŒ Ú¯ÙˆÚ¯Ù„ Ù¾Ø³ Ø§Ø² Ù…Ù‡Ø§Ø¬Ø±Øª)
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
            <Plus className="h-4 w-4" /> Ø§ÙØ²ÙˆØ¯Ù† Ø±ÛŒØ¯Ø§ÛŒØ±Ú©Øª Û³Û°Û±
          </button>
        </form>
        <div className="space-y-2">
          {redirects.length === 0 ? (
            <p className="text-xs text-stone-400">Ù‡Ù†ÙˆØ² Ø±ÛŒØ¯Ø§ÛŒØ±Ú©ØªÛŒ Ø«Ø¨Øª Ù†Ø´Ø¯Ù‡ Ø§Ø³Øª.</p>
          ) : (
            redirects.map((r) => (
              <div key={r.id} className="flex items-center justify-between rounded-xl border border-stone-100 bg-stone-50/70 px-4 py-2.5 text-xs">
                <div className="font-mono text-[11px]" dir="ltr">
                  <span className="text-stone-500">{r.fromPath}</span> â†’ <b className="text-emerald-700">{r.toPath}</b>
                </div>
                <button
                  type="button"
                  onClick={() => deleteRedirect(r.id)}
                  aria-label="Ø­Ø°Ù Ø±ÛŒØ¯Ø§ÛŒØ±Ú©Øª"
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
      badgeText: 'Ø¨ÛŒØ´ Ø§Ø² Û³Û° Ù…Ø¯Ù„ Ø¬Ø¯ÛŒØ¯',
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
      toast.error('Ù†Ø§Ù… Ùˆ Ù†Ø§Ù…Ú© Ø§Ù†Ú¯Ù„ÛŒØ³ÛŒ Ø¯Ø³ØªÙ‡â€ŒØ¨Ù†Ø¯ÛŒ Ø§Ù„Ø²Ø§Ù…ÛŒ Ø§Ø³Øª.');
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
      toast.success(editing ? 'Ø¯Ø³ØªÙ‡â€ŒØ¨Ù†Ø¯ÛŒ Ùˆ Ø³Ø¦Ùˆ Ø¨Ø±ÙˆØ²Ø±Ø³Ø§Ù†ÛŒ Ø´Ø¯.' : 'Ø¯Ø³ØªÙ‡â€ŒØ¨Ù†Ø¯ÛŒ Ø¬Ø¯ÛŒØ¯ Ø³Ø§Ø®ØªÙ‡ Ø´Ø¯.');
      setEditing(null);
      setCreating(false);
      onRefresh();
    } else {
      toast.error('Ø®Ø·Ø§ Ø¯Ø± Ø°Ø®ÛŒØ±Ù‡ Ø¯Ø³ØªÙ‡â€ŒØ¨Ù†Ø¯ÛŒ (Ù†Ø§Ù…Ú© Ù†Ø¨Ø§ÛŒØ¯ ØªÚ©Ø±Ø§Ø±ÛŒ Ø¨Ø§Ø´Ø¯).');
    }
  };

  const handleDelete = async (id: string) => {
    const res = await fetch(`${apiBase}/admin/categories/${id}`, {
      method: 'DELETE',
      headers: { Authorization: 'Bearer ' + token },
    });
    if (res.ok) {
      toast.success('Ø¯Ø³ØªÙ‡â€ŒØ¨Ù†Ø¯ÛŒ Ø­Ø°Ù Ø´Ø¯.');
      onRefresh();
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200/90 bg-white p-4 shadow-2xs">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-black text-stone-900">
            <FolderTree className="h-4 w-4 text-[#e4097f]" />
            Ù…Ø¯ÛŒØ±ÛŒØª Ø¯Ø³ØªÙ‡â€ŒØ¨Ù†Ø¯ÛŒâ€ŒÙ‡Ø§ÛŒ ÙØ±ÙˆØ´Ú¯Ø§Ù‡ Ùˆ Ø³Ø¦Ùˆ Ù‡Ø± Ø¯Ø³ØªÙ‡
          </h2>
          <p className="text-[11px] text-stone-500">{categories.length} Ø¯Ø³ØªÙ‡â€ŒØ¨Ù†Ø¯ÛŒ Ø«Ø¨Øªâ€ŒØ´Ø¯Ù‡ Ø¯Ø± PostgreSQL</p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#e4097f] px-4 py-2 text-xs font-bold text-white hover:bg-[#c5076d]"
        >
          <Plus className="h-4 w-4" /> Ø§ÙØ²ÙˆØ¯Ù† Ø¯Ø³ØªÙ‡â€ŒØ¨Ù†Ø¯ÛŒ Ø¬Ø¯ÛŒØ¯
        </button>
      </div>

      <div className="overflow-hidden rounded-3xl border border-stone-200/90 bg-white shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="border-b border-stone-100 bg-stone-50 text-stone-500">
              <tr>
                <th className="px-5 py-3.5">Ø¯Ø³ØªÙ‡â€ŒØ¨Ù†Ø¯ÛŒ</th>
                <th className="px-5 py-3.5">Ù†Ø§Ù…Ú© (URL)</th>
                <th className="px-5 py-3.5">ÙˆØ¶Ø¹ÛŒØª Ø³Ø¦Ùˆ</th>
                <th className="px-5 py-3.5">Ù…Ø­ØµÙˆÙ„Ø§Øª</th>
                <th className="px-5 py-3.5 text-left">Ø¹Ù…Ù„ÛŒØ§Øª</th>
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
                      {cat.seoTitle ? 'Ø³Ø¦Ùˆ ØªÙ†Ø¸ÛŒÙ…â€ŒØ´Ø¯Ù‡ âœ“' : 'Ù†ÛŒØ§Ø² Ø¨Ù‡ Ù…ØªØ§ØªÚ¯'}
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
                        <Edit3 className="h-3.5 w-3.5" /> ÙˆÛŒØ±Ø§ÛŒØ´ Ùˆ Ø³Ø¦Ùˆ
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(cat.id)}
                        aria-label="Ø­Ø°Ù Ø¯Ø³ØªÙ‡â€ŒØ¨Ù†Ø¯ÛŒ"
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
                {editing ? `ÙˆÛŒØ±Ø§ÛŒØ´ Ø¯Ø³ØªÙ‡â€ŒØ¨Ù†Ø¯ÛŒ: ${editing.name}` : 'Ø§ÛŒØ¬Ø§Ø¯ Ø¯Ø³ØªÙ‡â€ŒØ¨Ù†Ø¯ÛŒ Ø¬Ø¯ÛŒØ¯'}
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
                <label className="mb-1 block text-xs font-bold text-stone-700">Ù†Ø§Ù… Ø¯Ø³ØªÙ‡â€ŒØ¨Ù†Ø¯ÛŒ</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full rounded-xl border border-stone-200 px-3 py-2 text-xs outline-none focus:border-[#e4097f]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-stone-700">Ù†Ø§Ù…Ú© Ø§Ù†Ú¯Ù„ÛŒØ³ÛŒ (Slug)</label>
                <input
                  type="text"
                  dir="ltr"
                  value={form.slug}
                  onChange={(e) => setForm({ ...form, slug: e.target.value })}
                  className="w-full rounded-xl border border-stone-200 px-3 py-2 font-mono text-xs outline-none focus:border-[#e4097f]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-stone-700">Ø¯Ø³ØªÙ‡ ÙˆØ§Ù„Ø¯ (Ø§Ø®ØªÛŒØ§Ø±ÛŒ Ø¨Ø±Ø§ÛŒ Ø²ÛŒØ±Ø¯Ø³ØªÙ‡)</label>
                <select
                  value={form.parentId}
                  onChange={(e) => setForm({ ...form, parentId: e.target.value })}
                  className="w-full rounded-xl border border-stone-200 px-3 py-2 text-xs font-bold outline-none focus:border-[#e4097f]"
                >
                  <option value="">Ø¯Ø³ØªÙ‡ Ø§ØµÙ„ÛŒ (Ø¨Ø¯ÙˆÙ† ÙˆØ§Ù„Ø¯)</option>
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
                <label className="mb-1 block text-xs font-bold text-stone-700">Ø¨Ø±Ú†Ø³Ø¨ Ø²ÛŒØ±Ø¹Ù†ÙˆØ§Ù† (Badge)</label>
                <input
                  type="text"
                  value={form.badgeText}
                  onChange={(e) => setForm({ ...form, badgeText: e.target.value })}
                  className="w-full rounded-xl border border-stone-200 px-3 py-2 text-xs outline-none focus:border-[#e4097f]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-stone-700">Ø¢Ø¯Ø±Ø³ ØªØµÙˆÛŒØ±</label>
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
              title={form.seoTitle || `Ø®Ø±ÛŒØ¯ ${form.name} | Ø­Ø¬Ø§Ø¨â€ŒØ³Ø±Ø§ÛŒ Ú†Ø§Ø±Ù‚Ø¯`}
              description={form.seoDescription}
              slugPath={`/${form.slug || 'category'}`}
            />

            <div>
              <label className="mb-1 block text-xs font-bold text-stone-700">Ø¹Ù†ÙˆØ§Ù† Ø³Ø¦Ùˆ Ø¯Ø³ØªÙ‡â€ŒØ¨Ù†Ø¯ÛŒ (Meta Title)</label>
              <input
                type="text"
                value={form.seoTitle}
                onChange={(e) => setForm({ ...form, seoTitle: e.target.value })}
                className="w-full rounded-xl border border-stone-200 px-3 py-2 text-xs outline-none focus:border-[#e4097f]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-stone-700">ØªÙˆØ¶ÛŒØ­Ø§Øª Ù…ØªØ§ Ø¯Ø³ØªÙ‡â€ŒØ¨Ù†Ø¯ÛŒ (Meta Description)</label>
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
              Ø°Ø®ÛŒØ±Ù‡ Ø¯Ø³ØªÙ‡â€ŒØ¨Ù†Ø¯ÛŒ Ùˆ Ø³Ø¦Ùˆ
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
    categoryName: 'Ø±Ø§Ù‡Ù†Ù…Ø§ÛŒ Ø®Ø±ÛŒØ¯',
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
      categoryName: 'Ø±Ø§Ù‡Ù†Ù…Ø§ÛŒ Ø®Ø±ÛŒØ¯',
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
      categoryName: p.categoryName || 'Ø±Ø§Ù‡Ù†Ù…Ø§ÛŒ Ø®Ø±ÛŒØ¯',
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
      toast.error('Ø¹Ù†ÙˆØ§Ù†ØŒ Ù†Ø§Ù…Ú© Ùˆ Ù…ØªÙ† Ù…Ù‚Ø§Ù„Ù‡ Ø§Ù„Ø²Ø§Ù…ÛŒ Ø§Ø³Øª.');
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
      toast.success(editing ? 'Ù…Ù‚Ø§Ù„Ù‡ Ø¨Ø±ÙˆØ²Ø±Ø³Ø§Ù†ÛŒ Ø´Ø¯.' : 'Ù…Ù‚Ø§Ù„Ù‡ Ø¬Ø¯ÛŒØ¯ Ø¯Ø± Ù…Ø¬Ù„Ù‡ Ø«Ø¨Øª Ø´Ø¯.');
      setOpenModal(false);
      onRefresh();
    } else {
      toast.error('Ø®Ø·Ø§ Ø¯Ø± Ø°Ø®ÛŒØ±Ù‡ Ù…Ù‚Ø§Ù„Ù‡ (Ù†Ø§Ù…Ú© ØªÚ©Ø±Ø§Ø±ÛŒ Ø§Ø³Øª).');
    }
  };

  const handleDelete = async (id: string) => {
    await fetch(`${apiBase}/admin/posts/${id}`, {
      method: 'DELETE',
      headers: { Authorization: 'Bearer ' + token },
    });
    toast.success('Ù…Ù‚Ø§Ù„Ù‡ Ø­Ø°Ù Ø´Ø¯.');
    onRefresh();
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200/90 bg-white p-4 shadow-2xs">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-black text-stone-900">
            <BookOpen className="h-4 w-4 text-[#e4097f]" />
            Ù…Ø¯ÛŒØ±ÛŒØª Ù…Ù‚Ø§Ù„Ø§Øª Ù…Ø¬Ù„Ù‡ Ú†Ø§Ø±Ù‚Ø¯ Ùˆ Ø³Ø¦Ùˆ Ø¨Ù„Ø§Ú¯
          </h2>
          <p className="text-[11px] text-stone-500">Ø§Ù†ØªØ´Ø§Ø±ØŒ ÙˆÛŒØ±Ø§ÛŒØ´ Ùˆ Ø¨Ù‡ÛŒÙ†Ù‡â€ŒØ³Ø§Ø²ÛŒ Ø³Ø¦Ùˆ Ù…Ù‚Ø§Ù„Ø§Øª Ù…Ø¬Ù„Ù‡</p>
        </div>
        <button
          type="button"
          onClick={startNew}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#e4097f] px-4 py-2 text-xs font-bold text-white hover:bg-[#c5076d]"
        >
          <Plus className="h-4 w-4" /> Ù†ÙˆØ´ØªÙ† Ù…Ù‚Ø§Ù„Ù‡ Ø¬Ø¯ÛŒØ¯
        </button>
      </div>

      {posts.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-stone-300 bg-white p-12 text-center">
          <BookOpen className="mx-auto mb-2 h-10 w-10 text-stone-300" />
          <p className="text-xs font-bold text-stone-500">
            Ù‡Ù†ÙˆØ² Ù…Ù‚Ø§Ù„Ù‡â€ŒØ§ÛŒ Ø¯Ø± Ø¯ÛŒØªØ§Ø¨ÛŒØ³ Ø«Ø¨Øª Ù†Ø´Ø¯Ù‡ (Û¶ Ù…Ù‚Ø§Ù„Ù‡ Ù¾ÛŒØ´â€ŒÙØ±Ø¶ Ø±ÙˆÛŒ /mag ÙØ¹Ø§Ù„ Ù‡Ø³ØªÙ†Ø¯). Ù…ÛŒâ€ŒØªÙˆØ§Ù†ÛŒØ¯ Ù…Ù‚Ø§Ù„Ù‡ Ø¬Ø¯ÛŒØ¯ Ù…Ù†ØªØ´Ø± Ú©Ù†ÛŒØ¯.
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
                    {p.categoryName || 'Ù…Ø¬Ù„Ù‡'}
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
                {editing ? 'ÙˆÛŒØ±Ø§ÛŒØ´ Ù…Ù‚Ø§Ù„Ù‡ Ù…Ø¬Ù„Ù‡' : 'Ø§Ù†ØªØ´Ø§Ø± Ù…Ù‚Ø§Ù„Ù‡ Ø¬Ø¯ÛŒØ¯ Ø³Ø¦Ùˆâ€ŒØ´Ø¯Ù‡'}
              </h3>
              <button type="button" onClick={() => setOpenModal(false)} className="cursor-pointer rounded-lg p-1 hover:bg-stone-100">
                <X className="h-5 w-5 text-stone-500" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-bold text-stone-700">Ø¹Ù†ÙˆØ§Ù† Ù…Ù‚Ø§Ù„Ù‡ (H1)</label>
                <input
                  type="text"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="w-full rounded-xl border border-stone-200 px-3.5 py-2 text-xs outline-none focus:border-[#e4097f]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-stone-700">Ù†Ø§Ù…Ú© Ø§Ù†Ú¯Ù„ÛŒØ³ÛŒ (Slug)</label>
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
                <label className="mb-1 block text-xs font-bold text-stone-700">Ø¯Ø³ØªÙ‡â€ŒØ¨Ù†Ø¯ÛŒ Ù…Ù‚Ø§Ù„Ù‡</label>
                <select
                  value={form.categoryName}
                  onChange={(e) => setForm({ ...form, categoryName: e.target.value })}
                  className="w-full rounded-xl border border-stone-200 px-3.5 py-2 text-xs font-bold"
                >
                  <option value="Ø±Ø§Ù‡Ù†Ù…Ø§ÛŒ Ø®Ø±ÛŒØ¯">Ø±Ø§Ù‡Ù†Ù…Ø§ÛŒ Ø®Ø±ÛŒØ¯</option>
                  <option value="Ø´Ù†Ø§Ø®Øª Ù¾Ø§Ø±Ú†Ù‡">Ø´Ù†Ø§Ø®Øª Ù¾Ø§Ø±Ú†Ù‡</option>
                  <option value="Ø§Ø³ØªØ§ÛŒÙ„ Ø­Ø¬Ø§Ø¨">Ø§Ø³ØªØ§ÛŒÙ„ Ø­Ø¬Ø§Ø¨</option>
                  <option value="Ù†Ú¯Ù‡Ø¯Ø§Ø±ÛŒ Ùˆ Ù…Ø±Ø§Ù‚Ø¨Øª">Ù†Ú¯Ù‡Ø¯Ø§Ø±ÛŒ Ùˆ Ù…Ø±Ø§Ù‚Ø¨Øª</option>
                  <option value="Ø¹Ù‚Ø¯ Ùˆ Ø¹Ø±ÙˆØ³ÛŒ">Ø¹Ù‚Ø¯ Ùˆ Ø¹Ø±ÙˆØ³ÛŒ</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-bold text-stone-700">Ù…Ø³ÛŒØ± ØªØµÙˆÛŒØ± Ú©Ø§ÙˆØ±</label>
                <input
                  type="text"
                  dir="ltr"
                  value={form.coverImageUrl}
                  onChange={(e) => setForm({ ...form, coverImageUrl: e.target.value })}
                  className="w-full rounded-xl border border-stone-200 px-3.5 py-2 font-mono text-xs outline-none focus:border-[#e4097f]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-bold text-stone-700">Ø®Ù„Ø§ØµÙ‡ Ù…Ù‚Ø§Ù„Ù‡</label>
                <textarea
                  rows={2}
                  value={form.excerpt}
                  onChange={(e) => setForm({ ...form, excerpt: e.target.value })}
                  className="w-full rounded-xl border border-stone-200 px-3.5 py-2 text-xs outline-none focus:border-[#e4097f]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-bold text-stone-700">Ù…ØªÙ† Ú©Ø§Ù…Ù„ Ù…Ù‚Ø§Ù„Ù‡ (Ù¾Ø´ØªÛŒØ¨Ø§Ù†ÛŒ Ø§Ø² HTML / Ù‡Ø¯ÛŒÙ†Ú¯â€ŒÙ‡Ø§)</label>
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
                <label className="mb-1 block text-xs font-bold text-stone-700">Ø¹Ù†ÙˆØ§Ù† Ø³Ø¦Ùˆ Ù…Ù‚Ø§Ù„Ù‡ (Meta Title)</label>
                <input
                  type="text"
                  value={form.seoTitle}
                  onChange={(e) => setForm({ ...form, seoTitle: e.target.value })}
                  className="w-full rounded-xl border border-stone-200 px-3 py-2 text-xs outline-none focus:border-[#e4097f]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-stone-700">ØªÙˆØ¶ÛŒØ­Ø§Øª Ù…ØªØ§ (Meta Description)</label>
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
              Ø°Ø®ÛŒØ±Ù‡ Ùˆ Ø§Ù†ØªØ´Ø§Ø± Ù…Ù‚Ø§Ù„Ù‡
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
}: {
  settings: Record<string, Record<string, unknown>>;
  videos: AdminVideoRow[];
  apiBase: string;
  token: string;
  onRefresh: () => void;
}) {
  const gen = (settings.general || {}) as Record<string, string | number>;
  const [brandName, setBrandName] = useState(String(gen.brandName || 'Ø­Ø¬Ø§Ø¨â€ŒØ³Ø±Ø§ÛŒ Ú†Ø§Ø±Ù‚Ø¯'));
  const [promoText, setPromoText] = useState(
    String(gen.promoText || 'Ø§Ø±Ø³Ø§Ù„ Ø±Ø§ÛŒÚ¯Ø§Ù† Ø¨Ø±Ø§ÛŒ Ø³ÙØ§Ø±Ø´â€ŒÙ‡Ø§ÛŒ Ø¨Ø§Ù„Ø§ÛŒ Û² Ù…ÛŒÙ„ÛŒÙˆÙ† ØªÙˆÙ…Ø§Ù† Ø¨Ù‡ Ø³Ø±Ø§Ø³Ø± Ø§ÛŒØ±Ø§Ù†'),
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
      toast.success('ØªÙ†Ø¸ÛŒÙ…Ø§Øª Ø¹Ù…ÙˆÙ…ÛŒØŒ ØªÙ…Ø§Ø³ Ùˆ Ø§Ø±Ø³Ø§Ù„ ÙØ±ÙˆØ´Ú¯Ø§Ù‡ Ø°Ø®ÛŒØ±Ù‡ Ø´Ø¯.');
      onRefresh();
    } catch {
      toast.error('Ø®Ø·Ø§ Ø¯Ø± Ø°Ø®ÛŒØ±Ù‡ ØªÙ†Ø¸ÛŒÙ…Ø§Øª.');
    } finally {
      setSaving(false);
    }
  };

  const addVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!vidTitle.trim()) {
      toast.error('Ø¹Ù†ÙˆØ§Ù† ÙˆÛŒØ¯ÛŒÙˆ Ø±Ø§ ÙˆØ§Ø±Ø¯ Ú©Ù†ÛŒØ¯.');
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
      toast.success('ÙˆÛŒØ¯ÛŒÙˆ ØªØ¬Ø±Ø¨Ù‡ Ø®Ø±ÛŒØ¯Ø§Ø± Ø¬Ø¯ÛŒØ¯ Ø§Ø¶Ø§ÙÙ‡ Ø´Ø¯.');
      setVidTitle('');
      setVidCustomer('');
      setVidCity('');
      setVidQuote('');
      setVidDuration('00:30');
      setVidProductTitle('');
      setVidProductSlug('');
      setVidRating(5);
      onRefresh();
    }
  };

  const updateVideo = async (video: AdminVideoRow, patch: Partial<AdminVideoRow>) => {
    const res = await fetch(`${apiBase}/admin/videos/${video.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
      body: JSON.stringify({ ...video, ...patch }),
    });
    if (!res.ok) {
      toast.error('Ø®Ø·Ø§ Ø¯Ø± Ø¨Ù‡â€ŒØ±ÙˆØ²Ø±Ø³Ø§Ù†ÛŒ ÙˆÛŒØ¯ÛŒÙˆ');
      return;
    }
    toast.success('ÙˆÛŒØ¯ÛŒÙˆ Ø¨Ù‡â€ŒØ±ÙˆØ²Ø±Ø³Ø§Ù†ÛŒ Ø´Ø¯');
    onRefresh();
  };

  const copyVideoUrl = async (videoUrl: string) => {
    try {
      await navigator.clipboard.writeText(videoUrl);
      toast.success('Ù„ÛŒÙ†Ú© ÙˆÛŒØ¯ÛŒÙˆ Ú©Ù¾ÛŒ Ø´Ø¯');
    } catch {
      toast.error('Ú©Ù¾ÛŒ Ù„ÛŒÙ†Ú© Ø¨Ø§ Ù…Ø±ÙˆØ±Ú¯Ø± Ø§Ù…Ú©Ø§Ù†â€ŒÙ¾Ø°ÛŒØ± Ù†Ø¨ÙˆØ¯');
    }
  };

  const duplicateVideo = async (id: string) => {
    const res = await fetch(`${apiBase}/admin/videos/${id}/copy`, {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + token },
    });
    if (!res.ok) {
      toast.error('Ú©Ù¾ÛŒ ÙˆÛŒØ¯ÛŒÙˆ Ø§Ù†Ø¬Ø§Ù… Ù†Ø´Ø¯');
      return;
    }
    toast.success('Ú©Ù¾ÛŒ ÙˆÛŒØ¯ÛŒÙˆ Ø¨Ù‡ Ø­Ø§Ù„Øª ØºÛŒØ±ÙØ¹Ø§Ù„ Ø§Ø¶Ø§ÙÙ‡ Ø´Ø¯');
    onRefresh();
  };

  const deleteVideo = async (id: string) => {
    await fetch(`${apiBase}/admin/videos/${id}`, {
      method: 'DELETE',
      headers: { Authorization: 'Bearer ' + token },
    });
    toast.success('ÙˆÛŒØ¯ÛŒÙˆ Ø­Ø°Ù Ø´Ø¯.');
    onRefresh();
  };

  return (
    <div className="space-y-6">
      <form
        noValidate
        onSubmit={handleSaveGeneral}
        className="space-y-5 rounded-3xl border border-stone-200/90 bg-white p-6 shadow-2xs"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-4">
          <h2 className="flex items-center gap-2 text-base font-black text-stone-900">
            <Sliders className="h-5 w-5 text-[#e4097f]" />
            ØªÙ†Ø¸ÛŒÙ…Ø§Øª Ú©Ø§Ù…Ù„ ÙˆØ¨â€ŒØ³Ø§ÛŒØª (Ù‡Ø¯Ø±ØŒ ØªÙ…Ø§Ø³ØŒ Ø´Ø¨Ú©Ù‡â€ŒÙ‡Ø§ÛŒ Ø§Ø¬ØªÙ…Ø§Ø¹ÛŒ Ùˆ Ø§Ø±Ø³Ø§Ù„)
          </h2>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#1C1917] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#e4097f]"
          >
            <Save className="h-4 w-4" />
            {saving ? 'Ø¯Ø± Ø­Ø§Ù„ Ø°Ø®ÛŒØ±Ù‡...' : 'Ø°Ø®ÛŒØ±Ù‡ ØªÙ†Ø¸ÛŒÙ…Ø§Øª Ø³Ø§ÛŒØª'}
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-bold text-stone-700">Ù†Ø§Ù… Ø¨Ø±Ù†Ø¯ / ÙØ±ÙˆØ´Ú¯Ø§Ù‡</label>
            <input
              type="text"
              value={brandName}
              onChange={(e) => setBrandName(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-xs outline-none focus:border-[#e4097f] focus:bg-white"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-bold text-stone-700">Ù…ØªÙ† Ù†ÙˆØ§Ø± Ø§Ø¹Ù„Ø§Ù†Ø§Øª Ø¨Ø§Ù„Ø§ÛŒ Ù‡Ø¯Ø± (Promo Bar)</label>
            <input
              type="text"
              value={promoText}
              onChange={(e) => setPromoText(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-xs outline-none focus:border-[#e4097f] focus:bg-white"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-bold text-stone-700">Ø´Ù…Ø§Ø±Ù‡ ØªÙ…Ø§Ø³ Ø§ØµÙ„ÛŒ Ù¾Ø´ØªÛŒØ¨Ø§Ù†ÛŒ</label>
            <input
              type="text"
              dir="ltr"
              value={phonePrimary}
              onChange={(e) => setPhonePrimary(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 font-mono text-xs outline-none focus:border-[#e4097f] focus:bg-white"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-bold text-stone-700">Ø´Ù…Ø§Ø±Ù‡ ØªÙ…Ø§Ø³ Ø¯ÙˆÙ…</label>
            <input
              type="text"
              dir="ltr"
              value={phoneSecondary}
              onChange={(e) => setPhoneSecondary(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 font-mono text-xs outline-none focus:border-[#e4097f] focus:bg-white"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-bold text-stone-700">Ù‡Ø²ÛŒÙ†Ù‡ Ù¾Ø³Øª Ù¾ÛŒØ´ØªØ§Ø² (ØªÙˆÙ…Ø§Ù†)</label>
            <input
              type="number"
              value={pishtazCost}
              onChange={(e) => setPishtazCost(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-xs outline-none focus:border-[#e4097f] focus:bg-white"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-bold text-stone-700">Ø³Ù‚Ù Ø§Ø±Ø³Ø§Ù„ Ø±Ø§ÛŒÚ¯Ø§Ù† (ØªÙˆÙ…Ø§Ù†)</label>
            <input
              type="number"
              value={freeShippingMin}
              onChange={(e) => setFreeShippingMin(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-xs outline-none focus:border-[#e4097f] focus:bg-white"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-bold text-stone-700">Ù„ÛŒÙ†Ú© Ø§ÛŒÙ†Ø³ØªØ§Ú¯Ø±Ø§Ù…</label>
            <input
              type="text"
              dir="ltr"
              value={instagram}
              onChange={(e) => setInstagram(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 font-mono text-xs outline-none focus:border-[#e4097f] focus:bg-white"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-bold text-stone-700">Ù„ÛŒÙ†Ú© ØªÙ„Ú¯Ø±Ø§Ù…</label>
            <input
              type="text"
              dir="ltr"
              value={telegram}
              onChange={(e) => setTelegram(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 font-mono text-xs outline-none focus:border-[#e4097f] focus:bg-white"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-bold text-stone-700">Ù„ÛŒÙ†Ú© Ú©Ø§Ù†Ø§Ù„ Ø§ÛŒØªØ§</label>
            <input
              type="text"
              dir="ltr"
              value={eitaa}
              onChange={(e) => setEitaa(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 font-mono text-xs outline-none focus:border-[#e4097f] focus:bg-white"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-bold text-stone-700">Ù„ÛŒÙ†Ú© Ø±ÙˆØ¨ÛŒÚ©Ø§</label>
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

      {/* Video Testimonials CMS */}
      <div className="rounded-3xl border border-stone-200/90 bg-white p-6 shadow-2xs">
        <h3 className="mb-4 flex items-center gap-2 text-sm font-black text-stone-900">
          <Video className="h-4 w-4 text-[#e4097f]" />
          Ù…Ø¯ÛŒØ±ÛŒØª ÙˆÛŒØ¯ÛŒÙˆÙ‡Ø§ÛŒ ØªØ¬Ø±Ø¨Ù‡ Ø®Ø±ÛŒØ¯Ø§Ø±Ø§Ù† (ØµÙØ­Ù‡ Ø§ÙˆÙ„)
        </h3>
        <form noValidate onSubmit={addVideo} className="mb-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          <input
            type="text"
            value={vidTitle}
            onChange={(e) => setVidTitle(e.target.value)}
            placeholder="Ø¹Ù†ÙˆØ§Ù† (Ù…Ø«Ù„Ø§Ù‹ Ø±Ø¶Ø§ÛŒØª Ø®Ø§Ù†Ù… Ø§Ø­Ù…Ø¯ÛŒ)"
            className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs outline-none focus:border-[#e4097f] focus:bg-white"
          />
          <input
            type="text"
            value={vidCustomer}
            onChange={(e) => setVidCustomer(e.target.value)}
            placeholder="Ù†Ø§Ù… Ø®Ø±ÛŒØ¯Ø§Ø±"
            className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs outline-none focus:border-[#e4097f] focus:bg-white"
          />
          <input
            type="text"
            value={vidCity}
            onChange={(e) => setVidCity(e.target.value)}
            placeholder="Ø´Ù‡Ø±"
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
            placeholder="Ø¹Ù†ÙˆØ§Ù† Ù…Ø­ØµÙˆÙ„ Ù…Ø±ØªØ¨Ø·"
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
            placeholder="Ù†Ø¸Ø± ÛŒØ§ Ù†Ù‚Ù„â€ŒÙ‚ÙˆÙ„ Ø®Ø±ÛŒØ¯Ø§Ø±"
            className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs outline-none focus:border-[#e4097f] focus:bg-white sm:col-span-2 lg:col-span-3"
          />
          <select
            value={vidRating}
            onChange={(e) => setVidRating(Number(e.target.value))}
            className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs outline-none focus:border-[#e4097f] focus:bg-white"
          >
            {[5, 4, 3, 2, 1].map((rating) => (
              <option key={rating} value={rating}>{rating} Ø³ØªØ§Ø±Ù‡</option>
            ))}
          </select>
          <button
            type="submit"
            className="inline-flex cursor-pointer items-center justify-center gap-1 rounded-xl bg-[#e4097f] px-4 py-2 text-xs font-bold text-white hover:bg-[#c5076d]"
          >
            <Plus className="h-4 w-4" /> Ø§ÙØ²ÙˆØ¯Ù† ÙˆÛŒØ¯ÛŒÙˆ
          </button>
        </form>
        <div className="space-y-2">
          {videos.length === 0 ? (
            <p className="text-xs text-stone-400">ÙˆÛŒØ¯ÛŒÙˆÛŒ Ø³ÙØ§Ø±Ø´ÛŒ Ø«Ø¨Øª Ù†Ø´Ø¯Ù‡ (Û¶ ÙˆÛŒØ¯ÛŒÙˆÛŒ Ù¾ÛŒØ´â€ŒÙØ±Ø¶ ÙØ¹Ø§Ù„ Ù‡Ø³ØªÙ†Ø¯).</p>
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
                        {v.customerName}{v.city ? ` â€¢ ${v.city}` : ''}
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
                    ÙØ¹Ø§Ù„
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={v.sortOrder ?? 0}
                    onChange={(e) => updateVideo(v, { sortOrder: Number(e.target.value) })}
                    title="ØªØ±ØªÛŒØ¨ Ù†Ù…Ø§ÛŒØ´"
                    className="h-8 w-16 rounded-lg border border-stone-200 px-2 text-center text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => copyVideoUrl(v.videoUrl)}
                    title="Ú©Ù¾ÛŒ Ù„ÛŒÙ†Ú© ÙˆÛŒØ¯ÛŒÙˆ"
                    className="cursor-pointer rounded-lg p-2 text-stone-500 hover:bg-stone-100 hover:text-brand"
                  >
                    <Link2 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => duplicateVideo(v.id)}
                    title="Ø³Ø§Ø®Øª Ú©Ù¾ÛŒ ÙˆÛŒØ¯ÛŒÙˆ"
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
    </div>
  );
}
