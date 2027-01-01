'use client';

import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Download, ExternalLink, Filter, Layers, PackagePlus, PlusCircle, RefreshCw, Search, Send, Square, UserPlus, Users, X } from 'lucide-react';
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
  initialGroupFilter,
  onOpenGroupProducts,
}: {
  tab: Exclude<ParsikSubTab, 'settings'>;
  apiBase: string;
  token: string;
  initialGroupFilter?: { code: string; name: string; seq: number } | null;
  onOpenGroupProducts?: (code: string, name: string) => void;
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

  // Product group & catalog filter state (powered by Laravel v2.7.0 cached catalog)
  const [groupOptions, setGroupOptions] = useState<Array<{ code: string; name: string }>>([]);
  const [loadingGroups, setLoadingGroups] = useState(false);
  const [filterGroupCode, setFilterGroupCode] = useState('');
  const [filterGroupName, setFilterGroupName] = useState('');
  const [filterSearch, setFilterSearch] = useState('');
  const [filterInStock, setFilterInStock] = useState(false);
  const [filterHasPrice, setFilterHasPrice] = useState(false);
  const [filterMeta, setFilterMeta] = useState<{
    filtered: boolean;
    total: number;
    totalPages: number;
    cacheTotal: number;
    cachedAt: string | null;
    partial: boolean;
    fromCache: boolean;
    staleWarning: string | null;
  } | null>(null);
  const lastGroupSeqRef = useRef<number>(0);

  // Selection & draft creation state for Parsik Products tab
  type SelectedParsikRow = {
    sku: string;
    name: string;
    groupName: string;
    sitePrice: number;
    stock: number;
    height: string;
    clothingSize: string;
  };
  const [selectedProducts, setSelectedProducts] = useState<Record<string, SelectedParsikRow>>({});
  const [createdSkuMap, setCreatedSkuMap] = useState<
    Record<string, { id: string; title: string; status: string }>
  >({});
  const [draftModalOpen, setDraftModalOpen] = useState(false);
  const [draftMode, setDraftMode] = useState<'SIMPLE' | 'VARIABLE'>('VARIABLE');
  const [draftTitle, setDraftTitle] = useState('');
  const [draftRows, setDraftRows] = useState<SelectedParsikRow[]>([]);
  const [creatingDraft, setCreatingDraft] = useState(false);
  const [creatingSingleSku, setCreatingSingleSku] = useState<string | null>(null);

  const normalizeDigits = (val: string) =>
    val.replace(/[۰-۹٠-٩]/g, (d) => {
      const fa = '۰۱۲۳۴۵۶۷۸۹';
      const ar = '٠١٢٣٤٥٦٧٨٩';
      const fi = fa.indexOf(d);
      if (fi >= 0) return String(fi);
      const ai = ar.indexOf(d);
      return ai >= 0 ? String(ai) : d;
    });

  const guessProductAttrs = (name: string): { height: string; clothingSize: string } => {
    const n = normalizeDigits(name);
    const hMatch = n.match(/(?:قد\s*)?(1[0-7][0-9])(?!\d)/);
    const height = hMatch ? hMatch[1] : '';
    let clothingSize = '';
    if (/فری\s*سایز|فریسایز/.test(n)) {
      clothingSize = 'فری سایز';
    } else if (/(?:سایز|س)\s*1\b/.test(n)) {
      clothingSize = 'سایز ۱';
    } else if (/(?:سایز|س)\s*2\b/.test(n)) {
      clothingSize = 'سایز ۲';
    } else if (/(?:سایز|س)\s*3\b/.test(n)) {
      clothingSize = 'سایز ۳';
    }
    return { height, clothingSize };
  };

  const buildCommonTitle = (names: string[]): string => {
    if (names.length === 0) return '';
    if (names.length === 1) return names[0].trim();
    const cleaned = names.map((s) =>
      normalizeDigits(s)
        .replace(/(?:قد\s*)?1[0-7][0-9]\b/g, '')
        .replace(/فری\s*سایز|فریسایز|(?:سایز|س)\s*[123]\b/g, '')
        .replace(/[-–—]+/g, ' ')
        .replace(/\s+/g, ' ')
        .trim(),
    );
    const parts = cleaned.map((c) => c.split(' ').filter(Boolean));
    const first = parts[0] ?? [];
    const common: string[] = [];
    for (let i = 0; i < first.length; i++) {
      const token = first[i];
      if (parts.every((p) => p[i] === token)) {
        common.push(token);
      } else {
        break;
      }
    }
    const result = common.join(' ').trim();
    return result.length >= 4 ? result : cleaned[0];
  };

  const toSelectedRow = (row: Record<string, unknown>): SelectedParsikRow | null => {
    const sku = normalizeDigits(String(row.fldCodeKala ?? row.Code ?? '').trim());
    if (!sku || !/^\d+$/.test(sku)) return null;
    const name = String(row.fldNameKala ?? row.Name ?? '').trim();
    const groupName = String(row.fldGroupName ?? row.GroupName ?? '').trim();
    const sitePrice = Number(row.sitePrice ?? row.fldFeeForoosh ?? row.RegularPrice ?? 0) || 0;
    const stock = Math.max(0, Number(row.sumMande ?? row.Few ?? 0) || 0);
    const { height, clothingSize } = guessProductAttrs(name);
    return { sku, name, groupName, sitePrice, stock, height, clothingSize };
  };

  const getExistingProduct = (row: Record<string, unknown>): { id: string; title: string; status: string } | null => {
    const sku = normalizeDigits(String(row.fldCodeKala ?? row.Code ?? '').trim());
    if (sku && createdSkuMap[sku]) return createdSkuMap[sku];
    const ex = row.existingProduct;
    if (ex && typeof ex === 'object') {
      const obj = ex as Record<string, unknown>;
      if (obj.id) {
        return {
          id: String(obj.id),
          title: String(obj.title ?? ''),
          status: String(obj.status ?? 'DRAFT'),
        };
      }
    }
    return null;
  };

  const toggleSelectProduct = (row: Record<string, unknown>) => {
    const info = toSelectedRow(row);
    if (!info) return;
    setSelectedProducts((prev) => {
      const next = { ...prev };
      if (next[info.sku]) {
        delete next[info.sku];
      } else {
        next[info.sku] = info;
      }
      return next;
    });
  };

  const openDraftModal = (mode: 'SIMPLE' | 'VARIABLE', explicitRows?: SelectedParsikRow[]) => {
    const list = explicitRows ?? Object.values(selectedProducts);
    if (list.length === 0) {
      toast.error('حداقل یک کالای دارای کد عددی از جدول انتخاب کنید.');
      return;
    }
    setDraftMode(mode);
    setDraftRows(list.map((r) => ({ ...r })));
    setDraftTitle(mode === 'SIMPLE' ? list[0].name : buildCommonTitle(list.map((r) => r.name)));
    setDraftModalOpen(true);
  };

  const createSimpleDraftQuick = async (row: Record<string, unknown>) => {
    const info = toSelectedRow(row);
    if (!info) {
      toast.error('کد کالای عددی معتبر برای این ردیف یافت نشد.');
      return;
    }
    setCreatingSingleSku(info.sku);
    try {
      const res = await fetch(`${apiBase}/admin/parsik/create-variable-product`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: info.name,
          slug: toEnglishSlug(info.name) || undefined,
          type: 'SIMPLE',
          status: 'DRAFT',
          syncNow: true,
          variants: [
            {
              sku: info.sku,
              price: info.sitePrice,
              stock: info.stock,
            },
          ],
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 409 && data.exists) {
        if (data.productId) {
          setCreatedSkuMap((prev) => ({
            ...prev,
            [info.sku]: {
              id: String(data.productId),
              title: String(data.title ?? info.name),
              status: String(data.status ?? 'DRAFT'),
            },
          }));
        }
        toast.info(data.message || 'این کالا قبلاً در سایت ثبت شده است.');
        return;
      }
      if (!res.ok || data.ok === false) {
        toast.error(data.message || 'ایجاد پیش‌نویس محصول انجام نشد.');
        return;
      }
      setCreatedSkuMap((prev) => ({
        ...prev,
        [info.sku]: {
          id: String(data.id ?? ''),
          title: String(data.title ?? info.name),
          status: String(data.status ?? 'DRAFT'),
        },
      }));
      toast.success(`محصول ساده «${data.title || info.name}» به صورت پیش‌نویس ساخته شد.`);
    } catch {
      toast.error('خطا در ارتباط با سرور هنگام ساخت محصول.');
    } finally {
      setCreatingSingleSku(null);
    }
  };

  const submitDraftModal = async () => {
    const cleanTitle = draftTitle.trim();
    if (!cleanTitle) {
      toast.error('عنوان محصول نمی‌تواند خالی باشد.');
      return;
    }
    if (draftRows.length === 0) {
      toast.error('هیچ ردیفی برای ساخت محصول انتخاب نشده است.');
      return;
    }
    if (draftMode === 'VARIABLE') {
      const missingAttrs = draftRows.some((r) => !r.height.trim() && !r.clothingSize.trim());
      if (missingAttrs) {
        toast.error('برای محصول متغیر، حداقل قدبندی یا سایز لباس را برای هر ردیف وارد کنید.');
        return;
      }
    }

    setCreatingDraft(true);
    try {
      const payload = {
        title: cleanTitle,
        slug: toEnglishSlug(cleanTitle) || undefined,
        type: draftMode,
        status: 'DRAFT',
        syncNow: true,
        variants: draftRows.map((r) => {
          const attributes: Array<{ name: string; value: string }> = [];
          if (draftMode === 'VARIABLE') {
            if (r.height.trim()) attributes.push({ name: 'قدبندی', value: r.height.trim() });
            if (r.clothingSize.trim()) attributes.push({ name: 'سایز لباس', value: r.clothingSize.trim() });
          }
          return {
            sku: r.sku,
            size: draftMode === 'VARIABLE' ? (r.height.trim() || r.clothingSize.trim()) : '',
            attributes,
            price: r.sitePrice,
            stock: r.stock,
          };
        }),
      };

      const res = await fetch(`${apiBase}/admin/parsik/create-variable-product`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 409 && data.exists) {
        toast.info(data.message || 'یکی از کد کالاها قبلاً در سایت ثبت شده است.');
        if (data.productId) {
          setCreatedSkuMap((prev) => {
            const next = { ...prev };
            for (const r of draftRows) {
              next[r.sku] = {
                id: String(data.productId),
                title: String(data.title ?? cleanTitle),
                status: String(data.status ?? 'DRAFT'),
              };
            }
            return next;
          });
        }
        return;
      }
      if (!res.ok || data.ok === false) {
        toast.error(data.message || 'ایجاد محصول پیش‌نویس انجام نشد.');
        return;
      }

      setCreatedSkuMap((prev) => {
        const next = { ...prev };
        for (const r of draftRows) {
          next[r.sku] = {
            id: String(data.id ?? ''),
            title: String(data.title ?? cleanTitle),
            status: String(data.status ?? 'DRAFT'),
          };
        }
        return next;
      });
      setSelectedProducts({});
      setDraftModalOpen(false);
      toast.success(
        draftMode === 'SIMPLE'
          ? `محصول ساده «${data.title || cleanTitle}» به صورت پیش‌نویس ساخته شد.`
          : `محصول متغیر «${data.title || cleanTitle}» با ${Number(data.variantsCount ?? draftRows.length).toLocaleString('fa-IR')} تنوع به صورت پیش‌نویس ساخته شد.`,
      );
    } catch {
      toast.error('خطا در ارتباط با سرور.');
    } finally {
      setCreatingDraft(false);
    }
  };

  const hasActiveProductFilters =
    Boolean(filterGroupCode) || Boolean(filterSearch.trim()) || filterInStock || filterHasPrice;

  // Load Parsik group list once when entering products tab (reuses cached groups if available)
  useEffect(() => {
    if (tab !== 'products') return;
    const extractGroups = (raw: Record<string, unknown>[]) =>
      raw
        .map((r) => ({
          code: String(r.codeGroup ?? r.fldCodeGroup ?? r.fldCode ?? '').trim(),
          name: String(r.nameGroup ?? r.fldGroupName ?? r.fldName ?? '').trim(),
        }))
        .filter((g) => g.code !== '' || g.name !== '');

    const memGroups = parsikTabCache['groups'];
    if (memGroups?.hasLoaded && memGroups.items.length > 0) {
      setGroupOptions(extractGroups(memGroups.items));
      return;
    }

    let cancelled = false;
    const loadGroups = async () => {
      const idbGroups = await readAdminCacheSection<TabCacheEntry>('parsik:groups');
      if (cancelled) return;
      if (idbGroups?.hasLoaded && Array.isArray(idbGroups.items) && idbGroups.items.length > 0) {
        parsikTabCache['groups'] = idbGroups;
        setGroupOptions(extractGroups(idbGroups.items));
        return;
      }
      setLoadingGroups(true);
      try {
        const res = await fetch(`${apiBase}/admin/parsik/groups`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await res.json().catch(() => ({}));
        if (!cancelled && res.ok && data.status !== false && Array.isArray(data.items)) {
          const entry: TabCacheEntry = {
            items: data.items as Record<string, unknown>[],
            hasLoaded: true,
            page: 1,
            pageSize: 20,
          };
          parsikTabCache['groups'] = entry;
          void writeAdminCacheSection('parsik:groups', entry);
          setGroupOptions(extractGroups(entry.items));
        }
      } catch {
        // non-fatal; user can still search by name/SKU
      } finally {
        if (!cancelled) setLoadingGroups(false);
      }
    };
    void loadGroups();
    return () => {
      cancelled = true;
    };
  }, [tab, apiBase, token]);

  // Apply deep-linked group filter when user clicks "مشاهده کالاها" in Groups tab
  useEffect(() => {
    if (tab !== 'products' || !initialGroupFilter || initialGroupFilter.seq === lastGroupSeqRef.current) {
      return;
    }
    lastGroupSeqRef.current = initialGroupFilter.seq;
    setFilterGroupCode(initialGroupFilter.code);
    setFilterGroupName(initialGroupFilter.name);
    setFilterSearch('');
    setPage(1);
    void load(1, pageSize, false, {
      groupCode: initialGroupFilter.code,
      groupName: initialGroupFilter.name,
      search: '',
      inStock: filterInStock,
      hasPrice: filterHasPrice,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, initialGroupFilter]);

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
      if (tab !== 'products') {
        setFilterMeta(null);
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

  const load = async (
    targetPage = page,
    targetCount = pageSize,
    silent = false,
    filterOverride?: {
      groupCode: string;
      groupName: string;
      search: string;
      inStock: boolean;
      hasPrice: boolean;
      refresh?: boolean;
    },
  ) => {
    const sequence = ++loadSequence.current;
    if (!silent) setLoading(true);
    setError(null);
    setHasLoaded(true);
    const activeFilter =
      tab === 'products'
        ? filterOverride ?? {
            groupCode: filterGroupCode,
            groupName: filterGroupName,
            search: filterSearch,
            inStock: filterInStock,
            hasPrice: filterHasPrice,
            refresh: false,
          }
        : null;
    const useProductFilter = Boolean(
      activeFilter &&
        (activeFilter.groupCode ||
          activeFilter.groupName ||
          activeFilter.search.trim() ||
          activeFilter.inStock ||
          activeFilter.hasPrice ||
          activeFilter.refresh),
    );
    try {
      let endpoint: string;
      if (tab === 'products') {
        const qs = new URLSearchParams({
          page: String(targetPage),
          count: String(targetCount),
        });
        if (activeFilter && useProductFilter) {
          if (activeFilter.groupCode) qs.set('groupCode', activeFilter.groupCode);
          if (activeFilter.groupName) qs.set('groupName', activeFilter.groupName);
          if (activeFilter.search.trim()) qs.set('search', activeFilter.search.trim());
          if (activeFilter.inStock) qs.set('inStock', '1');
          if (activeFilter.hasPrice) qs.set('hasPrice', '1');
          if (activeFilter.refresh) qs.set('refresh', '1');
        }
        endpoint = `/admin/parsik/products?${qs.toString()}`;
      } else {
        endpoint =
          tab === 'variants'
            ? '/admin/parsik/variants'
            : tab === 'customers'
              ? `/admin/parsik/customers?page=${targetPage}&count=${targetCount}`
              : tab === 'groups'
                ? '/admin/parsik/groups'
                : `/admin/parsik/invoices?page=${targetPage}&count=${targetCount}`;
      }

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
          if (tab === 'products') setFilterMeta(null);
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

      if (tab === 'products' && data.filtered) {
        setFilterMeta({
          filtered: true,
          total: Number(data.total ?? loadedItems.length) || 0,
          totalPages: Number(data.totalPages ?? 1) || 1,
          cacheTotal: Number(data.cacheTotal ?? 0) || 0,
          cachedAt: typeof data.cachedAt === 'string' ? data.cachedAt : null,
          partial: Boolean(data.partial),
          fromCache: Boolean(data.fromCache),
          staleWarning: typeof data.staleWarning === 'string' ? data.staleWarning : null,
        });
        if (activeFilter?.refresh) {
          toast.success(
            `کش کل انبار پارسیک بروزرسانی شد (${Number(data.cacheTotal ?? 0).toLocaleString('fa-IR')} کالا).`,
          );
        }
      } else {
        if (tab === 'products') setFilterMeta(null);
        const cacheEntry: TabCacheEntry = {
          items: loadedItems,
          hasLoaded: true,
          page: targetPage,
          pageSize: targetCount,
        };
        parsikTabCache[tab] = cacheEntry;
        void writeAdminCacheSection(`parsik:${tab}`, cacheEntry);
      }
    } catch {
      if (!silent && sequence === loadSequence.current) {
        setError('ارتباط با سرور برقرار نشد.');
        setItems([]);
        if (tab === 'products') setFilterMeta(null);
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

  const clientTotalPages =
    tab === 'products' && filterMeta?.filtered
      ? filterMeta.totalPages
      : isServerPaged
        ? undefined
        : Math.max(1, Math.ceil(items.length / pageSize));

  const canNext =
    tab === 'products' && filterMeta?.filtered
      ? page < filterMeta.totalPages
      : isServerPaged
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
    tab === 'products' ? 7 : tab === 'customers' ? 4 : tab === 'groups' ? 4 : tab === 'invoices' ? 6 : 1;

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

      {tab === 'products' && (
        <div className="mb-4 space-y-3 rounded-2xl border border-stone-200/80 bg-stone-50/70 p-3.5">
          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-12">
            <div className="md:col-span-4">
              <CustomSelect
                searchable
                value={filterGroupCode}
                onChange={(code) => {
                  const found = groupOptions.find((g) => g.code === code);
                  const nextName = found?.name ?? '';
                  setFilterGroupCode(code);
                  setFilterGroupName(nextName);
                  setPage(1);
                  void load(1, pageSize, false, {
                    groupCode: code,
                    groupName: nextName,
                    search: filterSearch,
                    inStock: filterInStock,
                    hasPrice: filterHasPrice,
                  });
                }}
                buttonClassName="h-10 rounded-xl bg-white py-2 text-xs font-bold"
                placeholder={loadingGroups ? 'در حال دریافت گروه‌ها…' : 'فیلتر گروه پارسیک (همه گروه‌ها)'}
                options={[
                  { value: '', label: 'همه گروه‌های پارسیک' },
                  ...groupOptions.map((g) => ({
                    value: g.code,
                    label: `${g.code.length > 3 ? '↳ ' : ''}${g.code} — ${g.name}`,
                  })),
                ]}
              />
            </div>

            <div className="relative md:col-span-4">
              <Search className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-stone-400" />
              <input
                type="search"
                value={filterSearch}
                onChange={(e) => setFilterSearch(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    setPage(1);
                    void load(1, pageSize, false);
                  }
                }}
                placeholder="جستجو در نام یا کد کالا..."
                className="h-10 w-full rounded-xl border border-stone-200 bg-white pr-9 pl-9 text-base outline-none focus:border-[var(--brand-primary)] sm:text-xs"
              />
              {filterSearch && (
                <button
                  type="button"
                  aria-label="پاک کردن جستجو"
                  onClick={() => {
                    setFilterSearch('');
                    setPage(1);
                    void load(1, pageSize, false, {
                      groupCode: filterGroupCode,
                      groupName: filterGroupName,
                      search: '',
                      inStock: filterInStock,
                      hasPrice: filterHasPrice,
                    });
                  }}
                  className="absolute top-1/2 left-1 flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-stone-400 hover:bg-stone-100 hover:text-stone-700"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 md:col-span-4 md:justify-end">
              <button
                type="button"
                disabled={loading}
                onClick={() => {
                  setPage(1);
                  void load(1, pageSize, false);
                }}
                className="inline-flex h-10 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-stone-900 px-3.5 text-xs font-bold text-white transition hover:bg-[var(--brand-primary)] disabled:opacity-50 md:flex-none"
              >
                <Filter className="h-3.5 w-3.5" />
                اعمال فیلتر
              </button>
              <button
                type="button"
                disabled={loading}
                title="دریافت مجدد کل ۱۳ هزار کالا از پارسیک و نوسازی کش (حدود ۱۵ تا ۲۵ ثانیه)"
                onClick={() => {
                  setPage(1);
                  void load(1, pageSize, false, {
                    groupCode: filterGroupCode,
                    groupName: filterGroupName,
                    search: filterSearch,
                    inStock: filterInStock,
                    hasPrice: filterHasPrice,
                    refresh: true,
                  });
                }}
                className="inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 text-xs font-bold text-stone-700 transition hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)] disabled:opacity-50"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
                کش تازه
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-1 font-bold text-stone-700">
                <input
                  type="checkbox"
                  checked={filterInStock}
                  onChange={(e) => {
                    const next = e.target.checked;
                    setFilterInStock(next);
                    setPage(1);
                    void load(1, pageSize, false, {
                      groupCode: filterGroupCode,
                      groupName: filterGroupName,
                      search: filterSearch,
                      inStock: next,
                      hasPrice: filterHasPrice,
                    });
                  }}
                  className="h-3.5 w-3.5 accent-[var(--brand-primary)]"
                />
                <span>فقط موجودها</span>
              </label>

              <label className="inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-1 font-bold text-stone-700">
                <input
                  type="checkbox"
                  checked={filterHasPrice}
                  onChange={(e) => {
                    const next = e.target.checked;
                    setFilterHasPrice(next);
                    setPage(1);
                    void load(1, pageSize, false, {
                      groupCode: filterGroupCode,
                      groupName: filterGroupName,
                      search: filterSearch,
                      inStock: filterInStock,
                      hasPrice: next,
                    });
                  }}
                  className="h-3.5 w-3.5 accent-[var(--brand-primary)]"
                />
                <span>فقط قیمت‌دارها</span>
              </label>

              {hasActiveProductFilters && (
                <button
                  type="button"
                  onClick={() => {
                    setFilterGroupCode('');
                    setFilterGroupName('');
                    setFilterSearch('');
                    setFilterInStock(false);
                    setFilterHasPrice(false);
                    setFilterMeta(null);
                    setPage(1);
                    void load(1, pageSize, false, {
                      groupCode: '',
                      groupName: '',
                      search: '',
                      inStock: false,
                      hasPrice: false,
                    });
                  }}
                  className="inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-bold text-rose-700 hover:bg-rose-100"
                >
                  <X className="h-3 w-3" />
                  پاک‌کردن فیلترها
                </button>
              )}
            </div>

            {filterMeta?.filtered && (
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold text-stone-600">
                <span className="rounded-lg bg-emerald-50 px-2.5 py-1 text-emerald-800 border border-emerald-200/70">
                  {filterMeta.total.toLocaleString('fa-IR')} کالا یافت شد
                  {filterMeta.cacheTotal > 0 ? ` از ${filterMeta.cacheTotal.toLocaleString('fa-IR')} کالای کش‌شده` : ''}
                </span>
                {filterMeta.cachedAt && (
                  <span className="text-stone-400">
                    کش:{' '}
                    {new Date(filterMeta.cachedAt).toLocaleTimeString('fa-IR', {
                      hour: '2-digit',
                      minute: '2-digit',
                      timeZone: 'Asia/Tehran',
                    })}
                  </span>
                )}
                {filterMeta.partial && (
                  <span className="rounded-lg bg-amber-50 px-2 py-0.5 text-amber-800 border border-amber-200">
                    کش ناقص (زمان محدود) — «کش تازه» را بزنید
                  </span>
                )}
              </div>
            )}
          </div>
          {filterMeta?.staleWarning && (
            <p className="text-[11px] font-semibold text-amber-700">{filterMeta.staleWarning}</p>
          )}
        </div>
      )}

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

      {tab === 'products' && Object.keys(selectedProducts).length > 0 && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-pink-200 bg-pink-50/70 px-4 py-3 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-[var(--brand-primary)] px-2 text-[11px] font-black text-white">
              {Object.keys(selectedProducts).length.toLocaleString('fa-IR')}
            </span>
            <span className="font-bold text-stone-800">کالای پارسیک انتخاب شده است</span>
            <button
              type="button"
              onClick={() => setSelectedProducts({})}
              className="cursor-pointer rounded-lg px-2 py-1 text-[11px] font-bold text-stone-500 hover:bg-white hover:text-rose-600"
            >
              لغو انتخاب
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {Object.keys(selectedProducts).length === 1 && (
              <button
                type="button"
                onClick={() => openDraftModal('SIMPLE')}
                className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3 text-xs font-bold text-stone-800 transition hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)]"
              >
                <PackagePlus className="h-3.5 w-3.5" />
                ساخت محصول ساده (پیش‌نویس)
              </button>
            )}
            <button
              type="button"
              onClick={() => openDraftModal('VARIABLE')}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl bg-[var(--brand-primary)] px-3.5 text-xs font-bold text-white shadow-sm shadow-pink-500/20 transition hover:bg-[var(--brand-primary-hover)]"
            >
              <Layers className="h-3.5 w-3.5" />
              ساخت محصول متغیر ({Object.keys(selectedProducts).length.toLocaleString('fa-IR')} تنوع)
            </button>
          </div>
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
                const status = String(row.invoiceStatus ?? 'PENDING');
                const sent = status === 'SENT';
                const sending = status === 'SENDING';
                const reviewRequired = status === 'REVIEW_REQUIRED';
                const failed = status === 'FAILED';
                const walletUsed = Number(row.walletUsed ?? 0);
                  const grossAmount = Number(row.grossAmount ?? (Number(row.totalAmount ?? 0) + walletUsed));
                return (
                  <tr key={orderId} className="hover:bg-stone-50/70">
                    <td className="px-4 py-3 font-mono font-bold text-stone-900">{String(row.orderNumber ?? '—')}</td>
                    <td className="px-4 py-3 font-mono text-stone-600" dir="ltr">{String(row.customerPhone ?? '—')}</td>
                    <td className="px-4 py-3 font-bold tabular-nums text-stone-800">
                      <div>{grossAmount.toLocaleString('fa-IR')}</div>
                      {walletUsed > 0 && (
                        <div className="mt-0.5 text-[10px] font-medium text-stone-500">
                          سهم درگاه: {Number(row.totalAmount ?? 0).toLocaleString('fa-IR')} · کیف‌پول: {walletUsed.toLocaleString('fa-IR')}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-lg px-2.5 py-1 text-[10px] font-bold ${
                          sent
                            ? 'bg-emerald-50 text-emerald-700'
                            : failed || reviewRequired
                              ? 'bg-rose-50 text-rose-700'
                              : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        {sent
                          ? 'ثبت‌شده در پارسیک ✓'
                          : reviewRequired
                            ? 'نیاز به بررسی در پارسیک'
                            : failed
                              ? 'ارسال ناموفق'
                              : sending
                                ? 'در حال ارسال…'
                                : 'در انتظار ارسال'}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono text-stone-600">{String(row.externalId ?? '—')}</td>
                    <td className="px-4 py-3 text-left">
                      <button
                        type="button"
                        disabled={pushingId === orderId || sent || sending}
                        onClick={() => void pushInvoice(orderId)}
                        title={
                          reviewRequired
                            ? 'پیش از ارسال مجدد، ثبت‌نشدن فاکتور در پارسیک را چک کنید'
                            : 'ارسال یا استعلام فاکتور در پارسیک'
                        }
                        className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-[var(--brand-primary)] px-3 py-1.5 text-[11px] font-bold text-white transition hover:bg-[var(--brand-primary-hover)] disabled:opacity-50"
                      >
                        <Send className={`h-3 w-3 ${pushingId === orderId ? 'animate-pulse' : ''}`} />
                        {pushingId === orderId
                          ? 'در حال ارسال…'
                          : sent
                            ? 'ثبت شده'
                            : reviewRequired
                              ? 'بررسی و ارسال مجدد'
                              : failed
                                ? 'تلاش مجدد'
                                : 'ارسال به پارسیک'}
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
                {tab === 'products' && (() => {
                  const selectableRows = visibleItems
                    .filter((r) => !getExistingProduct(r))
                    .map(toSelectedRow)
                    .filter((r): r is SelectedParsikRow => Boolean(r));
                  const allPageSelected =
                    selectableRows.length > 0 &&
                    selectableRows.every((r) => Boolean(selectedProducts[r.sku]));
                  return (
                  <>
                    <th className="w-10 px-3 py-3 text-center">
                      <input
                        type="checkbox"
                        aria-label="انتخاب همه کالاهای ثبت‌نشده این صفحه"
                        checked={allPageSelected}
                        disabled={selectableRows.length === 0}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedProducts((prev) => {
                              const next = { ...prev };
                              for (const r of selectableRows) next[r.sku] = r;
                              return next;
                            });
                          } else {
                            setSelectedProducts((prev) => {
                              const next = { ...prev };
                              for (const r of selectableRows) delete next[r.sku];
                              return next;
                            });
                          }
                        }}
                        className="h-4 w-4 cursor-pointer accent-[var(--brand-primary)] disabled:cursor-not-allowed"
                      />
                    </th>
                    <th className="px-3 py-3">کد کالا</th>
                    <th className="px-3 py-3">نام کالا</th>
                    <th className="px-3 py-3">گروه</th>
                    <th className="px-3 py-3">قیمت فروش</th>
                    <th className="px-3 py-3">موجودی</th>
                    <th className="px-3 py-3 text-left">در سایت</th>
                  </>
                  );
                })()}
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
                    <th className="px-4 py-3 text-left">عملیات</th>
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
                    {tab === 'products' && (() => {
                      const info = toSelectedRow(row);
                      const existing = getExistingProduct(row);
                      const isChecked = Boolean(info && selectedProducts[info.sku]);
                      const isCreatingThis = Boolean(info && creatingSingleSku === info.sku);
                      return (
                      <>
                        <td className="px-3 py-3 text-center">
                          <input
                            type="checkbox"
                            aria-label={`انتخاب ${info?.name || ''}`}
                            disabled={!info || Boolean(existing)}
                            checked={isChecked}
                            onChange={() => toggleSelectProduct(row)}
                            className="h-4 w-4 cursor-pointer accent-[var(--brand-primary)] disabled:cursor-not-allowed disabled:opacity-40"
                          />
                        </td>
                        <td className="px-3 py-3 font-mono font-bold text-stone-700">
                          {String(row.fldCodeKala ?? row.Code ?? '—')}
                        </td>
                        <td className="px-3 py-3 font-bold text-stone-900">
                          {String(row.fldNameKala ?? row.Name ?? '—')}
                        </td>
                        <td className="px-3 py-3 text-stone-500">
                          {String(row.fldGroupName ?? row.GroupName ?? '—')}
                        </td>
                        <td className="px-3 py-3 font-bold tabular-nums text-stone-800">
                          {Number(row.sitePrice ?? row.fldFeeForoosh ?? row.RegularPrice ?? 0).toLocaleString('fa-IR')}
                        </td>
                        <td className="px-3 py-3 font-bold tabular-nums text-emerald-700">
                          {Number(row.sumMande ?? row.Few ?? 0).toLocaleString('fa-IR')}
                        </td>
                        <td className="px-3 py-3 text-left whitespace-nowrap">
                          {existing ? (
                            <div className="inline-flex items-center gap-1.5">
                              <span
                                className={`rounded-lg px-2 py-1 text-[10px] font-bold ${
                                  existing.status === 'PUBLISHED'
                                    ? 'bg-emerald-50 text-emerald-700'
                                    : 'bg-amber-50 text-amber-800'
                                }`}
                              >
                                {existing.status === 'PUBLISHED' ? 'منتشرشده' : 'پیش‌نویس'}
                              </span>
                              <a
                                href={`/admin?tab=products&editProduct=${encodeURIComponent(existing.id)}`}
                                className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-[11px] font-bold text-stone-700 transition hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)]"
                              >
                                <ExternalLink className="h-3 w-3" />
                                ویرایش
                              </a>
                            </div>
                          ) : (
                            <button
                              type="button"
                              disabled={!info || isCreatingThis}
                              onClick={() => void createSimpleDraftQuick(row)}
                              className="inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-xl border border-stone-200 bg-white px-2.5 py-1 text-[11px] font-bold text-stone-700 transition hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)] disabled:opacity-50"
                            >
                              <PackagePlus className={`h-3.5 w-3.5 ${isCreatingThis ? 'animate-pulse' : ''}`} />
                              {isCreatingThis ? 'در حال ساخت…' : 'ایجاد پیش‌نویس'}
                            </button>
                          )}
                        </td>
                      </>
                      );
                    })()}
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
                        <td className="px-4 py-3 text-left whitespace-nowrap">
                          {onOpenGroupProducts && (groupCode || groupName !== '—') && (
                            <button
                              type="button"
                              onClick={() => onOpenGroupProducts(groupCode, groupName === '—' ? '' : groupName)}
                              className="inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-xl border border-stone-200 bg-white px-3 py-1 text-[11px] font-bold text-stone-700 transition hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)]"
                            >
                              <Filter className="h-3 w-3" />
                              مشاهده کالاها
                            </button>
                          )}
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
              ? ` از ${clientTotalPages.toLocaleString('fa-IR')} (${(tab === 'products' && filterMeta?.filtered ? filterMeta.total : items.length).toLocaleString('fa-IR')} مورد)`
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

      {/* Modal: Create Simple or Multi-Attribute Variable DRAFT Product from Selected Parsik Rows */}
      {draftModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 backdrop-blur-xs sm:p-6">
          <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between gap-3 border-b border-stone-100 px-5 py-4">
              <div>
                <h4 className="text-sm font-black text-stone-900">
                  {draftMode === 'SIMPLE'
                    ? 'ساخت محصول ساده (پیش‌نویس) از پارسیک'
                    : 'ساخت محصول متغیر چندبعدی (پیش‌نویس) از پارسیک'}
                </h4>
                <p className="mt-0.5 text-[11px] text-stone-500">
                  محصول با وضعیت پیش‌نویس ساخته و قیمت/موجودی آن با پارسیک همگام‌سازی می‌شود.
                </p>
              </div>
              <button
                type="button"
                aria-label="بستن"
                onClick={() => !creatingDraft && setDraftModalOpen(false)}
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl text-stone-500 hover:bg-stone-100 hover:text-stone-900"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-5">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <label className="space-y-1 sm:col-span-2">
                  <span className="text-xs font-bold text-stone-700">عنوان محصول در سایت</span>
                  <input
                    type="text"
                    value={draftTitle}
                    onChange={(e) => setDraftTitle(e.target.value)}
                    className="h-10 w-full rounded-xl border border-stone-200 bg-white px-3 text-base outline-none focus:border-[var(--brand-primary)] sm:text-xs"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-xs font-bold text-stone-700">نوع محصول</span>
                  <select
                    value={draftMode}
                    onChange={(e) => setDraftMode(e.target.value === 'SIMPLE' ? 'SIMPLE' : 'VARIABLE')}
                    className="h-10 w-full rounded-xl border border-stone-200 bg-white px-3 text-xs font-bold outline-none focus:border-[var(--brand-primary)]"
                  >
                    <option value="VARIABLE">متغیر (قد / سایز لباس)</option>
                    <option value="SIMPLE" disabled={draftRows.length > 1}>
                      ساده (تک‌کالا)
                    </option>
                  </select>
                </label>
              </div>

              <div className="overflow-x-auto rounded-2xl border border-stone-200">
                <table className="w-full min-w-[580px] text-right text-xs">
                  <thead className="border-b border-stone-100 bg-stone-50 text-stone-500">
                    <tr>
                      <th className="px-3 py-2.5">کد کالا</th>
                      <th className="px-3 py-2.5">نام در پارسیک</th>
                      {draftMode === 'VARIABLE' && (
                        <>
                          <th className="px-3 py-2.5">قدبندی</th>
                          <th className="px-3 py-2.5">سایز لباس</th>
                        </>
                      )}
                      <th className="px-3 py-2.5">قیمت</th>
                      <th className="px-3 py-2.5">موجودی</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {draftRows.map((row, idx) => (
                      <tr key={row.sku}>
                        <td className="px-3 py-2 font-mono font-bold text-stone-700">{row.sku}</td>
                        <td className="px-3 py-2 text-stone-800">{row.name}</td>
                        {draftMode === 'VARIABLE' && (
                          <>
                            <td className="px-3 py-2">
                              <input
                                type="text"
                                value={row.height}
                                placeholder="مثلاً ۱۴۰"
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setDraftRows((prev) =>
                                    prev.map((item, i) => (i === idx ? { ...item, height: val } : item)),
                                  );
                                }}
                                className="h-8 w-24 rounded-lg border border-stone-200 px-2 text-xs outline-none focus:border-[var(--brand-primary)]"
                              />
                            </td>
                            <td className="px-3 py-2">
                              <input
                                type="text"
                                value={row.clothingSize}
                                placeholder="مثلاً سایز ۱: ۳۸ تا ۴۲"
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setDraftRows((prev) =>
                                    prev.map((item, i) => (i === idx ? { ...item, clothingSize: val } : item)),
                                  );
                                }}
                                className="h-8 w-36 rounded-lg border border-stone-200 px-2 text-xs outline-none focus:border-[var(--brand-primary)]"
                              />
                            </td>
                          </>
                        )}
                        <td className="px-3 py-2 font-bold tabular-nums text-stone-700">
                          {row.sitePrice.toLocaleString('fa-IR')}
                        </td>
                        <td className="px-3 py-2 font-bold tabular-nums text-emerald-700">
                          {row.stock.toLocaleString('fa-IR')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 border-t border-stone-100 bg-stone-50/70 px-5 py-3.5">
              <button
                type="button"
                disabled={creatingDraft}
                onClick={() => setDraftModalOpen(false)}
                className="h-10 cursor-pointer rounded-xl border border-stone-200 bg-white px-4 text-xs font-bold text-stone-700 hover:bg-stone-100 disabled:opacity-50"
              >
                انصراف
              </button>
              <button
                type="button"
                disabled={creatingDraft}
                onClick={() => void submitDraftModal()}
                className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl bg-[var(--brand-primary)] px-5 text-xs font-bold text-white shadow-sm shadow-pink-500/20 transition hover:bg-[var(--brand-primary-hover)] disabled:opacity-50"
              >
                <PlusCircle className={`h-4 w-4 ${creatingDraft ? 'animate-spin' : ''}`} />
                {creatingDraft ? 'در حال ساخت و همگام‌سازی…' : 'ساخت پیش‌نویس و همگام‌سازی'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
