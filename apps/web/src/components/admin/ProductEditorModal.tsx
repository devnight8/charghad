'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, ArrowDown, ArrowUp, Columns2, FileSpreadsheet, GitBranch, Maximize2, Plus, Ruler, Save, Search, SlidersHorizontal, Sparkles, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import { CustomSelect } from '@/components/admin/CustomSelect';
import type { AdminAttributeRow } from './AdminAttributesTab';
import { ProductRichTextEditor } from './ProductRichTextEditor';
import { SeoScoreAnalyzer } from './SeoScoreAnalyzer';
import { useSiteConfig } from '@/context/SiteConfigContext';
import { ProductCategoryPicker, type ProductCategoryOption } from './ProductCategoryPicker';
import { ProductTagPicker } from './ProductTagPicker';
import { MediaLibrary, MediaUploadButton, mediaUrl } from './MediaLibrary';
import { productImageUrls } from '@/lib/product-images';
import { toEnglishSlug } from '@/lib/persian-slug';
import { readSpreadsheetFile } from '@/lib/xlsx-reader';
import {
  normalizePersianForMatch,
  parseExcelProducts,
  type ExcelGroupedProduct,
} from '@/lib/excel-product-parser';
import {
  resolveCanonicalSettings,
  resolveProductCanonical,
  wouldCreateCanonicalLoop,
  type CanonicalProductLite,
} from '@/lib/product-canonicals';
import {
  VariantRangeBuilderModal,
  type RangeDimension,
} from '@/components/admin/VariantRangeBuilderModal';

export interface AdminProductEditorData {
  id: string;
  title: string;
  slug: string;
  sku?: string | null;
  accountingCode?: string | null;
  shortDescription?: string | null;
  description?: string | null;
  specs?: Array<{ label?: string | null; key?: string | null; value?: string | null }> | Record<string, unknown> | null;
  productType: 'SIMPLE' | 'VARIABLE';
  status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
  basePrice: number;
  compareAtPrice?: number | null;
  discountPercent?: number | null;
  totalStock: number;
  isFeatured: boolean;
  isSpecialOffer: boolean;
  seoTitle?: string | null;
  seoDescription?: string | null;
  updatedAt?: string | null;
  images?: Array<{ url: string; isPrimary?: boolean; alt?: string | null }>;
  categories?: Array<{ category: { id: string } }>;
  tags?: Array<{ id: string; name?: string; slug?: string }>;
  variants?: Array<{
    id: string;
    sku: string;
    price: number;
    compareAtPrice?: number | null;
    stock: number;
    isActive: boolean;
    attributes: Array<{ attributeValue: { id?: string; label: string; attribute: { name: string } } }>;
  }>;
}

interface ProductEditorModalProps {
  product: AdminProductEditorData | null;
  allProducts?: AdminProductEditorData[];
  seoSettings?: Record<string, unknown>;
  onSeoSaved?: (nextSeo: Record<string, unknown>) => void;
  categories: ProductCategoryOption[];
  attributes: AdminAttributeRow[];
  apiBase: string;
  token: string;
  canManageMedia: boolean;
  onClose: () => void;
  onSaved: () => void;
}

interface ProductDraft {
  title: string;
  slug: string;
  sku: string;
  accountingCode: string;
  shortDescription: string;
  description: string;
  basePrice: string;
  compareAtPrice: string;
  totalStock: string;
  productType: 'SIMPLE' | 'VARIABLE';
  status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
  isFeatured: boolean;
  isSpecialOffer: boolean;
  seoTitle: string;
  seoDescription: string;
  imageUrls: string;
  imageAlts: Record<string, string>;
  categoryIds: string[];
  tagIds: string[];
  attributeValueIds: string[];
  specs: Array<{ label: string; value: string }>;
}

interface VariantDraft {
  id: string;
  sku: string;
  label: string;
  price: string;
  compareAtPrice: string;
  stock: string;
  isActive: boolean;
  attributeValueIds?: string[];
  isNew?: boolean;
}

const EMPTY_DRAFT: ProductDraft = {
  title: '',
  slug: '',
  sku: '',
  accountingCode: '',
  shortDescription: '',
  description: '',
  basePrice: '',
  compareAtPrice: '',
  totalStock: '0',
  productType: 'SIMPLE',
  status: 'DRAFT',
  isFeatured: false,
  isSpecialOffer: false,
  seoTitle: '',
  seoDescription: '',
  imageUrls: '',
  imageAlts: {},
  categoryIds: [],
  tagIds: [],
  attributeValueIds: [],
  specs: [],
};

const fieldClass =
  'w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-base outline-none transition focus:border-[var(--brand-primary)] sm:text-xs';

function normalizeDigits(value: string): string {
  return value
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/\D/g, '');
}

function formatPriceInput(value: string): string {
  const digits = normalizeDigits(value);
  return digits ? Number(digits).toLocaleString('en-US') : '';
}

function getDraft(product: AdminProductEditorData | null): ProductDraft {
  if (!product) return EMPTY_DRAFT;
  const rawImages = Array.isArray(product.images) ? product.images.filter((image) => Boolean(image && image.url)) : [];
  return {
    title: product.title || '',
    slug: product.slug || '',
    sku: product.sku || '',
    accountingCode: product.accountingCode || '',
    shortDescription: product.shortDescription || '',
    description: product.description || '',
    basePrice: String(product.basePrice ?? 0),
    compareAtPrice: product.compareAtPrice ? String(product.compareAtPrice) : '',
    totalStock: String(product.totalStock ?? 0),
    productType:
      product.variants && product.variants.length > 0
        ? 'VARIABLE'
        : product.productType || ((product as unknown as { type?: string }).type === 'VARIABLE' ? 'VARIABLE' : 'SIMPLE'),
    status: product.status || 'DRAFT',
    isFeatured: Boolean(product.isFeatured),
    isSpecialOffer: Boolean(product.isSpecialOffer),
    seoTitle: product.seoTitle || '',
    seoDescription: product.seoDescription || '',
    imageUrls: productImageUrls(rawImages).join('\n'),
    imageAlts: Object.fromEntries(rawImages.map((image) => [image.url, image.alt ?? ''])),
    categoryIds: Array.isArray(product.categories)
      ? product.categories.map((item) => item?.category?.id).filter((id): id is string => Boolean(id))
      : [],
    tagIds: Array.isArray(product.tags)
      ? product.tags.map((item) => item?.id).filter((id): id is string => Boolean(id))
      : [],
    attributeValueIds: [],
    specs: (() => {
      if (Array.isArray(product.specs)) {
        return product.specs
          .filter((spec): spec is { label?: string | null; key?: string | null; value?: string | null } => Boolean(spec && typeof spec === 'object'))
          .map((spec) => ({
            label: typeof spec.label === 'string' ? spec.label : typeof spec.key === 'string' ? spec.key : '',
            value: spec.value != null ? String(spec.value) : '',
          }));
      }
      if (product.specs && typeof product.specs === 'object') {
        return Object.entries(product.specs as Record<string, unknown>)
          .filter(([k, v]) => k && !k.startsWith('__') && v != null && (typeof v === 'string' || typeof v === 'number'))
          .map(([k, v]) => ({ label: k.trim(), value: String(v).trim() }))
          .filter((spec) => spec.label && spec.value);
      }
      return [];
    })(),
  };
}

function getVariantDrafts(product: AdminProductEditorData | null): VariantDraft[] {
  return (
    product?.variants?.map((variant) => {
      const attrs = Array.isArray(variant.attributes) ? variant.attributes : [];
      return {
        id: variant.id,
        sku: variant.sku,
        label:
          attrs
            .map(({ attributeValue }) =>
              attributeValue?.attribute?.name
                ? `${attributeValue.attribute.name}: ${attributeValue.label}`
                : attributeValue?.label || '',
            )
            .filter(Boolean)
            .join(' / ') || 'تک‌سایز',
        price: String(variant.price ?? 0),
        compareAtPrice: variant.compareAtPrice ? String(variant.compareAtPrice) : '',
        stock: String(variant.stock ?? 0),
        isActive: variant.isActive,
        attributeValueIds: attrs
          .map(({ attributeValue }) => attributeValue?.id)
          .filter((id): id is string => Boolean(id)),
        isNew: false,
      };
    }) || []
  );
}

export function ProductEditorModal({
  product,
  allProducts = [],
  seoSettings,
  onSeoSaved,
  categories,
  attributes,
  apiBase,
  token,
  canManageMedia,
  onClose,
  onSaved,
}: ProductEditorModalProps) {
  const { ux, productSets } = useSiteConfig();
  const [draft, setDraft] = useState<ProductDraft>(() => getDraft(product));
  const [variants, setVariants] = useState<VariantDraft[]>(() => getVariantDrafts(product));
  const [deletedVariantIds, setDeletedVariantIds] = useState<string[]>([]);
  const [baseParsikSku, setBaseParsikSku] = useState('');
  const [parsikLookupIdx, setParsikLookupIdx] = useState<number | null>(null);
  const [parsikQuery, setParsikQuery] = useState('');
  const [parsikResults, setParsikResults] = useState<
    Array<{ sku: string; name: string; groupName: string; sitePrice: number; stock: number }>
  >([]);
  const [parsikSearching, setParsikSearching] = useState(false);
  const [editingAttrIdx, setEditingAttrIdx] = useState<number | null>(null);
  const [variantPickerOpen, setVariantPickerOpen] = useState(true);
  const variantPickerRef = useRef<HTMLDivElement | null>(null);
  const [localAttributes, setLocalAttributes] = useState<AdminAttributeRow[]>(attributes);
  const [rangeModalOpen, setRangeModalOpen] = useState(false);

  useEffect(() => {
    setLocalAttributes(attributes);
  }, [attributes]);

  const applyRangeToAttributes = async (values: string[], dimension: RangeDimension) => {
    const targetAttr = localAttributes.find((a) => {
      const n = `${a.name} ${a.slug}`.toLowerCase();
      return dimension === 'height'
        ? n.includes('قد') || n.includes('ghad')
        : n.includes('سایز') || n.includes('قواره') || n.includes('size');
    });
    if (!targetAttr) {
      toast.error(
        dimension === 'height'
          ? 'ویژگی «قدبندی» در سیستم پیدا نشد. ابتدا از منوی ویژگی‌ها و سایز آن را بسازید.'
          : 'ویژگی «سایز لباس» در سیستم پیدا نشد. ابتدا از منوی ویژگی‌ها و سایز آن را بسازید.',
      );
      return;
    }

    const updatedValues = [...targetAttr.values];
    const pickedIds: string[] = [];
    let createdCount = 0;

    for (const label of values) {
      const cleanLabel = label.trim();
      const existing = updatedValues.find(
        (v) => v.label.replace(/\s+/g, ' ').trim() === cleanLabel.replace(/\s+/g, ' ').trim(),
      );
      if (existing) {
        pickedIds.push(existing.id);
        continue;
      }
      try {
        const res = await fetch(`${apiBase}/admin/attributes/${encodeURIComponent(targetAttr.id)}/values`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            label: cleanLabel,
            slug: toEnglishSlug(cleanLabel) || `val-${Date.now()}-${createdCount}`,
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok && data?.id) {
          const newVal = {
            id: String(data.id),
            label: String(data.label ?? cleanLabel),
            slug: String(data.slug ?? ''),
            hexColor: (data.hex_color ?? data.hexColor ?? null) as string | null,
          };
          updatedValues.push(newVal);
          pickedIds.push(newVal.id);
          createdCount++;
        }
      } catch {
        // continue with remaining labels
      }
    }

    setLocalAttributes((prev) =>
      prev.map((a) => (a.id === targetAttr.id ? { ...a, values: updatedValues } : a)),
    );
    updateDraft('attributeValueIds', Array.from(new Set([...draft.attributeValueIds, ...pickedIds])));
    setVariantPickerOpen(true);
    variantPickerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    toast.success(
      createdCount > 0
        ? `${pickedIds.length.toLocaleString('fa-IR')} گزینه (${createdCount.toLocaleString('fa-IR')} مقدار جدید) در «${targetAttr.name}» انتخاب شد. حالا دکمه «تولید تنوع‌ها» را بزنید.`
        : `${pickedIds.length.toLocaleString('fa-IR')} گزینه در «${targetAttr.name}» انتخاب شد. حالا دکمه «تولید تنوع‌ها» را بزنید.`,
    );
  };

  const usedAttributeValueIds = useMemo(() => {
    const s = new Set<string>();
    for (const v of variants) {
      for (const id of v.attributeValueIds ?? []) s.add(id);
    }
    return s;
  }, [variants]);

  const describeAttributeIds = (ids: string[]): Array<{ attrId: string; attrName: string; valueId: string; label: string }> => {
    const chips: Array<{ attrId: string; attrName: string; valueId: string; label: string }> = [];
    for (const id of ids) {
      for (const attr of localAttributes) {
        const found = attr.values.find((v) => v.id === id);
        if (found) {
          chips.push({ attrId: attr.id, attrName: attr.name, valueId: found.id, label: found.label });
          break;
        }
      }
    }
    return chips;
  };

  const setVariantAttributeForDim = (variantIndex: number, attrId: string, nextValueId: string) => {
    const attr = localAttributes.find((a) => a.id === attrId);
    if (!attr) return;
    const dimValueIds = new Set(attr.values.map((v) => v.id));
    setVariants((current) =>
      current.map((row, idx) => {
        if (idx !== variantIndex) return row;
        const kept = (row.attributeValueIds ?? []).filter((id) => !dimValueIds.has(id));
        const nextIds = nextValueId ? [...kept, nextValueId] : kept;
        const chips = describeAttributeIds(nextIds);
        return {
          ...row,
          attributeValueIds: nextIds,
          label: chips.map((c) => `${c.attrName}: ${c.label}`).join(' / ') || 'تک‌سایز',
        };
      }),
    );
  };

  const extractBaseNumericSku = (sku: string): string => {
    const s = (sku || '').trim();
    if (/^\d+$/.test(s)) return s;
    const m = s.match(/^(\d+)[-–—_:/].+$/);
    return m ? m[1] : '';
  };

  const makeSkuSuffix = (label: string): string => {
    const digits = normalizeDigits(label).match(/\d+/g);
    if (digits && digits.length > 0) return digits.join('');
    const slug = toEnglishSlug(label).replace(/[^a-z0-9]+/gi, '').slice(0, 8);
    return slug || 'v';
  };
  const initialSetSlugs = useMemo(
    () => (product ? productSets[product.slug] || productSets[product.id] || [] : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [product?.id, product?.slug],
  );
  const [selectedSetSlugs, setSelectedSetSlugs] = useState<string[]>(initialSetSlugs);
  const [setSearch, setSetSearch] = useState('');
  const excelInputRef = useRef<HTMLInputElement | null>(null);
  const [excelProducts, setExcelProducts] = useState<ExcelGroupedProduct[]>([]);
  const [excelPickedKey, setExcelPickedKey] = useState('');
  const [excelReplaceSpecs, setExcelReplaceSpecs] = useState(false);
  const [excelFillDesc, setExcelFillDesc] = useState(true);
  const [excelParsing, setExcelParsing] = useState(false);
  const initialCanonicalSettings = useMemo(
    () => resolveCanonicalSettings(seoSettings?.canonical),
    [seoSettings?.canonical],
  );
  const initialCanonicalRaw = product ? initialCanonicalSettings.overrides[product.slug] || '' : '';
  const [canonicalTarget, setCanonicalTarget] = useState<string>(initialCanonicalRaw);
  const [canonicalCustomMode, setCanonicalCustomMode] = useState<boolean>(
    () => Boolean(initialCanonicalRaw && (initialCanonicalRaw.startsWith('/') || /^https?:\/\//i.test(initialCanonicalRaw))),
  );
  const [canonicalSearch, setCanonicalSearch] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploadingImages, setUploadingImages] = useState(false);
  const [showMedia, setShowMedia] = useState(false);
  const [editorLayout, setEditorLayout] = useState<'wide' | 'split'>('wide');

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem('charghad_product_editor_layout_v1');
      if (saved === 'wide' || saved === 'split') setEditorLayout(saved);
    } catch {
      // ignore storage errors
    }
  }, []);

  const changeEditorLayout = (mode: 'wide' | 'split') => {
    setEditorLayout(mode);
    try {
      window.localStorage.setItem('charghad_product_editor_layout_v1', mode);
    } catch {
      // ignore storage errors
    }
  };
  const isSplit = editorLayout === 'split';

  useEffect(() => {
    const loadedVars = getVariantDrafts(product);
    setDraft(getDraft(product));
    setVariants(loadedVars);
    setDeletedVariantIds([]);
    const firstBase = loadedVars.map((v) => extractBaseNumericSku(v.sku)).find(Boolean) || '';
    setBaseParsikSku(firstBase);
    setParsikLookupIdx(null);
    setEditingAttrIdx(null);
    setVariantPickerOpen(true);
    setSelectedSetSlugs(
      product ? productSets[product.slug] || productSets[product.id] || [] : [],
    );
    setSetSearch('');
  }, [product, productSets]);

  useEffect(() => {
    const cfg = resolveCanonicalSettings(seoSettings?.canonical);
    const val = product ? cfg.overrides[product.slug] || '' : '';
    setCanonicalTarget(val);
    setCanonicalCustomMode(Boolean(val && (val.startsWith('/') || /^https?:\/\//i.test(val))));
    setCanonicalSearch('');
  }, [product, seoSettings?.canonical]);

  const discountPercent = useMemo(() => {
    const price = Number(draft.basePrice);
    const comparePrice = Number(draft.compareAtPrice);
    return comparePrice > price && comparePrice > 0
      ? Math.round(((comparePrice - price) / comparePrice) * 100)
      : 0;
  }, [draft.basePrice, draft.compareAtPrice]);

  const updateDraft = <K extends keyof ProductDraft>(key: K, value: ProductDraft[K]) => {
    setDraft((current) => ({ ...current, [key]: value }));
  };

  const makeVariantCombinations = () => {
    const groups = localAttributes
      .map((attribute) => ({
        attribute,
        values: attribute.values.filter((value) => draft.attributeValueIds.includes(value.id)),
      }))
      .filter((group) => group.values.length);
    if (!groups.length) return [];

    return groups.reduce<Array<Array<{ id: string; label: string; attrName: string }>>>(
      (combinations, group) =>
        combinations.flatMap((combination) =>
          group.values.map((value) => [
            ...combination,
            { id: value.id, label: value.label, attrName: group.attribute.name },
          ]),
        ),
      [[]],
    );
  };

  const pendingCombinationsCount = useMemo(() => {
    const groups = localAttributes
      .map((attribute) => ({
        values: attribute.values.filter((value) => draft.attributeValueIds.includes(value.id)),
      }))
      .filter((group) => group.values.length);
    if (!groups.length) return 0;
    return groups.reduce((acc, g) => acc * g.values.length, 1);
  }, [localAttributes, draft.attributeValueIds]);

  const handleGenerateVariants = () => {
    const combos = makeVariantCombinations();
    if (!combos.length) {
      setVariantPickerOpen(true);
      variantPickerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      toast.info('ابتدا مقادیر ویژگی (مثلاً قدبندی‌ها و سایز لباس‌ها) را پایین همین کادر انتخاب کنید.');
      return;
    }
    const existingKeys = new Set(
      variants.map((v) => [...(v.attributeValueIds ?? [])].sort().join('|')),
    );
    const usedSkus = new Set(variants.map((v) => v.sku.trim().toLowerCase()).filter(Boolean));
    const cleanBaseParsik = extractBaseNumericSku(baseParsikSku) || '';
    const baseSkuPrefix = cleanBaseParsik || (draft.sku.trim() || draft.slug.trim() || 'SKU').toUpperCase();
    const defaultPrice = String(Math.max(0, Number(draft.basePrice) || 0));
    const defaultCompare = draft.compareAtPrice.trim();
    const defaultStock = String(Math.max(0, Number(draft.totalStock) || 0));
    const created: VariantDraft[] = [];
    let nextIndex = variants.length + 1;

    for (const combo of combos) {
      const key = combo.map((c) => c.id).sort().join('|');
      if (existingKeys.has(key)) continue;
      existingKeys.add(key);

      let candidateSku = cleanBaseParsik
        ? `${cleanBaseParsik}-${combo.map((c) => makeSkuSuffix(c.label)).join('-')}`
        : `${baseSkuPrefix}-${nextIndex}`;
      if (usedSkus.has(candidateSku.toLowerCase())) {
        let counter = 2;
        while (usedSkus.has(`${candidateSku}-${counter}`.toLowerCase())) {
          counter += 1;
        }
        candidateSku = `${candidateSku}-${counter}`;
      }
      usedSkus.add(candidateSku.toLowerCase());

      created.push({
        id: `new-${Date.now()}-${nextIndex}`,
        sku: candidateSku,
        label: combo.map((c) => `${c.attrName}: ${c.label}`).join(' / '),
        price: defaultPrice,
        compareAtPrice: defaultCompare,
        stock: defaultStock,
        isActive: true,
        attributeValueIds: combo.map((c) => c.id),
        isNew: true,
      });
      nextIndex += 1;
    }

    if (!created.length) {
      toast.info('همه این ترکیب‌ها قبلاً در لیست تنوع‌ها وجود دارند.');
      return;
    }
    setVariants((current) => [...current, ...created]);
    toast.success(
      cleanBaseParsik
        ? `${created.length.toLocaleString('fa-IR')} تنوع جدید با اتصال به کد پارسیک ${cleanBaseParsik} ساخته شد. پس از بررسی قیمت/موجودی، ذخیره کنید.`
        : `${created.length.toLocaleString('fa-IR')} تنوع جدید به لیست اضافه شد. می‌توانید کد پارسیک هر ردیف را ویرایش یا جستجو کنید.`,
    );
  };

  const runParsikSkuSearch = async () => {
    if (!parsikQuery.trim()) return;
    setParsikSearching(true);
    try {
      const qs = new URLSearchParams({ search: parsikQuery.trim(), count: '20', page: '1' });
      const res = await fetch(`${apiBase}/admin/parsik/products?${qs.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.status === false || !Array.isArray(data.items)) {
        toast.error(typeof data.message === 'string' ? data.message : 'جستجو در کاتالوگ پارسیک انجام نشد.');
        setParsikResults([]);
        return;
      }
      setParsikResults(
        (data.items as Record<string, unknown>[]).map((item) => ({
          sku: String(item.fldCodeKala ?? item.Code ?? '').trim(),
          name: String(item.fldNameKala ?? item.Name ?? '').trim(),
          groupName: String(item.fldGroupName ?? item.GroupName ?? '').trim(),
          sitePrice: Number(item.sitePrice ?? item.fldFeeForoosh ?? 0) || 0,
          stock: Math.max(0, Number(item.sumMande ?? item.Few ?? 0) || 0),
        })),
      );
    } catch {
      toast.error('خطا در ارتباط با سرور هنگام جستجو در پارسیک.');
    } finally {
      setParsikSearching(false);
    }
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (uploadingImages) return;
    const basePrice = Number(draft.basePrice);
    if (!draft.title.trim() || !draft.slug.trim() || !Number.isInteger(basePrice) || basePrice < 0) {
      toast.error('عنوان، نامک و قیمت معتبر محصول را وارد کنید.');
      return;
    }

    const imageUrls = draft.imageUrls.split(/\r?\n/).map((url) => url.trim()).filter(Boolean);
    const specs = draft.specs
      .map((spec) => ({ label: (spec.label ?? '').trim(), value: (spec.value ?? '').trim() }))
      .filter((spec) => spec.label && spec.value);
    const compareAtPrice = draft.compareAtPrice.trim() ? Number(draft.compareAtPrice) : null;
    const isVariable = draft.productType === 'VARIABLE';
    const existingVariants = variants.filter((v) => !v.isNew);
    const unsavedNewVariants = variants.filter((v) => v.isNew);
    const autoVariantCombinations = !product && isVariable && !unsavedNewVariants.length ? makeVariantCombinations() : [];
    const sharedPayload = {
      title: draft.title.trim(),
      slug: draft.slug.trim(),
      sku: draft.sku.trim() || null,
      accountingCode: draft.accountingCode.trim() || null,
      shortDescription: draft.shortDescription.trim() || null,
      description: draft.description.trim() || null,
      specs,
      basePrice,
      compareAtPrice,
      totalStock: Math.max(0, Number(draft.totalStock) || 0),
      productType:
        isVariable || existingVariants.length > 0 || unsavedNewVariants.length > 0 || autoVariantCombinations.length > 0
          ? 'VARIABLE'
          : 'SIMPLE',
      status: draft.status,
      ...(product?.updatedAt ? { ifUpdatedAt: product.updatedAt } : {}),
      isFeatured: draft.isFeatured,
      isSpecialOffer: draft.isSpecialOffer,
      seoTitle: draft.seoTitle.trim() || null,
      seoDescription: draft.seoDescription.trim() || null,
      categoryIds: draft.categoryIds,
      tagIds: draft.tagIds,
      images: imageUrls.map((url, index) => ({
        url,
        alt: (draft.imageAlts[url] ?? '').trim() || null,
        isPrimary: index === 0,
      })),
    };

    if (!product && isVariable) {
      if (unsavedNewVariants.length) {
        Object.assign(sharedPayload, {
          variants: unsavedNewVariants.map((variant, index) => ({
            sku: variant.sku.trim() || `${(draft.sku.trim() || draft.slug).toUpperCase()}-${index + 1}`,
            price: Math.max(0, Number(variant.price) || basePrice),
            compareAtPrice: variant.compareAtPrice.trim() ? Number(variant.compareAtPrice) : null,
            stock: Math.max(0, Number(variant.stock) || 0),
            attributeValueIds: variant.attributeValueIds ?? [],
          })),
        });
      } else if (autoVariantCombinations.length) {
        Object.assign(sharedPayload, {
          variants: autoVariantCombinations.map((combination, index) => ({
            sku: `${(draft.sku.trim() || draft.slug).toUpperCase()}-${index + 1}`,
            price: basePrice,
            compareAtPrice,
            stock: Math.max(0, Number(draft.totalStock) || 0),
            attributeValueIds: combination.map((value) => value.id),
          })),
        });
      }
    }

    if (product) {
      Object.assign(sharedPayload, {
        variantUpdates: existingVariants.map((variant) => ({
          id: variant.id,
          sku: variant.sku.trim() || undefined,
          price: Math.max(0, Number(variant.price) || 0),
          compareAtPrice: variant.compareAtPrice.trim() ? Number(variant.compareAtPrice) : null,
          stock: Math.max(0, Number(variant.stock) || 0),
          isActive: variant.isActive,
          attributeValueIds: variant.attributeValueIds ?? [],
        })),
        ...(deletedVariantIds.length
          ? { deletedVariantIds }
          : {}),
        ...(unsavedNewVariants.length
          ? {
              newVariants: unsavedNewVariants.map((variant, index) => ({
                sku: variant.sku.trim() || `${(draft.sku.trim() || draft.slug).toUpperCase()}-${existingVariants.length + index + 1}`,
                price: Math.max(0, Number(variant.price) || basePrice),
                compareAtPrice: variant.compareAtPrice.trim() ? Number(variant.compareAtPrice) : null,
                stock: Math.max(0, Number(variant.stock) || 0),
                attributeValueIds: variant.attributeValueIds ?? [],
              })),
            }
          : {}),
      });
    }

    setSaving(true);
    try {
      const response = await fetch(
        product ? `${apiBase}/admin/products/${product.id}` : `${apiBase}/admin/products`,
        {
          method: product ? 'PATCH' : 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify(sharedPayload),
        },
      );
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        if (response.status === 409 && data?.code === 'VERSION_CONFLICT') {
          toast.error(
            data.message || 'این محصول هم‌زمان در جای دیگری ویرایش شده است. اطلاعات جدید در حال بارگذاری است.',
          );
          onSaved();
          return;
        }
        toast.error(data.message || `ذخیره محصول انجام نشد (کد ${response.status}).`);
        return;
      }
      const targetSlug = draft.slug.trim();
      if (targetSlug) {
        // Only PATCH global productSets when sets were actually modified (prevents wiping sets on unrelated product edits!)
        const setsBefore = [...new Set(initialSetSlugs.filter((s) => s !== targetSlug))].sort().join(',');
        const setsAfter = [...new Set(selectedSetSlugs.filter((s) => s !== targetSlug))].sort().join(',');
        const slugChangedForSets = Boolean(product?.slug && product.slug !== targetSlug && productSets[product.slug]);
        if (setsBefore !== setsAfter || slugChangedForSets) {
          const nextSets: Record<string, string[]> = { ...productSets };
          if (product?.slug && product.slug !== targetSlug) {
            delete nextSets[product.slug];
          }
          if (selectedSetSlugs.length > 0) {
            nextSets[targetSlug] = [...new Set(selectedSetSlugs.filter((s) => s !== targetSlug))];
          } else {
            delete nextSets[targetSlug];
          }
          const setsRes = await fetch(`${apiBase}/admin/settings`, {
            method: 'PATCH',
            headers: {
              'Content-Type': 'application/json',
              Accept: 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ key: 'productSets', value: nextSets }),
          }).catch(() => null);
          if (!setsRes || !setsRes.ok) {
            toast.warning('محصول ذخیره شد، اما ذخیره ست‌های پیشنهادی انجام نشد.');
          }
        }

        // Persist canonical override into settings.seo.canonical only when changed AND admin seoSettings are loaded
        const cleanedCanonical = canonicalTarget.trim();
        const slugChanged = Boolean(product?.slug && product.slug !== targetSlug);
        const canonicalChanged = cleanedCanonical !== initialCanonicalRaw || (slugChanged && Boolean(initialCanonicalRaw));
        if (canonicalChanged) {
          if (
            cleanedCanonical &&
            !canonicalCustomMode &&
            wouldCreateCanonicalLoop(targetSlug, cleanedCanonical, initialCanonicalSettings.overrides)
          ) {
            toast.warning('کنونیکال انتخاب‌شده حلقه ایجاد می‌کرد و ذخیره نشد.');
          } else {
            const baseSeo: Record<string, unknown> | null =
              seoSettings && Object.keys(seoSettings).length > 0 ? seoSettings : null;
            if (!baseSeo) {
              toast.warning('تنظیمات سئو هنوز از سرور بارگذاری نشده است؛ کنونیکال ذخیره نشد تا تنظیمات سئو بازنویسی نشوند.');
            }
            if (baseSeo) {
              const latestCanonical = resolveCanonicalSettings(baseSeo.canonical);
              const nextOverrides = { ...latestCanonical.overrides };
              if (product?.slug && product.slug !== targetSlug) {
                delete nextOverrides[product.slug];
              }
              if (cleanedCanonical && cleanedCanonical !== targetSlug) {
                nextOverrides[targetSlug] = cleanedCanonical;
              } else {
                delete nextOverrides[targetSlug];
              }
              const nextSeo: Record<string, unknown> = {
                ...baseSeo,
                canonical: { ...latestCanonical, overrides: nextOverrides },
              };
              const seoRes = await fetch(`${apiBase}/admin/settings`, {
                method: 'PATCH',
                headers: {
                  'Content-Type': 'application/json',
                  Accept: 'application/json',
                  Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({ key: 'seo', value: nextSeo }),
              }).catch(() => null);
              if (seoRes?.ok) {
                onSeoSaved?.(nextSeo);
                void fetch('/api/revalidate', {
                  method: 'POST',
                  headers: { Authorization: 'Bearer ' + token },
                }).catch(() => {});
              }
            }
          }
        }
        window.dispatchEvent(new Event('site-config:refresh'));
      }
      toast.success(product ? 'اطلاعات کامل محصول ذخیره شد.' : 'محصول جدید با موفقیت ثبت شد.');
      onSaved();
      onClose();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'ارتباط با سرور برقرار نشد.');
    } finally {
      setSaving(false);
    }
  };

  const imageUrls = draft.imageUrls.split(/\r?\n/).map((url) => url.trim()).filter(Boolean);

  function appendImages(urls: string[]) {
    setDraft((current) => {
      const existing = current.imageUrls.split(/\r?\n/).map((url) => url.trim()).filter(Boolean);
      return { ...current, imageUrls: [...new Set([...existing, ...urls])].join('\n') };
    });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-2 backdrop-blur-xs sm:p-4">
      <form
        noValidate
        onSubmit={handleSubmit}
        className={`flex max-h-[94dvh] w-full flex-col overflow-hidden rounded-3xl bg-[#FAFAF9] shadow-2xl transition-[max-width] duration-200 sm:w-[96vw] ${
          isSplit ? 'max-w-[1440px]' : 'max-w-7xl'
        }`}
      >
        <div className="z-20 flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-stone-200 bg-[#FAFAF9]/95 px-4 py-3 backdrop-blur-xs sm:gap-3 sm:px-6 sm:py-4">
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-sm font-black text-stone-900 sm:text-base">
              {product ? 'مدیریت کامل محصول' : 'افزودن محصول جدید'}
            </h2>
            <p className="mt-0.5 truncate text-[11px] text-stone-500 sm:mt-1">محتوا، قیمت‌گذاری، موجودی، ویژگی‌ها و بهینه‌سازی برای موتورهای جستجو</p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <div className="hidden items-center gap-1 rounded-xl border border-stone-200 bg-white p-1 lg:inline-flex" role="group" aria-label="چیدمان فرم محصول">
              <button
                type="button"
                onClick={() => changeEditorLayout('wide')}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition ${
                  !isSplit ? 'bg-stone-900 text-white shadow-xs' : 'text-stone-600 hover:bg-stone-100'
                }`}
              >
                <Maximize2 className="h-3.5 w-3.5" />
                تمام‌عرض
              </button>
              <button
                type="button"
                onClick={() => changeEditorLayout('split')}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition ${
                  isSplit ? 'bg-stone-900 text-white shadow-xs' : 'text-stone-600 hover:bg-stone-100'
                }`}
              >
                <Columns2 className="h-3.5 w-3.5" />
                دوستونه
              </button>
            </div>
            <button type="button" onClick={onClose} className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl hover:bg-stone-200" aria-label="بستن">
              <X className="h-5 w-5 text-stone-500" />
            </button>
          </div>
        </div>

        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-4 sm:p-6">

        <div className={isSplit ? 'grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_380px]' : 'flex flex-col gap-5'}>
          <div className={isSplit ? 'min-w-0 space-y-5' : 'contents'}>
        <section className="order-1 space-y-3 rounded-2xl border border-stone-200 bg-white p-4">
          <h3 className="text-sm font-extrabold text-stone-800">اطلاعات اصلی و محتوای صفحه محصول</h3>
          <div className="grid gap-3 md:grid-cols-2">
            <label className="space-y-1 text-[11px] font-bold text-stone-600">
              عنوان محصول *
              <input required value={draft.title} onChange={(e) => updateDraft('title', e.target.value)} className={fieldClass} />
            </label>
            <div className="space-y-1 text-[11px] font-bold text-stone-600">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="product-slug-input">نامک صفحه محصول *</label>
                <button
                  type="button"
                  onClick={() => {
                    const source = draft.title.trim() || draft.slug.trim();
                    const generated = toEnglishSlug(source);
                    if (!generated) {
                      toast.error('ابتدا عنوان محصول را وارد کنید.');
                      return;
                    }
                    updateDraft('slug', generated);
                    toast.success('اسلاگ انگلیسی تولید شد.');
                  }}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-pink-200 bg-pink-50 px-2 py-0.5 text-[10px] font-bold text-[var(--brand-primary)] transition hover:bg-pink-100"
                >
                  <Sparkles className="h-3 w-3" />
                  <span>تولید اسلاگ انگلیسی</span>
                </button>
              </div>
              <input
                id="product-slug-input"
                required
                dir="ltr"
                value={draft.slug}
                onChange={(e) => updateDraft('slug', e.target.value)}
                className={fieldClass}
              />
              <p className="truncate font-mono text-[10px] font-normal text-stone-400" dir="ltr">
                /product/{draft.slug || 'product-slug'}
              </p>
              {product?.status === 'PUBLISHED' && draft.slug.trim() !== product.slug && (
                <p className="text-[10px] font-bold text-amber-700">
                  توجه سئو: این محصول منتشر شده است؛ بعد از تغییر نامک، ریدایرکت ۳۰۱ از آدرس قبلی ثبت کنید.
                </p>
              )}
            </div>
            <div className="space-y-1.5 md:col-span-2">
              <span className="block text-[11px] font-bold text-stone-600">توضیح کوتاه (نمایش کنار قیمت)</span>
              <ProductRichTextEditor
                value={draft.shortDescription}
                onChange={(shortDescription) => updateDraft('shortDescription', shortDescription)}
                minHeightClass="min-h-28"
                placeholder="نکات کلیدی محصول (مثل جنس پارچه، قد، ویژگی خاص)..."
              />
            </div>
          </div>
          <h4 className="text-xs font-bold text-stone-700">تصویر اصلی و گالری محصول</h4>
          {canManageMedia && (
            <div className="flex flex-wrap items-center gap-2">
              <MediaUploadButton apiBase={apiBase} token={token} onBusyChange={setUploadingImages}
                onUploaded={(images) => {
                  appendImages(images.map(({ id }) => mediaUrl(apiBase, id)));
                  setShowMedia(false);
                }} />
              <button type="button" aria-expanded={showMedia} onClick={() => setShowMedia(!showMedia)} className="rounded-xl border border-stone-200 px-3 py-2 text-xs font-bold text-stone-700 hover:border-pink-300">
                {showMedia ? 'بستن کتابخانهٔ رسانه' : 'انتخاب از رسانه'}
              </button>
            </div>
          )}
          {showMedia && <MediaLibrary apiBase={apiBase} token={token} selectedUrls={imageUrls} onSelect={(url) => appendImages([url])} />}
          {imageUrls.length > 0 && (
            <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap" aria-label="تصاویر انتخاب‌شدهٔ محصول">
              {imageUrls.map((url, index) => {
                const isVideo = /\.(mp4|webm|mov)(\?|$)/i.test(url);
                return (
                <div key={`${index}:${url}`} className="relative space-y-1 rounded-xl border border-stone-200 p-2 text-center sm:w-44">
                  {isVideo ? (
                    <video src={url} muted playsInline controls className="h-28 w-full rounded-lg bg-stone-900 object-cover" />
                  ) : (
                    <img src={url} alt={draft.imageAlts[url] || (index === 0 ? 'تصویر اصلی محصول' : `تصویر ${index + 1} محصول`)} className="h-28 w-full rounded-lg object-cover" />
                  )}
                  <button type="button" aria-label={`حذف ${isVideo ? 'ویدیو' : `تصویر ${index + 1}`} محصول`}
                    onClick={() => updateDraft('imageUrls', imageUrls.filter((_, position) => position !== index).join('\n'))}
                    className="absolute start-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-white text-rose-700 shadow-sm"><X aria-hidden="true" className="h-4 w-4" /></button>
                  {isVideo ? (
                    <span className="text-xs font-bold text-indigo-700">ویدیوی محصول</span>
                  ) : index === 0 ? <span className="text-xs font-bold text-pink-800">تصویر اصلی</span> : (
                    <button type="button" aria-label={`انتخاب تصویر ${index + 1} به عنوان تصویر اصلی`}
                      onClick={() => updateDraft('imageUrls', [url, ...imageUrls.filter((_, position) => position !== index)].join('\n'))}
                      className="text-xs font-bold text-stone-700 hover:text-pink-700">انتخاب به‌عنوان اصلی</button>
                  )}
                  <label className="block text-right text-[11px] font-bold text-stone-600">
                    متن جایگزین تصویر (ALT)
                    <input
                      value={draft.imageAlts[url] ?? ''}
                      onChange={(event) => updateDraft('imageAlts', { ...draft.imageAlts, [url]: event.target.value })}
                      maxLength={255}
                      placeholder="توصیف دقیق تصویر"
                      className={`${fieldClass} mt-1`}
                    />
                  </label>
                </div>
                );
              })}
            </div>
          )}

          {/* Dedicated Short Video Input */}
          <div className="space-y-1.5 rounded-xl border border-indigo-100 bg-indigo-50/50 p-3">
            <label className="block text-xs font-bold text-indigo-900">
              ویدیوی کوتاه تن‌خور / جنس پارچه (اختیاری — لینک مستقیم MP4 / WebM)
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="url"
                dir="ltr"
                value={imageUrls.find((u) => /\.(mp4|webm|mov)(\?|$)/i.test(u)) || ''}
                onChange={(e) => {
                  const nextVid = e.target.value.trim();
                  const onlyImages = imageUrls.filter((u) => !/\.(mp4|webm|mov)(\?|$)/i.test(u));
                  updateDraft('imageUrls', (nextVid ? [...onlyImages, nextVid] : onlyImages).join('\n'));
                }}
                placeholder="https://example.com/chador-preview.mp4"
                className={`${fieldClass} min-w-0 flex-1 font-mono`}
              />
              {imageUrls.some((u) => /\.(mp4|webm|mov)(\?|$)/i.test(u)) && (
                <button
                  type="button"
                  onClick={() =>
                    updateDraft(
                      'imageUrls',
                      imageUrls.filter((u) => !/\.(mp4|webm|mov)(\?|$)/i.test(u)).join('\n'),
                    )
                  }
                  className="rounded-xl border border-rose-200 bg-white px-3 py-2 text-xs font-bold text-rose-700 hover:bg-rose-50"
                >
                  حذف ویدیو
                </button>
              )}
            </div>
            <p className="text-[11px] text-indigo-700/80">
              ویدیو به‌صورت خودکار به‌عنوان اسلاید اختصاصی «▶ ویدیو» در گالری صفحه محصول نمایش داده می‌شود.
            </p>
          </div>
          <details className="text-xs text-stone-600">
            <summary className="cursor-pointer">ویرایش آدرس تصویرها</summary>
            <textarea aria-label="آدرس تصاویر محصول" dir="ltr" rows={2} value={draft.imageUrls} onChange={(e) => updateDraft('imageUrls', e.target.value)} className={`${fieldClass} mt-2 font-mono`} />
          </details>
          <div className="space-y-1">
            <label className="block text-[11px] font-bold text-stone-600">
              توضیحات کامل محصول
            </label>
            <ProductRichTextEditor
              value={draft.description}
              onChange={(description) => updateDraft('description', description)}
              allowSpecsShortcode
            />
          </div>
          <div className="space-y-3 rounded-xl border border-stone-200/80 bg-stone-50/60 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-extrabold text-stone-800">مشخصات و ویژگی‌های محصول</span>
                <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-stone-500 ring-1 ring-stone-200">
                  {draft.specs.length.toLocaleString('fa-IR')} مورد
                </span>
                {/\[(?:جدول-مشخصات|specs)\]/i.test(draft.description) && (
                  <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 ring-1 ring-emerald-200">
                    ✓ فراخوانی‌شده وسط متن
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {/<table[\s>]/i.test(draft.description) && (
                  <button
                    type="button"
                    onClick={() => {
                      try {
                        const parser = new DOMParser();
                        const doc = parser.parseFromString(draft.description, 'text/html');
                        const table = doc.querySelector('table');
                        if (!table) return;
                        const extracted: Array<{ label: string; value: string }> = [];
                        table.querySelectorAll('tr').forEach((row) => {
                          const cells = row.querySelectorAll('th, td');
                          if (cells.length < 2) return;
                          const label = (cells[0].textContent || '').trim();
                          const value = (cells[1].textContent || '').trim();
                          if (!label || !value) return;
                          if (label === 'ویژگی' && (value === 'مشخصات' || value === 'مقدار' || value === 'توضیحات')) return;
                          extracted.push({ label, value });
                        });
                        if (!extracted.length) {
                          toast.error('ردیف معتبری در جدول توضیحات پیدا نشد.');
                          return;
                        }
                        const existingLabels = new Set(draft.specs.map((s) => (s.label ?? '').trim()));
                        const merged = [
                          ...draft.specs.filter((s) => (s.label ?? '').trim() || (s.value ?? '').trim()),
                          ...extracted.filter((s) => !existingLabels.has(s.label)),
                        ];
                        updateDraft('specs', merged);
                        const prev = table.previousElementSibling;
                        if (prev && /^H[2-4]$/.test(prev.tagName) && /جدول مشخصات|مشخصات محصول/i.test(prev.textContent || '')) {
                          prev.remove();
                        }
                        const placeholder = doc.createElement('p');
                        placeholder.textContent = '[جدول-مشخصات]';
                        table.replaceWith(placeholder);
                        updateDraft('description', doc.body.innerHTML.trim());
                        toast.success(`${extracted.length.toLocaleString('fa-IR')} ویژگی منتقل شد و کد [جدول-مشخصات] دقیقاً در همان جای متن قرار گرفت.`);
                      } catch {
                        toast.error('خطا در خواندن جدول توضیحات.');
                      }
                    }}
                    className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2.5 py-1.5 text-[11px] font-bold text-amber-800 ring-1 ring-amber-200 transition hover:bg-amber-100"
                    title="انتقال جدول HTML داخل توضیحات به این بخش و حذف نسخه تکراری از متن"
                  >
                    <Sparkles className="h-3.5 w-3.5" /> استخراج جدول از توضیحات
                  </button>
                )}
                <input
                  ref={excelInputRef}
                  type="file"
                  accept=".xlsx,.csv"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    e.target.value = '';
                    if (!file) return;
                    setExcelParsing(true);
                    try {
                      const sheet = await readSpreadsheetFile(file, 0);
                      const parsed = parseExcelProducts(sheet.rows);
                      if (!parsed.products.length) {
                        toast.error('هیچ محصولی در فایل اکسل یافت نشد.');
                        return;
                      }
                      const targetNorm = normalizePersianForMatch(draft.title || '');
                      const targetTokens = targetNorm.split(' ').filter((t) => t.length >= 2);
                      let best = parsed.products[0];
                      let bestScore = -1;
                      for (const ep of parsed.products) {
                        const epNorm = normalizePersianForMatch(ep.originalTitle);
                        let score = 0;
                        if (targetNorm && epNorm === targetNorm) score = 100;
                        else if (targetNorm && (epNorm.includes(targetNorm) || targetNorm.includes(epNorm))) score = 70;
                        else if (targetTokens.length) {
                          const hits = targetTokens.filter((tok) => epNorm.includes(tok)).length;
                          score = (hits / targetTokens.length) * 60;
                        }
                        if (score > bestScore) {
                          bestScore = score;
                          best = ep;
                        }
                      }
                      setExcelProducts(parsed.products);
                      setExcelPickedKey(best.groupKey);
                      toast.success(
                        `${parsed.products.length.toLocaleString('fa-IR')} محصول از اکسل خوانده شد. لطفاً ردیف مورد نظر را تایید و اعمال کنید.`,
                      );
                    } catch (err) {
                      toast.error(err instanceof Error ? err.message : 'خطا در خواندن فایل اکسل.');
                    } finally {
                      setExcelParsing(false);
                    }
                  }}
                />
                <button
                  type="button"
                  disabled={excelParsing}
                  onClick={() => excelInputRef.current?.click()}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-[11px] font-bold text-emerald-800 ring-1 ring-emerald-200 transition hover:bg-emerald-100 disabled:opacity-50"
                  title="وارد کردن مشخصات فنی (و در صورت خالی‌بودن، توضیحات) از فایل اکسل"
                >
                  <FileSpreadsheet className="h-3.5 w-3.5" />
                  {excelParsing ? 'در حال خواندن…' : 'وارد کردن از اکسل'}
                </button>
                <button
                  type="button"
                  onClick={() => updateDraft('specs', [...draft.specs, { label: '', value: '' }])}
                  className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1.5 text-[11px] font-bold text-stone-700 ring-1 ring-stone-200 transition hover:bg-pink-50 hover:text-[var(--brand-primary)] hover:ring-pink-200"
                >
                  <Plus className="h-3.5 w-3.5" /> افزودن ویژگی
                </button>
              </div>
            </div>

            {excelProducts.length > 0 && (() => {
              const picked = excelProducts.find((ep) => ep.groupKey === excelPickedKey) ?? excelProducts[0];
              const pickedSpecs = Object.entries(picked.specs)
                .map(([label, value]) => ({ label: label.trim(), value: String(value ?? '').trim() }))
                .filter((s) => s.label && s.value);
              return (
                <div className="space-y-2.5 rounded-xl border border-emerald-200 bg-emerald-50/60 p-3 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-emerald-900">
                      انتخاب محصول از فایل اکسل ({excelProducts.length.toLocaleString('fa-IR')} مورد):
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setExcelProducts([]);
                        setExcelPickedKey('');
                      }}
                      className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-lg text-emerald-800 hover:bg-emerald-100"
                      aria-label="بستن پنل اکسل"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                    <select
                      value={picked.groupKey}
                      onChange={(e) => setExcelPickedKey(e.target.value)}
                      className="h-9 flex-1 rounded-lg border border-emerald-200 bg-white px-2.5 text-xs font-bold text-stone-800 outline-none focus:border-emerald-500"
                    >
                      {excelProducts.map((ep) => (
                        <option key={ep.groupKey} value={ep.groupKey}>
                          {ep.title} {ep.fabric ? `— ${ep.fabric}` : ''} ({Object.keys(ep.specs).length.toLocaleString('fa-IR')} ویژگی)
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => {
                        const existingClean = draft.specs.filter((s) => (s.label ?? '').trim() || (s.value ?? '').trim());
                        let nextSpecs: Array<{ label: string; value: string }>;
                        if (excelReplaceSpecs) {
                          nextSpecs = pickedSpecs;
                        } else {
                          const merged = existingClean.map((s) => ({ ...s }));
                          const existingMap = new Map(merged.map((s) => [(s.label ?? '').trim(), s]));
                          for (const item of pickedSpecs) {
                            const found = existingMap.get(item.label);
                            if (found) {
                              found.value = item.value;
                            } else {
                              merged.push({ ...item });
                            }
                          }
                          nextSpecs = merged;
                        }
                        updateDraft('specs', nextSpecs);
                        if (excelFillDesc) {
                          if (!draft.shortDescription.trim() && picked.shortDescription.trim()) {
                            updateDraft('shortDescription', picked.shortDescription.trim());
                          }
                          if (!draft.description.trim() && picked.description.trim()) {
                            updateDraft('description', picked.description.trim());
                          }
                        }
                        toast.success(
                          `${pickedSpecs.length.toLocaleString('fa-IR')} ویژگی از «${picked.title}» وارد شد. فراموش نکنید دکمه ذخیره محصول را بزنید.`,
                        );
                        setExcelProducts([]);
                        setExcelPickedKey('');
                      }}
                      className="inline-flex h-9 shrink-0 cursor-pointer items-center justify-center gap-1 rounded-lg bg-emerald-600 px-4 text-xs font-bold text-white transition hover:bg-emerald-700"
                    >
                      اعمال مشخصات ({pickedSpecs.length.toLocaleString('fa-IR')})
                    </button>
                  </div>
                  <div className="flex flex-wrap items-center gap-4 text-[11px] font-bold text-emerald-900">
                    <label className="inline-flex cursor-pointer items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={excelReplaceSpecs}
                        onChange={(e) => setExcelReplaceSpecs(e.target.checked)}
                        className="h-3.5 w-3.5 accent-emerald-600"
                      />
                      جایگزینی کامل ویژگی‌های فعلی
                    </label>
                    <label className="inline-flex cursor-pointer items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={excelFillDesc}
                        onChange={(e) => setExcelFillDesc(e.target.checked)}
                        className="h-3.5 w-3.5 accent-emerald-600"
                      />
                      پر کردن توضیح کوتاه و تکمیلی (فقط اگر خالی است)
                    </label>
                  </div>
                  {pickedSpecs.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1 text-[10px]">
                      {pickedSpecs.map((s) => (
                        <span key={s.label} className="rounded-lg border border-emerald-200 bg-white px-2 py-0.5 text-stone-700">
                          <b>{s.label}:</b> {s.value}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              );
            })()}

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[10px] font-bold text-stone-400">قالب آماده:</span>
              {['جنس پارچه', 'کشور مبدأ پارچه', 'قدبندی (سایز)', 'نوع مچ و آستین', 'نحوه بسته شدن', 'کاربرد', 'میزان چروک‌پذیری', 'ایستایی و وزن', 'نحوه شستشو', 'برند / تولیدکننده'].map((tpl) => {
                const exists = draft.specs.some((s) => (s.label ?? '').trim() === tpl);
                return (
                  <button
                    key={tpl}
                    type="button"
                    disabled={exists}
                    onClick={() => updateDraft('specs', [...draft.specs, { label: tpl, value: '' }])}
                    className={`rounded-full px-2.5 py-1 text-[10px] font-bold transition ${
                      exists
                        ? 'cursor-default bg-pink-50 text-[var(--brand-primary)]/60 ring-1 ring-pink-100'
                        : 'bg-white text-stone-600 ring-1 ring-stone-200 hover:bg-pink-50 hover:text-[var(--brand-primary)] hover:ring-pink-200'
                    }`}
                  >
                    {exists ? `✓ ${tpl}` : `+ ${tpl}`}
                  </button>
                );
              })}
            </div>

            {draft.specs.length === 0 ? (
              <p className="rounded-xl border border-dashed border-stone-300 bg-white/70 px-3 py-4 text-center text-[11px] text-stone-500">
                هنوز ویژگی‌ای ثبت نشده است. تا زمانی که این بخش خالی باشد، جدول مشخصات در صفحه محصول نمایش داده نمی‌شود.
              </p>
            ) : (
              <div className="space-y-2">
                {draft.specs.map((spec, index) => (
                  <div key={index} className="grid grid-cols-1 items-center gap-2 rounded-xl bg-white p-2 ring-1 ring-stone-200/80 sm:grid-cols-[1fr_1fr_auto] sm:p-1.5">
                    <input
                      value={spec.label}
                      onChange={(e) => updateDraft('specs', draft.specs.map((item, i) => (i === index ? { ...item, label: e.target.value } : item)))}
                      placeholder="عنوان ویژگی (مثلاً جنس پارچه)"
                      className={fieldClass}
                    />
                    <input
                      value={spec.value}
                      onChange={(e) => updateDraft('specs', draft.specs.map((item, i) => (i === index ? { ...item, value: e.target.value } : item)))}
                      placeholder="مقدار (مثلاً ژرژت کره)"
                      className={fieldClass}
                    />
                    <div className="flex items-center justify-end gap-1 pl-0.5 sm:gap-0.5">
                      <button
                        type="button"
                        disabled={index === 0}
                        onClick={() => {
                          const next = [...draft.specs];
                          [next[index - 1], next[index]] = [next[index], next[index - 1]];
                          updateDraft('specs', next);
                        }}
                        className="rounded-lg p-2 text-stone-400 transition hover:bg-stone-100 hover:text-stone-700 disabled:opacity-30 sm:p-1.5"
                        aria-label="انتقال به بالا"
                        title="بالا"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={index === draft.specs.length - 1}
                        onClick={() => {
                          const next = [...draft.specs];
                          [next[index], next[index + 1]] = [next[index + 1], next[index]];
                          updateDraft('specs', next);
                        }}
                        className="rounded-lg p-2 text-stone-400 transition hover:bg-stone-100 hover:text-stone-700 disabled:opacity-30 sm:p-1.5"
                        aria-label="انتقال به پایین"
                        title="پایین"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => updateDraft('specs', draft.specs.filter((_, i) => i !== index))}
                        className="rounded-lg p-2 text-rose-500 transition hover:bg-rose-50 sm:p-1.5"
                        aria-label="حذف ویژگی"
                        title="حذف"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <p className="text-[10px] text-stone-400">
              این ویژگی‌ها به‌صورت جدول شیک در صفحه محصول (هم داخل توضیحات و هم در تب «مشخصات محصول») و همچنین در فیلترهای فروشگاه نمایش داده می‌شوند.
            </p>
          </div>
        </section>

        {draft.productType === 'VARIABLE' && (
          <section className="order-3 space-y-4 rounded-2xl border border-pink-200/80 bg-pink-50/20 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-extrabold text-stone-800">ویژگی‌ها و تنوع‌های محصول</h3>
                <p className="mt-0.5 text-[11px] text-stone-500">
                  برای ترکیب‌های دارای یک کد مشترک در پارسیک، «کد پایه پارسیک» را وارد کنید تا کدهایی مثل <span className="font-mono" dir="ltr">23173-140</span> ساخته شود (یکتا در سایت و متصل به همان کد در پارسیک).
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setRangeModalOpen(true)}
                  className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-pink-200 bg-white px-3 text-xs font-bold text-[var(--brand-primary-hover)] transition hover:bg-pink-50"
                >
                  <Ruler className="h-3.5 w-3.5" />
                  تولید بازه (قد / سایز)
                </button>
                <input
                  dir="ltr"
                  value={baseParsikSku}
                  onChange={(e) => setBaseParsikSku(normalizeDigits(e.target.value).replace(/[^\d]/g, ''))}
                  placeholder="کد پایه پارسیک (اختیاری)"
                  aria-label="کد پایه پارسیک برای تولید ترکیب‌ها"
                  className="h-9 w-40 rounded-xl border border-stone-200 bg-white px-3 text-left font-mono text-xs outline-none focus:border-[var(--brand-primary)]"
                />
                <button
                  type="button"
                  onClick={handleGenerateVariants}
                  className={`inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl px-3.5 text-xs font-bold text-white transition ${
                    pendingCombinationsCount > 0
                      ? 'bg-[var(--brand-primary)] shadow-sm shadow-pink-500/20 hover:bg-[var(--brand-primary-hover)]'
                      : 'bg-stone-800 hover:bg-stone-700'
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {pendingCombinationsCount > 0
                    ? `تولید تنوع‌ها (${pendingCombinationsCount.toLocaleString('fa-IR')} ترکیب)`
                    : 'تولید تنوع‌ها'}
                </button>
              </div>
            </div>

            {variants.length > 0 ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-extrabold text-stone-800">
                    لیست تنوع‌ها ({variants.length.toLocaleString('fa-IR')} مورد — قیمت صفحه محصول از تنوع انتخاب‌شده می‌آید)
                  </h4>
                </div>
                <div className="hidden grid-cols-[1.2fr_1fr_1fr_0.8fr_auto] gap-2 px-2 text-[10px] font-bold text-stone-500 md:grid">
                  <span>تنوع / SKU</span>
                  <span>قیمت (تومان)</span>
                  <span>قیمت قبلی</span>
                  <span>موجودی</span>
                  <span>وضعیت</span>
                </div>
                {variants.map((variant, index) => {
                  const rowChips = describeAttributeIds(variant.attributeValueIds ?? []);
                  const isEditingAttrs = editingAttrIdx === index;
                  return (
                  <div
                    key={variant.id}
                    className={`space-y-2 rounded-xl border p-2.5 md:p-2 ${
                      variant.isNew ? 'border-emerald-200 bg-emerald-50/40' : 'border-stone-200/80 bg-white'
                    }`}
                  >
                  <div className="grid grid-cols-2 items-end gap-2 md:grid-cols-[1.2fr_1fr_1fr_0.8fr_auto] md:items-center">
                    <div className="col-span-2 min-w-0 space-y-1.5 md:col-span-1">
                      <div className="flex flex-wrap items-center gap-1">
                        {rowChips.length > 0 ? (
                          rowChips.map((chip) => {
                            const isHeight = chip.attrName.includes('قد');
                            const isSize = chip.attrName.includes('سایز') || chip.attrName.includes('قواره');
                            const chipCls = isHeight
                              ? 'bg-sky-50 text-sky-800 ring-sky-200'
                              : isSize
                                ? 'bg-pink-50 text-[var(--brand-primary-hover)] ring-pink-200'
                                : 'bg-stone-100 text-stone-700 ring-stone-200';
                            return (
                              <span
                                key={`${variant.id}-${chip.valueId}`}
                                className={`inline-flex items-center rounded-md px-1.5 py-0.5 text-[10px] font-bold ring-1 ${chipCls}`}
                              >
                                {chip.attrName}: {chip.label}
                              </span>
                            );
                          })
                        ) : (
                          <span className="truncate text-[11px] font-bold text-stone-800">{variant.label}</span>
                        )}
                        <button
                          type="button"
                          onClick={() => setEditingAttrIdx(isEditingAttrs ? null : index)}
                          title="تفکیک یا تغییر ویژگی‌های این تنوع (قدبندی، سایز لباس، رنگ...)"
                          className={`inline-flex cursor-pointer items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[9px] font-bold transition ${
                            isEditingAttrs
                              ? 'bg-stone-900 text-white'
                              : 'bg-stone-100 text-stone-600 hover:bg-pink-50 hover:text-[var(--brand-primary)]'
                          }`}
                        >
                          <SlidersHorizontal className="h-2.5 w-2.5" />
                          {isEditingAttrs ? 'بستن' : 'ویژگی‌ها'}
                        </button>
                        {variant.isNew && (
                          <span className="shrink-0 rounded-full bg-emerald-100 px-1.5 py-0.5 text-[9px] font-bold text-emerald-700">
                            جدید
                          </span>
                        )}
                        {(() => {
                          const baseCode = extractBaseNumericSku(variant.sku);
                          if (!baseCode || baseCode === variant.sku.trim()) return null;
                          return (
                            <span
                              className="shrink-0 rounded-full bg-sky-50 px-1.5 py-0.5 text-[9px] font-bold text-sky-700 ring-1 ring-sky-200"
                              title="متصل به کد پارسیک برای سینک قیمت، موجودی و فاکتور"
                            >
                              پارسیک: {baseCode}
                            </span>
                          );
                        })()}
                      </div>
                      <div className="flex items-center gap-1">
                        <input
                          dir="ltr"
                          aria-label={`SKU تنوع ${variant.label}`}
                          value={variant.sku}
                          onChange={(e) =>
                            setVariants((current) =>
                              current.map((item, i) => (i === index ? { ...item, sku: e.target.value } : item)),
                            )
                          }
                          placeholder="کد پارسیک یا 23173-140"
                          className="min-w-0 flex-1 rounded-lg border border-stone-200 bg-white px-2 py-1.5 text-left font-mono text-base outline-none focus:border-[var(--brand-primary)] sm:py-1 sm:text-[10px]"
                        />
                        <button
                          type="button"
                          title="جستجو و انتخاب کد کالا از پارسیک"
                          aria-label="جستجو در پارسیک"
                          onClick={() => {
                            setParsikResults([]);
                            setParsikQuery(draft.title.split(' ').slice(0, 2).join(' '));
                            setParsikLookupIdx(index);
                          }}
                          className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-stone-200 bg-stone-50 text-stone-600 transition hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)] sm:h-7 sm:w-7"
                        >
                          <Search className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                    <div className="space-y-1">
                      <span className="block text-[10px] font-bold text-stone-500 md:hidden">قیمت (تومان)</span>
                      <input aria-label="قیمت تنوع" type="text" inputMode="numeric" dir="ltr" value={formatPriceInput(variant.price)} onChange={(e) => { const clean = normalizeDigits(e.target.value); setVariants((current) => current.map((item, i) => i === index ? { ...item, price: clean } : item)); }} className={`${fieldClass} text-left font-mono`} />
                    </div>
                    <div className="space-y-1">
                      <span className="block text-[10px] font-bold text-stone-500 md:hidden">قیمت قبلی</span>
                      <input aria-label="قیمت قبل از تخفیف تنوع" type="text" inputMode="numeric" dir="ltr" value={formatPriceInput(variant.compareAtPrice)} onChange={(e) => { const clean = normalizeDigits(e.target.value); setVariants((current) => current.map((item, i) => i === index ? { ...item, compareAtPrice: clean } : item)); }} placeholder="اختیاری" className={`${fieldClass} text-left font-mono placeholder:text-right placeholder:font-sans`} />
                    </div>
                    <div className="space-y-1">
                      <span className="block text-[10px] font-bold text-stone-500 md:hidden">موجودی</span>
                      <input aria-label="موجودی تنوع" type="text" inputMode="numeric" dir="ltr" value={variant.stock} onChange={(e) => { const clean = normalizeDigits(e.target.value); setVariants((current) => current.map((item, i) => i === index ? { ...item, stock: clean } : item)); }} className={`${fieldClass} text-left font-mono`} />
                    </div>
                    <div className="flex min-h-10 items-center justify-end gap-2 md:justify-start">
                      <label className="flex items-center gap-1.5 text-[11px] font-bold text-stone-600 md:text-[10px]">
                        <input type="checkbox" checked={variant.isActive} onChange={(e) => setVariants((current) => current.map((item, i) => i === index ? { ...item, isActive: e.target.checked } : item))} className="h-4 w-4 accent-[var(--brand-primary)]" />
                        فعال
                      </label>
                      <button
                        type="button"
                        aria-label="حذف تنوع"
                        title={variant.isNew ? 'حذف تنوع جدید' : 'حذف این تنوع هنگام ذخیره'}
                        onClick={() => {
                          if (!variant.isNew && variant.id) {
                            setDeletedVariantIds((prev) => (prev.includes(variant.id) ? prev : [...prev, variant.id]));
                          }
                          setVariants((current) => current.filter((_, i) => i !== index));
                          if (editingAttrIdx === index) setEditingAttrIdx(null);
                        }}
                        className="cursor-pointer rounded-lg p-2 text-rose-500 transition hover:bg-rose-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  {isEditingAttrs && localAttributes.length > 0 && (
                    <div className="grid gap-2 rounded-lg border border-stone-200/80 bg-stone-50/80 p-2.5 sm:grid-cols-2 lg:grid-cols-3">
                      {localAttributes.map((attr) => {
                        const dimValIds = new Set(attr.values.map((v) => v.id));
                        const currentVal = (variant.attributeValueIds ?? []).find((id) => dimValIds.has(id)) ?? '';
                        return (
                          <label key={attr.id} className="space-y-1 text-[10px] font-bold text-stone-600">
                            <span>{attr.name}</span>
                            <select
                              value={currentVal}
                              onChange={(e) => setVariantAttributeForDim(index, attr.id, e.target.value)}
                              className="h-8 w-full rounded-lg border border-stone-200 bg-white px-2 text-xs font-bold text-stone-800 outline-none focus:border-[var(--brand-primary)]"
                            >
                              <option value="">— ندارد / حذف —</option>
                              {attr.values.map((val) => (
                                <option key={val.id} value={val.id}>
                                  {val.label}
                                </option>
                              ))}
                            </select>
                          </label>
                        );
                      })}
                    </div>
                  )}
                  </div>
                  );
                })}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-pink-200 bg-white/80 px-4 py-3 text-center text-xs text-stone-500">
                هنوز تنوعی برای این محصول ثبت نشده است. مقادیر ویژگی‌های مورد نظر را انتخاب کنید و روی «تولید تنوع‌ها» بزنید تا لیست تنوع‌ها اینجا ساخته شود.
              </div>
            )}

            <div
              ref={variantPickerRef}
              className="rounded-xl border border-pink-200/80 bg-white/80 p-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setVariantPickerOpen((o) => !o)}
                  className="flex cursor-pointer items-center gap-2 text-xs font-extrabold text-stone-800"
                >
                  <span>
                    {variants.length > 0
                      ? 'انتخاب ویژگی‌ها برای افزودن ترکیب‌های جدید (قدبندی، سایز لباس، رنگ…)'
                      : 'انتخاب مقادیر ویژگی‌ها برای تولید تنوع'}
                  </span>
                  <span className="rounded-md bg-pink-50 px-2 py-0.5 text-[10px] font-bold text-[var(--brand-primary)]">
                    {variantPickerOpen ? 'بستن' : 'باز کردن'}
                  </span>
                </button>
                {draft.attributeValueIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => updateDraft('attributeValueIds', [])}
                    className="cursor-pointer rounded-lg px-2 py-1 text-[10px] font-bold text-rose-600 hover:bg-rose-50"
                  >
                    پاک‌کردن انتخاب ({draft.attributeValueIds.length.toLocaleString('fa-IR')})
                  </button>
                )}
              </div>
              {variantPickerOpen && (
              <div className="mt-3">
                {localAttributes.length > 0 ? (
                  <div className="grid gap-2.5 md:grid-cols-2">
                    {localAttributes.map((attribute) => (
                      <div key={attribute.id} className="space-y-2 rounded-xl border border-stone-200/80 bg-white p-3">
                        <div className="text-xs font-bold text-stone-700">{attribute.name}</div>
                        <div className="flex flex-wrap gap-1.5">
                          {attribute.values.map((value) => {
                            const selected = draft.attributeValueIds.includes(value.id);
                            const alreadyUsed = usedAttributeValueIds.has(value.id);
                            return (
                              <button
                                key={value.id}
                                type="button"
                                onClick={() =>
                                  updateDraft(
                                    'attributeValueIds',
                                    selected
                                      ? draft.attributeValueIds.filter((id) => id !== value.id)
                                      : [...draft.attributeValueIds, value.id],
                                  )
                                }
                                title={alreadyUsed ? 'این مقدار روی تنوع‌های فعلی محصول ثبت شده است' : undefined}
                                className={`inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition ${
                                  selected
                                    ? 'bg-[var(--brand-primary)] text-white shadow-xs'
                                    : alreadyUsed
                                      ? 'border border-pink-300 bg-pink-50/70 text-[var(--brand-primary-hover)] hover:border-[var(--brand-primary)]'
                                      : 'border border-stone-200 bg-stone-50 text-stone-700 hover:border-[var(--brand-primary)]'
                                }`}
                              >
                                {alreadyUsed && !selected && (
                                  <span className="h-1.5 w-1.5 rounded-full bg-[var(--brand-primary)]" aria-hidden="true" />
                                )}
                                <span>{value.label}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="rounded-xl border border-dashed border-stone-200 bg-white px-4 py-3 text-xs text-stone-500">
                    هنوز ویژگی قابل انتخابی تعریف نشده است. از تب «ویژگی‌های محصول» مقادیری مثل قدبندی یا رنگ اضافه کنید.
                  </div>
                )}
              </div>
              )}
            </div>

            {deletedVariantIds.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50/70 px-3 py-2 text-[11px] font-bold text-rose-700">
                <span>
                  {deletedVariantIds.length.toLocaleString('fa-IR')} تنوع در صف حذف است؛ با زدن «ذخیره تغییرات» حذف می‌شوند.
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setDeletedVariantIds([]);
                    setVariants(getVariantDrafts(product));
                  }}
                  className="cursor-pointer rounded-lg border border-rose-200 bg-white px-2.5 py-1 text-[10px] hover:bg-rose-100"
                >
                  بازگردانی
                </button>
              </div>
            )}

            {parsikLookupIdx !== null && (
              <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 p-3 backdrop-blur-xs">
                <div className="flex max-h-[82vh] w-full max-w-xl flex-col overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-2xl">
                  <div className="flex items-center justify-between border-b border-stone-100 px-5 py-3.5">
                    <h4 className="text-sm font-black text-stone-900">اتصال کد کالا از پارسیک</h4>
                    <button
                      type="button"
                      aria-label="بستن جستجوی پارسیک"
                      onClick={() => setParsikLookupIdx(null)}
                      className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl text-stone-500 hover:bg-stone-100"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="flex gap-2 border-b border-stone-100 p-4">
                    <input
                      type="search"
                      value={parsikQuery}
                      onChange={(e) => setParsikQuery(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          void runParsikSkuSearch();
                        }
                      }}
                      placeholder="نام یا کد کالا در پارسیک..."
                      className="h-10 flex-1 rounded-xl border border-stone-200 px-3 text-xs outline-none focus:border-[var(--brand-primary)]"
                    />
                    <button
                      type="button"
                      disabled={parsikSearching}
                      onClick={() => void runParsikSkuSearch()}
                      className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl bg-stone-900 px-4 text-xs font-bold text-white hover:bg-[var(--brand-primary)] disabled:opacity-50"
                    >
                      <Search className="h-3.5 w-3.5" />
                      {parsikSearching ? 'جستجو…' : 'جستجو'}
                    </button>
                  </div>
                  <div className="flex-1 divide-y divide-stone-100 overflow-y-auto">
                    {parsikResults.length === 0 ? (
                      <p className="py-10 text-center text-xs text-stone-400">
                        {parsikSearching ? 'در حال جستجو در کاتالوگ پارسیک…' : 'نام مدل یا کد کالا را بنویسید و جستجو را بزنید.'}
                      </p>
                    ) : (
                      parsikResults.map((item) => (
                        <div key={item.sku} className="flex items-center justify-between gap-3 px-4 py-3 text-xs hover:bg-stone-50">
                          <div className="min-w-0">
                            <div className="font-bold text-stone-900">
                              <span className="ml-2 font-mono text-stone-500">{item.sku}</span>
                              {item.name}
                            </div>
                            <div className="mt-0.5 text-[11px] text-stone-500">
                              {item.groupName} · قیمت: {item.sitePrice.toLocaleString('fa-IR')} · موجودی: {item.stock.toLocaleString('fa-IR')}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              const targetRow = variants[parsikLookupIdx];
                              const usedElsewhere = new Set(
                                variants
                                  .filter((_, i) => i !== parsikLookupIdx)
                                  .map((v) => v.sku.trim().toLowerCase()),
                              );
                              let chosenSku = item.sku;
                              if (usedElsewhere.has(chosenSku.toLowerCase())) {
                                const suffix = makeSkuSuffix(targetRow?.label || String(parsikLookupIdx + 1));
                                chosenSku = `${item.sku}-${suffix}`;
                                let n = 2;
                                while (usedElsewhere.has(chosenSku.toLowerCase())) {
                                  chosenSku = `${item.sku}-${suffix}-${n}`;
                                  n++;
                                }
                              }
                              setVariants((current) =>
                                current.map((row, i) =>
                                  i === parsikLookupIdx
                                    ? {
                                        ...row,
                                        sku: chosenSku,
                                        price: item.sitePrice > 0 ? String(item.sitePrice) : row.price,
                                        stock: String(item.stock),
                                      }
                                    : row,
                                ),
                              );
                              if (!baseParsikSku) setBaseParsikSku(item.sku);
                              setParsikLookupIdx(null);
                              toast.success(
                                chosenSku === item.sku
                                  ? `کد پارسیک ${item.sku} متصل شد.`
                                  : `کد مشترک ${chosenSku} (متصل به پارسیک ${item.sku}) ثبت شد.`,
                              );
                            }}
                            className="shrink-0 cursor-pointer rounded-xl bg-[var(--brand-primary)] px-3 py-1.5 text-[11px] font-bold text-white hover:bg-[var(--brand-primary-hover)]"
                          >
                            اتصال
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            )}
            <VariantRangeBuilderModal
              open={rangeModalOpen}
              productTitle={draft.title}
              title={`تولید بازه قد / سایز برای «${draft.title || 'محصول'}»`}
              sharedSkuNote
              applyLabel="افزودن و انتخاب در ویژگی‌ها"
              onClose={() => setRangeModalOpen(false)}
              onApply={applyRangeToAttributes}
            />
          </section>
        )}

        {allProducts.length > 0 && (
          <section className="order-5 space-y-3 rounded-2xl border border-stone-200 bg-white p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-extrabold text-stone-800">ست پیشنهادی با این محصول</h3>
                <p className="mt-1 text-[10px] text-stone-500">
                  محصولاتی که تیک بزنید در باکس «ست پیشنهادی با این محصول» در صفحه همین محصول نمایش داده می‌شوند. اگر هیچ موردی انتخاب نشود، این بخش مخفی می‌ماند.
                </p>
              </div>
              <span className="rounded-full bg-pink-50 px-2.5 py-1 text-[11px] font-bold text-[var(--brand-primary-hover)] ring-1 ring-pink-200">
                {selectedSetSlugs.length.toLocaleString('fa-IR')} انتخاب شده
              </span>
            </div>
            <input
              type="text"
              value={setSearch}
              onChange={(e) => setSetSearch(e.target.value)}
              placeholder="جستجوی محصول بر اساس نام یا نامک..."
              className={fieldClass}
            />
            <div className="grid max-h-60 gap-2 overflow-y-auto rounded-xl border border-stone-100 bg-stone-50/70 p-2 sm:grid-cols-2">
              {allProducts
                .filter((item) => {
                  if (product && (item.id === product.id || item.slug === product.slug)) return false;
                  if (draft.slug.trim() && item.slug === draft.slug.trim()) return false;
                  const q = setSearch.trim().toLowerCase();
                  if (!q) return true;
                  return (
                    item.title.toLowerCase().includes(q) ||
                    item.slug.toLowerCase().includes(q)
                  );
                })
                .map((item) => {
                  const checked = selectedSetSlugs.includes(item.slug);
                  const thumb = item.images?.[0]?.url || '/images/products/laya-2.webp';
                  return (
                    <label
                      key={item.id}
                      className={`flex cursor-pointer items-center gap-2.5 rounded-xl border p-2 transition ${
                        checked
                          ? 'border-[var(--brand-primary)] bg-pink-50/60 ring-1 ring-[var(--brand-primary)]/25'
                          : 'border-stone-200 bg-white hover:border-stone-300'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) => {
                          setSelectedSetSlugs((prev) =>
                            e.target.checked
                              ? [...new Set([...prev, item.slug])]
                              : prev.filter((slug) => slug !== item.slug),
                          );
                        }}
                        className="h-4 w-4 shrink-0 cursor-pointer accent-[var(--brand-primary)]"
                      />
                      <img
                        src={thumb}
                        alt={item.title}
                        className="h-11 w-9 shrink-0 rounded-lg border border-stone-100 object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-xs font-bold text-stone-800">{item.title}</div>
                        <div className="mt-0.5 text-[10px] font-semibold text-stone-500">
                          {Number(item.basePrice || 0).toLocaleString('fa-IR')} تومان
                        </div>
                      </div>
                    </label>
                  );
                })}
            </div>
          </section>
        )}

          </div>
          <div className={isSplit ? 'min-w-0 space-y-5 lg:sticky lg:top-20' : 'contents'}>
        <section className="order-2 space-y-4 rounded-2xl border border-stone-200 bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-extrabold text-stone-800">قیمت‌گذاری، تخفیف و موجودی</h3>
            {Number(draft.basePrice) > 0 && (
              <span className="rounded-lg bg-stone-100 px-2.5 py-1 text-[11px] font-bold text-stone-600">
                قیمت نهایی: {Number(draft.basePrice).toLocaleString('fa-IR')} تومان
              </span>
            )}
          </div>
          <div className={`grid gap-3.5 sm:grid-cols-2 ${isSplit ? 'lg:grid-cols-2' : 'lg:grid-cols-4'}`}>
            <div className="flex flex-col gap-1.5">
              <label className="text-[11px] font-bold text-stone-600">قیمت فروش (تومان) *</label>
              <input required type="text" inputMode="numeric" dir="ltr" value={formatPriceInput(draft.basePrice)} onChange={(e) => updateDraft('basePrice', normalizeDigits(e.target.value))} placeholder="مثلاً 1,250,000" className={`${fieldClass} h-10 text-left font-mono placeholder:text-right placeholder:font-sans`} />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-[11px] font-bold text-stone-600">قیمت قبل از تخفیف (تومان)</label>
              <input type="text" inputMode="numeric" dir="ltr" value={formatPriceInput(draft.compareAtPrice)} onChange={(e) => updateDraft('compareAtPrice', normalizeDigits(e.target.value))} placeholder="اختیاری" className={`${fieldClass} h-10 text-left font-mono placeholder:text-right placeholder:font-sans`} />
            </div>
            <div className="flex flex-col gap-1.5">
              <span className="text-[11px] font-bold text-stone-600">وضعیت تخفیف</span>
              <div
                className={`flex h-10 w-full items-center justify-center rounded-xl border px-3 text-xs font-bold ${
                  discountPercent
                    ? 'border-pink-200 bg-pink-50 text-[var(--brand-primary-hover)]'
                    : 'border-stone-200 bg-stone-50 text-stone-500'
                }`}
              >
                {discountPercent ? `${discountPercent.toLocaleString('fa-IR')}٪ تخفیف فعال` : 'بدون تخفیف فعال'}
              </div>
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-[11px] font-bold text-stone-600">
                {draft.productType === 'VARIABLE' ? 'موجودی پیش‌فرض تنوع‌های جدید' : 'موجودی محصول ساده'}
              </label>
              <input type="number" min={0} dir="ltr" value={draft.totalStock} onChange={(e) => updateDraft('totalStock', e.target.value)} className={`${fieldClass} h-10 text-left font-mono`} />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-[11px] font-bold text-stone-600">نوع محصول</label>
              <CustomSelect
                value={draft.productType}
                onChange={(val) => updateDraft('productType', val as ProductDraft['productType'])}
                buttonClassName="h-10 rounded-xl py-2 text-xs"
                options={[
                  { value: 'SIMPLE', label: 'ساده' },
                  { value: 'VARIABLE', label: 'دارای تنوع' },
                ]}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-[11px] font-bold text-stone-600">وضعیت انتشار</label>
              <CustomSelect
                value={draft.status}
                onChange={(val) => updateDraft('status', val as ProductDraft['status'])}
                buttonClassName="h-10 rounded-xl py-2 text-xs"
                options={[
                  { value: 'DRAFT', label: 'پیش‌نویس' },
                  { value: 'PUBLISHED', label: 'منتشرشده' },
                  { value: 'ARCHIVED', label: 'بایگانی' },
                ]}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-[11px] font-bold text-stone-600">SKU محصول</label>
              <input dir="ltr" value={draft.sku} onChange={(e) => updateDraft('sku', e.target.value)} placeholder="CH-001" className={`${fieldClass} h-10 text-left font-mono`} />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-[11px] font-bold text-stone-600">کد حسابداری / انبار</label>
              <input dir="ltr" value={draft.accountingCode} onChange={(e) => updateDraft('accountingCode', e.target.value)} placeholder="اختیاری" className={`${fieldClass} h-10 text-left font-mono`} />
            </div>
          </div>
          <div className="flex flex-wrap gap-2.5 border-t border-stone-100 pt-3">
            <label
              className={`inline-flex cursor-pointer items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
                draft.isFeatured
                  ? 'border-pink-200 bg-pink-50/80 text-[var(--brand-primary-hover)]'
                  : 'border-stone-200 bg-stone-50/60 text-stone-700 hover:bg-stone-100'
              }`}
            >
              <input type="checkbox" checked={draft.isFeatured} onChange={(e) => updateDraft('isFeatured', e.target.checked)} className="h-4 w-4 accent-[var(--brand-primary)]" />
              <span>محصول منتخب</span>
            </label>
            <label
              className={`inline-flex cursor-pointer items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
                draft.isSpecialOffer
                  ? 'border-pink-200 bg-pink-50/80 text-[var(--brand-primary-hover)]'
                  : 'border-stone-200 bg-stone-50/60 text-stone-700 hover:bg-stone-100'
              }`}
            >
              <input type="checkbox" checked={draft.isSpecialOffer} onChange={(e) => updateDraft('isSpecialOffer', e.target.checked)} className="h-4 w-4 accent-[var(--brand-primary)]" />
              <span>نمایش در پیشنهاد شگفت‌انگیز صفحه اول</span>
            </label>
          </div>
          {draft.productType === 'SIMPLE' && variants.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50/80 px-3.5 py-2.5 text-[11px] leading-6 text-amber-800">
              <span>
                این محصول دارای <strong>{variants.length.toLocaleString('fa-IR')}</strong> تنوع ثبت‌شده است. برای حفظ SKUهای پارسیک، تنوع‌های قبلی به‌صورت خودکار حذف نمی‌شوند.
              </span>
              <button
                type="button"
                onClick={() => updateDraft('productType', 'VARIABLE')}
                className="cursor-pointer rounded-lg bg-amber-600 px-3 py-1 text-[11px] font-bold text-white transition hover:bg-amber-700"
              >
                بازگشت به حالت دارای تنوع
              </button>
            </div>
          )}
        </section>

        <section className="order-4 space-y-3 rounded-2xl border border-stone-200 bg-white p-4">
          <h3 className="text-sm font-extrabold text-stone-800">دسته‌بندی‌های محصول</h3>
          <ProductCategoryPicker
            categories={categories}
            selectedIds={draft.categoryIds}
            onChange={(ids) => updateDraft('categoryIds', ids)}
            apiBase={apiBase}
            token={token}
            compact={isSplit}
          />
          <div className="border-t border-stone-100 pt-3">
            <h4 className="mb-2 text-xs font-extrabold text-stone-800">برچسب‌ها و صفحات سئو (اختیاری)</h4>
            <ProductTagPicker
              selectedIds={draft.tagIds}
              onChange={(ids) => updateDraft('tagIds', ids)}
              apiBase={apiBase}
              token={token}
            />
          </div>
        </section>

        <section className="order-6 space-y-3 rounded-2xl border border-stone-200 bg-white p-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-extrabold text-stone-800">بهینه‌سازی موتور جستجو (SEO)</h3>
              <p className="mt-1 text-[10px] text-stone-500">در صورت خالی بودن، عنوان و توضیح کوتاه محصول به‌عنوان پیش‌فرض استفاده می‌شوند.</p>
            </div>
          </div>
          <label className="block space-y-1 text-[11px] font-bold text-stone-600">
            عنوان سئو (Meta Title)
            <input maxLength={70} value={draft.seoTitle} onChange={(e) => updateDraft('seoTitle', e.target.value)} className={fieldClass} />
            <span className="font-normal text-stone-400">{draft.seoTitle.length}/70</span>
          </label>
          <label className="block space-y-1 text-[11px] font-bold text-stone-600">
            توضیحات متا (Meta Description)
            <textarea rows={3} maxLength={170} value={draft.seoDescription} onChange={(e) => updateDraft('seoDescription', e.target.value)} className={fieldClass} />
            <span className="font-normal text-stone-400">{draft.seoDescription.length}/170</span>
          </label>
          <div className="rounded-xl border border-stone-100 bg-stone-50 p-3">
            <div className="text-[10px] text-stone-500" dir="ltr">charghadhejab.com/product/{draft.slug || 'product-slug'}</div>
            <div className="mt-1 font-bold text-[#1a0dab]">{draft.seoTitle || draft.title || 'عنوان محصول'}</div>
            <p className="mt-1 text-xs leading-5 text-stone-600">
              {(draft.seoDescription || draft.shortDescription || '')
                .replace(/<\/(li|p|div|br)[^>]*>/gi, ' • ')
                .replace(/<[^>]+>/g, ' ')
                .replace(/\s*•\s*•\s*/g, ' • ')
                .replace(/\s+/g, ' ')
                .replace(/^[•\s]+|[•\s]+$/g, '')
                .trim() || 'توضیحات صفحه محصول در نتایج جستجو'}
            </p>
          </div>
          <SeoScoreAnalyzer
            entityLabel="محصول"
            title={draft.title}
            seoTitle={draft.seoTitle}
            seoDescription={draft.seoDescription || draft.shortDescription}
            htmlContent={draft.description}
            minWords={ux.seoMinProductWords}
          />

          {/* Canonical Product Picker */}
          {(() => {
            const curSlug = (draft.slug || product?.slug || '').trim();
            const liteList: CanonicalProductLite[] = allProducts.map((p) => ({
              slug: p.slug,
              title: p.title,
              status: p.status,
              totalStock: p.totalStock,
              basePrice: p.basePrice,
              seoTitle: p.seoTitle,
              seoDescription: p.seoDescription,
              imageUrl: p.images?.[0]?.url ?? null,
            }));
            const draftOverrides = { ...initialCanonicalSettings.overrides };
            if (curSlug) {
              if (canonicalTarget.trim() && canonicalTarget.trim() !== curSlug) {
                draftOverrides[curSlug] = canonicalTarget.trim();
              } else {
                delete draftOverrides[curSlug];
              }
            }
            const resolved = curSlug
              ? resolveProductCanonical(curSlug, liteList, { ...initialCanonicalSettings, overrides: draftOverrides })
              : null;
            const hasLoop = Boolean(
              curSlug &&
                canonicalTarget.trim() &&
                !canonicalCustomMode &&
                wouldCreateCanonicalLoop(curSlug, canonicalTarget.trim(), initialCanonicalSettings.overrides),
            );
            const q = canonicalSearch.trim().toLowerCase();
            const candidateProducts = allProducts.filter(
              (p) =>
                p.slug &&
                p.slug !== curSlug &&
                p.status === 'PUBLISHED' &&
                (!q || (p.title || '').toLowerCase().includes(q) || p.slug.toLowerCase().includes(q)),
            );
            const badgeLabel = !resolved || resolved.isSelf
              ? 'خودارجاع (پیش‌فرض)'
              : resolved.source === 'manual'
                ? 'تنظیم دستی'
                : resolved.source === 'auto'
                  ? 'تشخیص اتومات'
                  : 'آدرس دلخواه';
            const badgeClass = !resolved || resolved.isSelf
              ? 'bg-stone-100 text-stone-600'
              : resolved.source === 'manual'
                ? 'bg-emerald-100 text-emerald-800'
                : resolved.source === 'auto'
                  ? 'bg-pink-100 text-[var(--brand-primary)]'
                  : 'bg-sky-100 text-sky-800';

            return (
              <div className="space-y-2.5 rounded-2xl border border-stone-200/80 bg-stone-50/70 p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-extrabold text-stone-800">
                    <GitBranch className="h-4 w-4 text-[var(--brand-primary)]" />
                    <span>محصول اصلی (تگ Canonical)</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${badgeClass}`}>{badgeLabel}</span>
                    {canonicalTarget.trim() && (
                      <button
                        type="button"
                        onClick={() => {
                          setCanonicalTarget('');
                          setCanonicalCustomMode(false);
                        }}
                        className="cursor-pointer rounded-lg border border-stone-200 bg-white px-2 py-0.5 text-[10px] font-bold text-stone-600 hover:bg-stone-100"
                      >
                        بازگشت به خودارجاع
                      </button>
                    )}
                  </div>
                </div>
                <p className="text-[10px] leading-5 text-stone-500">
                  اگر این محصول نسخه رنگ یا قد متفاوت از یک محصول اصلی است، محصول اصلی را انتخاب کنید تا اعتبار سئو یکجا جمع شود و از سایت‌مپ حذف گردد.
                </p>

                <div className="inline-flex rounded-xl bg-white p-0.5 text-[10px] font-bold ring-1 ring-stone-200">
                  <button
                    type="button"
                    onClick={() => {
                      setCanonicalCustomMode(false);
                      if (canonicalTarget.startsWith('/') || /^https?:\/\//i.test(canonicalTarget)) {
                        setCanonicalTarget('');
                      }
                    }}
                    className={`cursor-pointer rounded-lg px-2.5 py-1 ${!canonicalCustomMode ? 'bg-[#1C1917] text-white' : 'text-stone-500'}`}
                  >
                    انتخاب محصول اصلی
                  </button>
                  <button
                    type="button"
                    onClick={() => setCanonicalCustomMode(true)}
                    className={`cursor-pointer rounded-lg px-2.5 py-1 ${canonicalCustomMode ? 'bg-[#1C1917] text-white' : 'text-stone-500'}`}
                  >
                    آدرس URL دلخواه
                  </button>
                </div>

                {canonicalCustomMode ? (
                  <input
                    type="text"
                    dir="ltr"
                    value={canonicalTarget}
                    onChange={(e) => setCanonicalTarget(e.target.value)}
                    placeholder="/product/main-product یا https://charghadhejab.com/..."
                    className={fieldClass + ' font-mono'}
                  />
                ) : (
                  <div className="space-y-1.5">
                    <input
                      type="text"
                      value={canonicalSearch}
                      onChange={(e) => setCanonicalSearch(e.target.value)}
                      placeholder="جستجوی محصول اصلی (نام یا slug)..."
                      className={fieldClass}
                    />
                    <div className="max-h-40 space-y-1 overflow-y-auto rounded-xl border border-stone-200 bg-white p-1.5">
                      {candidateProducts.length === 0 ? (
                        <div className="py-3 text-center text-[11px] text-stone-400">محصولی یافت نشد.</div>
                      ) : (
                        candidateProducts.slice(0, 40).map((cand) => {
                          const selected = canonicalTarget === cand.slug;
                          return (
                            <button
                              key={cand.id}
                              type="button"
                              onClick={() => setCanonicalTarget(selected ? '' : cand.slug)}
                              className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-right text-[11px] transition ${
                                selected
                                  ? 'bg-emerald-50 font-bold text-emerald-900 ring-1 ring-emerald-300'
                                  : 'text-stone-700 hover:bg-stone-50'
                              }`}
                            >
                              <span className="min-w-0 truncate">{cand.title}</span>
                              <span dir="ltr" className="max-w-[45%] shrink-0 truncate font-mono text-[10px] text-stone-400">
                                /{cand.slug}
                              </span>
                            </button>
                          );
                        })
                      )}
                    </div>
                  </div>
                )}

                {resolved && (
                  <div className="truncate rounded-lg bg-white px-2.5 py-1.5 text-[10px] text-stone-600 ring-1 ring-stone-200/70" dir="ltr">
                    rel=&quot;canonical&quot; → <b>{resolved.canonicalUrl}</b>
                  </div>
                )}
                {(hasLoop || resolved?.warning) && (
                  <div className="flex items-center gap-1.5 rounded-lg bg-amber-50 px-2.5 py-1.5 text-[11px] font-bold text-amber-800 ring-1 ring-amber-200">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                    <span>{hasLoop ? 'هشدار: این انتخاب حلقه کنونیکال ایجاد می‌کند (A → B → A).' : resolved?.warning}</span>
                  </div>
                )}
              </div>
            );
          })()}
        </section>

          </div>
        </div>
        </div>

        <div className="z-20 flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-stone-200 bg-[#FAFAF9] px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6">
          <button type="button" onClick={onClose} className="min-h-10 rounded-xl border border-stone-200 bg-white px-5 py-2.5 text-xs font-bold text-stone-600">انصراف</button>
          <button type="submit" disabled={saving || uploadingImages} className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-[#1C1917] px-6 py-2.5 text-xs font-bold text-white transition hover:bg-[var(--brand-primary)] disabled:opacity-50">
            <Save className="h-4 w-4" />
            {saving ? 'در حال ذخیره...' : 'ذخیره کامل محصول'}
          </button>
        </div>
      </form>
    </div>
  );
}
