'use client';

import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Download, ExternalLink, PlusCircle, RefreshCw, Send, Square, UserPlus, Users } from 'lucide-react';
import { toast } from 'sonner';
import { CustomSelect } from '@/components/admin/CustomSelect';
import { readAdminCacheSection, writeAdminCacheSection } from '@/lib/admin-cache';
import { toEnglishSlug } from '@/lib/persian-slug';

export type ParsikSubTab =
  | 'settings'
  | 'variants'
  | 'customers'
  | 'groups'
  | 'products'
  | 'invoices';

interface TabCacheEntry {
  items: Record<string, unknown>[];
  hasLoaded: boolean;
  page: number;
  pageSize: number;
}

// Persists loaded Parsik tab data in memory when switching between sub-tabs
const parsikTabCache: Partial<Record<Exclude<ParsikSubTab, 'settings'>, TabCacheEntry>> = {};

export function AdminParsikDataView({
  tab,
  apiBase,
  token,
}: {
  tab: Exclude<ParsikSubTab, 'settings'>;
  apiBase: string;
  token: string;
}) {
  const cached = parsikTabCache[tab];
  const [items, setItems] = useState<Record<string, unknown>[]>(cached?.items ?? []);
  const [loading, setLoading] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(cached?.hasLoaded ?? false);
  const [error, setError] = useState<string | null>(null);
  const [pushingId, setPushingId] = useState<string | null>(null);
  const [creatingVariantId, setCreatingVariantId] = useState<string | null>(null);
  const [variantSyncState, setVariantSyncState] = useState<
    Record<
      string,
      { status: 'created' | 'exists'; productId?: string; title?: string; categories?: string[] }
    >
  >({});
  const [importingCustomers, setImportingCustomers] = useState(false);
  const [importProgress, setImportProgress] = useState<{
    running: boolean;
    page: number;
    fetched: number;
    created: number;
    updated: number;
    skipped: number;
  } | null>(null);
  const stopImportRef = useRef(false);
  const loadSequence = useRef(0);
  const [page, setPage] = useState(cached?.page ?? 1);
  const [pageSize, setPageSize] = useState(cached?.pageSize ?? 20);

  // Restore cached data (memory + IndexedDB); auto-load invoices and variants once if never cached
  useEffect(() => {
    loadSequence.current++;
    let cancelled = false;
    const entry = parsikTabCache[tab];
    setItems(entry?.items ?? []);
    setHasLoaded(entry?.hasLoaded ?? false);
    setPage(entry?.page ?? 1);
    setPageSize(entry?.pageSize ?? 20);
    setError(null);
    setLoading(false);

    if (entry?.hasLoaded) {
      if (tab === 'invoices') {
        void load(entry.page, entry.pageSize, true);
      }
      return;
    }

    const hydrateFromIdb = async () => {
      const idbKey = `parsik:${tab}`;
      const saved = await readAdminCacheSection<TabCacheEntry>(idbKey);
      if (cancelled) return;
      if (saved && Array.isArray(saved.items) && saved.hasLoaded) {
        parsikTabCache[tab] = saved;
        setItems(saved.items);
        setHasLoaded(true);
        setPage(saved.page ?? 1);
        setPageSize(saved.pageSize ?? 20);
        if (tab === 'invoices') {
          void load(saved.page ?? 1, saved.pageSize ?? 20, true);
        }
        return;
      }
      if (tab === 'invoices' || tab === 'variants') {
        void load(1, 20, false);
      }
    };

    void hydrateFromIdb();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

  // Silently refresh invoices every 30s while the tab is open
  useEffect(() => {
    if (tab !== 'invoices') return;
    const timer = window.setInterval(() => {
      void load(page, pageSize, true);
    }, 30000);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, page, pageSize]);

  const isServerPaged = tab === 'products' || tab === 'customers' || tab === 'invoices';

  const load = async (targetPage = page, targetCount = pageSize, silent = false) => {
    const sequence = ++loadSequence.current;
    if (!silent) setLoading(true);
    setError(null);
    setHasLoaded(true);
    try {
      const endpoint =
        tab === 'products'
          ? `/admin/parsik/products?page=${targetPage}&count=${targetCount}`
          : tab === 'variants'
            ? '/admin/parsik/variants'
            : tab === 'customers'
              ? `/admin/parsik/customers?page=${targetPage}&count=${targetCount}`
              : tab === 'groups'
                ? '/admin/parsik/groups'
                : `/admin/parsik/invoices?page=${targetPage}&count=${targetCount}`;

      const res = await fetch(`${apiBase}${endpoint}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json().catch(() => ({}));
      if (sequence !== loadSequence.current) return;
      if (!res.ok || data.status === false) {
        if (!silent) {
          setError(
            typeof data.message === 'string'
              ? data.message
              : 'دریافت اطلاعات از پارسیک انجام نشد. ابتدا توکن را در تب تنظیمات ذخیره کنید.',
          );
          setItems([]);
        }
        return;
      }
      const rawItems = Array.isArray(data.items) ? data.items : [];
      const loadedItems =
        tab === 'variants'
          ? (rawItems.flatMap((entry: unknown) =>
              Array.isArray(entry) ? entry : [entry],
            ) as Record<string, unknown>[])
          : (rawItems as Record<string, unknown>[]);
      setItems(loadedItems);
      const cacheEntry: TabCacheEntry = {
        items: loadedItems,
        hasLoaded: true,
        page: targetPage,
        pageSize: targetCount,
      };
      parsikTabCache[tab] = cacheEntry;
      void writeAdminCacheSection(`parsik:${tab}`, cacheEntry);
    } catch {
      if (!silent && sequence === loadSequence.current) {
        setError('ارتباط با سرور برقرار نشد.');
        setItems([]);
      }
    } finally {
      if (sequence === loadSequence.current) setLoading(false);
    }
  };

  const pushInvoice = async (orderId: string) => {
    setPushingId(orderId);
    const toastId = `parsik-push-${orderId}`;
    toast.loading('در حال ارسال فاکتور به پارسیک… (بررسی مشتری و ثبت فاکتور)', { id: toastId });
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 75000);
    try {
      const res = await fetch(`${apiBase}/admin/parsik/invoices/${encodeURIComponent(orderId)}/push`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        signal: controller.signal,
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.status) {
        toast.success(`${data.alreadySent ? 'فاکتور قبلاً ثبت شده است' : 'فاکتور در پارسیک ثبت شد'} (شماره: ${data.invoiceNumber ?? '—'})`, { id: toastId });
        // Optimistic row update so status changes immediately
        setItems((prev) => {
          const next = prev.map((row) =>
            String(row.orderId) === orderId
              ? { ...row, invoiceStatus: 'SENT', externalId: data.invoiceNumber ?? row.externalId }
              : row,
          );
          const entry = parsikTabCache[tab];
          if (entry) parsikTabCache[tab] = { ...entry, items: next };
          return next;
        });
        void load(page, pageSize, true);
      } else {
        toast.error(data.message || 'ارسال فاکتور به پارسیک ناموفق بود.', { id: toastId });
        void load(page, pageSize, true);
      }
    } catch (err) {
      const aborted = err instanceof DOMException && err.name === 'AbortError';
      toast.error(
        aborted
          ? 'پاسخ پارسیک بیش از حد طول کشید. وضعیت را با «به‌روزرسانی دستی» بررسی کنید.'
          : 'خطا در ارسال فاکتور به پارسیک.',
        { id: toastId },
      );
      void load(page, pageSize, true);
    } finally {
      window.clearTimeout(timeout);
      setPushingId(null);
    }
  };

  const createFromVariantGroup = async (
    variantId: string,
    groupName: string,
    members: Record<string, unknown>[],
  ) => {
    const cleanVariants = members
      .map((m) => ({
        sku: String(m.fldCodeKala ?? m.code ?? m.Code ?? '').trim(),
        size: String(m.shortName ?? m.label ?? m.name ?? '').trim(),
        price: 0,
        stock: 0,
      }))
      .filter((v) => v.sku !== '' && /^\d+$/.test(v.sku) && v.size !== '');

    if (!groupName || groupName === '—' || cleanVariants.length === 0) {
      toast.error('نام گروه یا لیست تنوع‌های معتبر (کد عددی و قد) ناقص است.');
      return;
    }

    setCreatingVariantId(variantId);
    try {
      const res = await fetch(`${apiBase}/admin/parsik/create-variable-product`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: groupName,
          slug: toEnglishSlug(groupName) || undefined,
          status: 'DRAFT',
          syncNow: true,
          variants: cleanVariants,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 409 && data.exists) {
        setVariantSyncState((prev) => ({
          ...prev,
          [variantId]: {
            status: 'exists',
            productId: data.productId ? String(data.productId) : undefined,
            title: data.title ? String(data.title) : undefined,
          },
        }));
        toast.info(data.message || 'این گروه قبلاً در فروشگاه ثبت شده است.');
        return;
      }
      if (!res.ok || data.ok === false) {
        toast.error(data.message || 'ساخت محصول متغیر انجام نشد.');
        return;
      }
      const assignedCategories = Array.isArray(data.assignedCategories)
        ? (data.assignedCategories as Array<{ name?: string }>)
            .map((c) => String(c?.name ?? '').trim())
            .filter(Boolean)
        : [];
      setVariantSyncState((prev) => ({
        ...prev,
        [variantId]: {
          status: 'created',
          productId: data.id ? String(data.id) : undefined,
          title: data.title ? String(data.title) : groupName,
          categories: assignedCategories,
        },
      }));
      const catSuffix =
        assignedCategories.length > 0 ? ` · دسته‌بندی: ${assignedCategories.join('، ')}` : '';
      toast.success(
        `محصول پیش‌نویس «${data.title || groupName}» با ${Number(data.variantsCount ?? cleanVariants.length).toLocaleString('fa-IR')} تنوع ساخته و با پارسیک همگام‌سازی شد${catSuffix}.`,
      );
    } catch {
      toast.error('خطا در ارتباط با سرور.');
    } finally {
      setCreatingVariantId(null);
    }
  };

  const titles: Record<Exclude<ParsikSubTab, 'settings'>, string> = {
    variants: 'گروه‌های تنوع کالا در پارسیک',
    customers: 'مشتریان / اشخاص پارسیک',
    groups: 'گروه‌های محصول (دسته‌بندی) پارسیک',
    products: 'محصولات، قیمت و موجودی پارسیک',
    invoices: 'فاکتورهای فروش و ارسال به پارسیک',
  };

  const visibleItems = isServerPaged
    ? items
    : items.slice((page - 1) * pageSize, page * pageSize);

  const clientTotalPages = isServerPaged
    ? undefined
    : Math.max(1, Math.ceil(items.length / pageSize));

  const canNext = isServerPaged
    ? items.length >= pageSize
    : page < (clientTotalPages ?? 1);

  const handlePageChange = (nextPage: number) => {
    if (nextPage < 1) return;
    setPage(nextPage);
    if (isServerPaged) {
      void load(nextPage, pageSize);
    }
  };

  const importCustomersPage = async () => {
    setImportingCustomers(true);
    setError(null);
    try {
      const res = await fetch(`${apiBase}/admin/parsik/customers/import`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ page, count: pageSize }),
      });
      const data = await res.json();
      if (!res.ok || !data?.status) {
        const msg = data?.message || 'درون‌ریزی مشتریان ناموفق بود.';
        setError(msg);
        toast.error(msg);
        return;
      }
      toast.success(data.message || 'مشتریان با موفقیت در سایت ذخیره شدند.');
    } catch {
      toast.error('خطا در ارتباط با سرور هنگام درون‌ریزی مشتریان.');
    } finally {
      setImportingCustomers(false);
    }
  };

  const importAllCustomers = async () => {
    const batchSize = 200;
    const maxPages = 50;
    stopImportRef.current = false;
    setImportingCustomers(true);
    setError(null);

    let totalFetched = 0;
    let totalCreated = 0;
    let totalUpdated = 0;
    let totalSkipped = 0;

    try {
      for (let currentPage = 1; currentPage <= maxPages; currentPage++) {
        if (stopImportRef.current) break;

        setImportProgress({
          running: true,
          page: currentPage,
          fetched: totalFetched,
          created: totalCreated,
          updated: totalUpdated,
          skipped: totalSkipped,
        });

        const res = await fetch(`${apiBase}/admin/parsik/customers/import`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ page: currentPage, count: batchSize }),
        });

        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data?.status) {
          const msg = data?.message || `خطا در درون‌ریزی صفحه ${currentPage}`;
          setError(msg);
          toast.error(msg);
          break;
        }

        const fetched = Number(data.fetched ?? 0);
        totalFetched += fetched;
        totalCreated += Number(data.created ?? 0);
        totalUpdated += Number(data.updated ?? 0);
        totalSkipped += Number(data.skipped ?? 0);

        setImportProgress({
          running: true,
          page: currentPage,
          fetched: totalFetched,
          created: totalCreated,
          updated: totalUpdated,
          skipped: totalSkipped,
        });

        if (fetched < batchSize) break;
      }

      setImportProgress((prev) =>
        prev
          ? {
              ...prev,
              running: false,
              fetched: totalFetched,
              created: totalCreated,
              updated: totalUpdated,
              skipped: totalSkipped,
            }
          : null,
      );

      if (stopImportRef.current) {
        toast.info(`درون‌ریزی متوقف شد (${totalCreated.toLocaleString('fa-IR')} جدید، ${totalUpdated.toLocaleString('fa-IR')} به‌روزرسانی).`);
      } else if (totalFetched > 0) {
        toast.success(
          `درون‌ریزی همه مشتریان انجام شد: ${totalCreated.toLocaleString('fa-IR')} جدید، ${totalUpdated.toLocaleString('fa-IR')} به‌روزرسانی.`,
        );
      } else {
        toast.info('مشتری جدیدی برای درون‌ریزی یافت نشد.');
      }
    } catch {
      toast.error('ارتباط با سرور هنگام درون‌ریزی گروهی قطع شد.');
      setImportProgress((prev) => (prev ? { ...prev, running: false } : null));
    } finally {
      setImportingCustomers(false);
    }
  };

  const handlePageSizeChange = (nextSize: number) => {
    setPageSize(nextSize);
    setPage(1);
    if (hasLoaded && isServerPaged) {
      void load(1, nextSize);
    }
  };

  const colCount =
    tab === 'products' ? 5 : tab === 'customers' ? 4 : tab === 'groups' ? 3 : tab === 'invoices' ? 6 : 1;

  return (
    <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-black text-stone-900">{titles[tab]}</h3>
          <p className="text-xs text-stone-500">
            {loading
              ? 'در حال دریافت اطلاعات…'
              : hasLoaded
                ? `${items.length.toLocaleString('fa-IR')} مورد در این درخواست دریافت شد`
                : 'برای جلوگیری از کندی، با کلیک روی دکمه دریافت لیست بارگذاری انجام می‌شود.'}
          </p>
        </div>

        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
          <div className="w-full sm:w-40">
            <CustomSelect
              value={String(pageSize)}
              onChange={(val) => handlePageSizeChange(Number(val))}
              buttonClassName="rounded-xl py-2 text-xs"
              options={[10, 20, 50, 100, 200, 500].map((n) => ({
                value: String(n),
                label: `${n.toLocaleString('fa-IR')} مورد در صفحه`,
              }))}
            />
          </div>
          {tab === 'customers' && (
            <>
              <button
                type="button"
                disabled={importingCustomers || loading}
                onClick={() => void importCustomersPage()}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-800 transition hover:bg-emerald-100 disabled:opacity-60"
              >
                <UserPlus className="h-3.5 w-3.5" />
                درون‌ریزی این صفحه
              </button>
              {importProgress?.running ? (
                <button
                  type="button"
                  onClick={() => {
                    stopImportRef.current = true;
                  }}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-rose-700"
                >
                  <Square className="h-3 w-3 fill-current" />
                  توقف درون‌ریزی
                </button>
              ) : (
                <button
                  type="button"
                  disabled={importingCustomers || loading}
                  onClick={() => void importAllCustomers()}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-sm shadow-emerald-600/20 transition hover:bg-emerald-700 disabled:opacity-60"
                >
                  <Users className="h-3.5 w-3.5" />
                  درون‌ریزی همه مشتریان
                </button>
              )}
            </>
          )}
          <button
            type="button"
            disabled={loading}
            onClick={() => void load(page, pageSize)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-l from-[var(--brand-primary)] to-[var(--brand-primary-hover)] px-4 py-2 text-xs font-bold text-white shadow-sm shadow-pink-500/20 transition hover:brightness-110 disabled:opacity-60"
          >
            {hasLoaded ? (
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            ) : (
              <Download className="h-3.5 w-3.5" />
            )}
            {hasLoaded ? 'به‌روزرسانی دستی' : 'دریافت لیست'}
          </button>
        </div>
      </div>

      {tab === 'customers' && importProgress && (
        <div className="mb-4 rounded-2xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-xs text-emerald-950">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-bold">
              {importProgress.running
                ? `در حال درون‌ریزی خودکار صفحه ${importProgress.page.toLocaleString('fa-IR')} (دسته‌های ۲۰۰تایی)…`
                : 'نتیجه درون‌ریزی همه مشتریان'}
            </span>
            <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold">
              <span>بررسی‌شده: {importProgress.fetched.toLocaleString('fa-IR')}</span>
              <span className="text-emerald-700">جدید: {importProgress.created.toLocaleString('fa-IR')}</span>
              <span className="text-sky-700">به‌روزرسانی: {importProgress.updated.toLocaleString('fa-IR')}</span>
              <span className="text-stone-600">بدون تغییر / ردشده: {importProgress.skipped.toLocaleString('fa-IR')}</span>
            </div>
          </div>
          {importProgress.running && (
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-emerald-100">
              <div className="h-full w-1/3 animate-pulse rounded-full bg-emerald-600" />
            </div>
          )}
        </div>
      )}

      {error && (
        <div className="mb-4 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-bold text-rose-700">
          {error}
        </div>
      )}

      {/* Initial Manual-Load State */}
      {!loading && !hasLoaded && (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-stone-200 bg-stone-50/70 py-14 text-center">
          <p className="text-sm font-bold text-stone-700">درخواست خودکار هنگام باز کردن تب غیرفعال است</p>
          <p className="mt-1 text-xs text-stone-500">
            تعداد مورد نظر در هر صفحه را انتخاب کنید و روی دکمه <b>دریافت لیست</b> بزنید.
          </p>
          <button
            type="button"
            onClick={() => void load(1, pageSize)}
            className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-xl bg-stone-900 px-5 py-2.5 text-xs font-bold text-white transition hover:bg-[var(--brand-primary)]"
          >
            <Download className="h-4 w-4" />
            دریافت {pageSize.toLocaleString('fa-IR')} مورد اول
          </button>
        </div>
      )}

      {/* Skeleton Loader */}
      {loading && (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-right text-xs">
            <tbody className="divide-y divide-stone-100">
              {Array.from({ length: Math.min(8, pageSize) }).map((_, rIdx) => (
                <tr key={rIdx}>
                  {Array.from({ length: colCount }).map((__, cIdx) => (
                    <td key={cIdx} className="px-4 py-3.5">
                      <div className="h-4 w-full max-w-[180px] animate-pulse rounded-lg bg-stone-200/80" />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Empty after fetch */}
      {!loading && hasLoaded && !error && items.length === 0 && (
        <div className="rounded-2xl border border-dashed border-stone-200 bg-stone-50 py-10 text-center text-xs text-stone-500">
          موردی برای نمایش در این صفحه یافت نشد.
        </div>
      )}

      {/* Invoices Table */}
      {!loading && visibleItems.length > 0 && tab === 'invoices' && (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-right text-xs">
            <thead className="border-b border-stone-100 bg-stone-50 text-stone-500">
              <tr>
                <th className="px-4 py-3">شماره سفارش</th>
                <th className="px-4 py-3">موبایل مشتری</th>
                <th className="px-4 py-3">مبلغ (تومان)</th>
                <th className="px-4 py-3">وضعیت در پارسیک</th>
                <th className="px-4 py-3">شماره فاکتور</th>
                <th className="px-4 py-3 text-left">عملیات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {visibleItems.map((row) => {
                const orderId = String(row.orderId ?? '');
                const sent = row.invoiceStatus === 'SENT';
                const reviewRequired = row.invoiceStatus === 'REVIEW_REQUIRED';
                return (
                  <tr key={orderId} className="hover:bg-stone-50/70">
                    <td className="px-4 py-3 font-mono font-bold text-stone-900">{String(row.orderNumber ?? '—')}</td>
                    <td className="px-4 py-3 font-mono text-stone-600" dir="ltr">{String(row.customerPhone ?? '—')}</td>
                    <td className="px-4 py-3 font-bold tabular-nums text-stone-800">
                      {Number(row.totalAmount ?? 0).toLocaleString('fa-IR')}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-lg px-2.5 py-1 text-[10px] font-bold ${
                          sent ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        {sent ? 'ثبت‌شده در پارسیک ✓' : reviewRequired ? 'نیاز به بررسی در پارسیک' : 'در انتظار ارسال'}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono text-stone-600">{String(row.externalId ?? '—')}</td>
                    <td className="px-4 py-3 text-left">
                      <button
                        type="button"
                        disabled={pushingId === orderId || sent || reviewRequired}
                        onClick={() => void pushInvoice(orderId)}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-[var(--brand-primary)] px-3 py-1.5 text-[11px] font-bold text-white transition hover:bg-[var(--brand-primary-hover)] disabled:opacity-50"
                      >
                        <Send className={`h-3 w-3 ${pushingId === orderId ? 'animate-pulse' : ''}`} />
                        {pushingId === orderId ? 'در حال ارسال…' : sent ? 'ثبت شده' : reviewRequired ? 'بررسی لازم است' : 'ارسال به پارسیک'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Other Parsik Data Tables */}
      {!loading && visibleItems.length > 0 && tab !== 'invoices' && (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-right text-xs">
            <thead className="border-b border-stone-100 bg-stone-50 text-stone-500">
              <tr>
                {tab === 'products' && (
                  <>
                    <th className="px-4 py-3">کد کالا</th>
                    <th className="px-4 py-3">نام کالا</th>
                    <th className="px-4 py-3">گروه</th>
                    <th className="px-4 py-3">قیمت فروش</th>
                    <th className="px-4 py-3">موجودی</th>
                  </>
                )}
                {tab === 'customers' && (
                  <>
                    <th className="px-4 py-3">کد تفصیلی</th>
                    <th className="px-4 py-3">نام</th>
                    <th className="px-4 py-3">موبایل</th>
                    <th className="px-4 py-3">مانده</th>
                  </>
                )}
                {tab === 'groups' && (
                  <>
                    <th className="px-4 py-3">کد گروه</th>
                    <th className="px-4 py-3">نام گروه</th>
                    <th className="px-4 py-3">نوع</th>
                  </>
                )}
                {tab === 'variants' && (
                  <>
                    <th className="px-4 py-3">شناسه</th>
                    <th className="px-4 py-3">نام گروه تنوع</th>
                    <th className="px-4 py-3">ویژگی</th>
                    <th className="px-4 py-3">تنوع‌ها و کد کالا</th>
                    <th className="px-4 py-3 text-left">عملیات</th>
                  </>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {visibleItems.map((row, idx) => {
                const groupCode = String(row.codeGroup ?? row.fldCodeGroup ?? row.fldCode ?? '');
                const groupName = String(row.nameGroup ?? row.fldGroupName ?? row.fldName ?? '—');
                const isSubGroup = groupCode.length > 3;
                return (
                  <tr key={idx} className="hover:bg-stone-50/70">
                    {tab === 'products' && (
                      <>
                        <td className="px-4 py-3 font-mono font-bold text-stone-700">
                          {String(row.fldCodeKala ?? row.Code ?? '—')}
                        </td>
                        <td className="px-4 py-3 font-bold text-stone-900">
                          {String(row.fldNameKala ?? row.Name ?? '—')}
                        </td>
                        <td className="px-4 py-3 text-stone-500">
                          {String(row.fldGroupName ?? row.GroupName ?? '—')}
                        </td>
                        <td className="px-4 py-3 font-bold tabular-nums text-stone-800">
                          {Number(row.fldFeeForoosh ?? row.RegularPrice ?? 0).toLocaleString('fa-IR')}
                        </td>
                        <td className="px-4 py-3 font-bold tabular-nums text-emerald-700">
                          {Number(row.sumMande ?? row.Few ?? 0).toLocaleString('fa-IR')}
                        </td>
                      </>
                    )}
                    {tab === 'customers' && (
                      <>
                        <td className="px-4 py-3 font-mono font-bold text-stone-700" dir="ltr">
                          {String(row.codeTafzili ?? row.fldCodeTafsili ?? row.Code ?? '—')}
                        </td>
                        <td className="px-4 py-3 font-bold text-stone-900">
                          {String(row.first_name ?? row.firstName ?? row.fldName ?? row.Name ?? '—')}
                        </td>
                        <td className="px-4 py-3 font-mono text-stone-600" dir="ltr">
                          {String(row.mobile ?? row.fldMobile ?? row.Mobile ?? '—')}
                        </td>
                        <td className="px-4 py-3 font-bold tabular-nums text-stone-800">
                          {Number(row.mande ?? row.fldMande ?? row.Balance ?? 0).toLocaleString('fa-IR')}
                        </td>
                      </>
                    )}
                    {tab === 'groups' && (
                      <>
                        <td className="px-4 py-3 font-mono font-bold text-stone-700" dir="ltr">
                          {groupCode || '—'}
                        </td>
                        <td className="px-4 py-3 font-bold text-stone-900">
                          {isSubGroup && <span className="ml-1.5 text-[var(--brand-primary)]/70">↳</span>}
                          {groupName}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`rounded-lg px-2 py-0.5 text-[10px] font-bold ${
                              isSubGroup ? 'bg-pink-50 text-[var(--brand-primary)]' : 'bg-stone-100 text-stone-600'
                            }`}
                          >
                            {isSubGroup ? 'زیرگروه' : 'گروه اصلی'}
                          </span>
                        </td>
                      </>
                    )}
                    {tab === 'variants' && (() => {
                      const variantId = String(row.id ?? row.groupId ?? '—');
                      const variantGroupName = String(row.groupName ?? row.name ?? '—');
                      const attributeName = String(row.attributeName ?? row.attribute ?? '—');
                      const members = Array.isArray(row.members)
                        ? (row.members as Record<string, unknown>[])
                        : [];
                      const syncInfo = variantSyncState[variantId];
                      const isCreating = creatingVariantId === variantId;
                      return (
                        <>
                          <td className="px-4 py-3 font-mono font-bold text-stone-700" dir="ltr">
                            {variantId}
                          </td>
                          <td className="px-4 py-3 font-bold text-stone-900">
                            {variantGroupName}
                          </td>
                          <td className="px-4 py-3">
                            <span className="inline-flex rounded-lg bg-pink-50 px-2.5 py-1 text-[11px] font-bold text-[var(--brand-primary)]">
                              {attributeName}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            {members.length > 0 ? (
                              <div className="flex flex-wrap gap-1.5">
                                {members.map((m, mIdx) => {
                                  const code = String(m.fldCodeKala ?? m.code ?? m.Code ?? '');
                                  const label = String(m.shortName ?? m.label ?? m.name ?? code);
                                  return (
                                    <span
                                      key={`${variantId}-${code || mIdx}`}
                                      className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-stone-50 px-2 py-1 text-[11px]"
                                    >
                                      <span className="font-bold text-stone-900">{label}</span>
                                      {code && (
                                        <span className="font-mono text-[10px] text-stone-500" dir="ltr">
                                          {code}
                                        </span>
                                      )}
                                    </span>
                                  );
                                })}
                              </div>
                            ) : (
                              <span className="text-stone-400">بدون عضو</span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-left whitespace-nowrap">
                            {syncInfo ? (
                              <div className="inline-flex items-center gap-1.5">
                                <span
                                  className={`rounded-lg px-2 py-1 text-[10px] font-bold ${
                                    syncInfo.status === 'created'
                                      ? 'bg-emerald-50 text-emerald-700'
                                      : 'bg-amber-50 text-amber-700'
                                  }`}
                                >
                                  {syncInfo.status === 'created' ? 'ساخته شد ✓' : 'موجود در سایت'}
                                </span>
                                {syncInfo.categories && syncInfo.categories.length > 0 && (
                                  <span className="rounded-lg bg-stone-100 px-2 py-1 text-[10px] font-bold text-stone-600">
                                    {syncInfo.categories.join('، ')}
                                  </span>
                                )}
                                {syncInfo.productId && (
                                  <a
                                    href={`/admin?tab=products&editProduct=${encodeURIComponent(syncInfo.productId)}`}
                                    className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-[11px] font-bold text-stone-700 transition hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)]"
                                  >
                                    <ExternalLink className="h-3 w-3" />
                                    ویرایش
                                  </a>
                                )}
                              </div>
                            ) : (
                              <button
                                type="button"
                                disabled={isCreating || members.length === 0}
                                onClick={() => void createFromVariantGroup(variantId, variantGroupName, members)}
                                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[var(--brand-primary)] px-3 py-1.5 text-[11px] font-bold text-white transition hover:bg-[var(--brand-primary-hover)] disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                <PlusCircle className={`h-3.5 w-3.5 ${isCreating ? 'animate-spin' : ''}`} />
                                {isCreating ? 'در حال ساخت…' : 'ساخت / همگام‌سازی محصول'}
                              </button>
                            )}
                          </td>
                        </>
                      );
                    })()}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination Bar */}
      {hasLoaded && !loading && (items.length > 0 || page > 1) && (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-stone-100 pt-4 text-xs">
          <span className="font-bold text-stone-500">
            صفحه <b className="text-stone-900">{page.toLocaleString('fa-IR')}</b>
            {clientTotalPages
              ? ` از ${clientTotalPages.toLocaleString('fa-IR')} (${items.length.toLocaleString('fa-IR')} مورد)`
              : ''}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => handlePageChange(page - 1)}
              className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-stone-200 bg-white px-3.5 py-2 font-bold text-stone-700 transition hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronRight className="h-4 w-4" />
              قبلی
            </button>
            <button
              type="button"
              disabled={!canNext}
              onClick={() => handlePageChange(page + 1)}
              className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-stone-200 bg-white px-3.5 py-2 font-bold text-stone-700 transition hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)] disabled:cursor-not-allowed disabled:opacity-40"
            >
              بعدی
              <ChevronLeft className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
