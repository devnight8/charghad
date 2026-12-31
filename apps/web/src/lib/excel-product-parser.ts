/**
 * Parses Persian garment/hijab Excel rows into grouped website products,
 * detects data anomalies (missing price, packed sizes, fabric splits),
 * fuzzy-matches local image folders, and compresses studio images to WebP.
 */

export interface ExcelVariantRow {
  rowKey: string;
  rowNumber: number;
  title: string;
  fabric: string;
  excelPrice: number;
  rawPrice: string;
  clothingSize: string;
  rawClothingSize?: string;
  height: string;
  autoExpanded?: boolean;
  warnings: string[];
  selectedSku: string;
  matchedName: string;
  matchedPrice: number;
  matchedStock: number;
  matchedScore: number;
  alreadyOnSite: { id: string; title: string; slug: string; status: string } | null;
  searchedAllCatalog?: boolean;
  candidates: Array<{
    sku: string;
    name: string;
    groupCode: string;
    groupName: string;
    sitePrice: number;
    rawPrice: number;
    stock: number;
    score: number;
    alreadyOnSite: { id: string; title: string; slug: string; status: string } | null;
  }>;
}

export interface ExcelGroupedProduct {
  groupKey: string;
  included: boolean;
  title: string;
  originalTitle: string;
  fabric: string;
  type: 'SIMPLE' | 'VARIABLE';
  specs: Record<string, string>;
  description: string;
  shortDescription: string;
  variants: ExcelVariantRow[];
  warnings: string[];
  matchedFolderKey: string;
  folderScore: number;
  primaryImageIndex: number;
  preExpandSnapshot?: ExcelVariantRow[];
  autoSplitApplied?: boolean;
}

export interface AutoSplitRules {
  enabled: boolean;
  expandFreeSize: boolean;
  expandPackedSizes: boolean;
  expandHeightRanges: boolean;
  expandMultiHeightFreeSize: boolean; // allow expanding free-size when product already has 2+ heights (e.g. آسنات 3×7=21)
  expandNumberedSizes: boolean; // expand "سایز ۱: ۳۸ تا ۴۲" into 38/40/42 instead of keeping "سایز ۱"
  garmentSizeStep: 1 | 2; // default 2 (۳۸, ۴۰, ۴۲...)
  chadorHeightStep: 5 | 10; // default 5 (۱۴۵, ۱۵۰, ۱۵۵...)
  abayaHeightStep: 5 | 10; // default 10 (۱۳۰, ۱۴۰, ۱۵۰)
}

export const DEFAULT_AUTO_SPLIT_RULES: AutoSplitRules = {
  enabled: true,
  expandFreeSize: true,
  expandPackedSizes: true,
  expandHeightRanges: true,
  expandMultiHeightFreeSize: true,
  expandNumberedSizes: true,
  garmentSizeStep: 2,
  chadorHeightStep: 5,
  abayaHeightStep: 10,
};

export interface ImageFolderEntry {
  key: string;
  name: string;
  files: File[];
  previews: string[];
}

export function normalizeDigits(value: string): string {
  return value.replace(/[۰-۹٠-٩]/g, (ch) => {
    const fa = '۰۱۲۳۴۵۶۷۸۹';
    const ar = '٠١٢٣٤٥٦٧٨٩';
    const fi = fa.indexOf(ch);
    if (fi >= 0) return String(fi);
    const ai = ar.indexOf(ch);
    return ai >= 0 ? String(ai) : ch;
  });
}

export function normalizePersianForMatch(value: string): string {
  return normalizeDigits(value)
    .toLowerCase()
    .replace(/[يك]/g, (ch) => (ch === 'ي' ? 'ی' : 'ک'))
    .replace(/[ةأإآ]/g, (ch) => (ch === 'ة' ? 'ه' : 'ا'))
    .replace(/\u200c|ـ/g, ' ')
    .replace(/مانتوعبایی/g, 'مانتو عبایی')
    .replace(/فریسایز/g, 'فری سایز')
    .replace(/جلوبسته/g, 'جلو بسته')
    .replace(/جلوباز/g, 'جلو باز')
    .replace(/[^\p{L}\p{N}\s]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function parseTomanPrice(raw: string): number {
  const digits = normalizeDigits(raw).replace(/[^\d]/g, '');
  if (!digits) return 0;
  const num = Number(digits);
  return Number.isFinite(num) && num > 0 ? Math.round(num) : 0;
}

function cleanHeightValue(raw: string): string {
  const norm = normalizeDigits(raw).trim();
  if (!norm) return '';
  const numMatch = norm.match(/^(\d+(?:\.0+)?)$/);
  if (numMatch) {
    return String(Math.round(Number(numMatch[1])));
  }
  const hMatch = norm.match(/(1[0-7][0-9])/);
  return hMatch ? hMatch[1] : norm;
}

/**
 * Shortens verbose Excel clothing-size strings (e.g. "سایز۱: ۳۸ تا ۴۲" -> "سایز ۱",
 * "فری سایز ۳۸ تا ۵۰" -> "فری سایز") while preserving packed multi-size cells for review.
 */
export function simplifyClothingSizeLabel(raw: string): string {
  const clean = raw.replace(/\s+/g, ' ').trim();
  if (!clean) return '';
  const norm = normalizeDigits(clean);
  // Keep packed cells like "سایز۱: ۳۸ تا ۴۲ سایز۲: ۴۴تا۴۸" untouched so warnings stay clear
  if (/سایز\s*1.*سایز\s*2/i.test(norm)) {
    return clean;
  }
  // Preserve already-expanded numbered labels like "سایز ۱ - ۳۸" or "سایز ۱ · ۳۸"
  if (/^سایز\s*\d+\s*[-–—·]\s*\d+\s*$/.test(norm)) {
    return clean;
  }
  if (/فری\s*سایز|فریسایز/.test(norm)) {
    return 'فری سایز';
  }
  const sizeNum = norm.match(/^سایز\s*(\d+)\b/);
  if (sizeNum) {
    const faDigits = sizeNum[1].replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);
    return `سایز ${faDigits}`;
  }
  return clean;
}

/**
 * Expands a clothing-size range or packed cell into individual selectable size labels.
 * - "فری سایز ۳۸ تا ۴۶" -> ["سایز ۳۸", "سایز ۴۰", "سایز ۴۲", "سایز ۴۴", "سایز ۴۶"]
 * - "سایز۱: ۳۸ تا ۴۲" -> ["سایز ۱ - ۳۸", "سایز ۱ - ۴۰", "سایز ۱ - ۴۲"]
 * - "سایز۱: ۳۸ تا ۴۲ سایز۲: ۴۴تا۴۸" -> ["سایز ۱", "سایز ۲"]
 */
export function expandClothingSizeOptions(rawText: string): string[] {
  const clean = rawText.replace(/\s+/g, ' ').trim();
  if (!clean) return [];
  const norm = normalizeDigits(clean);
  const toFa = (n: number | string) => String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);

  // Case 1: packed "سایز۱: ... سایز۲: ..."
  const packedMatches = Array.from(norm.matchAll(/سایز\s*(\d+)/g)).map((m) => Number(m[1]));
  if (packedMatches.length >= 2) {
    return Array.from(new Set(packedMatches)).map((num) => `سایز ${toFa(num)}`);
  }

  // Case 2: numeric clothing range like "فری سایز ۳۸ تا ۴۶", "سایز۱: ۳۸ تا ۴۲", or "۳۸ تا ۴۶"
  const rangeMatch = norm.match(/\b(3[4-9]|4[0-9]|5[0-8])\s*(?:تا|[-–—])\s*(3[4-9]|4[0-9]|5[0-8])\b/);
  if (rangeMatch) {
    const start = Number(rangeMatch[1]);
    const end = Number(rangeMatch[2]);
    if (end > start && end - start <= 24) {
      const step = start % 2 === 0 && end % 2 === 0 ? 2 : 1;
      const prefixMatch = norm.match(/^(?:سایز|س)\s*(\d+)\b/);
      const labelPrefix = prefixMatch ? `سایز ${toFa(prefixMatch[1])} -` : 'سایز';
      const out: string[] = [];
      for (let s = start; s <= end; s += step) {
        out.push(`${labelPrefix} ${toFa(s)}`);
      }
      return out;
    }
  }

  return [];
}

function expandRangeWithStep(rawText: string, minVal: number, maxVal: number, step: number, prefix: string, useFaDigits: boolean): string[] {
  const norm = normalizeDigits(rawText.replace(/\s+/g, ' ').trim());
  const m = norm.match(/\b(\d{2,3})\s*(?:تا|[-–—])\s*(\d{2,3})\b/);
  if (!m) return [];
  const start = Number(m[1]);
  const end = Number(m[2]);
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start || start < minVal || end > maxVal) {
    return [];
  }
  const safeStep = Math.max(1, step);
  if ((end - start) / safeStep > 30) return [];
  const toFa = (n: number) => String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);
  const out: string[] = [];
  for (let cur = start; cur <= end; cur += safeStep) {
    const numStr = useFaDigits ? toFa(cur) : String(cur);
    out.push(prefix ? `${prefix} ${numStr}` : numStr);
  }
  return out;
}

function extractBaseNumericSkuLocal(sku: string): string {
  const s = (sku || '').trim();
  if (/^\d+$/.test(s)) return s;
  const m = s.match(/^(\d+)[-–—_:/].+$/);
  return m ? m[1] : '';
}

/**
 * Automatically expands packed cells, free-size garment ranges, and height ranges
 * according to category-aware rules (e.g. chador height +5, manteau/abaya size +2).
 * Idempotent: skips rows already auto-expanded and stores preExpandSnapshot for 1-click undo.
 */
export function applyAutoSplitToProduct(
  product: ExcelGroupedProduct,
  rules: AutoSplitRules,
): { product: ExcelGroupedProduct; expanded: boolean } {
  if (product.autoSplitApplied || product.variants.length === 0) {
    return { product, expanded: false };
  }
  const isChador = /چادر/.test(product.originalTitle);
  const heightStep = isChador ? rules.chadorHeightStep : rules.abayaHeightStep;
  const uniqueHeights = new Set(product.variants.map((v) => v.height.trim()).filter(Boolean));
  const hasMultipleHeights = uniqueHeights.size >= 2;
  const stamp = Date.now();
  let changed = false;

  const nextVariants: ExcelVariantRow[] = [];
  for (let i = 0; i < product.variants.length; i++) {
    const v = product.variants[i];
    if (v.autoExpanded) {
      nextVariants.push(v);
      continue;
    }

    const baseSku = extractBaseNumericSkuLocal(v.selectedSku) || v.selectedSku.trim();
    const rawSize = (v.rawClothingSize || v.clothingSize || '').trim();
    const rawHeight = (v.height || '').trim();

    let sizeSplits: string[] = [];
    if (rules.expandPackedSizes) {
      const packed = Array.from(normalizeDigits(rawSize).matchAll(/سایز\s*(\d+)/g)).map((m) => Number(m[1]));
      if (packed.length >= 2) {
        const toFa = (n: number) => String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);
        sizeSplits = Array.from(new Set(packed)).map((num) => `سایز ${toFa(num)}`);
      }
    }
    if (sizeSplits.length === 0 && rules.expandFreeSize && (!hasMultipleHeights || rules.expandMultiHeightFreeSize)) {
      const normRaw = normalizeDigits(rawSize);
      const isRangeOnly = /\b(3[4-9]|4[0-9]|5[0-8])\s*(?:تا|[-–—])\s*(3[4-9]|4[0-9]|5[0-8])\b/.test(normRaw);
      const isAlreadyNumberedSize = /^سایز\s*\d+\s*$/.test(normalizeDigits(v.clothingSize.trim()));
      if (isRangeOnly && (!isAlreadyNumberedSize || rules.expandNumberedSizes)) {
        const m = normRaw.match(/\b(3[4-9]|4[0-9]|5[0-8])\s*(?:تا|[-–—])\s*(3[4-9]|4[0-9]|5[0-8])\b/);
        const start = m ? Number(m[1]) : 0;
        const end = m ? Number(m[2]) : 0;
        const effectiveStep = start % 2 === 0 && end % 2 === 0 ? rules.garmentSizeStep : 1;
        const toFa = (n: number | string) => String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);
        const numberedPrefixMatch = normRaw.match(/^(?:سایز|س)\s*(\d+)\b/)
          || normalizeDigits(v.clothingSize.trim()).match(/^(?:سایز|س)\s*(\d+)\s*$/);
        const sizePrefix = numberedPrefixMatch ? `سایز ${toFa(numberedPrefixMatch[1])} -` : 'سایز';
        sizeSplits = expandRangeWithStep(rawSize, 34, 58, effectiveStep, sizePrefix, true);
      }
    }

    let heightSplits: string[] = [];
    if (rules.expandHeightRanges) {
      heightSplits = expandRangeWithStep(rawHeight, 100, 190, heightStep, '', false);
    }

    if (sizeSplits.length < 2 && heightSplits.length < 2) {
      nextVariants.push(v);
      continue;
    }

    changed = true;
    const finalSizes = sizeSplits.length >= 2 ? sizeSplits : [v.clothingSize];
    const finalHeights = heightSplits.length >= 2 ? heightSplits : [v.height];

    for (let si = 0; si < finalSizes.length; si++) {
      for (let hi = 0; hi < finalHeights.length; hi++) {
        nextVariants.push({
          ...v,
          rowKey: `${v.rowKey}-auto-${i}-${si}-${hi}-${stamp}`,
          clothingSize: finalSizes[si],
          rawClothingSize: sizeSplits.length >= 2 ? undefined : v.rawClothingSize,
          height: finalHeights[hi],
          selectedSku: baseSku,
          autoExpanded: true,
          warnings: v.warnings.filter((w) => !w.includes('دو سایز')),
        });
      }
    }
  }

  if (!changed) {
    return { product, expanded: false };
  }

  return {
    product: {
      ...product,
      type: 'VARIABLE',
      variants: nextVariants,
      preExpandSnapshot: product.preExpandSnapshot ?? product.variants,
      autoSplitApplied: true,
    },
    expanded: true,
  };
}

function cleanDisplayTitle(raw: string): string {
  return raw
    .replace(/\s+/g, ' ')
    .replace(/مانتوعبایی/g, 'مانتو عبایی')
    .trim();
}

interface HeaderMap {
  headerRowIdx: number;
  title: number;
  model: number;
  brand: number;
  fabric: number;
  origin: number;
  fabricFeatures: number;
  price: number;
  clothingSize: number;
  height: number;
  sleeve: number;
  closure: number;
  usage: number;
  wrinkle: number;
  drape: number;
  care: number;
  description: number;
}

function detectHeaderMap(rows: string[][]): HeaderMap {
  let bestIdx = 0;
  let bestScore = -1;

  for (let i = 0; i < Math.min(8, rows.length); i++) {
    const joined = rows[i].map((c) => normalizePersianForMatch(c)).join(' | ');
    let score = 0;
    if (/عنوان|اسم|نام محصول/.test(joined)) score += 3;
    if (/پارچه|جنس/.test(joined)) score += 2;
    if (/قیمت/.test(joined)) score += 2;
    if (/سایز/.test(joined)) score += 2;
    if (/قد/.test(joined)) score += 2;
    if (/مچ|آستین|استین|شستشو|چروک|ایستایی/.test(joined)) score += 2;
    if (score > bestScore) {
      bestScore = score;
      bestIdx = i;
    }
  }

  const header = (rows[bestIdx] ?? []).map((c) => normalizePersianForMatch(c));
  const findCol = (patterns: RegExp[]): number => {
    for (let i = 0; i < header.length; i++) {
      if (patterns.some((p) => p.test(header[i]))) return i;
    }
    return -1;
  };

  const title = findCol([/عنوان محصول/, /اسم عنوان/, /نام محصول/, /عنوان/, /اسم/]);
  const height = findCol([/سایزبندی.*قد/, /\bقد\b/]);
  const clothingSize = findCol([/سایز لباس/, /سایزبندی(?!.*قد)/, /سایز/]);

  return {
    headerRowIdx: bestIdx,
    title,
    model: findCol([/^مدل/, /مدل مانتو/, /مدل چادر/]),
    brand: findCol([/برند/, /تولیدکننده/]),
    fabric: findCol([/جنس چادر/, /جنس پارچه/, /پارچه(?!.*ویژگی|.*مبدا)/, /جنس/]),
    origin: findCol([/مبدا/, /کشور/]),
    fabricFeatures: findCol([/ویژگی.*پارچه/, /ویژگی/]),
    price: findCol([/قیمت/]),
    clothingSize,
    height,
    sleeve: findCol([/مچ/, /آستین/, /استین/]),
    closure: findCol([/بسته شدن/, /بسته‌شدن/]),
    usage: findCol([/کاربرد/]),
    wrinkle: findCol([/چروک/]),
    drape: findCol([/ایستایی/, /وزن/]),
    care: findCol([/شستشو/, /نگهداری/]),
    description: findCol([/توضیحات تکمیلی/, /توضیحات/]),
  };
}

export function parseExcelProducts(rows: string[][]): {
  products: ExcelGroupedProduct[];
  headerRowIdx: number;
  rawRowCount: number;
} {
  if (rows.length < 2) {
    return { products: [], headerRowIdx: 0, rawRowCount: 0 };
  }

  const map = detectHeaderMap(rows);
  if (map.title < 0) {
    throw new Error('ستون «اسم / عنوان محصول» در فایل اکسل پیدا نشد.');
  }

  const pick = (row: string[], colIdx: number): string =>
    colIdx >= 0 && colIdx < row.length ? String(row[colIdx] ?? '').trim() : '';

  const grouped = new Map<string, ExcelGroupedProduct>();
  let rawRowCount = 0;

  for (let i = map.headerRowIdx + 1; i < rows.length; i++) {
    const row = rows[i];
    const rawTitle = pick(row, map.title);
    if (!rawTitle) continue;
    rawRowCount++;

    const displayTitle = cleanDisplayTitle(rawTitle);
    const fabric = pick(row, map.fabric).replace(/\s+/g, ' ');
    const titleNorm = normalizePersianForMatch(displayTitle);
    const fabricNorm = normalizePersianForMatch(fabric);
    // Group by title + fabric so identical names in different fabrics (e.g. مرویجت vs کرپ باربی) stay separate!
    const groupKey = `${titleNorm}||${fabricNorm}`;

    const rawPrice = pick(row, map.price);
    const excelPrice = parseTomanPrice(rawPrice);
    const rawClothingSize = pick(row, map.clothingSize).replace(/\s+/g, ' ');
    const clothingSize = simplifyClothingSizeLabel(rawClothingSize);
    const height = cleanHeightValue(pick(row, map.height));

    const rowWarnings: string[] = [];
    if (excelPrice <= 0) rowWarnings.push('بدون قیمت در اکسل');
    if (!rawClothingSize && !height) rowWarnings.push('بدون سایز و قد');
    if (/سایز\s*[1۱].*سایز\s*[2۲]/i.test(normalizeDigits(rawClothingSize))) {
      rowWarnings.push('دو سایز در یک سلول (نیاز به تفکیک یا بررسی)');
    }

    const rowKey = `r${i + 1}-${grouped.size}`;
    const variantRow: ExcelVariantRow = {
      rowKey,
      rowNumber: i + 1,
      title: displayTitle,
      fabric,
      excelPrice,
      rawPrice,
      clothingSize,
      rawClothingSize: rawClothingSize || undefined,
      height,
      warnings: rowWarnings,
      selectedSku: '',
      matchedName: '',
      matchedPrice: 0,
      matchedStock: 0,
      matchedScore: 0,
      alreadyOnSite: null,
      candidates: [],
    };

    let product = grouped.get(groupKey);
    if (!product) {
      const specs: Record<string, string> = {};
      const specFields: Array<[string, number]> = [
        ['مدل', map.model],
        ['برند / تولیدکننده', map.brand],
        ['جنس پارچه', map.fabric],
        ['کشور مبدأ پارچه', map.origin],
        ['ویژگی‌های پارچه', map.fabricFeatures],
        ['نوع مچ و آستین', map.sleeve],
        ['نحوه بسته‌شدن', map.closure],
        ['کاربرد', map.usage],
        ['میزان چروک‌پذیری', map.wrinkle],
        ['ایستایی و وزن', map.drape],
        ['نحوه شستشو و نگهداری', map.care],
      ];
      for (const [label, colIdx] of specFields) {
        const val = pick(row, colIdx).replace(/\s+/g, ' ');
        if (val) specs[label] = val;
      }

      const description = pick(row, map.description);
      const shortParts = [
        specs['جنس پارچه'] ? `جنس پارچه: ${specs['جنس پارچه']}` : '',
        specs['ایستایی و وزن'] ? specs['ایستایی و وزن'] : '',
      ].filter(Boolean);

      const productWarnings: string[] = [];
      if (/،|,/.test(displayTitle) && /سبز|کرم|مشکی|طوسی|آبی|ابی|سورمه|قهوه|نسکافه|زیتون/.test(displayTitle)) {
        productWarnings.push('عنوان شامل چند رنگ است — پیش از انتشار بررسی شود');
      }

      // If same title appears across different fabrics, append fabric to site title for clarity
      product = {
        groupKey,
        included: excelPrice > 0,
        title: displayTitle,
        originalTitle: displayTitle,
        fabric,
        type: 'VARIABLE',
        specs,
        description,
        shortDescription: shortParts.join(' · '),
        variants: [],
        warnings: productWarnings,
        matchedFolderKey: '',
        folderScore: 0,
        primaryImageIndex: 0,
      };
      grouped.set(groupKey, product);
    }

    product.variants.push(variantRow);
    // Preserve full size-range notes (e.g. "سایز۱: ۳۸ تا ۴۲") inside specs["راهنمای سایز"]
    if (rawClothingSize && rawClothingSize !== clothingSize) {
      const existingGuide = product.specs['راهنمای سایز'] || '';
      const entryText = rawClothingSize.replace(/\s+/g, ' ').trim();
      if (!existingGuide.includes(entryText)) {
        product.specs['راهنمای سایز'] = existingGuide ? `${existingGuide} · ${entryText}` : entryText;
      }
    }
    for (const w of rowWarnings) {
      if (!product.warnings.includes(w)) product.warnings.push(w);
    }
  }

  // Post-process: append fabric label when two products share the exact same normalized title
  const titleCounts = new Map<string, number>();
  const list = Array.from(grouped.values());
  for (const p of list) {
    const tn = normalizePersianForMatch(p.originalTitle);
    titleCounts.set(tn, (titleCounts.get(tn) ?? 0) + 1);
  }
  for (const p of list) {
    const tn = normalizePersianForMatch(p.originalTitle);
    if ((titleCounts.get(tn) ?? 0) > 1 && p.fabric) {
      p.title = `${p.originalTitle} (${p.fabric})`;
    }
    const allEmptyAttrs = p.variants.every((v) => !v.clothingSize && !v.height);
    if (p.variants.length === 1 && allEmptyAttrs) {
      p.type = 'SIMPLE';
    }
  }

  return {
    products: list,
    headerRowIdx: map.headerRowIdx,
    rawRowCount,
  };
}

export function extractImageFolders(fileList: FileList): ImageFolderEntry[] {
  const imageExt = /\.(jpe?g|png|webp|gif)$/i;
  const map = new Map<string, { name: string; files: File[] }>();

  for (let i = 0; i < fileList.length; i++) {
    const file = fileList[i];
    if (!imageExt.test(file.name)) continue;
    const rel = (file as File & { webkitRelativePath?: string }).webkitRelativePath || file.name;
    const parts = rel.split('/').filter(Boolean);
    // Parent folder is usually parts[0], product subfolder is parts[parts.length - 2]
    const folderName = parts.length >= 2 ? parts[parts.length - 2] : 'بدون پوشه';
    const folderKey = parts.length >= 2 ? parts.slice(0, -1).join('/') : '__root__';
    let bucket = map.get(folderKey);
    if (!bucket) {
      bucket = { name: folderName, files: [] };
      map.set(folderKey, bucket);
    }
    bucket.files.push(file);
  }

  return Array.from(map.entries())
    .map(([key, bucket]) => {
      const sorted = [...bucket.files].sort((a, b) =>
        a.name.localeCompare(b.name, 'fa', { numeric: true }),
      );
      return {
        key,
        name: bucket.name,
        files: sorted,
        previews: sorted.map((f) => URL.createObjectURL(f)),
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name, 'fa', { numeric: true }));
}

export function matchFoldersToProducts(
  products: ExcelGroupedProduct[],
  folders: ImageFolderEntry[],
): ExcelGroupedProduct[] {
  const stopwords = new Set(['مانتو', 'عبایی', 'چادر', 'شومیز', 'کت', 'کتی', 'مدل', 'جدید', 'عکس', 'تصویر']);

  const scoreMatch = (prodTitle: string, fabric: string, folderName: string): number => {
    const pNorm = normalizePersianForMatch(prodTitle);
    const fNorm = normalizePersianForMatch(folderName);
    if (!pNorm || !fNorm) return 0;
    if (pNorm === fNorm) return 100;
    if (fNorm.includes(pNorm) || pNorm.includes(fNorm)) {
      const ratio = Math.min(pNorm.length, fNorm.length) / Math.max(pNorm.length, fNorm.length);
      return Math.round(68 + ratio * 28);
    }

    const pTokens = pNorm.split(' ').filter((t) => t.length >= 2);
    const fTokens = new Set(fNorm.split(' ').filter((t) => t.length >= 2));
    const distinctive = pTokens.filter((t) => !stopwords.has(t));
    const pool = distinctive.length > 0 ? distinctive : pTokens;
    let hits = 0;
    for (const tok of pool) {
      if (fTokens.has(tok) || fNorm.includes(tok)) hits++;
    }
    if (hits === 0) return 0;
    let score = (hits / pool.length) * 75;
    if (fabric) {
      const fabNorm = normalizePersianForMatch(fabric);
      if (fabNorm && fNorm.includes(fabNorm)) score += 18;
    }
    return Math.min(96, Math.round(score));
  };

  return products.map((product) => {
    let bestKey = product.matchedFolderKey;
    let bestScore = product.folderScore;
    if (!bestKey) {
      for (const folder of folders) {
        const s = scoreMatch(product.originalTitle, product.fabric, folder.name);
        if (s > bestScore && s >= 45) {
          bestScore = s;
          bestKey = folder.key;
        }
      }
    }
    return {
      ...product,
      matchedFolderKey: bestKey,
      folderScore: bestScore,
    };
  });
}

/**
 * Compresses studio images client-side to WebP (max 1400px) for fast upload and good LCP.
 * Falls back gracefully to the original file if canvas/WebP is unavailable or output is larger.
 */
export async function compressImageToWebp(
  file: File,
  maxDimension = 1400,
  quality = 0.84,
): Promise<File> {
  if (typeof document === 'undefined' || !file.type.startsWith('image/')) {
    return file;
  }
  if (file.type === 'image/webp' && file.size <= 350 * 1024) {
    return file;
  }

  return new Promise<File>((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        let w = img.naturalWidth || img.width;
        let h = img.naturalHeight || img.height;
        if (w <= 0 || h <= 0) {
          URL.revokeObjectURL(url);
          resolve(file);
          return;
        }
        if (w > maxDimension || h > maxDimension) {
          if (w >= h) {
            h = Math.round((h * maxDimension) / w);
            w = maxDimension;
          } else {
            w = Math.round((w * maxDimension) / h);
            h = maxDimension;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          URL.revokeObjectURL(url);
          resolve(file);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        canvas.toBlob(
          (blob) => {
            URL.revokeObjectURL(url);
            if (!blob || blob.size === 0 || (file.size <= 500 * 1024 && blob.size >= file.size)) {
              resolve(file);
              return;
            }
            const baseName = file.name.replace(/\.[^.]+$/, '') || 'product-image';
            resolve(new File([blob], `${baseName}.webp`, { type: 'image/webp' }));
          },
          'image/webp',
          quality,
        );
      } catch {
        URL.revokeObjectURL(url);
        resolve(file);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(file);
    };
    img.src = url;
  });
}
