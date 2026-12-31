'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  FileSpreadsheet,
  FolderOpen,
  ImagePlus,
  Loader2,
  RefreshCw,
  RotateCcw,
  Ruler,
  Search,
  SlidersHorizontal,
  Sparkles,
  Square,
  Star,
  Upload,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { CustomSelect } from '@/components/admin/CustomSelect';
import { readAdminCacheSection, writeAdminCacheSection } from '@/lib/admin-cache';
import { toEnglishSlug } from '@/lib/persian-slug';
import { readSpreadsheetFile } from '@/lib/xlsx-reader';
import {
  applyAutoSplitToProduct,
  compressImageToWebp,
  DEFAULT_AUTO_SPLIT_RULES,
  expandClothingSizeOptions,
  extractImageFolders,
  matchFoldersToProducts,
  normalizeDigits,
  parseExcelProducts,
  simplifyClothingSizeLabel,
  type AutoSplitRules,
  type ExcelGroupedProduct,
  type ImageFolderEntry,
} from '@/lib/excel-product-parser';
import {
  VariantRangeBuilderModal,
  type RangeDimension,
} from '@/components/admin/VariantRangeBuilderModal';

type WizardStep = 1 | 2 | 3 | 4;

interface ImportReportRow {
  groupKey: string;
  title: string;
  status: 'pending' | 'uploading' | 'creating' | 'created' | 'exists' | 'error';
  message?: string;
  productId?: string;
  uploadedImages?: number;
  variantsCount?: number;
  categories?: string[];
}

const WIZARD_STORAGE_KEY = 'charghad_parsik_excel_wizard_v1';
const AUTO_RULES_STORAGE_KEY = 'charghad_auto_split_rules_v2';

function loadAutoSplitRules(): AutoSplitRules {
  if (typeof window === 'undefined') return DEFAULT_AUTO_SPLIT_RULES;
  try {
    const raw = window.localStorage.getItem(AUTO_RULES_STORAGE_KEY);
    if (!raw) return DEFAULT_AUTO_SPLIT_RULES;
    const parsed = JSON.parse(raw) as Partial<AutoSplitRules>;
    return {
      enabled: parsed.enabled !== false,
      expandFreeSize: parsed.expandFreeSize !== false,
      expandPackedSizes: parsed.expandPackedSizes !== false,
      expandHeightRanges: parsed.expandHeightRanges !== false,
      expandMultiHeightFreeSize: parsed.expandMultiHeightFreeSize !== false,
      expandNumberedSizes: parsed.expandNumberedSizes !== false,
      garmentSizeStep: parsed.garmentSizeStep === 1 ? 1 : 2,
      chadorHeightStep: parsed.chadorHeightStep === 10 ? 10 : 5,
      abayaHeightStep: parsed.abayaHeightStep === 5 ? 5 : 10,
    };
  } catch {
    return DEFAULT_AUTO_SPLIT_RULES;
  }
}

function dedupeVariantRows<T extends { height: string; clothingSize: string }>(rows: T[]): T[] {
  const seen = new Set<string>();
  const out: T[] = [];
  for (const r of rows) {
    const h = normalizeDigits(r.height || '').replace(/\s+/g, ' ').trim();
    const s = normalizeDigits(r.clothingSize || '').replace(/\s+/g, ' ').trim();
    const key = `${h}||${s}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(r);
  }
  return out;
}

interface WizardPersistedState {
  step: WizardStep;
  fileName: string;
  sheetName: string;
  rawRowCount: number;
  products: ExcelGroupedProduct[];
  selectedGroupCode: string;
  selectedGroupName: string;
  matchDone: boolean;
  matchMeta: {
    cacheTotal: number;
    groupPoolSize: number;
    cachedAt: string | null;
    partial: boolean;
  } | null;
  reportRows: ImportReportRow[];
  savedAt: string;
}

// Module-level memory cache preserves full state including File[] & object URL previews across admin tab switches
let wizardMemoryCache: (WizardPersistedState & { folders: ImageFolderEntry[] }) | null = null;

const VALID_PARSIK_SKU_RE = /^\d+(?:[-_][a-zA-Z0-9-]+)?$/;

function extractBaseSku(sku: string): string {
  const s = (sku || '').trim();
  if (/^\d+$/.test(s)) return s;
  const m = s.match(/^(\d+)[-–—_:/].+$/);
  return m ? m[1] : '';
}

function buildVariantSuffix(height: string, clothingSize: string): string {
  const parts: string[] = [];
  const normH = normalizeDigits(height).match(/\d+/);
  const normS = normalizeDigits(clothingSize);
  if (/فری/.test(normS)) {
    parts.push('free');
  } else {
    // Support combined numbered labels like "سایز ۱ - ۳۸" -> s1-38
    const combo = normS.match(/(?:سایز|س)\s*(\d+)\s*[-–—·]\s*(\d+)/);
    if (combo) {
      parts.push(`s${combo[1]}-${combo[2]}`);
    } else {
      const sm = normS.match(/(?:سایز|س)\s*(\d+)/);
      if (sm) parts.push(`s${sm[1]}`);
    }
  }
  if (normH) parts.push(normH[0]);
  return parts.join('-') || 'v';
}

/**
 * Flags rows where the same Parsik base SKU is assigned to different numbered size groups
 * (e.g. سایز ۱ and سایز ۲ both pointing to 17396 on شومیز وست ریما), ignoring legitimate
 * single-range auto-expansions (like سایز ۱ - ۳۸/۴۰/۴۲ all sharing 23118).
 */
function findDuplicateSizeGroupRows(
  variants: Array<{ rowKey: string; clothingSize: string; selectedSku: string }>,
): Set<string> {
  const bySku = new Map<string, Array<{ rowKey: string; sGroup: string }>>();
  for (const v of variants) {
    const base = extractBaseSku(v.selectedSku);
    if (!base) continue;
    const normS = normalizeDigits(v.clothingSize || '').trim();
    const gm = normS.match(/^(?:سایز|س)\s*([1-9])(?:\s*$|(?:\s*[-–—·]\s*\d+))/);
    if (!gm) continue;
    const list = bySku.get(base) ?? [];
    list.push({ rowKey: v.rowKey, sGroup: gm[1] });
    bySku.set(base, list);
  }
  const flagged = new Set<string>();
  for (const list of bySku.values()) {
    const distinctGroups = new Set(list.map((x) => x.sGroup));
    if (distinctGroups.size >= 2) {
      for (const item of list) flagged.add(item.rowKey);
    }
  }
  return flagged;
}

function loadInitialWizardState(): (WizardPersistedState & { folders: ImageFolderEntry[]; restoredFromStorage: boolean }) | null {
  if (wizardMemoryCache) {
    return { ...wizardMemoryCache, restoredFromStorage: false };
  }
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(WIZARD_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<WizardPersistedState>;
    if (!parsed || !Array.isArray(parsed.products) || parsed.products.length === 0) return null;
    const safeStep: WizardStep =
      parsed.step === 2 || parsed.step === 3 || parsed.step === 4 ? parsed.step : 1;
    const normalizedReport: ImportReportRow[] = Array.isArray(parsed.reportRows)
      ? parsed.reportRows.map((row) =>
          row.status === 'creating' || row.status === 'uploading' || row.status === 'pending'
            ? {
                ...row,
                status: 'error',
                message: 'فرآیند قبلی ناتمام ماند (صفحه بسته یا قطع شد). وضعیت محصول را در لیست محصولات چک کنید یا دوباره تلاش کنید.',
              }
            : row,
        )
      : [];
    // Also shorten any verbose clothing-size labels restored from earlier sessions
    const cleanedProducts: ExcelGroupedProduct[] = parsed.products.map((p) => {
      const nextSpecs = { ...(p.specs || {}) };
      const nextVariants = p.variants.map((v) => {
        const raw = (v.clothingSize || '').replace(/\s+/g, ' ').trim();
        const short = simplifyClothingSizeLabel(raw);
        if (raw && short !== raw) {
          const curGuide = nextSpecs['راهنمای سایز'] || '';
          if (!curGuide.includes(raw)) {
            nextSpecs['راهنمای سایز'] = curGuide ? `${curGuide} · ${raw}` : raw;
          }
        }
        return short !== v.clothingSize
          ? { ...v, clothingSize: short, rawClothingSize: v.rawClothingSize || raw }
          : v;
      });
      return { ...p, specs: nextSpecs, variants: dedupeVariantRows(nextVariants) };
    });
    return {
      step: safeStep,
      fileName: typeof parsed.fileName === 'string' ? parsed.fileName : '',
      sheetName: typeof parsed.sheetName === 'string' ? parsed.sheetName : '',
      rawRowCount: Number(parsed.rawRowCount ?? 0) || 0,
      products: cleanedProducts,
      selectedGroupCode: typeof parsed.selectedGroupCode === 'string' ? parsed.selectedGroupCode : '',
      selectedGroupName: typeof parsed.selectedGroupName === 'string' ? parsed.selectedGroupName : '',
      matchDone: Boolean(parsed.matchDone),
      matchMeta: parsed.matchMeta ?? null,
      reportRows: normalizedReport,
      savedAt: typeof parsed.savedAt === 'string' ? parsed.savedAt : '',
      folders: [],
      restoredFromStorage: true,
    };
  } catch {
    return null;
  }
}

export function AdminParsikExcelWizard({
  apiBase,
  token,
}: {
  apiBase: string;
  token: string;
}) {
  const initialRef = useRef<ReturnType<typeof loadInitialWizardState> | undefined>(undefined);
  if (initialRef.current === undefined) {
    initialRef.current = loadInitialWizardState();
  }
  const init = initialRef.current;

  const [step, setStep] = useState<WizardStep>(init?.step ?? 1);
  const [fileName, setFileName] = useState(init?.fileName ?? '');
  const [sheetName, setSheetName] = useState(init?.sheetName ?? '');
  const [rawRowCount, setRawRowCount] = useState(init?.rawRowCount ?? 0);
  const [products, setProducts] = useState<ExcelGroupedProduct[]>(init?.products ?? []);
  const [folders, setFolders] = useState<ImageFolderEntry[]>(init?.folders ?? []);
  const [restoredFromStorage, setRestoredFromStorage] = useState(Boolean(init?.restoredFromStorage));
  const [parsing, setParsing] = useState(false);

  // Parsik group selector (reuses cached groups)
  const [groupOptions, setGroupOptions] = useState<Array<{ code: string; name: string }>>([]);
  const [selectedGroupCode, setSelectedGroupCode] = useState(init?.selectedGroupCode ?? '');
  const [selectedGroupName, setSelectedGroupName] = useState(init?.selectedGroupName ?? '');
  const [loadingGroups, setLoadingGroups] = useState(false);

  // SKU Matching state
  const [matching, setMatching] = useState(false);
  const [matchDone, setMatchDone] = useState(Boolean(init?.matchDone));
  const [matchMeta, setMatchMeta] = useState<{
    cacheTotal: number;
    groupPoolSize: number;
    cachedAt: string | null;
    partial: boolean;
  } | null>(init?.matchMeta ?? null);
  const [skuSearchRow, setSkuSearchRow] = useState<{ groupKey: string; rowKey: string; query: string } | null>(null);
  const [skuSearchResults, setSkuSearchResults] = useState<
    Array<{
      sku: string;
      name: string;
      groupName: string;
      sitePrice: number;
      stock: number;
      alreadyOnSite: { id: string; title: string; slug: string; status: string } | null;
    }>
  >([]);
  const [skuSearching, setSkuSearching] = useState(false);

  // Import execution state
  const [importing, setImporting] = useState(false);
  const [reportRows, setReportRows] = useState<ImportReportRow[]>(init?.reportRows ?? []);
  const [rangeModal, setRangeModal] = useState<{
    mode: 'row' | 'product';
    groupKey: string;
    rowKey?: string;
    productTitle: string;
    initialDimension?: RangeDimension;
    initialFrom?: number;
    initialTo?: number;
    initialStep?: number;
  } | null>(null);
  const [autoRules, setAutoRules] = useState<AutoSplitRules>(DEFAULT_AUTO_SPLIT_RULES);
  const [rulesPanelOpen, setRulesPanelOpen] = useState(false);
  const [collapsedGroups, setCollapsedGroups] = useState<Set<string>>(() => new Set());

  useEffect(() => {
    setAutoRules(loadAutoSplitRules());
  }, []);

  const updateAutoRules = (patch: Partial<AutoSplitRules>) => {
    setAutoRules((prev) => {
      const next = { ...prev, ...patch };
      try {
        window.localStorage.setItem(AUTO_RULES_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const folderInputRef = useRef<HTMLInputElement | null>(null);

  // Attach webkitdirectory cleanly via DOM ref so TypeScript stays strict
  useEffect(() => {
    const el = folderInputRef.current;
    if (el) {
      el.setAttribute('webkitdirectory', '');
      el.setAttribute('directory', '');
    }
  }, [step]);

  // Persist wizard state in BOTH module memory (keeps image File[] across admin tab switches)
  // and sessionStorage (survives accidental full-page navigation / browser Back / refresh).
  useEffect(() => {
    if (products.length === 0 && !fileName && folders.length === 0) {
      return;
    }
    const snapshot: WizardPersistedState = {
      step,
      fileName,
      sheetName,
      rawRowCount,
      products,
      selectedGroupCode,
      selectedGroupName,
      matchDone,
      matchMeta,
      reportRows,
      savedAt: new Date().toISOString(),
    };
    wizardMemoryCache = { ...snapshot, folders };
    try {
      window.sessionStorage.setItem(WIZARD_STORAGE_KEY, JSON.stringify(snapshot));
    } catch {
      // sessionStorage quota or privacy mode — module memory cache still preserves state within session
    }
  }, [
    step,
    fileName,
    sheetName,
    rawRowCount,
    products,
    folders,
    selectedGroupCode,
    selectedGroupName,
    matchDone,
    matchMeta,
    reportRows,
  ]);

  const clearWizardSession = () => {
    for (const folder of folders) {
      for (const u of folder.previews) URL.revokeObjectURL(u);
    }
    wizardMemoryCache = null;
    try {
      window.sessionStorage.removeItem(WIZARD_STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
    setStep(1);
    setFileName('');
    setSheetName('');
    setRawRowCount(0);
    setProducts([]);
    setFolders([]);
    setRestoredFromStorage(false);
    setMatchDone(false);
    setMatchMeta(null);
    setReportRows([]);
    toast.info('نشست قبلی پاک شد؛ می‌توانید فایل جدیدی انتخاب کنید.');
  };

  // Load Parsik groups once for focused SKU matching
  useEffect(() => {
    let cancelled = false;
    const extract = (raw: Record<string, unknown>[]) =>
      raw
        .map((r) => ({
          code: String(r.codeGroup ?? r.fldCodeGroup ?? r.fldCode ?? '').trim(),
          name: String(r.nameGroup ?? r.fldGroupName ?? r.fldName ?? '').trim(),
        }))
        .filter((g) => g.code !== '' || g.name !== '');

    const loadGroups = async () => {
      const idb = await readAdminCacheSection<{ items?: Record<string, unknown>[]; hasLoaded?: boolean }>('parsik:groups');
      if (cancelled) return;
      if (idb?.hasLoaded && Array.isArray(idb.items) && idb.items.length > 0) {
        setGroupOptions(extract(idb.items));
        return;
      }
      setLoadingGroups(true);
      try {
        const res = await fetch(`${apiBase}/admin/parsik/groups`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await res.json().catch(() => ({}));
        if (!cancelled && res.ok && data.status !== false && Array.isArray(data.items)) {
          const items = data.items as Record<string, unknown>[];
          void writeAdminCacheSection('parsik:groups', {
            items,
            hasLoaded: true,
            page: 1,
            pageSize: 20,
          });
          setGroupOptions(extract(items));
        }
      } catch {
        // non-fatal
      } finally {
        if (!cancelled) setLoadingGroups(false);
      }
    };
    void loadGroups();
    return () => {
      cancelled = true;
    };
  }, [apiBase, token]);

  const folderByKey = useMemo(() => {
    const map = new Map<string, ImageFolderEntry>();
    for (const f of folders) map.set(f.key, f);
    return map;
  }, [folders]);

  const stats = useMemo(() => {
    const included = products.filter((p) => p.included);
    const totalRows = products.reduce((acc, p) => acc + p.variants.length, 0);
    const warnedProducts = products.filter((p) => p.warnings.length > 0).length;
    const matchedFolders = products.filter((p) => Boolean(p.matchedFolderKey)).length;
    const linkedSkus = included.reduce(
      (acc, p) => acc + p.variants.filter((v) => VALID_PARSIK_SKU_RE.test(v.selectedSku.trim())).length,
      0,
    );
    const includedVariants = included.reduce((acc, p) => acc + p.variants.length, 0);
    const expandedProducts = products.filter((p) => Boolean(p.preExpandSnapshot)).length;
    const allCollapsed = products.length > 0 && products.every((p) => collapsedGroups.has(p.groupKey));
    return {
      included: included.length,
      totalRows,
      warnedProducts,
      matchedFolders,
      linkedSkus,
      includedVariants,
      expandedProducts,
      allCollapsed,
    };
  }, [products, collapsedGroups]);

  const handleExcelUpload = async (file: File | null) => {
    if (!file) return;
    setParsing(true);
    try {
      const sheet = await readSpreadsheetFile(file, 0);
      const parsed = parseExcelProducts(sheet.rows);
      if (parsed.products.length === 0) {
        toast.error('هیچ محصول معتبری در شیت اول فایل پیدا نشد.');
        return;
      }
      const nextProducts =
        folders.length > 0 ? matchFoldersToProducts(parsed.products, folders) : parsed.products;
      setFileName(file.name);
      setSheetName(sheet.sheetName);
      setRawRowCount(parsed.rawRowCount);
      setProducts(nextProducts);
      setMatchDone(false);
      setReportRows([]);
      toast.success(
        `${nextProducts.length.toLocaleString('fa-IR')} محصول (${parsed.rawRowCount.toLocaleString('fa-IR')} ردیف) از شیت «${sheet.sheetName}» خوانده شد.`,
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'خواندن فایل اکسل ناموفق بود.');
    } finally {
      setParsing(false);
    }
  };

  const handleFolderPick = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    for (const old of folders) {
      for (const u of old.previews) URL.revokeObjectURL(u);
    }
    const extracted = extractImageFolders(fileList);
    if (extracted.length === 0) {
      toast.error('هیچ فایل تصویری (jpg, png, webp) داخل پوشه انتخاب‌شده یافت نشد.');
      return;
    }
    setFolders(extracted);
    setProducts((prev) => matchFoldersToProducts(prev, extracted));
    const totalImages = extracted.reduce((acc, f) => acc + f.files.length, 0);
    toast.success(
      `${extracted.length.toLocaleString('fa-IR')} پوشه تصویر (${totalImages.toLocaleString('fa-IR')} عکس) شناسایی و به محصولات متصل شد.`,
    );
  };

  const updateProduct = (groupKey: string, patch: Partial<ExcelGroupedProduct>) => {
    setProducts((prev) => prev.map((p) => (p.groupKey === groupKey ? { ...p, ...patch } : p)));
  };

  const removeImageFromFolder = (folderKey: string, imgIdx: number, productGroupKey: string) => {
    setFolders((prev) =>
      prev.map((f) => {
        if (f.key !== folderKey) return f;
        const removedUrl = f.previews[imgIdx];
        if (removedUrl) URL.revokeObjectURL(removedUrl);
        return {
          ...f,
          files: f.files.filter((_, i) => i !== imgIdx),
          previews: f.previews.filter((_, i) => i !== imgIdx),
        };
      }),
    );
    updateProduct(productGroupKey, { primaryImageIndex: 0 });
  };

  const runParsikMatching = async (forceRefresh = false) => {
    const activeProducts = products.filter((p) => p.included);
    const allRows = activeProducts.flatMap((p) =>
      p.variants.map((v) => ({
        rowKey: v.rowKey,
        title: p.originalTitle,
        fabric: p.fabric,
        size: v.clothingSize,
        height: v.height,
        price: v.excelPrice,
      })),
    );
    if (allRows.length === 0) {
      toast.error('هیچ محصول فعالی برای تطبیق وجود ندارد.');
      return;
    }

    setMatching(true);
    try {
      const resultMap = new Map<
        string,
        {
          searchedAllCatalog: boolean;
          candidates: ExcelGroupedProduct['variants'][number]['candidates'];
        }
      >();

      const batchSize = 100;
      let latestMeta: typeof matchMeta = null;
      for (let i = 0; i < allRows.length; i += batchSize) {
        const chunk = allRows.slice(i, i + batchSize);
        const res = await fetch(`${apiBase}/admin/parsik/match-candidates`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            groupCode: selectedGroupCode,
            groupName: selectedGroupName,
            refresh: forceRefresh && i === 0,
            limit: 5,
            rows: chunk,
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || data.status === false) {
          toast.error(data.message || 'تطبیق با کاتالوگ پارسیک ناموفق بود.');
          return;
        }
        latestMeta = {
          cacheTotal: Number(data.cacheTotal ?? 0) || 0,
          groupPoolSize: Number(data.groupPoolSize ?? 0) || 0,
          cachedAt: typeof data.cachedAt === 'string' ? data.cachedAt : null,
          partial: Boolean(data.partial),
        };
        const rowsRes = Array.isArray(data.results) ? data.results : [];
        for (const rr of rowsRes) {
          const obj = rr as {
            rowKey?: string;
            searchedAllCatalog?: boolean;
            candidates?: ExcelGroupedProduct['variants'][number]['candidates'];
          };
          if (obj.rowKey) {
            resultMap.set(obj.rowKey, {
              searchedAllCatalog: Boolean(obj.searchedAllCatalog),
              candidates: Array.isArray(obj.candidates) ? obj.candidates : [],
            });
          }
        }
      }

      setMatchMeta(latestMeta);
      setMatchDone(true);
      let autoMatched = 0;
      let autoSplitCount = 0;
      const nextProducts = products.map((p) => {
        const mapped: ExcelGroupedProduct = {
          ...p,
          variants: p.variants.map((v) => {
            const found = resultMap.get(v.rowKey);
            if (!found) return v;
            const best = found.candidates[0];
            const shouldAutoPick = Boolean(best && best.score >= 55 && !v.selectedSku);
            if (shouldAutoPick) autoMatched++;
            if (v.selectedSku) {
              return { ...v, candidates: found.candidates, searchedAllCatalog: found.searchedAllCatalog };
            }
            if (shouldAutoPick && best) {
              return {
                ...v,
                candidates: found.candidates,
                searchedAllCatalog: found.searchedAllCatalog,
                selectedSku: best.sku,
                matchedName: best.name,
                matchedPrice: best.sitePrice,
                matchedStock: best.stock,
                matchedScore: best.score,
                alreadyOnSite: best.alreadyOnSite,
              };
            }
            return {
              ...v,
              candidates: found.candidates,
              searchedAllCatalog: found.searchedAllCatalog,
            };
          }),
        };
        if (autoRules.enabled && mapped.included) {
          const splitRes = applyAutoSplitToProduct(mapped, autoRules);
          if (splitRes.expanded) autoSplitCount++;
          return splitRes.product;
        }
        return mapped;
      });
      setProducts(nextProducts);
      toast.success(
        autoSplitCount > 0
          ? `تطبیق انجام شد (${autoMatched.toLocaleString('fa-IR')} تنوع متصل) و ${autoSplitCount.toLocaleString('fa-IR')} محصول به‌صورت خودکار تفکیک شدند.`
          : `تطبیق انجام شد: ${autoMatched.toLocaleString('fa-IR')} تنوع با اطمینان بالا به کد کالا متصل شد. لطفاً ردیف‌ها را بررسی کنید.`,
      );
    } catch {
      toast.error('خطا در ارتباط با سرور هنگام تطبیق با پارسیک.');
    } finally {
      setMatching(false);
    }
  };

  const runAutoSplitAllNow = () => {
    let splitCount = 0;
    const nextProducts = products.map((p) => {
      if (!p.included) return p;
      const res = applyAutoSplitToProduct(p, autoRules);
      if (res.expanded) splitCount++;
      return res.product;
    });
    setProducts(nextProducts);
    if (splitCount > 0) {
      toast.success(`${splitCount.toLocaleString('fa-IR')} محصول بر اساس قوانین خودکار تفکیک شدند.`);
    } else {
      toast.info('ردیف جدیدی برای تفکیک خودکار یافت نشد.');
    }
  };

  const selectAllProducts = () => {
    setProducts((prev) => prev.map((p) => ({ ...p, included: true })));
  };

  const deselectAllProducts = () => {
    setProducts((prev) => prev.map((p) => ({ ...p, included: false })));
  };

  const toggleGroupCollapse = (groupKey: string) => {
    setCollapsedGroups((prev) => {
      const next = new Set(prev);
      if (next.has(groupKey)) next.delete(groupKey);
      else next.add(groupKey);
      return next;
    });
  };

  const expandAllGroups = () => setCollapsedGroups(new Set());

  const collapseAllGroups = () => {
    setCollapsedGroups(new Set(products.map((p) => p.groupKey)));
  };

  const undoAutoSplitForProduct = (groupKey: string) => {
    setProducts((prev) =>
      prev.map((p) => {
        if (p.groupKey !== groupKey || !p.preExpandSnapshot) return p;
        return {
          ...p,
          variants: p.preExpandSnapshot,
          preExpandSnapshot: undefined,
          autoSplitApplied: false,
        };
      }),
    );
    toast.info('تنوع‌های این محصول به حالت قبل از تفکیک خودکار بازگردانده شدند.');
  };

  const undoAutoSplitAll = () => {
    const restorable = products.filter((p) => Boolean(p.preExpandSnapshot)).length;
    if (restorable === 0) {
      toast.info('هیچ محصولی برای بازگردانی وجود ندارد.');
      return;
    }
    setProducts((prev) =>
      prev.map((p) =>
        p.preExpandSnapshot
          ? {
              ...p,
              variants: p.preExpandSnapshot,
              preExpandSnapshot: undefined,
              autoSplitApplied: false,
            }
          : p,
      ),
    );
    toast.success(`${restorable.toLocaleString('fa-IR')} محصول به حالت قبل از تفکیک بازگردانده شدند.`);
  };

  const expandRowIntoSizes = (groupKey: string, rowKey: string, targetSizes: string[]) => {
    if (targetSizes.length < 2) return;
    setProducts((prev) =>
      prev.map((p) => {
        if (p.groupKey !== groupKey) return p;
        const idx = p.variants.findIndex((v) => v.rowKey === rowKey);
        if (idx < 0) return p;
        const snapshot = p.preExpandSnapshot ?? p.variants;
        const src = p.variants[idx];
        const baseSku = extractBaseSku(src.selectedSku) || src.selectedSku.trim();
        const expanded = targetSizes.map((sizeLabel, sIdx) => ({
          ...src,
          rowKey: `${src.rowKey}-exp-${sIdx}-${Date.now()}`,
          clothingSize: sizeLabel,
          rawClothingSize: undefined,
          selectedSku: baseSku,
          autoExpanded: true,
          warnings: src.warnings.filter((w) => !w.includes('دو سایز')),
        }));
        const nextVariants = dedupeVariantRows([
          ...p.variants.slice(0, idx),
          ...expanded,
          ...p.variants.slice(idx + 1),
        ]);
        return {
          ...p,
          type: 'VARIABLE',
          variants: nextVariants,
          preExpandSnapshot: snapshot,
          autoSplitApplied: true,
        };
      }),
    );
    toast.success(`این ردیف به ${targetSizes.length.toLocaleString('fa-IR')} سایز مجزا تفکیک شد (${targetSizes[0]} تا ${targetSizes[targetSizes.length - 1]}).`);
  };

  const applyRangeToWizard = (values: string[], dimension: RangeDimension) => {
    if (!rangeModal || values.length === 0) return;
    let addedInfo = '';
    let collapsedMultiSkuWarning = false;
    setProducts((prev) =>
      prev.map((p) => {
        if (p.groupKey !== rangeModal.groupKey) return p;
        const snapshot = p.preExpandSnapshot ?? p.variants;

        if (rangeModal.mode === 'row' && rangeModal.rowKey) {
          const idx = p.variants.findIndex((v) => v.rowKey === rangeModal.rowKey);
          if (idx < 0) return p;
          const src = p.variants[idx];
          const baseSku = extractBaseSku(src.selectedSku) || src.selectedSku.trim();
          const expanded = values.map((val, i) => ({
            ...src,
            rowKey: `${src.rowKey}-rng-${i}-${Date.now()}`,
            height: dimension === 'height' ? val : src.height,
            clothingSize: dimension === 'size' ? val : src.clothingSize,
            rawClothingSize: dimension === 'size' ? undefined : src.rawClothingSize,
            selectedSku: baseSku,
            autoExpanded: true,
            warnings: src.warnings.filter((w) => !w.includes('دو سایز')),
          }));
          const deduped = dedupeVariantRows([
            ...p.variants.slice(0, idx),
            ...expanded,
            ...p.variants.slice(idx + 1),
          ]);
          addedInfo = `${deduped.length.toLocaleString('fa-IR')} ردیف یکتا`;
          return {
            ...p,
            type: 'VARIABLE',
            variants: deduped,
            preExpandSnapshot: snapshot,
            autoSplitApplied: true,
          };
        }

        // mode === 'product': keep unique base rows along the OTHER dimension first so repeated clicks
        // NEVER multiply exponentially (e.g. 6 -> 36 -> 216!).
        const seenOther = new Set<string>();
        const skusByOther = new Map<string, Set<string>>();
        const seeds: typeof p.variants = [];
        for (const row of p.variants) {
          const otherKey = normalizeDigits(dimension === 'height' ? row.clothingSize : row.height)
            .replace(/\s+/g, ' ')
            .trim();
          const rowBaseSku = extractBaseSku(row.selectedSku) || row.selectedSku.trim();
          if (rowBaseSku) {
            const skuSet = skusByOther.get(otherKey) ?? new Set<string>();
            skuSet.add(rowBaseSku);
            skusByOther.set(otherKey, skuSet);
          }
          if (seenOther.has(otherKey)) continue;
          seenOther.add(otherKey);
          seeds.push(row);
        }
        for (const skuSet of skusByOther.values()) {
          if (skuSet.size > 1) {
            collapsedMultiSkuWarning = true;
            break;
          }
        }

        const stamp = Date.now();
        const expanded = seeds.flatMap((src, sIdx) => {
          const baseSku = extractBaseSku(src.selectedSku) || src.selectedSku.trim();
          return values.map((val, vIdx) => ({
            ...src,
            rowKey: `${src.rowKey}-mx-${sIdx}-${vIdx}-${stamp}`,
            height: dimension === 'height' ? val : src.height,
            clothingSize: dimension === 'size' ? val : src.clothingSize,
            rawClothingSize: dimension === 'size' ? undefined : src.rawClothingSize,
            selectedSku: baseSku,
            autoExpanded: true,
            warnings: src.warnings.filter((w) => !w.includes('دو سایز')),
          }));
        });

        // Merge with any existing rows while strictly deduplicating by (height, clothingSize)
        const deduped = dedupeVariantRows([...p.variants, ...expanded]);
        addedInfo = `${deduped.length.toLocaleString('fa-IR')} ترکیب یکتا`;
        return {
          ...p,
          type: 'VARIABLE',
          variants: deduped,
          preExpandSnapshot: snapshot,
          autoSplitApplied: true,
        };
      }),
    );
    if (collapsedMultiSkuWarning) {
      toast.warning(
        `بازه ${dimension === 'height' ? 'قدبندی' : 'سایز لباس'} اعمال شد (${addedInfo}) — توجه: این محصول چند کد پارسیک متفاوت داشت؛ برای حفظ دقیق هر کد از «بازگردانی» و دکمه «تفکیک خودکار همه» استفاده کنید.`,
      );
    } else {
      toast.success(
        `گزینه‌های ${dimension === 'height' ? 'قدبندی' : 'سایز لباس'} اعمال شد${addedInfo ? ` (${addedInfo})` : ''} — ردیف‌های تکراری خودکار حذف می‌شوند.`,
      );
    }
  };

  const applyCandidateToRow = (
    groupKey: string,
    rowKey: string,
    candidate: {
      sku: string;
      name: string;
      sitePrice: number;
      stock: number;
      score?: number;
      alreadyOnSite?: { id: string; title: string; slug: string; status: string } | null;
    } | null,
    manualSku?: string,
  ) => {
    setProducts((prev) =>
      prev.map((p) => {
        if (p.groupKey !== groupKey) return p;
        return {
          ...p,
          variants: p.variants.map((v) => {
            if (v.rowKey !== rowKey) return v;
            if (!candidate) {
              return {
                ...v,
                selectedSku: manualSku !== undefined ? manualSku.trim() : '',
                matchedName: '',
                matchedPrice: 0,
                matchedStock: 0,
                matchedScore: 0,
                alreadyOnSite: null,
              };
            }
            return {
              ...v,
              selectedSku: candidate.sku,
              matchedName: candidate.name,
              matchedPrice: candidate.sitePrice,
              matchedStock: candidate.stock,
              matchedScore: candidate.score ?? 100,
              alreadyOnSite: candidate.alreadyOnSite ?? null,
            };
          }),
        };
      }),
    );
  };

  const searchManualSku = async () => {
    if (!skuSearchRow || !skuSearchRow.query.trim()) return;
    setSkuSearching(true);
    try {
      const qs = new URLSearchParams({
        search: skuSearchRow.query.trim(),
        count: '20',
        page: '1',
      });
      const res = await fetch(`${apiBase}/admin/parsik/products?${qs.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.status === false || !Array.isArray(data.items)) {
        toast.error(data.message || 'جستجو در کاتالوگ پارسیک انجام نشد.');
        setSkuSearchResults([]);
        return;
      }
      setSkuSearchResults(
        (data.items as Record<string, unknown>[]).map((item) => ({
          sku: String(item.fldCodeKala ?? item.Code ?? '').trim(),
          name: String(item.fldNameKala ?? item.Name ?? '').trim(),
          groupName: String(item.fldGroupName ?? item.GroupName ?? '').trim(),
          sitePrice: Number(item.sitePrice ?? item.fldFeeForoosh ?? 0) || 0,
          stock: Math.max(0, Number(item.sumMande ?? item.Few ?? 0) || 0),
          alreadyOnSite:
            item.existingProduct && typeof item.existingProduct === 'object'
              ? (item.existingProduct as { id: string; title: string; slug: string; status: string })
              : null,
        })),
      );
    } catch {
      toast.error('خطا در جستجوی دستی کد کالا.');
    } finally {
      setSkuSearching(false);
    }
  };

  const runImport = async () => {
    const queue = products.filter(
      (p) => p.included && p.variants.some((v) => VALID_PARSIK_SKU_RE.test(v.selectedSku.trim())),
    );
    if (queue.length === 0) {
      toast.error('حداقل یک محصول با کد کالای عددی (SKU) انتخاب‌شده لازم است.');
      return;
    }

    setStep(4);
    setImporting(true);
    setReportRows(
      queue.map((p) => ({
        groupKey: p.groupKey,
        title: p.title,
        status: 'pending',
      })),
    );

    const patchReport = (groupKey: string, patch: Partial<ImportReportRow>) => {
      setReportRows((prev) => prev.map((r) => (r.groupKey === groupKey ? { ...r, ...patch } : r)));
    };

    for (const product of queue) {
      // Keep ALL variants even when multiple sizes/heights share the same Parsik SKU!
      // Assign clean unique sub-SKUs (e.g. 23173-s1-150, 23173-s1-160) so every variant stays separate & synced to 23173.
      const validVariants = product.variants.filter((v) => VALID_PARSIK_SKU_RE.test(v.selectedSku.trim()));
      const skuFreq = new Map<string, number>();
      for (const v of validVariants) {
        const s = v.selectedSku.trim();
        skuFreq.set(s, (skuFreq.get(s) ?? 0) + 1);
      }
      const usedInProduct = new Set<string>();
      const preparedVariants = validVariants.map((v) => {
        const rawSku = v.selectedSku.trim();
        const base = extractBaseSku(rawSku) || rawSku;
        let finalSku = rawSku;
        if ((skuFreq.get(rawSku) ?? 0) > 1 || usedInProduct.has(finalSku)) {
          const suffix = buildVariantSuffix(v.height, v.clothingSize);
          finalSku = `${base}-${suffix}`;
          let n = 2;
          while (usedInProduct.has(finalSku)) {
            finalSku = `${base}-${suffix}-${n}`;
            n++;
          }
        }
        usedInProduct.add(finalSku);
        return { variant: v, finalSku };
      });

      const uploadedImages: Array<{ url: string; alt: string; isPrimary: boolean }> = [];
      const folder = product.matchedFolderKey ? folderByKey.get(product.matchedFolderKey) : null;

      if (folder && folder.files.length > 0) {
        patchReport(product.groupKey, { status: 'uploading', message: `آپلود ${folder.files.length.toLocaleString('fa-IR')} تصویر…` });
        for (let i = 0; i < folder.files.length; i++) {
          const rawFile = folder.files[i];
          const optimized = await compressImageToWebp(rawFile, 1400, 0.84);
          const altText = i === 0 ? product.title : `${product.title} - تصویر ${(i + 1).toLocaleString('fa-IR')}`;
          const formData = new FormData();
          formData.append('image', optimized);
          formData.append('alt', altText);
          formData.append('title', altText);
          formData.append('optimize', '1');
          try {
            const uploadRes = await fetch(`${apiBase}/media`, {
              method: 'POST',
              headers: { Authorization: `Bearer ${token}` },
              body: formData,
            });
            const uploadData = await uploadRes.json().catch(() => ({}));
            if (uploadRes.ok && typeof uploadData.url === 'string' && uploadData.url) {
              uploadedImages.push({
                url: uploadData.url,
                alt: altText,
                isPrimary: i === Math.min(product.primaryImageIndex, folder.files.length - 1),
              });
            }
          } catch {
            // continue uploading remaining images
          }
        }
      }

      patchReport(product.groupKey, {
        status: 'creating',
        uploadedImages: uploadedImages.length,
        message: `در حال ساخت پیش‌نویس با ${preparedVariants.length.toLocaleString('fa-IR')} تنوع…`,
      });

      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), 35000);
      try {
        const isSimple =
          product.type === 'SIMPLE' ||
          (preparedVariants.length === 1 && !preparedVariants[0].variant.height.trim() && !preparedVariants[0].variant.clothingSize.trim());

        const payload = {
          title: product.title.trim(),
          slug: toEnglishSlug(product.title) || undefined,
          type: isSimple ? 'SIMPLE' : 'VARIABLE',
          status: 'DRAFT',
          fabric: product.fabric || undefined,
          shortDescription: product.shortDescription || undefined,
          description: product.description || undefined,
          specs: Object.entries(product.specs)
            .map(([label, value]) => ({ label: label.trim(), value: String(value ?? '').trim() }))
            .filter((s) => s.label && s.value),
          images: uploadedImages,
          // Prices & stocks are already fresh from Step 3's Parsik cache — skip slow synchronous ByCodeKala loops!
          syncNow: false,
          variants: preparedVariants.map(({ variant: v, finalSku }) => {
            const attributes: Array<{ name: string; value: string }> = [];
            if (!isSimple) {
              if (v.height.trim()) attributes.push({ name: 'قدبندی', value: v.height.trim() });
              if (v.clothingSize.trim()) attributes.push({ name: 'سایز لباس', value: v.clothingSize.trim() });
            }
            return {
              sku: finalSku,
              size: !isSimple ? (v.height.trim() || v.clothingSize.trim()) : '',
              attributes,
              price: v.matchedPrice > 0 ? v.matchedPrice : v.excelPrice,
              stock: v.matchedStock,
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
          signal: controller.signal,
        });
        const data = await res.json().catch(() => ({}));
        if (res.status === 409 && data.exists) {
          patchReport(product.groupKey, {
            status: 'exists',
            productId: data.productId ? String(data.productId) : undefined,
            message: String(data.message ?? 'قبلاً در سایت ثبت شده است.'),
          });
        } else if (!res.ok || data.ok === false) {
          patchReport(product.groupKey, {
            status: 'error',
            message: String(data.message ?? 'خطا در ساخت محصول پیش‌نویس.'),
          });
        } else {
          const cats = Array.isArray(data.assignedCategories)
            ? (data.assignedCategories as Array<{ name?: string }>).map((c) => String(c?.name ?? '')).filter(Boolean)
            : [];
          patchReport(product.groupKey, {
            status: 'created',
            productId: data.id ? String(data.id) : undefined,
            variantsCount: Number(data.variantsCount ?? preparedVariants.length),
            categories: cats,
            message: uploadedImages.length > 0
              ? `ثبت شد (${Number(data.variantsCount ?? preparedVariants.length).toLocaleString('fa-IR')} تنوع، ${uploadedImages.length.toLocaleString('fa-IR')} تصویر)`
              : `ثبت شد (${Number(data.variantsCount ?? preparedVariants.length).toLocaleString('fa-IR')} تنوع، بدون تصویر)`,
          });
        }
      } catch (err) {
        const timedOut = err instanceof DOMException && err.name === 'AbortError';
        patchReport(product.groupKey, {
          status: 'error',
          message: timedOut
            ? 'زمان پاسخ سرور تمام شد (۳۵ ثانیه). لطفاً لیست محصولات را چک کنید که ثبت شده یا نه، سپس دوباره تلاش کنید.'
            : 'خطا در ارتباط با سرور هنگام ساخت محصول.',
        });
      } finally {
        window.clearTimeout(timeoutId);
      }
    }

    setImporting(false);
    toast.success('عملیات ورود گروهی به پایان رسید.');
  };

  return (
    <div className="space-y-5">
      {/* Wizard Header + Stepper */}
      <div className="rounded-3xl border border-stone-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
              <FileSpreadsheet className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-stone-900">ورود هوشمند اکسل + پوشه تصاویر</h3>
              <p className="text-xs text-stone-500">
                گروه‌بندی خودکار (عنوان + پارچه)، تطبیق هوشمند با کد کالای پارسیک، فشرده‌سازی WebP و ساخت پیش‌نویس (DRAFT).
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
            {([
              [1, '۱. فایل و پوشه'],
              [2, '۲. بررسی و عکس‌ها'],
              [3, '۳. تطبیق SKU پارسیک'],
              [4, '۴. گزارش ثبت'],
            ] as Array<[WizardStep, string]>).map(([id, label]) => (
              <button
                key={id}
                type="button"
                disabled={importing || (id > 1 && products.length === 0)}
                onClick={() => setStep(id)}
                className={`cursor-pointer rounded-xl px-3 py-1.5 transition disabled:cursor-not-allowed disabled:opacity-45 ${
                  step === id
                    ? 'bg-[var(--brand-primary)] text-white shadow-sm'
                    : step > id
                      ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                      : 'bg-stone-100 text-stone-500 hover:bg-stone-200'
                }`}
              >
                {label}
              </button>
            ))}
            {products.length > 0 && !importing && (
              <button
                type="button"
                onClick={clearWizardSession}
                title="پاک کردن فایل فعلی و شروع از صفر"
                className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-rose-700 transition hover:bg-rose-100"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                شروع فایل جدید
              </button>
            )}
          </div>
        </div>
        {restoredFromStorage && products.some((p) => Boolean(p.matchedFolderKey)) && folders.length === 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-[11px] font-bold text-amber-800">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>
              اطلاعات اکسل و SKUهای تطبیق‌یافته از نشست قبلی بازیابی شد. چون صفحه مرورگر دوباره بارگذاری شده، فقط برای آپلود عکس‌ها یک‌بار دیگر «پوشه تصاویر» را انتخاب کنید.
            </span>
          </div>
        )}
      </div>

      {/* Step 1: Upload Excel + Optional Image Parent Folder + Parsik Group */}
      {step === 1 && (
        <div className="space-y-4 rounded-3xl border border-stone-200 bg-white p-6 shadow-sm">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {/* Excel Drop/Pick */}
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-stone-300 bg-stone-50/70 p-8 text-center transition hover:border-[var(--brand-primary)] hover:bg-pink-50/30">
              <input
                type="file"
                accept=".xlsx,.csv"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0] ?? null;
                  void handleExcelUpload(f);
                  e.target.value = '';
                }}
              />
              {parsing ? (
                <Loader2 className="h-9 w-9 animate-spin text-[var(--brand-primary)]" />
              ) : (
                <Upload className="h-9 w-9 text-[var(--brand-primary)]" />
              )}
              <span className="mt-3 text-sm font-black text-stone-900">
                {fileName ? `فایل انتخاب‌شده: ${fileName}` : 'انتخاب فایل اکسل مشخصات (.xlsx یا .csv)'}
              </span>
              <span className="mt-1 text-xs text-stone-500">
                شیت اول به‌صورت خودکار در مرورگر خوانده و گروه‌بندی می‌شود (بدون آپلود قبل از تأیید).
              </span>
            </label>

            {/* Folder Pick */}
            <div className="flex flex-col justify-between rounded-2xl border-2 border-dashed border-stone-300 bg-stone-50/70 p-6 text-center">
              <div className="flex flex-col items-center">
                <FolderOpen className="h-9 w-9 text-amber-600" />
                <span className="mt-3 text-sm font-black text-stone-900">
                  {folders.length > 0
                    ? `${folders.length.toLocaleString('fa-IR')} زیرپوشه تصویر شناسایی شد`
                    : 'انتخاب پوشه تصاویر محصولات (اختیاری)'}
                </span>
                <span className="mt-1 text-xs text-stone-500">
                  پوشه مادر را انتخاب کنید؛ نام زیرپوشه‌ها به صورت هوشمند با عنوان اکسل تطبیق داده و موقع ثبت به WebP تبدیل می‌شوند.
                </span>
                <input
                  ref={folderInputRef}
                  type="file"
                  multiple
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    handleFolderPick(e.target.files);
                    e.target.value = '';
                  }}
                />
                <button
                  type="button"
                  onClick={() => folderInputRef.current?.click()}
                  className="mt-4 inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-4 text-xs font-bold text-amber-900 transition hover:bg-amber-100"
                >
                  <ImagePlus className="h-4 w-4" />
                  {folders.length > 0 ? 'تغییر پوشه تصاویر' : 'انتخاب پوشه مادر تصاویر'}
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 rounded-2xl border border-stone-200/80 bg-stone-50 p-4 md:grid-cols-12 md:items-center">
            <div className="md:col-span-5">
              <p className="text-xs font-black text-stone-800">گروه هدف در پارسیک (برای تطبیق دقیق‌تر SKU)</p>
              <p className="mt-0.5 text-[11px] text-stone-500">
                مثلاً «۱۰۴ — ۴-مانتو عبایی»؛ اگر کدی در گروه پیدا نشود، خودکار کل کاتالوگ بررسی می‌شود.
              </p>
            </div>
            <div className="md:col-span-7">
              <CustomSelect
                searchable
                value={selectedGroupCode}
                onChange={(code) => {
                  const g = groupOptions.find((x) => x.code === code);
                  setSelectedGroupCode(code);
                  setSelectedGroupName(g?.name ?? '');
                }}
                buttonClassName="h-10 rounded-xl bg-white py-2 text-xs font-bold"
                placeholder={loadingGroups ? 'در حال دریافت گروه‌های پارسیک…' : 'جستجو در کل کاتالوگ پارسیک (یا انتخاب گروه)'}
                options={[
                  { value: '', label: 'همه گروه‌های پارسیک' },
                  ...groupOptions.map((g) => ({
                    value: g.code,
                    label: `${g.code.length > 3 ? '↳ ' : ''}${g.code} — ${g.name}`,
                  })),
                ]}
              />
            </div>
          </div>

          {products.length > 0 && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-2xl border border-stone-200 bg-white p-3.5 text-center">
                  <p className="text-[11px] font-bold text-stone-500">محصولات گروه‌بندی‌شده</p>
                  <p className="mt-1 text-xl font-black tabular-nums text-stone-900">
                    {products.length.toLocaleString('fa-IR')}
                  </p>
                  <p className="text-[10px] text-stone-400">شیت: {sheetName}</p>
                </div>
                <div className="rounded-2xl border border-stone-200 bg-white p-3.5 text-center">
                  <p className="text-[11px] font-bold text-stone-500">کل تنوع‌ها / ردیف‌ها</p>
                  <p className="mt-1 text-xl font-black tabular-nums text-indigo-700">
                    {rawRowCount.toLocaleString('fa-IR')}
                  </p>
                </div>
                <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-3.5 text-center">
                  <p className="text-[11px] font-bold text-amber-800">محصولات دارای هشدار</p>
                  <p className="mt-1 text-xl font-black tabular-nums text-amber-900">
                    {stats.warnedProducts.toLocaleString('fa-IR')}
                  </p>
                </div>
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-3.5 text-center">
                  <p className="text-[11px] font-bold text-emerald-800">پوشه تصویر متصل‌شده</p>
                  <p className="mt-1 text-xl font-black tabular-nums text-emerald-900">
                    {stats.matchedFolders.toLocaleString('fa-IR')}
                  </p>
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-2xl bg-[var(--brand-primary)] px-6 text-xs font-bold text-white shadow-sm shadow-pink-500/20 transition hover:bg-[var(--brand-primary-hover)]"
                >
                  <span>مرحله بعد: بررسی محصولات و تصاویر</span>
                  <ArrowLeft className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Step 2: Review Grouped Products + Warnings + Folder Image Matching */}
      {step === 2 && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-stone-200 bg-white px-4 py-3 text-xs shadow-2xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-lg bg-stone-100 px-2.5 py-1.5 font-bold text-stone-700">
                فعال برای ورود: <b className="text-stone-900">{stats.included.toLocaleString('fa-IR')}</b> از{' '}
                {products.length.toLocaleString('fa-IR')} محصول
              </span>
              <button
                type="button"
                onClick={selectAllProducts}
                className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50 px-2.5 text-[11px] font-bold text-emerald-800 transition hover:bg-emerald-100"
              >
                <CheckSquare className="h-3.5 w-3.5" />
                انتخاب همه
              </button>
              <button
                type="button"
                onClick={deselectAllProducts}
                className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-xl border border-stone-200 bg-stone-50 px-2.5 text-[11px] font-bold text-stone-700 transition hover:bg-stone-100"
              >
                <Square className="h-3.5 w-3.5" />
                لغو انتخاب همه
              </button>
              <input
                ref={folderInputRef}
                type="file"
                multiple
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  handleFolderPick(e.target.files);
                  e.target.value = '';
                }}
              />
              <button
                type="button"
                onClick={() => folderInputRef.current?.click()}
                className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-xl border border-amber-300 bg-amber-50 px-3 text-[11px] font-bold text-amber-900 hover:bg-amber-100"
              >
                <FolderOpen className="h-3.5 w-3.5" />
                {folders.length > 0 ? 'انتخاب مجدد پوشه تصاویر' : 'افزودن پوشه تصاویر'}
              </button>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-xl border border-stone-200 bg-white px-3.5 font-bold text-stone-700 hover:bg-stone-50"
              >
                <ArrowRight className="h-3.5 w-3.5" />
                قبلی
              </button>
              <button
                type="button"
                disabled={stats.included === 0}
                onClick={() => {
                  setStep(3);
                  if (!matchDone) void runParsikMatching(false);
                }}
                className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl bg-[var(--brand-primary)] px-4 font-bold text-white shadow-sm hover:bg-[var(--brand-primary-hover)] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Sparkles className="h-3.5 w-3.5" />
                تطبیق هوشمند با پارسیک
                <ArrowLeft className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="space-y-3">
            {products.map((product) => {
              const folder = product.matchedFolderKey ? folderByKey.get(product.matchedFolderKey) : null;
              return (
                <div
                  key={product.groupKey}
                  className={`rounded-3xl border bg-white p-4 shadow-sm transition ${
                    product.included ? 'border-stone-200' : 'border-stone-100 opacity-60'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex min-w-0 flex-1 items-start gap-3">
                      <input
                        type="checkbox"
                        checked={product.included}
                        onChange={(e) => updateProduct(product.groupKey, { included: e.target.checked })}
                        className="mt-2 h-4 w-4 cursor-pointer accent-[var(--brand-primary)]"
                      />
                      <div className="min-w-0 flex-1 space-y-2">
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                          <input
                            type="text"
                            value={product.title}
                            onChange={(e) => updateProduct(product.groupKey, { title: e.target.value })}
                            className="h-9 rounded-xl border border-stone-200 px-3 text-xs font-black text-stone-900 outline-none focus:border-[var(--brand-primary)] sm:col-span-7"
                          />
                          <select
                            value={product.type}
                            onChange={(e) =>
                              updateProduct(product.groupKey, {
                                type: e.target.value === 'SIMPLE' ? 'SIMPLE' : 'VARIABLE',
                              })
                            }
                            className="h-9 rounded-xl border border-stone-200 bg-white px-2.5 text-xs font-bold sm:col-span-3"
                          >
                            <option value="VARIABLE">متغیر ({product.variants.length.toLocaleString('fa-IR')} ردیف)</option>
                            <option value="SIMPLE" disabled={product.variants.length > 1}>
                              ساده (تک‌کالا)
                            </option>
                          </select>
                          <div className="flex h-9 items-center justify-center rounded-xl bg-stone-100 px-2 text-[11px] font-bold text-stone-600 sm:col-span-2">
                            {product.fabric || 'بدون پارچه'}
                          </div>
                        </div>

                        {product.warnings.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {product.warnings.map((w) => (
                              <span
                                key={w}
                                className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-800"
                              >
                                <AlertTriangle className="h-3 w-3" />
                                {w}
                              </span>
                            ))}
                          </div>
                        )}

                        <div className="flex flex-wrap gap-1.5 text-[10px] text-stone-500">
                          {product.variants.slice(0, 8).map((v) => (
                            <span
                              key={v.rowKey}
                              className="rounded-lg border border-stone-200 bg-stone-50 px-2 py-0.5 font-semibold"
                            >
                              {[v.height && `قد ${v.height}`, v.clothingSize].filter(Boolean).join(' / ') || 'بدون سایز'}
                              {v.excelPrice > 0 ? ` · ${v.excelPrice.toLocaleString('fa-IR')}` : ' · بدون قیمت'}
                            </span>
                          ))}
                          {product.variants.length > 8 && (
                            <span className="px-1 py-0.5">+{product.variants.length - 8} ردیف دیگر</span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Folder matching selector */}
                    <div className="w-full sm:w-64">
                      <label className="mb-1 block text-[10px] font-bold text-stone-500">
                        پوشه تصاویر متصل {product.folderScore > 0 ? `(${product.folderScore.toLocaleString('fa-IR')}٪ تطابق)` : ''}
                      </label>
                      <select
                        value={product.matchedFolderKey}
                        onChange={(e) =>
                          updateProduct(product.groupKey, {
                            matchedFolderKey: e.target.value,
                            folderScore: e.target.value ? 100 : 0,
                            primaryImageIndex: 0,
                          })
                        }
                        className="h-9 w-full rounded-xl border border-stone-200 bg-white px-2.5 text-[11px] font-bold outline-none focus:border-[var(--brand-primary)]"
                      >
                        <option value="">بدون تصویر</option>
                        {folders.map((f) => (
                          <option key={f.key} value={f.key}>
                            {f.name} ({f.files.length.toLocaleString('fa-IR')} عکس)
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Thumbnails preview */}
                  {folder && folder.previews.length > 0 && (
                    <div className="mt-3 flex items-center gap-2 overflow-x-auto border-t border-stone-100 pt-3">
                      {folder.previews.map((src, imgIdx) => {
                        const isPrimary = imgIdx === Math.min(product.primaryImageIndex, folder.previews.length - 1);
                        return (
                          <div key={`${folder.key}-${imgIdx}`} className="group relative shrink-0">
                            <img
                              src={src}
                              alt={product.title}
                              onClick={() => updateProduct(product.groupKey, { primaryImageIndex: imgIdx })}
                              className={`h-16 w-14 cursor-pointer rounded-xl border-2 object-cover transition ${
                                isPrimary ? 'border-[var(--brand-primary)] ring-2 ring-pink-200' : 'border-stone-200'
                              }`}
                            />
                            {isPrimary && (
                              <span className="pointer-events-none absolute right-1 bottom-1 inline-flex items-center gap-0.5 rounded bg-[var(--brand-primary)] px-1 py-0.5 text-[9px] font-bold text-white">
                                <Star className="h-2.5 w-2.5 fill-current" />
                                کاور
                              </span>
                            )}
                            <button
                              type="button"
                              aria-label="حذف تصویر"
                              onClick={() => removeImageFromFolder(folder.key, imgIdx, product.groupKey)}
                              className="absolute top-0.5 left-0.5 flex h-5 w-5 cursor-pointer items-center justify-center rounded-full bg-black/70 text-white opacity-0 transition group-hover:opacity-100"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {Object.keys(product.specs).length > 0 && (
                    <details className="mt-2.5 border-t border-stone-100 pt-2 text-[11px] text-stone-500">
                      <summary className="cursor-pointer font-bold text-stone-600 hover:text-[var(--brand-primary)]">
                        مشاهده مشخصات فنی و توضیحات استخراج‌شده ({Object.keys(product.specs).length.toLocaleString('fa-IR')} ویژگی)
                      </summary>
                      <div className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
                        {Object.entries(product.specs).map(([k, v]) => (
                          <div key={k} className="rounded-xl bg-stone-50 px-2.5 py-1.5">
                            <span className="font-bold text-stone-700">{k}:</span> {v}
                          </div>
                        ))}
                      </div>
                      {product.description && (
                        <p className="mt-2 whitespace-pre-line rounded-xl bg-stone-50 p-2.5 text-stone-700">
                          {product.description}
                        </p>
                      )}
                    </details>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Step 3: Fuzzy Match Excel Variants to Parsik SKUs */}
      {step === 3 && (
        <div className="space-y-3.5">
          <div className="space-y-2.5 rounded-2xl border border-stone-200 bg-white px-4 py-3 text-xs shadow-2xs">
            {/* Row 1: Summary + Selection + Undo All + Collapse All */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 font-bold text-emerald-800">
                  متصل‌شده: {stats.linkedSkus.toLocaleString('fa-IR')} از {stats.includedVariants.toLocaleString('fa-IR')} ردیف
                </span>
                <span className="rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1 font-bold text-stone-700">
                  فعال: {stats.included.toLocaleString('fa-IR')} از {products.length.toLocaleString('fa-IR')} محصول
                </span>
                {matchMeta && (
                  <span className="text-[11px] text-stone-500">
                    کاتالوگ کش: {matchMeta.cacheTotal.toLocaleString('fa-IR')} کالا
                    {matchMeta.groupPoolSize > 0 ? ` (گروه: ${matchMeta.groupPoolSize.toLocaleString('fa-IR')})` : ''}
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={selectAllProducts}
                  className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50 px-2.5 text-[11px] font-bold text-emerald-800 transition hover:bg-emerald-100"
                >
                  <CheckSquare className="h-3.5 w-3.5" />
                  انتخاب همه
                </button>
                <button
                  type="button"
                  onClick={deselectAllProducts}
                  className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-xl border border-stone-200 bg-stone-50 px-2.5 text-[11px] font-bold text-stone-700 transition hover:bg-stone-100"
                >
                  <Square className="h-3.5 w-3.5" />
                  لغو انتخاب همه
                </button>
                <button
                  type="button"
                  disabled={stats.expandedProducts === 0}
                  onClick={undoAutoSplitAll}
                  className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-xl border border-amber-200 bg-amber-50 px-2.5 text-[11px] font-bold text-amber-800 transition hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  بازگردانی همه
                  {stats.expandedProducts > 0 ? ` (${stats.expandedProducts.toLocaleString('fa-IR')})` : ''}
                </button>
                <button
                  type="button"
                  onClick={stats.allCollapsed ? expandAllGroups : collapseAllGroups}
                  className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-xl border border-stone-200 bg-white px-2.5 text-[11px] font-bold text-stone-700 transition hover:bg-stone-50"
                >
                  {stats.allCollapsed ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronUp className="h-3.5 w-3.5" />}
                  {stats.allCollapsed ? 'باز کردن همه' : 'بستن همه'}
                </button>
              </div>
            </div>

            {/* Row 2: Matching Tools + Primary Import CTA */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-stone-100 pt-2.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  disabled={matching || stats.included === 0}
                  onClick={() => void runParsikMatching(false)}
                  className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-xl border border-stone-200 bg-stone-50 px-3 text-[11px] font-bold text-stone-700 hover:bg-stone-100 disabled:opacity-50"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${matching ? 'animate-spin' : ''}`} />
                  {matching ? 'در حال تطبیق…' : 'تطبیق مجدد'}
                </button>
                <button
                  type="button"
                  disabled={matching || stats.included === 0}
                  onClick={() => void runParsikMatching(true)}
                  className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-xl border border-amber-200 bg-amber-50 px-3 text-[11px] font-bold text-amber-800 hover:bg-amber-100 disabled:opacity-50"
                >
                  کش تازه پارسیک
                </button>
                <button
                  type="button"
                  disabled={matching || stats.included === 0}
                  onClick={runAutoSplitAllNow}
                  className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-xl border border-pink-200 bg-pink-50 px-3 text-[11px] font-bold text-[var(--brand-primary-hover)] hover:bg-pink-100 disabled:opacity-50"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  تفکیک خودکار همه
                </button>
                <button
                  type="button"
                  onClick={() => setRulesPanelOpen((o) => !o)}
                  className={`inline-flex h-8 cursor-pointer items-center gap-1 rounded-xl border px-3 text-[11px] font-bold transition ${
                    rulesPanelOpen
                      ? 'border-stone-900 bg-stone-900 text-white'
                      : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50'
                  }`}
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  قوانین خودکار {autoRules.enabled ? '(روشن)' : '(خاموش)'}
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-xl border border-stone-200 bg-white px-3.5 font-bold text-stone-700 hover:bg-stone-50"
                >
                  <ArrowRight className="h-3.5 w-3.5" />
                  قبلی
                </button>
                <button
                  type="button"
                  disabled={matching || importing || stats.linkedSkus === 0}
                  onClick={() => void runImport()}
                  className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-600 px-4 font-bold text-white shadow-sm shadow-emerald-600/20 hover:bg-emerald-700 disabled:opacity-50"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  ساخت پیش‌نویس محصولات ({stats.linkedSkus.toLocaleString('fa-IR')} SKU)
                </button>
              </div>
            </div>
          </div>

          {rulesPanelOpen && (
            <div className="space-y-3 rounded-2xl border border-stone-200 bg-stone-50/90 p-4 text-xs shadow-2xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-black text-stone-900">تنظیم قوانین تفکیک خودکار (ذخیره در مرورگر)</span>
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-stone-200 bg-white px-3 py-1.5 font-bold text-stone-800">
                  <input
                    type="checkbox"
                    checked={autoRules.enabled}
                    onChange={(e) => updateAutoRules({ enabled: e.target.checked })}
                    className="h-4 w-4 accent-[var(--brand-primary)]"
                  />
                  اجرای خودکار بلافاصله بعد از تطبیق SKU
                </label>
              </div>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-stone-200 bg-white px-3 py-2 font-bold text-stone-700">
                  <input
                    type="checkbox"
                    checked={autoRules.expandFreeSize}
                    onChange={(e) => updateAutoRules({ expandFreeSize: e.target.checked })}
                    className="h-3.5 w-3.5 accent-[var(--brand-primary)]"
                  />
                  تفکیک بازه‌های فری‌سایز (مثلاً ۳۸ تا ۴۶)
                </label>
                <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-stone-200 bg-white px-3 py-2 font-bold text-stone-700">
                  <input
                    type="checkbox"
                    checked={autoRules.expandPackedSizes}
                    onChange={(e) => updateAutoRules({ expandPackedSizes: e.target.checked })}
                    className="h-3.5 w-3.5 accent-[var(--brand-primary)]"
                  />
                  تفکیک سلول‌های دوسایزه (سایز۱ / سایز۲)
                </label>
                <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-stone-200 bg-white px-3 py-2 font-bold text-stone-700">
                  <input
                    type="checkbox"
                    checked={autoRules.expandMultiHeightFreeSize}
                    onChange={(e) => updateAutoRules({ expandMultiHeightFreeSize: e.target.checked })}
                    className="h-3.5 w-3.5 accent-[var(--brand-primary)]"
                  />
                  تفکیک فری‌سایز روی چندقدی‌ها (مثل آسنات)
                </label>
                <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-stone-200 bg-white px-3 py-2 font-bold text-stone-700">
                  <input
                    type="checkbox"
                    checked={autoRules.expandNumberedSizes}
                    onChange={(e) => updateAutoRules({ expandNumberedSizes: e.target.checked })}
                    className="h-3.5 w-3.5 accent-[var(--brand-primary)]"
                  />
                  تفکیک سایز ۱/۲/۳ به «سایز ۱ - ۳۸» تا «سایز ۳ - ۵۰»
                </label>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-[11px] font-bold text-stone-700">
                <div className="flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-1.5">
                  <span>گام سایز مانتو/عبایی:</span>
                  {([2, 1] as Array<1 | 2>).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => updateAutoRules({ garmentSizeStep: st })}
                      className={`cursor-pointer rounded-lg px-2 py-0.5 ${
                        autoRules.garmentSizeStep === st
                          ? 'bg-[var(--brand-primary)] text-white'
                          : 'bg-stone-100 text-stone-600'
                      }`}
                    >
                      +{st.toLocaleString('fa-IR')}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-1.5">
                  <span>گام قد چادر:</span>
                  {([5, 10] as Array<5 | 10>).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => updateAutoRules({ chadorHeightStep: st })}
                      className={`cursor-pointer rounded-lg px-2 py-0.5 ${
                        autoRules.chadorHeightStep === st
                          ? 'bg-sky-600 text-white'
                          : 'bg-stone-100 text-stone-600'
                      }`}
                    >
                      +{st.toLocaleString('fa-IR')}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-1.5">
                  <span>گام قد مانتوعبایی:</span>
                  {([10, 5] as Array<5 | 10>).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => updateAutoRules({ abayaHeightStep: st })}
                      className={`cursor-pointer rounded-lg px-2 py-0.5 ${
                        autoRules.abayaHeightStep === st
                          ? 'bg-indigo-600 text-white'
                          : 'bg-stone-100 text-stone-600'
                      }`}
                    >
                      +{st.toLocaleString('fa-IR')}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {matching && (
            <div className="flex items-center justify-center gap-2 rounded-2xl border border-pink-200 bg-pink-50/70 py-8 text-xs font-bold text-[var(--brand-primary)]">
              <Loader2 className="h-5 w-5 animate-spin" />
              در حال تطبیق هوشمند ردیف‌های اکسل با کاتالوگ پارسیک…
            </div>
          )}

          <div className="space-y-3">
            {products.map((product) => {
              const isCollapsed = collapsedGroups.has(product.groupKey);
              const linkedCount = product.variants.filter((v) => VALID_PARSIK_SKU_RE.test(v.selectedSku.trim())).length;
              const duplicateGroupRows = findDuplicateSizeGroupRows(product.variants);
              let mismatchCount = 0;
              let outOfStockCount = 0;
              for (const v of product.variants) {
                if (!v.selectedSku) continue;
                if (v.matchedStock === 0) outOfStockCount++;
                if (v.excelPrice > 0 && v.matchedPrice > 0) {
                  const dr = Math.abs(v.excelPrice - v.matchedPrice) / Math.max(v.excelPrice, v.matchedPrice);
                  if (dr > 0.05) mismatchCount++;
                }
              }
              return (
                <div
                  key={product.groupKey}
                  className={`overflow-hidden rounded-2xl border bg-white shadow-2xs transition ${
                    product.included ? 'border-stone-200' : 'border-stone-200/70 opacity-65'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 bg-stone-50/80 px-3.5 py-2.5">
                    <div className="flex min-w-0 flex-wrap items-center gap-2">
                      <input
                        type="checkbox"
                        checked={product.included}
                        onChange={(e) => updateProduct(product.groupKey, { included: e.target.checked })}
                        aria-label={`انتخاب ${product.title}`}
                        className="h-4 w-4 shrink-0 cursor-pointer accent-[var(--brand-primary)]"
                      />
                      <button
                        type="button"
                        onClick={() => toggleGroupCollapse(product.groupKey)}
                        className="inline-flex cursor-pointer items-center gap-1.5 text-right text-xs font-black text-stone-900 hover:text-[var(--brand-primary)]"
                      >
                        {isCollapsed ? (
                          <ChevronDown className="h-4 w-4 shrink-0 text-stone-400" />
                        ) : (
                          <ChevronUp className="h-4 w-4 shrink-0 text-stone-400" />
                        )}
                        <span>{product.title}</span>
                      </button>
                      {!product.included && (
                        <span className="rounded-md bg-stone-200/80 px-1.5 py-0.5 text-[10px] font-bold text-stone-600">
                          رد می‌شود
                        </span>
                      )}
                      {product.fabric && (
                        <span className="rounded-lg border border-stone-200 bg-white px-2 py-0.5 text-[10px] font-bold text-stone-600">
                          {product.fabric}
                        </span>
                      )}
                      {product.autoSplitApplied && (
                        <span className="inline-flex items-center gap-1 rounded-lg bg-sky-50 px-2 py-0.5 text-[10px] font-bold text-sky-700 ring-1 ring-sky-200">
                          <Sparkles className="h-3 w-3" />
                          تفکیک خودکار
                        </span>
                      )}
                      {mismatchCount > 0 && (
                        <span className="rounded-lg bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-700 ring-1 ring-rose-200">
                          {mismatchCount.toLocaleString('fa-IR')} اختلاف قیمت
                        </span>
                      )}
                      {duplicateGroupRows.size > 0 && (
                        <span className="rounded-lg bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-800 ring-1 ring-amber-200">
                          کد تکراری بین سایزها
                        </span>
                      )}
                      {outOfStockCount > 0 && (
                        <span className="rounded-lg bg-orange-50 px-2 py-0.5 text-[10px] font-bold text-orange-800 ring-1 ring-orange-200">
                          {outOfStockCount.toLocaleString('fa-IR')} ناموجود
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {product.preExpandSnapshot && (
                        <button
                          type="button"
                          onClick={() => undoAutoSplitForProduct(product.groupKey)}
                          className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 text-[10px] font-bold text-amber-800 hover:bg-amber-100"
                        >
                          <RotateCcw className="h-3 w-3" />
                          بازگردانی
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          setRangeModal({
                            mode: 'product',
                            groupKey: product.groupKey,
                            productTitle: product.originalTitle,
                          })
                        }
                        className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-lg border border-pink-200 bg-white px-2.5 text-[10px] font-bold text-[var(--brand-primary-hover)] transition hover:bg-pink-50"
                      >
                        <Ruler className="h-3 w-3" />
                        + تولید بازه قد / سایز
                      </button>
                      <span
                        className={`rounded-lg px-2 py-0.5 text-[11px] font-bold ${
                          linkedCount === product.variants.length && linkedCount > 0
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-amber-50 text-amber-800'
                        }`}
                      >
                        {linkedCount.toLocaleString('fa-IR')} / {product.variants.length.toLocaleString('fa-IR')} متصل
                      </span>
                    </div>
                  </div>
                  {!isCollapsed && (
                  <div className="overflow-x-auto border-t border-stone-100">
                    <table className="w-full min-w-[820px] text-right text-xs">
                      <thead className="border-b border-stone-100 bg-white text-[10px] font-bold text-stone-500">
                        <tr>
                          <th className="px-2.5 py-2">قد</th>
                          <th className="px-2.5 py-2">سایز لباس</th>
                          <th className="px-2.5 py-2">قیمت اکسل</th>
                          <th className="px-2.5 py-2">کد/نام پیشنهادی پارسیک</th>
                          <th className="px-2.5 py-2">SKU / زیرکد</th>
                          <th className="px-2.5 py-2">قیمت و موجودی پارسیک</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-stone-100">
                        {product.variants.map((v) => {
                          const hasBothPrices = v.excelPrice > 0 && v.matchedPrice > 0;
                          const priceDiff = hasBothPrices
                            ? Math.abs(v.excelPrice - v.matchedPrice) / Math.max(v.excelPrice, v.matchedPrice)
                            : 0;
                          const hasPriceMismatch = Boolean(v.selectedSku && priceDiff > 0.05);
                          const diffPctSigned = hasBothPrices
                            ? Math.round(((v.matchedPrice - v.excelPrice) / v.excelPrice) * 100)
                            : 0;
                          const isDupGroupSku = duplicateGroupRows.has(v.rowKey);
                          const baseSku = extractBaseSku(v.selectedSku);
                          const sharedCount = baseSku
                            ? product.variants.filter((rv) => extractBaseSku(rv.selectedSku) === baseSku).length
                            : 0;
                          const previewSubSku =
                            sharedCount > 1 && baseSku
                              ? `${baseSku}-${buildVariantSuffix(v.height, v.clothingSize)}`
                              : '';
                          return (
                            <tr
                              key={v.rowKey}
                              className={
                                v.alreadyOnSite
                                  ? 'bg-amber-50/40'
                                  : hasPriceMismatch
                                    ? 'bg-rose-50/40'
                                    : isDupGroupSku
                                      ? 'bg-amber-50/25'
                                      : ''
                              }
                            >
                              <td className="px-2.5 py-1.5">
                                <input
                                  type="text"
                                  value={v.height}
                                  placeholder="—"
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    setProducts((prev) =>
                                      prev.map((p) =>
                                        p.groupKey !== product.groupKey
                                          ? p
                                          : {
                                              ...p,
                                              variants: p.variants.map((rv) =>
                                                rv.rowKey === v.rowKey ? { ...rv, height: val } : rv,
                                              ),
                                            },
                                      ),
                                    );
                                  }}
                                  className="h-8 w-14 rounded-lg border border-stone-200 px-2 text-center text-xs font-bold tabular-nums outline-none focus:border-[var(--brand-primary)]"
                                />
                              </td>
                              <td className="px-2.5 py-1.5">
                                <input
                                  type="text"
                                  value={v.clothingSize}
                                  placeholder="—"
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    setProducts((prev) =>
                                      prev.map((p) =>
                                        p.groupKey !== product.groupKey
                                          ? p
                                          : {
                                              ...p,
                                              variants: p.variants.map((rv) =>
                                                rv.rowKey === v.rowKey ? { ...rv, clothingSize: val } : rv,
                                              ),
                                            },
                                      ),
                                    );
                                  }}
                                  className="h-8 w-32 rounded-lg border border-stone-200 px-2 text-xs font-bold outline-none focus:border-[var(--brand-primary)]"
                                />
                                {(() => {
                                  const rawSrc = v.rawClothingSize || v.clothingSize || '';
                                  const rangeOpts = expandClothingSizeOptions(rawSrc);
                                  if (rangeOpts.length < 2) return null;
                                  const normDigits = normalizeDigits(rawSrc);
                                  const isNumberedShortLabel = /^سایز\s*[1-9]\s*$/.test(
                                    normalizeDigits(v.clothingSize || '').trim(),
                                  );
                                  if (isNumberedShortLabel && !autoRules.expandNumberedSizes) return null;
                                  const rm = normDigits.match(/\b(3[4-9]|4[0-9]|5[0-8])\s*(?:تا|[-–—])\s*(3[4-9]|4[0-9]|5[0-8])\b/);
                                  const isPacked = /سایز\s*1.*سایز\s*2/i.test(normDigits);
                                  if (isPacked) {
                                    return (
                                      <button
                                        type="button"
                                        onClick={() => expandRowIntoSizes(product.groupKey, v.rowKey, rangeOpts)}
                                        className="mt-1 inline-flex cursor-pointer items-center gap-1 rounded-md bg-pink-50 px-1.5 py-0.5 text-[9px] font-bold text-[var(--brand-primary-hover)] ring-1 ring-pink-200 transition hover:bg-[var(--brand-primary)] hover:text-white"
                                      >
                                        تفکیک به {rangeOpts.length.toLocaleString('fa-IR')} سایز
                                      </button>
                                    );
                                  }
                                  const initFrom = rm ? Number(rm[1]) : 38;
                                  const initTo = rm ? Number(rm[2]) : 48;
                                  const initStep = initFrom % 2 === 0 && initTo % 2 === 0 ? 2 : 1;
                                  return (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setRangeModal({
                                          mode: 'row',
                                          groupKey: product.groupKey,
                                          rowKey: v.rowKey,
                                          productTitle: product.originalTitle,
                                          initialDimension: 'size',
                                          initialFrom: initFrom,
                                          initialTo: initTo,
                                          initialStep: initStep,
                                        })
                                      }
                                      title={`پیش‌نمایش و تفکیک «${rawSrc}» به سایزهای مجزا`}
                                      className="mt-1 inline-flex cursor-pointer items-center gap-1 rounded-md bg-pink-50 px-1.5 py-0.5 text-[9px] font-bold text-[var(--brand-primary-hover)] ring-1 ring-pink-200 transition hover:bg-[var(--brand-primary)] hover:text-white"
                                    >
                                      <Ruler className="h-2.5 w-2.5" />
                                      تفکیک ({rangeOpts.length.toLocaleString('fa-IR')} سایز)
                                    </button>
                                  );
                                })()}
                              </td>
                              <td className="px-2.5 py-1.5 whitespace-nowrap font-bold tabular-nums text-stone-700">
                                {v.excelPrice > 0 ? v.excelPrice.toLocaleString('fa-IR') : '—'}
                              </td>
                              <td className="px-2.5 py-1.5">
                                <div className="flex items-center gap-1.5">
                                  <select
                                    value={v.selectedSku}
                                    onChange={(e) => {
                                      const pickedSku = e.target.value;
                                      const cand = v.candidates.find((c) => c.sku === pickedSku) ?? null;
                                      applyCandidateToRow(product.groupKey, v.rowKey, cand);
                                    }}
                                    className="h-8 min-w-[290px] w-full max-w-[440px] rounded-lg border border-stone-200 bg-white px-2 text-[11px] font-bold outline-none focus:border-[var(--brand-primary)]"
                                  >
                                    <option value="">— انتخاب نشده / رد شود —</option>
                                    {v.candidates.map((c) => (
                                      <option key={c.sku} value={c.sku}>
                                        [{c.score}%] {c.sku} — {c.name} ({c.sitePrice.toLocaleString('fa-IR')})
                                      </option>
                                    ))}
                                    {v.selectedSku && !v.candidates.some((c) => c.sku === v.selectedSku) && (
                                      <option value={v.selectedSku}>
                                        {v.selectedSku} — {v.matchedName || 'انتخاب دستی'}
                                      </option>
                                    )}
                                  </select>
                                  <button
                                    type="button"
                                    title="جستجوی دستی در کل کاتالوگ پارسیک"
                                    onClick={() => {
                                      setSkuSearchResults([]);
                                      setSkuSearchRow({
                                        groupKey: product.groupKey,
                                        rowKey: v.rowKey,
                                        query: product.originalTitle.split(' ').slice(0, 2).join(' '),
                                      });
                                    }}
                                    className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-stone-200 bg-stone-50 text-stone-600 hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)]"
                                  >
                                    <Search className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                                {v.alreadyOnSite && (
                                  <div className="mt-1 flex items-center gap-1 text-[10px] font-bold text-amber-800">
                                    <span>قبلاً در سایت: «{v.alreadyOnSite.title}»</span>
                                    <a
                                      href={`/admin?tab=products&editProduct=${encodeURIComponent(v.alreadyOnSite.id)}`}
                                      className="inline-flex items-center gap-0.5 text-[var(--brand-primary)] hover:underline"
                                    >
                                      ویرایش <ExternalLink className="h-2.5 w-2.5" />
                                    </a>
                                  </div>
                                )}
                              </td>
                              <td className="px-2.5 py-1.5 whitespace-nowrap">
                                <input
                                  type="text"
                                  dir="ltr"
                                  value={v.selectedSku}
                                  placeholder="کد عددی"
                                  onChange={(e) => {
                                    const raw = e.target.value.replace(/[^\da-zA-Z_-]/g, '');
                                    const cand = v.candidates.find((c) => c.sku === raw) ?? null;
                                    applyCandidateToRow(product.groupKey, v.rowKey, cand, raw);
                                  }}
                                  className={`h-8 w-24 rounded-lg border px-2 font-mono text-xs font-bold outline-none focus:border-[var(--brand-primary)] ${
                                    isDupGroupSku ? 'border-amber-400 bg-amber-50/60' : 'border-stone-200'
                                  }`}
                                />
                                {previewSubSku && (
                                  <div className="mt-0.5 font-mono text-[9px] font-bold text-sky-700" dir="ltr" title={`کد پایه پارسیک: ${baseSku}`}>
                                    ↳ {previewSubSku}
                                  </div>
                                )}
                                {isDupGroupSku && (
                                  <div className="mt-0.5 text-[9px] font-bold text-amber-800">
                                    کد تکراری با سایز دیگر
                                  </div>
                                )}
                              </td>
                              <td className="px-2.5 py-1.5 whitespace-nowrap">
                                {v.selectedSku ? (
                                  <div className="space-y-0.5 text-[11px]">
                                    <div className="flex items-center gap-1.5">
                                      <span className="font-bold tabular-nums text-stone-800">
                                        {v.matchedPrice > 0 ? v.matchedPrice.toLocaleString('fa-IR') : '—'}
                                      </span>
                                      <span
                                        className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                                          v.matchedStock > 0
                                            ? 'bg-emerald-50 text-emerald-700'
                                            : 'bg-rose-50 text-rose-700 ring-1 ring-rose-200'
                                        }`}
                                      >
                                        {v.matchedStock > 0
                                          ? `${v.matchedStock.toLocaleString('fa-IR')} عدد`
                                          : 'ناموجود (۰)'}
                                      </span>
                                    </div>
                                    {hasPriceMismatch && (
                                      <span className="inline-flex items-center gap-0.5 rounded bg-rose-100 px-1.5 py-0.5 text-[9px] font-bold text-rose-800">
                                        اختلاف قیمت ({diffPctSigned > 0 ? '+' : ''}{diffPctSigned.toLocaleString('fa-IR')}٪)
                                      </span>
                                    )}
                                  </div>
                                ) : (
                                  <span className="text-[11px] text-stone-400">رد می‌شود</span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Step 4: Execution & Final Report */}
      {step === 4 && (
        <div className="space-y-4 rounded-3xl border border-stone-200 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="text-sm font-black text-stone-900">
                {importing ? 'در حال آپلود تصاویر WebP و ساخت پیش‌نویس‌ها…' : 'گزارش نهایی ورود هوشمند'}
              </h4>
              <p className="mt-0.5 text-xs text-stone-500">
                تمام محصولات با وضعیت پیش‌نویس (DRAFT) ایجاد شدند تا پیش از انتشار بازبینی نهایی شوند.
              </p>
            </div>
            {!importing && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-xl border border-stone-200 bg-white px-3.5 text-xs font-bold text-stone-700 hover:bg-stone-50"
                >
                  بازگشت به تطبیق
                </button>
                <a
                  href="/admin?tab=products"
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[var(--brand-primary)] px-4 text-xs font-bold text-white hover:bg-[var(--brand-primary-hover)]"
                >
                  مشاهده لیست محصولات سایت
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            )}
          </div>

          <div className="divide-y divide-stone-100 rounded-2xl border border-stone-200">
            {reportRows.map((row) => {
              const badgeCls =
                row.status === 'created'
                  ? 'bg-emerald-50 text-emerald-700'
                  : row.status === 'exists'
                    ? 'bg-amber-50 text-amber-800'
                    : row.status === 'error'
                      ? 'bg-rose-50 text-rose-700'
                      : 'bg-sky-50 text-sky-700';
              const badgeLabel =
                row.status === 'created'
                  ? 'ساخته شد ✓'
                  : row.status === 'exists'
                    ? 'قبلاً موجود'
                    : row.status === 'error'
                      ? 'خطا'
                      : row.status === 'uploading'
                        ? 'آپلود عکس…'
                        : row.status === 'creating'
                          ? 'در حال ثبت…'
                          : 'در صف';
              return (
                <div key={row.groupKey} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs">
                  <div className="space-y-0.5">
                    <div className="font-black text-stone-900">{row.title}</div>
                    {row.message && <div className="text-[11px] text-stone-500">{row.message}</div>}
                    {row.categories && row.categories.length > 0 && (
                      <div className="text-[10px] font-bold text-stone-500">
                        دسته‌بندی: {row.categories.join('، ')}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`rounded-lg px-2.5 py-1 text-[11px] font-bold ${badgeCls}`}>
                      {badgeLabel}
                    </span>
                    {row.productId && (
                      <a
                        href={`/admin?tab=products&editProduct=${encodeURIComponent(row.productId)}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-[11px] font-bold text-stone-700 hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)]"
                      >
                        <ExternalLink className="h-3 w-3" />
                        ویرایش
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Manual SKU Search Modal */}
      {skuSearchRow && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 backdrop-blur-xs sm:p-6">
          <div className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-stone-100 px-5 py-3.5">
              <h4 className="text-sm font-black text-stone-900">جستجوی دستی کد کالا در پارسیک</h4>
              <button
                type="button"
                aria-label="بستن"
                onClick={() => setSkuSearchRow(null)}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl text-stone-500 hover:bg-stone-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex gap-2 border-b border-stone-100 p-4">
              <input
                type="search"
                value={skuSearchRow.query}
                onChange={(e) => setSkuSearchRow((prev) => (prev ? { ...prev, query: e.target.value } : null))}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    void searchManualSku();
                  }
                }}
                placeholder="نام یا کد کالا در پارسیک..."
                className="h-10 flex-1 rounded-xl border border-stone-200 px-3 text-xs outline-none focus:border-[var(--brand-primary)]"
              />
              <button
                type="button"
                disabled={skuSearching}
                onClick={() => void searchManualSku()}
                className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl bg-stone-900 px-4 text-xs font-bold text-white hover:bg-[var(--brand-primary)] disabled:opacity-50"
              >
                <Search className="h-3.5 w-3.5" />
                {skuSearching ? 'جستجو…' : 'جستجو'}
              </button>
            </div>
            <div className="flex-1 divide-y divide-stone-100 overflow-y-auto">
              {skuSearchResults.length === 0 ? (
                <p className="py-10 text-center text-xs text-stone-400">
                  {skuSearching ? 'در حال جستجو در کاتالوگ کش‌شده…' : 'عبارت مورد نظر را وارد و دکمه جستجو را بزنید.'}
                </p>
              ) : (
                skuSearchResults.map((item) => (
                  <div key={item.sku} className="flex items-center justify-between gap-3 px-4 py-3 text-xs hover:bg-stone-50">
                    <div className="min-w-0">
                      <div className="font-bold text-stone-900">
                        <span className="ml-2 font-mono text-stone-500">{item.sku}</span>
                        {item.name}
                      </div>
                      <div className="mt-0.5 text-[11px] text-stone-500">
                        {item.groupName} · قیمت: {item.sitePrice.toLocaleString('fa-IR')} · موجودی: {item.stock.toLocaleString('fa-IR')}
                        {item.alreadyOnSite ? ` · قبلاً در سایت: ${item.alreadyOnSite.title}` : ''}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        applyCandidateToRow(skuSearchRow.groupKey, skuSearchRow.rowKey, {
                          sku: item.sku,
                          name: item.name,
                          sitePrice: item.sitePrice,
                          stock: item.stock,
                          score: 100,
                          alreadyOnSite: item.alreadyOnSite,
                        });
                        setSkuSearchRow(null);
                      }}
                      className="shrink-0 cursor-pointer rounded-xl bg-[var(--brand-primary)] px-3 py-1.5 text-[11px] font-bold text-white hover:bg-[var(--brand-primary-hover)]"
                    >
                      انتخاب
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
      <VariantRangeBuilderModal
        open={Boolean(rangeModal)}
        productTitle={rangeModal?.productTitle || ''}
        title={
          rangeModal?.mode === 'product'
            ? `تولید بازه قد/سایز برای «${rangeModal.productTitle}»`
            : 'تفکیک بازه با پیش‌نمایش و گام دلخواه'
        }
        initialDimension={rangeModal?.initialDimension}
        initialFrom={rangeModal?.initialFrom}
        initialTo={rangeModal?.initialTo}
        initialStep={rangeModal?.initialStep}
        allowDimensionSwitch={rangeModal?.mode !== 'row'}
        sharedSkuNote
        onClose={() => setRangeModal(null)}
        onApply={applyRangeToWizard}
      />
    </div>
  );
}
