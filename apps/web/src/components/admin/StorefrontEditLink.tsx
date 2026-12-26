'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Pencil, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/context/AuthContext';
import { EDIT_QUERY, PREVIEW_CONTENT_TABS, type EditKind } from '@/lib/admin-edit';

import { clientApiUrl as API_BASE } from '@/lib/client-api-url';
const STOREFRONT_EDIT_SLOT = 'storefront-edit-slot';

const EDIT_LABEL = {
  product: 'ویرایش محصول',
  category: 'ویرایش دسته‌بندی',
  article: 'ویرایش مقاله',
  page: 'ویرایش صفحه',
};

const SECTION_LINKS: Record<string, { tab: string; label: string }[]> = {
  '/': [
    { tab: 'banners', label: 'بنرهای صفحهٔ اصلی' },
    { tab: 'videos', label: 'ویدیوهای مشتریان' },
  ],
  '/v2': [
    { tab: 'banners', label: 'بنرهای صفحهٔ اصلی' },
    { tab: 'videos', label: 'ویدیوهای مشتریان' },
  ],
  '/mag': [{ tab: 'magazine-cms', label: 'مدیریت مقاله‌ها' }],
  '/shop': [
    { tab: 'products', label: 'مدیریت محصولات' },
    { tab: 'categories-seo', label: 'مدیریت دسته‌بندی‌ها' },
  ],
};

export function StorefrontEditLink({ kind, slug }: { kind: EditKind; slug: string }) {
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  useEffect(() => setSlot(document.getElementById(STOREFRONT_EDIT_SLOT)), []);
  if (!slot) return null;

  const query = new URLSearchParams({ [EDIT_QUERY[kind]]: slug });
  return createPortal(
    <Link
      href={`/admin?${query}`}
      className="inline-flex min-h-8 items-center gap-1.5 rounded-md bg-white/10 px-2.5 font-bold hover:bg-white/20"
    >
      <Pencil aria-hidden="true" className="h-3.5 w-3.5" />
      {EDIT_LABEL[kind]}
    </Link>,
    slot,
  );
}

export function StorefrontAdminToolbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, token } = useAuth();
  const [verifiedToken, setVerifiedToken] = useState<string | null>(null);
  const [clearingCache, setClearingCache] = useState(false);
  const adminToken = user?.role === 'ADMIN' || user?.previewPageEditor ? token : null;

  useEffect(() => {
    if (!adminToken) return;
    const controller = new AbortController();

    async function verifyAdmin() {
      try {
        const response = await fetch(`${API_BASE}/auth/me`, {
          headers: { Authorization: `Bearer ${adminToken}` },
          cache: 'no-store',
          signal: controller.signal,
        });
        const account = response.ok ? await response.json() : null;
        if ((account?.role === 'ADMIN' || account?.previewPageEditor) && !controller.signal.aborted) {
          setVerifiedToken(adminToken);
        }
      } catch {
        // The toolbar requires a verified admin session.
      }
    }

    void verifyAdmin();
    return () => controller.abort();
  }, [adminToken]);

  const showToolbar = Boolean(adminToken && adminToken === verifiedToken);
  const sectionLinks = SECTION_LINKS[pathname] ?? [];

  const handleClearCache = async () => {
    if (!adminToken || clearingCache) return;
    setClearingCache(true);
    try {
      const res = await fetch('/api/revalidate', {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { message?: string } | null;
        toast.error(data?.message || 'پاک‌سازی کش ناموفق بود.');
        return;
      }
      window.dispatchEvent(new Event('site-config:refresh'));
      router.refresh();
      toast.success('کش وب‌سایت پاک شد و اطلاعات تازه بارگذاری می‌شود.');
    } catch {
      toast.error('خطا در ارتباط برای پاک‌سازی کش.');
    } finally {
      setClearingCache(false);
    }
  };

  return (
    <nav aria-label="مدیریت صفحه" hidden={!showToolbar} className="bg-stone-900 text-white">
      <div className="store-container flex min-h-10 flex-wrap items-center gap-x-4 gap-y-1 py-1 text-xs">
        <Link href="/admin" className="py-2 text-stone-200 hover:text-white">پنل مدیریت</Link>
        <div id={STOREFRONT_EDIT_SLOT} className="empty:hidden" />
        {[...sectionLinks,
          { tab: 'header-settings', label: 'ویرایش سربرگ' },
          { tab: 'footer-settings', label: 'ویرایش فوتر' },
          { tab: 'site-settings', label: 'تنظیمات سایت' },
          { tab: 'seo-studio', label: 'سئوی سایت' },
        ].filter(({ tab }) => !user?.previewPageEditor || PREVIEW_CONTENT_TABS.includes(tab)).map(({ tab, label }) => (
          <Link key={tab} href={`/admin?tab=${tab}`} className="py-2 text-stone-200 hover:text-white">
            {label}
          </Link>
        ))}
        <button
          type="button"
          onClick={() => void handleClearCache()}
          disabled={clearingCache}
          className="mr-auto inline-flex min-h-7 cursor-pointer items-center gap-1.5 rounded-md border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] font-bold text-white transition hover:bg-pink-600/80 disabled:cursor-wait disabled:opacity-60"
        >
          <RefreshCw aria-hidden="true" className={`h-3.5 w-3.5 ${clearingCache ? 'animate-spin' : ''}`} />
          <span>{clearingCache ? 'در حال پاک‌سازی...' : 'پاک‌سازی کش'}</span>
        </button>
      </div>
    </nav>
  );
}
