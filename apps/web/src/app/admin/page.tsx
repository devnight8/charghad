'use client';

import { clientApiUrl as API_BASE } from '@/lib/client-api-url';

import React, { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  Archive,
  ArrowRightLeft,
  BarChart3,
  Bell,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  Edit3,
  ExternalLink,
  FileText,
  FolderTree,
  Globe,
  History,
  Home,
  Image as ImageIcon,
  Layers,
  LayoutDashboard,
  LayoutGrid,
  Link2,
  Lock,
  Construction,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  Package,
  Palette,
  PanelBottom,
  Plus,
  ShieldCheck,
  Printer,
  RefreshCw,
  ChevronDown,
  Search,
  Send,
  Settings,
  ShieldAlert,
  ShoppingBag,
  Sliders,
  SlidersHorizontal,
  Sparkles,
  Star,
  Sun,
  Tag,
  Ticket,
  Pencil,
  Trash2,
  TrendingUp,
  Truck,
  UserRound,
  Users,
  Wallet,
  Video,
  X,
  XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/context/AuthContext';
import { CustomerLogin } from '@/components/account/CustomerLogin';
import { EDIT_QUERY, EDIT_TAB, PREVIEW_CONTENT_TABS, STOREFRONT_ADMIN_TABS, type EditKind } from '@/lib/admin-edit';
import { isPageContentSlug } from '@/lib/page-content';
import { AdminPageContentTab } from '@/components/admin/AdminPageContentTab';
import { MediaLibrary } from '@/components/admin/MediaLibrary';
import { PreviewGitHubLink } from '@/components/admin/PreviewGitHubLink';
import { SITE_ASSETS, formatToman as formatPrice } from '@/lib/catalog';
import { ShippingTab } from '@/components/admin/ShippingTab';
import { Finance } from '@/components/admin/Finance';
import { PrintOrderModal, PrintableOrder } from '@/components/admin/PrintOrderModal';
import { BulkPrintModal } from '@/components/admin/BulkPrintModal';
import {
  AdminAuditRow,
  AdminBannerRow,
  AdminRedirectRow,
  AdminReturnRow,
  AdminReturnsTab,
  AdminSystemTab,
  AdminTicketRow,
  AdminTicketsTab,
  AdminVariantRow,
  BulkStockTab,
} from '@/components/admin/AdminAdvancedTabs';
import {
  AdminBlogPostRow,
  AdminCategoriesSeoTab,
  AdminCategoryRow,
  AdminMagazineCmsTab,
  AdminSeoStudioTab,
  AdminSiteSettingsTab,
  AdminVideoRow,
} from '@/components/admin/AdminCmsAndSeoTabs';
import { AdminTagsSeoTab } from '@/components/admin/AdminTagsSeoTab';
import {
  AdminAttributeRow,
  AdminAttributesTab,
} from '@/components/admin/AdminAttributesTab';
import { AdminHeaderSettingsTab } from '@/components/admin/AdminHeaderSettingsTab';
import { AdminUxSettingsTab } from '@/components/admin/AdminUxSettingsTab';
import { AdminAuthSettingsTab } from '@/components/admin/AdminAuthSettingsTab';
import { AdminSecurityTab } from '@/components/admin/AdminSecurityTab';
import { AdminMaintenanceTab } from '@/components/admin/AdminMaintenanceTab';
import { AdminSmsSettingsTab } from '@/components/admin/AdminSmsSettingsTab';
import { AdminGrowthSystemTab } from '@/components/admin/AdminGrowthSystemTab';
import { AdminStockAlertsTab } from '@/components/admin/AdminStockAlertsTab';
import type { SmsPatternItem } from '@/components/admin/AdminSmsSettingsTab';
import { AdminParsikTab } from '@/components/admin/AdminParsikTab';
import { AdminSepehrPayTab } from '@/components/admin/AdminSepehrPayTab';
import { AdminHomeCategoriesTab } from '@/components/admin/AdminHomeCategoriesTab';
import { AdminHomeBuilderTab } from '@/components/admin/AdminHomeBuilderTab';
import { AdminThemeTab } from '@/components/admin/AdminThemeTab';
import { AdminVirtualTryOnTab } from '@/components/admin/AdminVirtualTryOnTab';
import { AdminAuditLogsTab } from '@/components/admin/AdminAuditLogsTab';
import { CustomSelect } from '@/components/admin/CustomSelect';
import { ConfirmDialog } from '@/components/admin/ConfirmDialog';
import { formatOrderDateTime } from '@/lib/format-order-time';
import {
  clearAdminCacheDb,
  readAdminCacheSection,
  writeAdminCacheSection,
} from '@/lib/admin-cache';
import { PageLoader } from '@/components/layout/PageLoader';
import {
  AdminProductEditorData,
  ProductEditorModal,
} from '@/components/admin/ProductEditorModal';


type AdminTab =
  | 'overview'
  | 'products'
  | 'categories-seo'
  | 'tags-seo'
  | 'attributes'
  | 'bulk-stock'
  | 'stock-alerts'
  | 'orders'
  | 'returns'
  | 'tickets'
  | 'customers'
  | 'reviews'
  | 'coupons'
  | 'magazine-cms'
  | 'media'
  | 'page-content'
  | 'header-settings'
  | 'footer-settings'
  | 'seo-studio'
  | 'shipping'
  | 'ux-settings'
  | 'auth-settings'
  | 'security-settings'
  | 'maintenance'
  | 'sms-settings'
  | 'growth-system'
  | 'parsik-settings'
  | 'sepehr-settings'
  | 'site-settings'
  | 'videos'
  | 'banners'
  | 'home-builder'
  | 'home-categories'
  | 'theme-colors'
  | 'virtual-try-on'
  | 'audit-logs'
  | 'system';

const ALL_ADMIN_TABS: readonly AdminTab[] = [
  'overview',
  'products',
  'categories-seo',
  'tags-seo',
  'attributes',
  'bulk-stock',
  'stock-alerts',
  'orders',
  'returns',
  'tickets',
  'customers',
  'reviews',
  'coupons',
  'magazine-cms',
  'media',
  'page-content',
  'header-settings',
  'footer-settings',
  'seo-studio',
  'shipping',
  'ux-settings',
  'auth-settings',
  'security-settings',
  'maintenance',
  'sms-settings',
  'growth-system',
  'parsik-settings',
  'sepehr-settings',
  'site-settings',
  'videos',
  'banners',
  'home-builder',
  'home-categories',
  'theme-colors',
  'virtual-try-on',
  'audit-logs',
  'system',
];

interface StatsData {
  totalRevenue: number;
  avgOrderValue: number;
  totalProducts: number;
  lowStockProducts: number;
  totalCustomers: number;
  totalOrders: number;
  pendingOrders: number;
  pendingReviews: number;
  openReturns: number;
  openTickets: number;
}

interface AnalyticsData {
  dailySales: Array<{ date: string; revenue: number; orders: number }>;
  lowStockVariants: Array<{
    id: string;
    sku: string;
    stock: number;
    price?: number;
    sharedCount?: number;
    productId?: string;
    productTitle?: string;
    productSlug?: string;
    product?: { id?: string; title?: string; slug?: string };
    variantLabel?: string;
    label?: string;
  }>;
  topProducts: Array<{
    id: string;
    title: string;
    slug: string;
    basePrice: number;
    soldCount: number;
    totalStock: number;
  }>;
  topSizes: Array<{ label: string; count: number }>;
}

interface AdminOrder extends PrintableOrder {
  status: string;
  walletUsed?: number;
  refundedAmount?: number;
  paidFullyByWallet?: boolean;
  customerNote?: string | null;
  accountingSyncStatus?: string;
}

interface AdminCustomer {
  id: string;
  phone: string;
  firstName?: string | null;
  lastName?: string | null;
  email?: string | null;
  role: 'CUSTOMER' | 'STAFF' | 'ADMIN';
  walletBalance: number;
  loyaltyPoints: number;
  recommendedSize?: string | null;
  createdAt: string;
  _count: { orders: number; addresses: number };
}

interface AdminReview {
  id: string;
  rating: number;
  title?: string | null;
  body: string;
  isRecommended: boolean;
  isVerifiedBuyer: boolean;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  storeReply?: string | null;
  rejectionReason?: string | null;
  createdAt: string;
  product: { id: string; title: string; slug: string };
  user: { phone: string; firstName?: string | null; lastName?: string | null };
}

interface AdminCoupon {
  id: string;
  code: string;
  type: 'PERCENT' | 'FIXED';
  value: number;
  minOrderAmount?: number | null;
  maxDiscount?: number | null;
  usageLimit?: number | null;
  perUserLimit?: number | null;
  usedCount: number;
  isActive: boolean;
  startsAt?: string | null;
  expiresAt?: string | null;
}

type AdminProduct = AdminProductEditorData;

const ORDER_STATUS_LABELS: Record<string, { label: string; color: string; dot: string }> = {
  PENDING_PAYMENT: { label: 'در انتظار پرداخت', color: 'bg-amber-50 text-amber-800 border-amber-200', dot: 'bg-amber-500' },
  PAID: { label: 'پرداخت شده', color: 'bg-sky-50 text-sky-700 border-sky-200', dot: 'bg-sky-500' },
  PROCESSING: { label: 'در حال آماده‌سازی', color: 'bg-indigo-50 text-indigo-700 border-indigo-200', dot: 'bg-indigo-500' },
  SHIPPED: { label: 'تحویل به پست', color: 'bg-purple-50 text-purple-700 border-purple-200', dot: 'bg-purple-500' },
  DELIVERED: { label: 'تحویل شده', color: 'bg-emerald-50 text-emerald-700 border-emerald-200', dot: 'bg-emerald-500' },
  CANCELLED: { label: 'لغو شده', color: 'bg-rose-50 text-rose-700 border-rose-200', dot: 'bg-rose-500' },
  REFUNDED: { label: 'مرجوع شده', color: 'bg-stone-100 text-stone-700 border-stone-200', dot: 'bg-stone-500' },
};

type StorefrontEdit = { kind: EditKind; slug: string };

export default function AdminDashboardPage() {
  return (
    <Suspense>
      <AdminDashboardFromUrl />
    </Suspense>
  );
}

function AdminDashboardFromUrl() {
  const searchParams = useSearchParams();
  const { user } = useAuth();
  const initialEdit = (Object.keys(EDIT_QUERY) as EditKind[])
    .map((kind) => ({ kind, slug: searchParams.get(EDIT_QUERY[kind]) || '' }))
    .find(({ kind, slug }) => slug && (kind !== 'page' || isPageContentSlug(slug)));
  const tabParam = searchParams.get('tab');
  const requestedTab = initialEdit
    ? EDIT_TAB[initialEdit.kind]
    : ALL_ADMIN_TABS.find((tab) => tab === tabParam) ??
      STOREFRONT_ADMIN_TABS.find((tab) => tab === tabParam) ??
      'overview';
  const initialTab = user?.previewPageEditor && !PREVIEW_CONTENT_TABS.includes(requestedTab)
    ? 'products'
    : user?.role === 'STAFF' && !user?.previewPageEditor && requestedTab !== 'orders' && requestedTab !== 'returns'
      ? 'orders'
      : requestedTab;

  return (
    <AdminDashboard
      key={`${initialTab}:${initialEdit?.slug ?? ''}`}
      initialTab={initialTab}
      initialEdit={initialEdit}
    />
  );
}

function AdminDashboard({ initialTab, initialEdit }: { initialTab: AdminTab; initialEdit?: StorefrontEdit }) {
  const { user, token, isAuthenticated, isLoading, logout } = useAuth();
  const previewContentOnly = user?.previewPageEditor === true;
  const isOperator = user?.role === 'STAFF' && !previewContentOnly;
  const OPERATOR_TABS: AdminTab[] = ['orders', 'returns'];
  const canAccessAdmin = isAuthenticated && (previewContentOnly || user?.role === 'ADMIN' || user?.role === 'STAFF');
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<AdminTab>(initialTab);
  const pendingEdit = useRef(initialEdit?.kind === 'page' ? null : initialEdit ?? null);
  const initialPage = initialEdit?.kind === 'page' && isPageContentSlug(initialEdit.slug) ? initialEdit.slug : undefined;
  const [categoryToOpen, setCategoryToOpen] = useState<AdminCategoryRow | null>(null);
  const clearCategoryToOpen = useCallback(() => setCategoryToOpen(null), []);
  const [articleToOpen, setArticleToOpen] = useState<AdminBlogPostRow | null>(null);
  const clearArticleToOpen = useCallback(() => setArticleToOpen(null), []);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem('charghad_admin_sidebar_collapsed');
      if (saved === '1') setSidebarCollapsed(true);
      const savedTheme = localStorage.getItem('charghad_admin_dark_mode');
      if (savedTheme === '1') setDarkMode(true);
    } catch {
      // ignore
    }
  }, []);

  const toggleDarkMode = () => {
    setDarkMode((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('charghad_admin_dark_mode', next ? '1' : '0');
      } catch {
        // ignore
      }
      return next;
    });
  };

  const toggleSidebar = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('charghad_admin_sidebar_collapsed', next ? '1' : '0');
      } catch {
        // ignore
      }
      return next;
    });
  };

  // Sync HttpOnly admin bypass cookie so Maintenance Mode lets signed-in admins browse the storefront
  useEffect(() => {
    if (!token || !user || (user.role !== 'ADMIN' && user.role !== 'STAFF')) return;
    void fetch('/api/admin-preview-cookie', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    }).catch(() => {});
  }, [token, user]);

  // Core Data
  const [stats, setStats] = useState<StatsData | null>(null);
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [variants, setVariants] = useState<AdminVariantRow[]>([]);
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [returns, setReturns] = useState<AdminReturnRow[]>([]);
  const [tickets, setTickets] = useState<AdminTicketRow[]>([]);
  const [customers, setCustomers] = useState<AdminCustomer[]>([]);
  const [reviews, setReviews] = useState<AdminReview[]>([]);
  const [coupons, setCoupons] = useState<AdminCoupon[]>([]);
  const [banners, setBanners] = useState<AdminBannerRow[]>([]);
  const [redirects, setRedirects] = useState<AdminRedirectRow[]>([]);
  const [auditLogs, setAuditLogs] = useState<AdminAuditRow[]>([]);
  const [siteSettings, setSiteSettings] = useState<Record<string, Record<string, unknown>>>({});
  const [settingsStatus, setSettingsStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [categoriesList, setCategoriesList] = useState<AdminCategoryRow[]>([]);
  const [attributesList, setAttributesList] = useState<AdminAttributeRow[]>([]);
  const [tagsCount, setTagsCount] = useState<number>(0);
  const [blogPosts, setBlogPosts] = useState<AdminBlogPostRow[]>([]);
  const [videosList, setVideosList] = useState<AdminVideoRow[]>([]);

  // Filters & Modals
  const [orderFilter, setOrderFilter] = useState('ALL');
  const [orderSearch, setOrderSearch] = useState('');
  const [productSearch, setProductSearch] = useState('');
  const [productsServerPage, setProductsServerPage] = useState(1);
  const [productsServerTotal, setProductsServerTotal] = useState<number | null>(null);
  const [loadingMoreProducts, setLoadingMoreProducts] = useState(false);
  const [ordersServerPage, setOrdersServerPage] = useState(1);
  const [ordersServerTotal, setOrdersServerTotal] = useState<number | null>(null);
  const [loadingMoreOrders, setLoadingMoreOrders] = useState(false);
  const [productQuickFilter, setProductQuickFilter] = useState<
    'all' | 'published' | 'draft' | 'archived' | 'zero-price' | 'out-of-stock'
  >('all');
  const [productPage, setProductPage] = useState(1);
  const [productPageSize, setProductPageSize] = useState(20);
  const [syncingParsikId, setSyncingParsikId] = useState<string | null>(null);
  const [customerSearch, setCustomerSearch] = useState('');
  const [customerRoleFilter, setCustomerRoleFilter] = useState<'ALL' | 'CUSTOMER' | 'STAFF' | 'ADMIN'>('ALL');
  const [customerOrderFilter, setCustomerOrderFilter] = useState<'ALL' | 'WITH_ORDERS' | 'NO_ORDERS'>('ALL');
  const [customerSort, setCustomerSort] = useState<'NEWEST' | 'MOST_ORDERS' | 'WALLET_DESC' | 'POINTS_DESC'>('NEWEST');
  const [customerPage, setCustomerPage] = useState(1);
  const [customerPageSize, setCustomerPageSize] = useState(20);
  const [pagedCustomers, setPagedCustomers] = useState<AdminCustomer[] | null>(null);
  const [pagedCustomersTotal, setPagedCustomersTotal] = useState<number>(0);
  const [pagedCustomersLoading, setPagedCustomersLoading] = useState(false);
  const [customerReloadKey, setCustomerReloadKey] = useState(0);
  const [menuSearch, setMenuSearch] = useState('');
  const [openNavGroups, setOpenNavGroups] = useState<Record<string, boolean>>({
    sales: true,
    catalog: false,
    growth: false,
    magazine: true,
    appearance: false,
    media: false,
    integrations: false,
    settings: false,
  });

  useEffect(() => {
    if (activeTab !== 'customers' || !token) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setPagedCustomersLoading(true);
      try {
        const qs = new URLSearchParams({
          page: String(customerPage),
          count: String(customerPageSize),
          sort: customerSort,
        });
        const trimmed = customerSearch.trim();
        if (trimmed) qs.set('search', trimmed);
        if (customerRoleFilter !== 'ALL') qs.set('role', customerRoleFilter);
        if (customerOrderFilter !== 'ALL') qs.set('orderFilter', customerOrderFilter);

        const res = await fetch(`${API_BASE}/admin/customers?${qs.toString()}`, {
          headers: { Authorization: `Bearer ${token}` },
          signal: controller.signal,
        });
        if (!res.ok) return;
        const data = await res.json();
        if (Array.isArray(data?.items) && typeof data?.total === 'number') {
          setPagedCustomers(data.items as AdminCustomer[]);
          setPagedCustomersTotal(data.total);
        }
      } catch {
        // Abort or older backend; fallback to local list seamlessly.
      } finally {
        if (!controller.signal.aborted) setPagedCustomersLoading(false);
      }
    }, customerSearch.trim() ? 250 : 0);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [activeTab, token, customerPage, customerPageSize, customerSearch, customerRoleFilter, customerOrderFilter, customerSort, customerReloadKey]);

  useEffect(() => {
    if (isOperator && activeTab !== 'orders' && activeTab !== 'returns') {
      setActiveTab('orders');
    }
  }, [isOperator, activeTab]);

  useEffect(() => {
    if (activeTab === 'system') {
      try {
        const url = new URL(window.location.href);
        url.searchParams.set('tab', 'parsik-settings');
        url.searchParams.set('parsikTab', 'order-monitor');
        window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash);
      } catch {
        // ignore URL errors
      }
      setActiveTab('parsik-settings');
      return;
    }
    const groupByTab: Record<AdminTab, string> = {
      overview: 'sales',
      orders: 'sales',
      returns: 'sales',
      customers: 'sales',
      tickets: 'sales',
      reviews: 'sales',
      products: 'catalog',
      'categories-seo': 'catalog',
      'tags-seo': 'catalog',
      attributes: 'catalog',
      'bulk-stock': 'catalog',
      'stock-alerts': 'catalog',
      coupons: 'growth',
      'seo-studio': 'growth',
      'magazine-cms': 'magazine',
      'header-settings': 'appearance',
      'footer-settings': 'appearance',
      banners: 'appearance',
      'home-builder': 'appearance',
      'home-categories': 'appearance',
      'theme-colors': 'appearance',
      'page-content': 'appearance',
      media: 'media',
      videos: 'media',
      'sepehr-settings': 'integrations',
      'sms-settings': 'integrations',
      'parsik-settings': 'integrations',
      'virtual-try-on': 'integrations',
      'site-settings': 'settings',
      shipping: 'settings',
      'ux-settings': 'settings',
      'auth-settings': 'settings',
      'security-settings': 'settings',
      maintenance: 'settings',
      'growth-system': 'settings',
      'audit-logs': 'settings',
      system: 'integrations',
    };
    const owner = groupByTab[activeTab];
    if (owner) {
      setOpenNavGroups((prev) => (prev[owner] ? prev : { ...prev, [owner]: true }));
    }
    try {
      const url = new URL(window.location.href);
      let changed = false;
      for (const kind of Object.keys(EDIT_QUERY) as EditKind[]) {
        if (EDIT_TAB[kind] !== activeTab && url.searchParams.has(EDIT_QUERY[kind])) {
          url.searchParams.delete(EDIT_QUERY[kind]);
          changed = true;
        }
      }
      // Clean stale sub-tab query params when leaving their owning top-level tab
      const subTabOwners: Array<[string, AdminTab]> = [
        ['parsikTab', 'parsik-settings'],
        ['subtab', 'sms-settings'],
        ['seoTab', 'seo-studio'],
        ['headerTab', 'header-settings'],
        ['secTab', 'security-settings'],
        ['uxTab', 'ux-settings'],
        ['footerTab', 'footer-settings'],
        ['sysTab', 'growth-system'],
        ['hbTab', 'home-builder'],
      ];
      for (const [param, ownerTab] of subTabOwners) {
        if (activeTab !== ownerTab && url.searchParams.has(param)) {
          url.searchParams.delete(param);
          changed = true;
        }
      }
      const desiredTab = activeTab === 'overview' ? null : activeTab;
      if (url.searchParams.get('tab') !== desiredTab) {
        if (desiredTab === null) {
          url.searchParams.delete('tab');
        } else {
          url.searchParams.set('tab', desiredTab);
        }
        changed = true;
      }
      if (changed) {
        window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash);
      }
    } catch {
      // Ignore history API errors in restricted environments.
    }
  }, [activeTab]);
  const [trackingInputs, setTrackingInputs] = useState<Record<string, string>>({});
  const [orderSmsLog, setOrderSmsLog] = useState<Record<string, { status: string; statusLabel?: string; sentAt: string }>>({});
  const [sendingOrderSmsIds, setSendingOrderSmsIds] = useState<Record<string, boolean>>({});
  const [editingOrder, setEditingOrder] = useState<AdminOrder | null>(null);
  const [orderEditForm, setOrderEditForm] = useState({
    status: 'PENDING_PAYMENT',
    trackingCode: '',
    shippingCost: '0',
    discountAmount: '0',
    totalAmount: '0',
    customerNote: '',
    accountingSyncStatus: '',
  });
  const [savingOrderEdit, setSavingOrderEdit] = useState(false);
  const [selectedCustomerIds, setSelectedCustomerIds] = useState<Set<string>>(new Set());
  const [editingCustomer, setEditingCustomer] = useState<AdminCustomer | null>(null);
  const [customerEditForm, setCustomerEditForm] = useState({
    firstName: '',
    lastName: '',
    phone: '',
    email: '',
    role: 'CUSTOMER' as AdminCustomer['role'],
    walletBalance: '0',
    loyaltyPoints: '0',
    recommendedSize: '',
    password: '',
  });
  const [savingCustomerEdit, setSavingCustomerEdit] = useState(false);
  const [updatingOrderIds, setUpdatingOrderIds] = useState<Record<string, boolean>>({});
  const [replyInputs, setReplyInputs] = useState<Record<string, string>>({});
  const [reviewStatusFilter, setReviewStatusFilter] = useState<'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED'>('ALL');
  const [reviewRatingFilter, setReviewRatingFilter] = useState<'ALL' | '1' | '2' | '3' | '4' | '5'>('ALL');
  const [reviewSearch, setReviewSearch] = useState('');
  const [reviewVerifiedOnly, setReviewVerifiedOnly] = useState(false);
  const [reviewSort, setReviewSort] = useState<'newest' | 'oldest' | 'lowest' | 'highest'>('newest');
  const [selectedReviewIds, setSelectedReviewIds] = useState<Set<string>>(new Set());
  const [editingReviewId, setEditingReviewId] = useState<string | null>(null);
  const [editingReview, setEditingReview] = useState({
    rating: '5',
    title: '',
    body: '',
    isRecommended: true,
    storeReply: '',
    rejectionReason: '',
  });
  const [reviewPage, setReviewPage] = useState(1);

  useEffect(() => {
    setReviewPage(1);
  }, [reviewStatusFilter, reviewRatingFilter, reviewSearch, reviewVerifiedOnly, reviewSort]);
  const [printState, setPrintState] = useState<{ order: PrintableOrder; mode: 'invoice' | 'label' } | null>(null);
  const [selectedOrderIds, setSelectedOrderIds] = useState<string[]>([]);
  const [selectedProductIds, setSelectedProductIds] = useState<string[]>([]);
  const [confirmState, setConfirmState] = useState<{
    title: string;
    description: string;
    confirmLabel?: string;
    danger?: boolean;
    onConfirm: () => Promise<void> | void;
  } | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);
  const [bulkPrintMode, setBulkPrintMode] = useState<'label' | 'invoice' | null>(null);

  // New Product Modal
  const [showAddProduct, setShowAddProduct] = useState(false);
  const [newProd, setNewProd] = useState({
    title: '',
    slug: '',
    basePrice: '12500000',
    compareAtPrice: '',
    totalStock: '10',
    imageUrl: '/images/products/laya-2.webp',
    categoryIds: [] as string[],
    attributeValueIds: [] as string[],
  });
  const [editingProd, setEditingProd] = useState<AdminProduct | null>(null);
  const [seoForm, setSeoForm] = useState({
    title: '',
    basePrice: '',
    seoTitle: '',
    seoDescription: '',
    isSpecialOffer: false,
  });

  // New Coupon
  const [expiry, setExpiry] = useState('');
  const [couponStartsAt, setCouponStartsAt] = useState('');
  const [couponMinOrder, setCouponMinOrder] = useState('');
  const [couponMaxDiscount, setCouponMaxDiscount] = useState('');
  const [couponUsageLimit, setCouponUsageLimit] = useState('');
  const [couponPerUserLimit, setCouponPerUserLimit] = useState('');
  const [couponCode, setCouponCode] = useState('');
  const [couponType, setCouponType] = useState<'PERCENT' | 'FIXED'>('PERCENT');
  const [couponValue, setCouponValue] = useState('15');

  // Manual Wallet Credit
  const [walletAmounts, setWalletAmounts] = useState<Record<string, string>>({});

  const loadedSectionsRef = useRef<Set<string>>(new Set());
  const cacheHydratedRef = useRef(false);
  const hydrationDoneRef = useRef(false);
  const activeTabRef = useRef<AdminTab>(activeTab);
  activeTabRef.current = activeTab;
  const lastOrdersSigRef = useRef<string | null>(null);
  const knownOrderIdsRef = useRef<Set<string>>(new Set());
  const ordersLoadedOnceRef = useRef(false);

  const writeAdminCache = (key: string, data: unknown) => {
    void writeAdminCacheSection(key, data);
  };
  const clearAdminCache = () => {
    void clearAdminCacheDb();
  };

  const getTabSections = useCallback((tab: AdminTab): string[] => {
    switch (tab) {
      case 'overview':
        return ['stats', 'analytics', 'orders', 'products'];
      case 'orders':
        return ['orders', 'stats'];
      case 'returns':
        return ['returns', 'stats'];
      case 'customers':
        return ['customers', 'stats'];
      case 'tickets':
        return ['tickets', 'stats'];
      case 'reviews':
        return ['reviews', 'stats'];
      case 'products':
        return ['products', 'categories', 'attributes', 'settings', 'stats'];
      case 'categories-seo':
        return ['categories', 'stats'];
      case 'tags-seo':
        return ['stats'];
      case 'attributes':
        return ['attributes'];
      case 'bulk-stock':
        return ['variants', 'orders', 'analytics', 'settings', 'stats'];
      case 'coupons':
        return ['coupons'];
      case 'banners':
        return ['banners'];
      case 'home-builder':
        return ['settings', 'banners', 'categories', 'orders', 'redirects', 'auditLogs'];
      case 'home-categories':
        return ['settings', 'categories'];
      case 'magazine-cms':
        return ['posts'];
      case 'videos':
        return ['videos'];
      case 'seo-studio':
        return ['settings', 'redirects'];
      case 'system':
        return ['redirects'];
      case 'audit-logs':
        return ['auditLogs'];
      case 'site-settings':
      case 'shipping':
      case 'ux-settings':
      case 'auth-settings':
      case 'maintenance':
      case 'sms-settings':
      case 'header-settings':
      case 'footer-settings':
      case 'theme-colors':
      case 'virtual-try-on':
      case 'page-content':
      case 'sepehr-settings':
      case 'growth-system':
        return ['settings'];
      case 'parsik-settings':
        return ['settings', 'orders'];
      default:
        return ['stats'];
    }
  }, []);

  const loadSections = useCallback(
    async (requested: string[], options?: { force?: boolean; silent?: boolean }) => {
      if (!token) return;
      const force = Boolean(options?.force);
      const targets = Array.from(
        new Set(requested.filter((key) => force || !loadedSectionsRef.current.has(key))),
      );
      if (targets.length === 0) return;

      if (!options?.silent) setRefreshing(true);
      const headers = { Authorization: `Bearer ${token}`, Accept: 'application/json' };
      const getAdmin = (endpoint: string, previewAllowed = false): Promise<Response | null> =>
        previewContentOnly && !previewAllowed
          ? Promise.resolve(null)
          : fetch(`${API_BASE}/admin/${endpoint}`, { headers, cache: 'no-store' }).catch(() => null);
      const readJson = async <T,>(res: Response | null): Promise<T | null> => {
        if (!res?.ok) return null;
        try {
          return (await res.json()) as T;
        } catch {
          return null;
        }
      };

      const fetchOne = async (key: string): Promise<'unauth' | 'ok' | 'error' | 'skip'> => {
        if (isOperator && key !== 'orders' && key !== 'returns') return 'skip';
        switch (key) {
          case 'stats': {
            const res = await getAdmin('stats');
            if (res?.status === 401) return 'unauth';
            const data = await readJson<StatsData>(res);
            if (!data) return 'error';
            setStats(data);
            writeAdminCache('stats', data);
            return 'ok';
          }
          case 'analytics': {
            const res = await getAdmin('analytics');
            if (res?.status === 401) return 'unauth';
            const rawAnalytics = await readJson<Record<string, unknown>>(res);
            if (!rawAnalytics) return 'error';
            const dailySales = Array.isArray(rawAnalytics.dailySales)
              ? rawAnalytics.dailySales
              : Array.isArray(rawAnalytics.dailyRevenue)
                ? rawAnalytics.dailyRevenue
                : [];
            const lowStockVariants = Array.isArray(rawAnalytics.lowStockVariants)
              ? rawAnalytics.lowStockVariants
              : [];
            const formatted: AnalyticsData = {
              dailySales: dailySales as AnalyticsData['dailySales'],
              lowStockVariants: lowStockVariants as AnalyticsData['lowStockVariants'],
              topProducts: (Array.isArray(rawAnalytics.topProducts) ? rawAnalytics.topProducts : []) as AnalyticsData['topProducts'],
              topSizes: (Array.isArray(rawAnalytics.topSizes) ? rawAnalytics.topSizes : []) as AnalyticsData['topSizes'],
            };
            setAnalytics(formatted);
            writeAdminCache('analytics', formatted);
            return 'ok';
          }
          case 'products': {
            const res = await getAdmin('products?page=1&count=200', true);
            if (res?.status === 401) return 'unauth';
            const productData = await readJson<AdminProduct[] | { items?: AdminProduct[]; total?: number }>(res);
            if (!productData) return 'error';
            const loadedProducts: AdminProduct[] = Array.isArray(productData)
              ? productData
              : productData?.items || [];
            setProducts(loadedProducts);
            setProductsServerPage(1);
            setProductsServerTotal(
              !Array.isArray(productData) && typeof productData?.total === 'number'
                ? productData.total
                : loadedProducts.length,
            );
            writeAdminCache('products', loadedProducts);
            const req = pendingEdit.current;
            if (req?.kind === 'product') {
              pendingEdit.current = null;
              let found = loadedProducts.find((item) => item.slug === req.slug || item.id === req.slug);
              if (!found) {
                const searchRes = await getAdmin(
                  `products?search=${encodeURIComponent(req.slug)}&limit=50`,
                  true,
                );
                const searchPayload = await readJson<AdminProduct[] | { items?: AdminProduct[] }>(searchRes);
                const searchItems = Array.isArray(searchPayload)
                  ? searchPayload
                  : searchPayload?.items || [];
                found = searchItems.find((item) => item.slug === req.slug || item.id === req.slug);
              }
              if (found) setEditingProd(found);
              else toast.error('محصول موردنظر برای ویرایش در دسترس نیست.');
            }
            return 'ok';
          }
          case 'variants': {
            const res = await getAdmin('variants');
            if (res?.status === 401) return 'unauth';
            const data = await readJson<AdminVariantRow[]>(res);
            if (!data) return 'error';
            setVariants(data);
            writeAdminCache('variants', data);
            return 'ok';
          }
          case 'orders': {
            const res = await getAdmin('orders?page=1&count=200');
            if (res?.status === 401) return 'unauth';
            const rawOrders = await readJson<AdminOrder[] | { items?: AdminOrder[]; total?: number }>(res);
            if (!rawOrders) return 'error';
            const data: AdminOrder[] = Array.isArray(rawOrders) ? rawOrders : rawOrders?.items || [];
            setOrdersServerPage(1);
            setOrdersServerTotal(
              !Array.isArray(rawOrders) && typeof rawOrders?.total === 'number'
                ? rawOrders.total
                : data.length,
            );
            if (ordersLoadedOnceRef.current && options?.silent) {
              const freshOrders = data.filter((o) => !knownOrderIdsRef.current.has(o.id));
              if (freshOrders.length > 0) {
                toast.info(
                  freshOrders.length === 1
                    ? `سفارش جدید ثبت شد: ${freshOrders[0].orderNumber}`
                    : `${freshOrders.length.toLocaleString('fa-IR')} سفارش جدید ثبت شد`,
                  { id: 'new-order-alert' },
                );
              }
            }
            knownOrderIdsRef.current = new Set(data.map((o) => o.id));
            ordersLoadedOnceRef.current = true;
            setOrders(data);
            writeAdminCache('orders', data);
            return 'ok';
          }
          case 'returns': {
            const res = await getAdmin('returns');
            if (res?.status === 401) return 'unauth';
            const data = await readJson<AdminReturnRow[]>(res);
            if (!data) return 'error';
            setReturns(data);
            writeAdminCache('returns', data);
            return 'ok';
          }
          case 'tickets': {
            const res = await getAdmin('tickets');
            if (res?.status === 401) return 'unauth';
            const data = await readJson<AdminTicketRow[]>(res);
            if (!data) return 'error';
            setTickets(data);
            writeAdminCache('tickets', data);
            return 'ok';
          }
          case 'customers': {
            const res = await getAdmin('customers');
            if (res?.status === 401) return 'unauth';
            const data = await readJson<AdminCustomer[]>(res);
            if (!data) return 'error';
            setCustomers(data);
            writeAdminCache('customers', data);
            return 'ok';
          }
          case 'reviews': {
            const res = await getAdmin('reviews');
            if (res?.status === 401) return 'unauth';
            const data = await readJson<AdminReview[]>(res);
            if (!data) return 'error';
            setReviews(data);
            writeAdminCache('reviews', data);
            return 'ok';
          }
          case 'coupons': {
            const res = await getAdmin('coupons');
            if (res?.status === 401) return 'unauth';
            const data = await readJson<AdminCoupon[]>(res);
            if (!data) return 'error';
            setCoupons(data);
            writeAdminCache('coupons', data);
            return 'ok';
          }
          case 'categories': {
            const res = await getAdmin('categories', true);
            if (res?.status === 401) return 'unauth';
            const loadedCategories = await readJson<AdminCategoryRow[]>(res);
            if (!loadedCategories) return 'error';
            setCategoriesList(loadedCategories);
            writeAdminCache('categories', loadedCategories);
            const req = pendingEdit.current;
            if (req?.kind === 'category') {
              pendingEdit.current = null;
              const found = loadedCategories.find((item) => item.slug === req.slug);
              if (found) setCategoryToOpen(found);
              else toast.error('دسته‌بندی موردنظر برای ویرایش در دسترس نیست.');
            }
            return 'ok';
          }
          case 'banners': {
            const res = await getAdmin('banners', true);
            if (res?.status === 401) return 'unauth';
            const data = await readJson<AdminBannerRow[]>(res);
            if (!data) return 'error';
            setBanners(data);
            writeAdminCache('banners', data);
            return 'ok';
          }
          case 'redirects': {
            const res = await getAdmin('redirects');
            if (res?.status === 401) return 'unauth';
            const data = await readJson<AdminRedirectRow[]>(res);
            if (!data) return 'error';
            setRedirects(data);
            writeAdminCache('redirects', data);
            return 'ok';
          }
          case 'auditLogs': {
            const res = await getAdmin('audit-logs');
            if (res?.status === 401) return 'unauth';
            const data = await readJson<AdminAuditRow[]>(res);
            if (!data) return 'error';
            setAuditLogs(data);
            writeAdminCache('auditLogs', data);
            return 'ok';
          }
          case 'attributes': {
            const res = await getAdmin('attributes', true);
            if (res?.status === 401) return 'unauth';
            const data = await readJson<AdminAttributeRow[]>(res);
            if (!data) return 'error';
            setAttributesList(data);
            writeAdminCache('attributes', data);
            return 'ok';
          }
          case 'posts': {
            const res = await getAdmin('posts', true);
            if (res?.status === 401) return 'unauth';
            const loadedPosts = await readJson<AdminBlogPostRow[]>(res);
            if (!loadedPosts) return 'error';
            setBlogPosts(loadedPosts);
            writeAdminCache('posts', loadedPosts);
            const req = pendingEdit.current;
            if (req?.kind === 'article') {
              pendingEdit.current = null;
              const found = loadedPosts.find((item) => item.slug === req.slug);
              if (found) setArticleToOpen(found);
              else toast.error('مقالهٔ موردنظر برای ویرایش در دسترس نیست.');
            }
            return 'ok';
          }
          case 'videos': {
            const res = await getAdmin('videos');
            if (res?.status === 401) return 'unauth';
            const data = await readJson<AdminVideoRow[]>(res);
            if (!data) return 'error';
            setVideosList(data);
            writeAdminCache('videos', data);
            return 'ok';
          }
          case 'settings': {
            const res = await getAdmin('settings', true);
            if (res?.status === 401) return 'unauth';
            const settingsData = await readJson<Record<string, Record<string, unknown>>>(res);
            if (settingsData) {
              setSiteSettings(settingsData);
              setSettingsStatus('ready');
              return 'ok';
            }
            setSettingsStatus((status) => (status === 'ready' ? status : 'error'));
            return 'error';
          }
          default:
            return 'skip';
        }
      };

      try {
        // Gentle waves of 6 so shared cPanel Entry Processes never saturate
        for (let i = 0; i < targets.length; i += 6) {
          const batch = targets.slice(i, i + 6);
          const results = await Promise.all(batch.map((key) => fetchOne(key)));
          if (results.includes('unauth')) {
            clearAdminCache();
            logout();
            toast.error('نشست مدیریت منقضی شده یا نامعتبر است؛ لطفاً دوباره وارد شوید.');
            return;
          }
          batch.forEach((key, idx) => {
            if (results[idx] === 'ok') loadedSectionsRef.current.add(key);
          });
        }
      } catch {
        setSettingsStatus((status) => (status === 'ready' ? status : 'error'));
        toast.error('خطا در دریافت اطلاعات پنل مدیریت.', { id: 'admin-load' });
      } finally {
        if (!options?.silent) setRefreshing(false);
      }
    },
    [token, previewContentOnly, isOperator, logout],
  );

  // Smart targeted refresh: updates ONLY the active tab's section(s) instead of all 18 endpoints
  const fetchAll = useCallback(async () => {
    const sections = isOperator ? ['orders', 'returns'] : getTabSections(activeTabRef.current);
    await loadSections(sections, { force: true });
  }, [isOperator, getTabSections, loadSections]);

  // Hydrate all previously cached admin data from IndexedDB ONCE (handles large products/orders without 5MB localStorage limit)
  useEffect(() => {
    if (!canAccessAdmin || cacheHydratedRef.current) return;
    cacheHydratedRef.current = true;
    let cancelled = false;

    const hydrateAll = async () => {
      const pairs: Array<[string, (val: unknown) => void]> = [
        ['stats', (val) => setStats(val as StatsData)],
        ['analytics', (val) => setAnalytics(val as AnalyticsData)],
        [
          'products',
          (raw) => {
            if (!Array.isArray(raw)) return;
            const val = raw as AdminProduct[];
            setProducts(val);
            const req = pendingEdit.current;
            if (req?.kind === 'product') {
              const found = val.find((item) => item.slug === req.slug || item.id === req.slug);
              if (found) {
                pendingEdit.current = null;
                setEditingProd(found);
              }
            }
          },
        ],
        ['variants', (val) => setVariants(val as AdminVariantRow[])],
        ['orders', (val) => {
          const list = val as AdminOrder[];
          if (Array.isArray(list)) {
            knownOrderIdsRef.current = new Set(list.map((o) => o.id));
            ordersLoadedOnceRef.current = true;
            setOrders(list);
          }
        }],
        ['returns', (val) => setReturns(val as AdminReturnRow[])],
        ['tickets', (val) => setTickets(val as AdminTicketRow[])],
        ['customers', (val) => setCustomers(val as AdminCustomer[])],
        ['reviews', (val) => setReviews(val as AdminReview[])],
        ['coupons', (val) => setCoupons(val as AdminCoupon[])],
        [
          'categories',
          (raw) => {
            if (!Array.isArray(raw)) return;
            const val = raw as AdminCategoryRow[];
            setCategoriesList(val);
            const req = pendingEdit.current;
            if (req?.kind === 'category') {
              const found = val.find((item) => item.slug === req.slug || item.id === req.slug);
              if (found) {
                pendingEdit.current = null;
                setCategoryToOpen(found);
              }
            }
          },
        ],
        ['banners', (val) => setBanners(val as AdminBannerRow[])],
        ['redirects', (val) => setRedirects(val as AdminRedirectRow[])],
        ['auditLogs', (val) => setAuditLogs(val as AdminAuditRow[])],
        ['attributes', (val) => setAttributesList(val as AdminAttributeRow[])],
        [
          'tags',
          (raw) => {
            if (Array.isArray(raw)) setTagsCount(raw.length);
          },
        ],
        [
          'posts',
          (raw) => {
            if (!Array.isArray(raw)) return;
            const val = raw as AdminBlogPostRow[];
            setBlogPosts(val);
            const req = pendingEdit.current;
            if (req?.kind === 'article') {
              const found = val.find((item) => item.slug === req.slug || item.id === req.slug);
              if (found) {
                pendingEdit.current = null;
                setArticleToOpen(found);
              }
            }
          },
        ],
        ['videos', (val) => setVideosList(val as AdminVideoRow[])],
      ];

      await Promise.all(
        pairs.map(async ([key, apply]) => {
          const cached = await readAdminCacheSection(key);
          if (!cancelled && cached !== null) {
            apply(cached);
            loadedSectionsRef.current.add(key);
          }
        }),
      );

      if (cancelled) return;
      hydrationDoneRef.current = true;
      const initial = isOperator
        ? ['orders', 'returns']
        : Array.from(new Set([...getTabSections(activeTabRef.current), 'stats', 'settings']));
      // Always fetch uncached sections (settings is NEVER hydrated from stale IndexedDB so live DB always wins)
      void loadSections(initial);
      // Stale-While-Revalidate: silently refresh live operational queues & catalog right away without blocking UI
      const liveSet = new Set(['orders', 'stats', 'products', 'variants', 'attributes', 'returns', 'tickets', 'reviews', 'settings', 'auditLogs', 'redirects', 'categories', 'posts']);
      const liveToRevalidate = initial.filter((key) => liveSet.has(key) && loadedSectionsRef.current.has(key));
      if (liveToRevalidate.length > 0) {
        void loadSections(liveToRevalidate, { force: true, silent: true });
      }
    };

    void hydrateAll();
    return () => {
      cancelled = true;
    };
  }, [canAccessAdmin, isOperator, getTabSections, loadSections]);

  // Keep sidebar "برچسب‌ها" count badge populated immediately even before opening the tab
  useEffect(() => {
    if (!canAccessAdmin || isOperator || !token) return;
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch(`${API_BASE}/admin/tags`, {
          headers: { Authorization: `Bearer ${token}` },
          cache: 'no-store',
        });
        if (!res.ok) return;
        const data = await res.json();
        if (!cancelled && Array.isArray(data)) {
          setTagsCount(data.length);
          void writeAdminCacheSection('tags', data);
        }
      } catch {
        // non-fatal sidebar count refresh
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [canAccessAdmin, isOperator, token]);

  // Lazy-load semi-static tabs once; silently revalidate live tabs, catalog & settings on open
  useEffect(() => {
    if (!canAccessAdmin || isOperator || !hydrationDoneRef.current) return;
    const sections = getTabSections(activeTab);
    void loadSections(sections);
    const liveSet = new Set(['orders', 'stats', 'products', 'variants', 'attributes', 'returns', 'tickets', 'reviews', 'settings', 'auditLogs', 'redirects']);
    const liveCached = sections.filter((key) => liveSet.has(key) && loadedSectionsRef.current.has(key));
    if (liveCached.length > 0) {
      void loadSections(liveCached, { force: true, silent: true });
    }
  }, [activeTab, canAccessAdmin, isOperator, getTabSections, loadSections]);

  // Smart lightweight polling on orders tab (every 30s + on tab focus, only when visible)
  useEffect(() => {
    if (!canAccessAdmin || !token) return;
    const shouldPoll = activeTab === 'orders' || isOperator;
    if (!shouldPoll) return;

    let cancelled = false;
    const checkOrders = async () => {
      if (cancelled || (typeof document !== 'undefined' && document.visibilityState !== 'visible')) return;
      try {
        const res = await fetch(`${API_BASE}/admin/orders/check`, {
          headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
        });
        if (res.status === 401) {
          clearAdminCache();
          logout();
          return;
        }
        // Graceful fallback before backend v2.1.8 patch is uploaded
        if (res.status === 404) {
          void loadSections(isOperator ? ['orders', 'returns'] : ['orders', 'stats'], {
            force: true,
            silent: true,
          });
          return;
        }
        if (!res.ok) return;
        const data = (await res.json()) as { signature?: string };
        const sig = typeof data?.signature === 'string' ? data.signature : '';
        if (!sig) return;
        if (lastOrdersSigRef.current === null) {
          lastOrdersSigRef.current = sig;
          return;
        }
        if (sig !== lastOrdersSigRef.current) {
          lastOrdersSigRef.current = sig;
          void loadSections(isOperator ? ['orders', 'returns'] : ['orders', 'stats'], {
            force: true,
            silent: true,
          });
        }
      } catch {
        // Ignore transient network errors during background poll
      }
    };

    const timer = window.setInterval(() => {
      void checkOrders();
    }, 30000);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        void checkOrders();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [activeTab, canAccessAdmin, isOperator, token, loadSections, logout]);

  // Fetch order SMS delivery log (placed ABOVE early returns to satisfy React Rules of Hooks)
  const loadOrderSmsLog = useCallback(async () => {
    if (!token) return;
    try {
      const res = await fetch(`${API_BASE}/admin/orders/sms-log`, {
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
      });
      if (res.ok) {
        const data = await res.json();
        if (data && typeof data === 'object' && !Array.isArray(data)) {
          setOrderSmsLog(data);
        }
      }
    } catch {
      // Ignore silent log fetch errors
    }
  }, [token]);

  useEffect(() => {
    if (canAccessAdmin && activeTab === 'orders' && token) {
      void loadOrderSmsLog();
    }
  }, [canAccessAdmin, activeTab, token, loadOrderSmsLog]);

  if (isLoading) {
    return <PageLoader variant="admin" />;
  }

  if (!canAccessAdmin) {
    if (process.env.NEXT_PUBLIC_PREVIEW === 'true') return <CustomerLogin managerOnly />;
    return (
      <div className="flex min-h-dvh items-center justify-center bg-gradient-to-b from-[#FAFAF9] to-pink-50/40 px-4 py-12 sm:py-16">
        <div className="w-full max-w-md rounded-3xl border border-stone-200/80 bg-white p-6 text-center shadow-xl shadow-stone-200/50 sm:p-8">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-[var(--brand-primary)] to-pink-600 text-white shadow-lg shadow-pink-500/25">
            <ShieldAlert className="h-8 w-8" />
          </div>
          <h1 className="mb-2 text-xl font-black text-stone-900">دسترسی ویژه مدیران چارقد</h1>
          <p className="mb-6 text-xs leading-6 text-stone-500">
            برای ورود به پنل مدیریت فروشگاه، ابتدا با حساب کاربری مدیر (مثال: <bdi dir="ltr" className="font-bold tabular-nums text-stone-700">۰۹۱۲۳۴۵۶۷۸۹</bdi>) وارد شوید.
          </p>
          <Link
            href="/my-account"
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#1C1917] px-7 py-3 text-xs font-bold text-white shadow-md transition hover:bg-[var(--brand-primary)]"
          >
            ورود به حساب مدیریت
            <ChevronLeft className="h-4 w-4" />
          </Link>
        </div>
      </div>
    );
  }

  const decodeSmsReason = (raw?: string | null) => {
    if (!raw || typeof raw !== 'string') return '';
    try {
      const parsed = JSON.parse(raw);
      return String(parsed?.meta?.message || parsed?.message || parsed?.error || raw).slice(0, 120);
    } catch {
      return raw.slice(0, 120);
    }
  };

  const sendOrderSms = async (orderId: string) => {
    if (!token || sendingOrderSmsIds[orderId]) return;
    setSendingOrderSmsIds((prev) => ({ ...prev, [orderId]: true }));
    try {
      const res = await fetch(`${API_BASE}/admin/orders/${encodeURIComponent(orderId)}/send-sms`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.sent) {
        toast.success('پیامک وضعیت سفارش با موفقیت ارسال شد.');
        await loadOrderSmsLog();
      } else {
        const reason = decodeSmsReason(data?.error || data?.reason || data?.message);
        toast.error(reason ? `ارسال پیامک ناموفق بود — ${reason}` : 'ارسال پیامک ناموفق بود.');
      }
    } catch {
      toast.error('خطا در ارتباط با سرور هنگام ارسال پیامک.');
    } finally {
      setSendingOrderSmsIds((prev) => {
        const next = { ...prev };
        delete next[orderId];
        return next;
      });
    }
  };

  const updateOrderStatus = async (orderId: string, status: string, savedTrackingCode?: string | null) => {
    if (!token || updatingOrderIds[orderId]) return;
    const trackingCode = trackingInputs[orderId]?.trim() || savedTrackingCode?.trim();
    if (status === 'SHIPPED' && !trackingCode) {
      toast.error('برای ثبت ارسال، ابتدا کد رهگیری پستی را وارد کنید.');
      return;
    }

    setUpdatingOrderIds((current) => ({ ...current, [orderId]: true }));
    try {
      const res = await fetch(`${API_BASE}/orders/${orderId}/status`, {
        method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ status, ...(trackingCode ? { trackingCode } : {}) }),
      });
      if (!res.ok) {
        const error = await res.json().catch(() => ({}));
        const message = Array.isArray(error.message)
          ? error.message.join('، ')
          : error.message || 'به‌روزرسانی سفارش انجام نشد.';
        toast.error(message);
        return;
      }

      const updatedData = await res.json().catch(() => ({}));
      const smsRes = updatedData?.smsResult;
      const baseMsg = status === 'SHIPPED' ? 'ارسال سفارش و کد رهگیری ثبت شد.' : 'وضعیت سفارش به‌روزرسانی شد.';
      if (smsRes?.sent) {
        toast.success(`${baseMsg} پیامک برای مشتری ارسال شد ✓`);
        await loadOrderSmsLog();
      } else if (smsRes && !smsRes.sent && !smsRes.skipped) {
        const reason = decodeSmsReason(smsRes.error || smsRes.reason);
        toast.warning(reason ? `${baseMsg} (خطای پیامک: ${reason})` : `${baseMsg} (ارسال پیامک ناموفق بود)`);
      } else {
        toast.success(baseMsg);
      }
      await fetchAll();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'ارتباط با سرور برقرار نشد.');
    } finally {
      setUpdatingOrderIds((current) => {
        const next = { ...current };
        delete next[orderId];
        return next;
      });
    }
  };

  const moderateReview = async (reviewId: string, status: 'APPROVED' | 'REJECTED') => {
    if (!token) return;
    const res = await fetch(`${API_BASE}/reviews/${reviewId}/moderate`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        status,
        storeReply: replyInputs[reviewId] || undefined,
        rejectionReason:
          status === 'REJECTED'
            ? (document.querySelector(`[data-rejection-reason="${reviewId}"]`) as HTMLInputElement | null)?.value || undefined
            : undefined,
      }),
    });
    if (res.ok) {
      toast.success('وضعیت نظر بروزرسانی شد.');
      fetchAll();
    } else {
      const data = await res.json().catch(() => null);
      toast.error(data?.message || 'خطا در تغییر وضعیت نظر');
    }
  };

  const openEditReview = (review: AdminReview) => {
    setEditingReviewId(review.id);
    setEditingReview({
      rating: String(review.rating),
      title: review.title || '',
      body: review.body,
      isRecommended: review.isRecommended,
      storeReply: review.storeReply || '',
      rejectionReason: review.rejectionReason || '',
    });
  };

  const saveReviewEdit = async () => {
    if (!editingReviewId || !token) return;
    const res = await fetch(`${API_BASE}/reviews/${editingReviewId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        rating: Number(editingReview.rating),
        title: editingReview.title,
        body: editingReview.body,
        isRecommended: editingReview.isRecommended,
        storeReply: editingReview.storeReply,
        rejectionReason: editingReview.rejectionReason,
      }),
    });
    if (!res.ok) {
      toast.error('ویرایش نظر انجام نشد');
      return;
    }
    toast.success('نظر ویرایش شد');
    setEditingReviewId(null);
    fetchAll();
  };

  const deleteReview = async (reviewId: string) => {
    if (!token || !window.confirm('این نظر برای همیشه حذف شود؟')) return;
    const res = await fetch(`${API_BASE}/reviews/${reviewId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) {
      toast.error('حذف نظر انجام نشد');
      return;
    }
    toast.success('نظر حذف شد');
    setSelectedReviewIds((prev) => {
      const next = new Set(prev);
      next.delete(reviewId);
      return next;
    });
    fetchAll();
  };

  const bulkModerateReviews = async (status: 'APPROVED' | 'REJECTED') => {
    if (!token || selectedReviewIds.size === 0) return;
    const res = await fetch(`${API_BASE}/reviews/bulk-moderate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        ids: Array.from(selectedReviewIds),
        status,
        rejectionReason:
          status === 'REJECTED' ? 'رد گروهی توسط مدیر از پنل مدیریت' : undefined,
      }),
    });
    if (!res.ok) {
      toast.error('عملیات گروهی انجام نشد');
      return;
    }
    const data = await res.json();
    toast.success(`${data.updated} نظر بروزرسانی شد`);
    setSelectedReviewIds(new Set());
    fetchAll();
  };

  const bulkDeleteReviews = async (deleteAll = false) => {
    if (!token) return;
    if (!deleteAll && selectedReviewIds.size === 0) return;
    const msg = deleteAll
      ? `آیا از حذف دائمی همه ${reviews.length.toLocaleString('fa-IR')} نظر مطمئن هستید؟ این عملیات قابل بازگشت نیست.`
      : `آیا از حذف دائمی ${selectedReviewIds.size.toLocaleString('fa-IR')} نظر انتخاب‌شده مطمئن هستید؟`;
    if (!window.confirm(msg)) return;
    const res = await fetch(`${API_BASE}/reviews/bulk-delete`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(deleteAll ? { deleteAll: true } : { ids: Array.from(selectedReviewIds) }),
    });
    if (!res.ok) {
      toast.error('حذف گروهی نظرات انجام نشد');
      return;
    }
    const data = await res.json().catch(() => ({}));
    toast.success(`${Number(data.deleted ?? 0).toLocaleString('fa-IR')} نظر حذف شد`);
    setSelectedReviewIds(new Set());
    fetchAll();
  };

  const filteredReviews = reviews
    .filter((review) => reviewStatusFilter === 'ALL' || review.status === reviewStatusFilter)
    .filter((review) => reviewRatingFilter === 'ALL' || review.rating === Number(reviewRatingFilter))
    .filter((review) => !reviewVerifiedOnly || review.isVerifiedBuyer)
    .filter((review) => {
      if (!reviewSearch.trim()) return true;
      const query = reviewSearch.trim().toLowerCase();
      return [
        review.body,
        review.title || '',
        review.product?.title || '',
        review.user?.phone || '',
        review.user?.firstName || '',
        review.user?.lastName || '',
      ].some((value) => value.toLowerCase().includes(query));
    })
    .sort((a, b) => {
      if (reviewSort === 'oldest') return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      if (reviewSort === 'lowest') return a.rating - b.rating;
      if (reviewSort === 'highest') return b.rating - a.rating;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

  const reviewPageSize = 10;
  const reviewTotalPages = Math.max(1, Math.ceil(filteredReviews.length / reviewPageSize));
  const pagedReviews = filteredReviews.slice((reviewPage - 1) * reviewPageSize, reviewPage * reviewPageSize);

  const exportReviewsCsv = () => {
    const escapeCsv = (value: string) => `"${value.replace(/"/g, '""')}"`;
    const header = ['تاریخ', 'محصول', 'امتیاز', 'وضعیت', 'خریدار', 'نام مشتری', 'متن نظر', 'پاسخ فروشگاه'];
    const rows = filteredReviews.map((review) =>
      [
        new Date(review.createdAt).toLocaleDateString('fa-IR'),
        review.product?.title || '—',
        String(review.rating),
        review.status,
        review.isVerifiedBuyer ? 'تأییدشده' : 'ثبت‌عادی',
        [review.user?.firstName, review.user?.lastName].filter(Boolean).join(' ') || review.user?.phone || '—',
        review.body,
        review.storeReply || '',
      ].map((value) => escapeCsv(String(value))),
    );
    const csv = '\uFEFF' + [header.map(escapeCsv).join(','), ...rows.map((row) => row.join(','))].join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'charghad-reviews.csv';
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !newProd.title.trim()) {
      toast.error('عنوان محصول را وارد کنید.');
      return;
    }
    const slug = newProd.slug.trim() || `product-${Date.now()}`;
    const basePriceNum = Number(newProd.basePrice) || 1000000;
    const stockNum = Number(newProd.totalStock) || 5;
    const variantsPayload =
      newProd.attributeValueIds.length > 0
        ? newProd.attributeValueIds.map((valId, idx) => ({
            sku: `${slug.toUpperCase()}-${idx + 1}`,
            price: basePriceNum,
            stock: stockNum,
            attributeValueIds: [valId],
          }))
        : undefined;

    const res = await fetch(`${API_BASE}/admin/products`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        title: newProd.title.trim(),
        slug,
        basePrice: basePriceNum,
        compareAtPrice: newProd.compareAtPrice ? Number(newProd.compareAtPrice) : undefined,
        totalStock: variantsPayload ? stockNum * variantsPayload.length : stockNum,
        status: 'PUBLISHED',
        categoryIds: newProd.categoryIds.length > 0 ? newProd.categoryIds : undefined,
        variants: variantsPayload,
        images: [{ url: newProd.imageUrl || '/images/products/laya-2.webp', isPrimary: true }],
      }),
    });
    if (res.ok) {
      toast.success('محصول جدید با دسته‌بندی و ویژگی‌های انتخاب‌شده ثبت شد.');
      setShowAddProduct(false);
      setNewProd({
        title: '',
        slug: '',
        basePrice: '12500000',
        compareAtPrice: '',
        totalStock: '10',
        imageUrl: '/images/products/laya-2.webp',
        categoryIds: [],
        attributeValueIds: [],
      });
      fetchAll();
    } else {
      toast.error('خطا در ثبت محصول (ممکن است نامک تکراری باشد).');
    }
  };

  const handleSaveSeo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !editingProd) return;
    const res = await fetch(`${API_BASE}/admin/products/${editingProd.id}/seo`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        title: seoForm.title,
        basePrice: Number(seoForm.basePrice) || editingProd.basePrice,
        seoTitle: seoForm.seoTitle,
        seoDescription: seoForm.seoDescription,
        isSpecialOffer: seoForm.isSpecialOffer,
      }),
    });
    if (res.ok) {
      toast.success('اطلاعات و سئو محصول ذخیره شد.');
      setEditingProd(null);
      fetchAll();
    }
  };

  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !couponCode.trim()) {
      toast.error('کد تخفیف را وارد کنید.');
      return;
    }
    let expiresAtIso: string | undefined;
    if (expiry) {
      const parsed = new Date(expiry);
      if (Number.isNaN(parsed.getTime())) {
        toast.error('تاریخ انقضای واردشده معتبر نیست.');
        return;
      }
      expiresAtIso = parsed.toISOString();
    }
    let startsAtIso: string | undefined;
    if (couponStartsAt) {
      const parsedStart = new Date(couponStartsAt);
      if (Number.isNaN(parsedStart.getTime())) {
        toast.error('تاریخ شروع واردشده معتبر نیست.');
        return;
      }
      startsAtIso = parsedStart.toISOString();
    }
    const res = await fetch(`${API_BASE}/admin/coupons`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        code: couponCode.trim().toUpperCase(),
        type: couponType,
        value: Number(couponValue) || 10,
        minOrderAmount: couponMinOrder ? Math.max(0, Number(couponMinOrder)) : undefined,
        maxDiscount: couponMaxDiscount ? Math.max(0, Number(couponMaxDiscount)) : undefined,
        usageLimit: couponUsageLimit ? Math.max(1, Number(couponUsageLimit)) : undefined,
        perUserLimit: couponPerUserLimit ? Math.max(1, Number(couponPerUserLimit)) : undefined,
        startsAt: startsAtIso,
        expiresAt: expiresAtIso,
      }),
    });
    if (res.ok) {
      toast.success('کد تخفیف جدید ساخته شد.');
      setExpiry('');
      setCouponStartsAt('');
      setCouponMinOrder('');
      setCouponMaxDiscount('');
      setCouponUsageLimit('');
      setCouponPerUserLimit('');
      setCouponCode('');
      fetchAll();
    } else {
      const err = await res.json().catch(() => null);
      toast.error(typeof err?.message === 'string' ? err.message : 'کد تخفیف تکراری یا نامعتبر است.');
    }
  };

  const handleToggleCouponActive = async (c: AdminCoupon) => {
    if (!token) return;
    try {
      const res = await fetch(`${API_BASE}/admin/coupons/${encodeURIComponent(c.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ isActive: !c.isActive }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        toast.error(typeof err?.message === 'string' ? err.message : 'تغییر وضعیت کد تخفیف انجام نشد.');
        return;
      }
      toast.success(!c.isActive ? `کد ${c.code} فعال شد.` : `کد ${c.code} غیرفعال شد.`);
      fetchAll();
    } catch {
      toast.error('خطای ارتباط با سرور.');
    }
  };

  const handleDeleteCoupon = async (id: string) => {
    if (!token) return;
    if (!window.confirm('آیا از حذف این کد تخفیف مطمئن هستید؟')) return;
    try {
      const res = await fetch(`${API_BASE}/admin/coupons/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        toast.error(typeof err?.message === 'string' ? err.message : 'حذف کد تخفیف انجام نشد.');
        return;
      }
      toast.success('کد تخفیف حذف شد.');
      fetchAll();
    } catch {
      toast.error('خطا در ارتباط با سرور هنگام حذف کد تخفیف.');
    }
  };

  const handleDeleteProduct = (productId: string, title: string) => {
    if (!token) return;
    setConfirmState({
      title: 'حذف یا بایگانی محصول',
      description: `آیا مطمئن هستید که محصول «${title}» حذف شود؟ اگر محصول سابقه سفارش داشته باشد، برای حفظ اسناد مالی به وضعیت «بایگانی» منتقل می‌شود.`,
      confirmLabel: 'تأیید و ادامه',
      onConfirm: async () => {
        try {
          const res = await fetch(`${API_BASE}/admin/products/${encodeURIComponent(productId)}`, {
            method: 'DELETE',
            headers: { Authorization: `Bearer ${token}` },
          });
          const data = await res.json().catch(() => ({}));
          if (!res.ok) {
            toast.error(data?.message || 'حذف محصول انجام نشد.');
            return;
          }
          if (data?.archived) {
            setProducts((prev) => prev.map((p) => (p.id === productId ? { ...p, status: 'ARCHIVED' } : p)));
            toast.info('محصول به‌دلیل داشتن سابقه سفارش به «بایگانی» منتقل شد.');
          } else {
            setProducts((prev) => prev.filter((p) => p.id !== productId));
            toast.success('محصول حذف شد.');
          }
          setSelectedProductIds((prev) => prev.filter((id) => id !== productId));
        } catch {
          toast.error('خطا در حذف محصول.');
        }
      },
    });
  };

  const handleSyncSingleProductParsik = async (productId: string, title: string) => {
    if (!token || syncingParsikId) return;
    setSyncingParsikId(productId);
    try {
      const res = await fetch(`${API_BASE}/admin/products/${encodeURIComponent(productId)}/parsik-sync`, {
        method: 'POST',
        headers: { Accept: 'application/json', Authorization: `Bearer ${token}` },
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.ok) {
        toast.success(data.message || `«${title}» از پارسیک به‌روزرسانی شد.`);
        await fetchAll();
      } else {
        toast.error(typeof data?.message === 'string' ? data.message : 'همگام‌سازی این محصول از پارسیک ناموفق بود.');
      }
    } catch {
      toast.error('خطا در ارتباط با سرور برای همگام‌سازی پارسیک.');
    } finally {
      setSyncingParsikId(null);
    }
  };

  const handleBulkDeleteProducts = () => {
    if (!token || selectedProductIds.length === 0) return;
    const toDelete = [...selectedProductIds];
    setConfirmState({
      title: `حذف گروهی ${toDelete.length.toLocaleString('fa-IR')} محصول`,
      description: `همه‌ی ${toDelete.length.toLocaleString('fa-IR')} محصول انتخاب‌شده بررسی می‌شوند؛ محصولات بدون سابقه سفارش حذف و محصولات دارای سفارش بایگانی خواهند شد.`,
      confirmLabel: `ادامه (${toDelete.length.toLocaleString('fa-IR')})`,
      onConfirm: async () => {
        let deleted = 0;
        let archived = 0;
        let blocked = 0;
        const toastId = 'bulk-delete-products';
        toast.loading(`در حال پردازش ${toDelete.length.toLocaleString('fa-IR')} محصول…`, { id: toastId });
        for (const productId of toDelete) {
          try {
            const res = await fetch(`${API_BASE}/admin/products/${encodeURIComponent(productId)}`, {
              method: 'DELETE',
              headers: { Authorization: `Bearer ${token}` },
            });
            const data = await res.json().catch(() => ({}));
            if (res.ok) {
              if (data?.archived) archived++;
              else deleted++;
            } else {
              blocked++;
            }
          } catch {
            blocked++;
          }
        }
        setSelectedProductIds([]);
        if (deleted > 0 || archived > 0) {
          const parts = [
            deleted > 0 ? `${deleted.toLocaleString('fa-IR')} حذف` : '',
            archived > 0 ? `${archived.toLocaleString('fa-IR')} بایگانی` : '',
            blocked > 0 ? `${blocked.toLocaleString('fa-IR')} مسدود (رزرو فعال)` : '',
          ].filter(Boolean);
          toast.success(parts.join(' · '), { id: toastId });
        } else {
          toast.error('عملیات روی محصولات انتخاب‌شده انجام نشد (احتمالاً موجودی رزروشده دارند).', { id: toastId });
        }
        void fetchAll();
      },
    });
  };

  const openOrderEditor = (order: AdminOrder) => {
    setEditingOrder(order);
    setOrderEditForm({
      status: order.status,
      trackingCode: order.trackingCode || '',
      shippingCost: String(order.shippingCost ?? 0),
      discountAmount: String(order.discountAmount ?? 0),
      totalAmount: String(order.totalAmount ?? 0),
      customerNote: order.customerNote || '',
      accountingSyncStatus: order.accountingSyncStatus || '',
    });
  };

  const handleSaveOrderEdit = async () => {
    if (!token || !editingOrder || savingOrderEdit) return;
    setSavingOrderEdit(true);
    try {
      const res = await fetch(`${API_BASE}/admin/orders/${encodeURIComponent(editingOrder.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          status: orderEditForm.status,
          trackingCode: orderEditForm.trackingCode.trim() || null,
          shippingCost: Math.max(0, Number(orderEditForm.shippingCost) || 0),
          discountAmount: Math.max(0, Number(orderEditForm.discountAmount) || 0),
          totalAmount: Math.max(0, Number(orderEditForm.totalAmount) || 0),
          customerNote: orderEditForm.customerNote.trim() || null,
          accountingSyncStatus: orderEditForm.accountingSyncStatus.trim() || null,
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        toast.error(data?.message || 'ویرایش سفارش انجام نشد.');
        return;
      }
      toast.success('سفارش با موفقیت ویرایش شد.');
      setEditingOrder(null);
      void fetchAll();
    } catch {
      toast.error('خطا در ذخیره ویرایش سفارش.');
    } finally {
      setSavingOrderEdit(false);
    }
  };

  const archiveOrderRequest = async (orderId: string) => {
    if (!token) return false;
    const res = await fetch(`${API_BASE}/admin/orders/${encodeURIComponent(orderId)}/archive`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ reason: 'بایگانی توسط مدیر' }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      toast.error(data?.message || 'بایگانی سفارش انجام نشد.');
      return false;
    }
    setOrders((prev) => prev.filter((o) => o.id !== orderId));
    setSelectedOrderIds((prev) => prev.filter((id) => id !== orderId));
    return true;
  };

  const handleArchiveOrder = (orderId: string, orderNumber: string) => {
    if (!token) return;
    setConfirmState({
      title: 'بایگانی سفارش',
      description: `سفارش ${orderNumber} از فهرست فعال خارج می‌شود اما تمام اسناد مالی، پرداخت و فاکتور آن حفظ خواهد شد.`,
      confirmLabel: 'بایگانی سفارش',
      danger: false,
      onConfirm: async () => {
        if (await archiveOrderRequest(orderId)) {
          toast.success('سفارش بایگانی شد (سوابق مالی محفوظ ماند).');
        }
      },
    });
  };

  const handleBulkArchiveOrders = () => {
    if (!token || selectedOrderIds.length === 0) return;
    const toArchive = [...selectedOrderIds];
    setConfirmState({
      title: `بایگانی گروهی ${toArchive.length.toLocaleString('fa-IR')} سفارش`,
      description: `همه‌ی ${toArchive.length.toLocaleString('fa-IR')} سفارش انتخاب‌شده بایگانی می‌شوند و اسناد مالی آن‌ها محفوظ می‌ماند.`,
      confirmLabel: `بایگانی ${toArchive.length.toLocaleString('fa-IR')} سفارش`,
      danger: false,
      onConfirm: async () => {
        let archived = 0;
        const toastId = 'bulk-archive-orders';
        toast.loading(`در حال بایگانی ${toArchive.length.toLocaleString('fa-IR')} سفارش…`, { id: toastId });
        for (const orderId of toArchive) {
          try {
            const res = await fetch(`${API_BASE}/admin/orders/${encodeURIComponent(orderId)}/archive`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
              body: JSON.stringify({ reason: 'بایگانی گروهی توسط مدیر' }),
            });
            if (res.ok) archived++;
          } catch {
            // Continue archiving remaining orders
          }
        }
        setSelectedOrderIds([]);
        if (archived > 0) {
          toast.success(`${archived.toLocaleString('fa-IR')} سفارش بایگانی شد.`, { id: toastId });
        } else {
          toast.error('بایگانی سفارش‌های انتخاب‌شده انجام نشد.', { id: toastId });
        }
        void fetchAll();
      },
    });
  };

  const loadMoreProducts = async () => {
    if (!token || loadingMoreProducts) return;
    setLoadingMoreProducts(true);
    const nextPage = productsServerPage + 1;
    try {
      const res = await fetch(`${API_BASE}/admin/products?page=${nextPage}&count=200`, {
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
      });
      if (!res.ok) {
        toast.error('دریافت صفحه بعدی محصولات ناموفق بود.');
        return;
      }
      const data = await res.json();
      const batch: AdminProduct[] = Array.isArray(data) ? data : data?.items || [];
      if (batch.length > 0) {
        setProducts((prev) => {
          const seen = new Set(prev.map((p) => p.id));
          return [...prev, ...batch.filter((p) => !seen.has(p.id))];
        });
        setProductsServerPage(nextPage);
      }
      if (typeof data?.total === 'number') setProductsServerTotal(data.total);
    } catch {
      toast.error('خطای ارتباط هنگام دریافت محصولات.');
    } finally {
      setLoadingMoreProducts(false);
    }
  };

  const loadMoreOrders = async () => {
    if (!token || loadingMoreOrders) return;
    setLoadingMoreOrders(true);
    const nextPage = ordersServerPage + 1;
    try {
      const res = await fetch(`${API_BASE}/admin/orders?page=${nextPage}&count=200`, {
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
      });
      if (!res.ok) {
        toast.error('دریافت سفارش‌های بیشتر ناموفق بود.');
        return;
      }
      const data = await res.json();
      const batch: AdminOrder[] = Array.isArray(data) ? data : data?.items || [];
      if (batch.length > 0) {
        setOrders((prev) => {
          const seen = new Set(prev.map((o) => o.id));
          return [...prev, ...batch.filter((o) => !seen.has(o.id))];
        });
        setOrdersServerPage(nextPage);
      }
      if (typeof data?.total === 'number') setOrdersServerTotal(data.total);
    } catch {
      toast.error('خطای ارتباط هنگام دریافت سفارش‌ها.');
    } finally {
      setLoadingMoreOrders(false);
    }
  };

  const handleDeleteOrder = (orderId: string, orderNumber: string) => {
    if (!token) return;
    setConfirmState({
      title: 'حذف یا بایگانی سفارش',
      description: `سفارش ${orderNumber} فقط در صورتی حذف می‌شود که سابقه مالی یا فاکتور فعال نداشته باشد.`,
      confirmLabel: 'حذف سفارش',
      onConfirm: async () => {
        try {
          const res = await fetch(`${API_BASE}/admin/orders/${encodeURIComponent(orderId)}`, {
            method: 'DELETE',
            headers: { Authorization: `Bearer ${token}` },
          });
          const data = await res.json().catch(() => ({}));
          if (!res.ok) {
            if (res.status === 409 && data?.code === 'FINANCIAL_RECORD_PROTECTED') {
              setConfirmState({
                title: 'حفظ سند مالی — بایگانی سفارش',
                description:
                  data?.message ||
                  `سفارش ${orderNumber} دارای پرداخت یا فاکتور ثبت‌شده است و حذف نمی‌شود. آیا مایل به بایگانی آن هستید؟`,
                confirmLabel: 'بایگانی سفارش',
                danger: false,
                onConfirm: async () => {
                  if (await archiveOrderRequest(orderId)) {
                    toast.success('سفارش بایگانی شد (سوابق مالی محفوظ ماند).');
                  }
                },
              });
              return;
            }
            toast.error(data?.message || 'حذف سفارش انجام نشد.');
            return;
          }
          setOrders((prev) => prev.filter((o) => o.id !== orderId));
          setSelectedOrderIds((prev) => prev.filter((id) => id !== orderId));
          toast.success('سفارش حذف شد.');
        } catch {
          toast.error('خطا در حذف سفارش.');
        }
      },
    });
  };

  const handleBulkDeleteOrders = () => {
    if (!token || selectedOrderIds.length === 0) return;
    const toDelete = [...selectedOrderIds];
    setConfirmState({
      title: `حذف گروهی ${toDelete.length.toLocaleString('fa-IR')} سفارش`,
      description: `فقط سفارش‌های بدون سند مالی حذف می‌شوند؛ سفارش‌های دارای پرداخت یا فاکتور به‌صورت امن رد شده و می‌توانید از گزینه «بایگانی» استفاده کنید.`,
      confirmLabel: `حذف ${toDelete.length.toLocaleString('fa-IR')} سفارش`,
      onConfirm: async () => {
        let deleted = 0;
        let protectedCount = 0;
        const toastId = 'bulk-delete-orders';
        toast.loading(`در حال پردازش ${toDelete.length.toLocaleString('fa-IR')} سفارش…`, { id: toastId });
        for (const orderId of toDelete) {
          try {
            const res = await fetch(`${API_BASE}/admin/orders/${encodeURIComponent(orderId)}`, {
              method: 'DELETE',
              headers: { Authorization: `Bearer ${token}` },
            });
            if (res.ok) deleted++;
            else if (res.status === 409) protectedCount++;
          } catch {
            // Continue deleting remaining orders
          }
        }
        setSelectedOrderIds([]);
        if (deleted > 0) {
          toast.success(
            `${deleted.toLocaleString('fa-IR')} سفارش حذف شد.${
              protectedCount > 0
                ? ` (${protectedCount.toLocaleString('fa-IR')} سفارش دارای سند مالی حفظ شد — از «بایگانی» استفاده کنید.)`
                : ''
            }`,
            { id: toastId },
          );
        } else if (protectedCount > 0) {
          toast.warning('سفارش‌های انتخاب‌شده دارای سابقه مالی هستند و حذف نمی‌شوند. از «بایگانی» استفاده کنید.', {
            id: toastId,
          });
        } else {
          toast.error('حذف سفارش‌های انتخاب‌شده انجام نشد.', { id: toastId });
        }
        void fetchAll();
      },
    });
  };

  const handleRoleChange = async (userId: string, role: AdminCustomer['role']) => {
    if (!token) return;
    const res = await fetch(`${API_BASE}/admin/users/${userId}/role`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ role }),
    });
    if (res.ok) {
      setPagedCustomers((prev) =>
        prev ? prev.map((c) => (c.id === userId ? { ...c, role } : c)) : prev,
      );
      setCustomers((prev) =>
        prev.map((c) => (c.id === userId ? { ...c, role } : c)),
      );
      toast.success('نقش دسترسی کاربر بروزرسانی شد.');
      void fetchAll();
    }
  };

  const handleCreditWallet = async (userId: string) => {
    if (!token) return;
    const amount = Number(walletAmounts[userId] || 0);
    if (!amount) {
      toast.error('مبلغ معتبر وارد کنید.');
      return;
    }
    const res = await fetch(`${API_BASE}/admin/users/${userId}/wallet`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ amount, description: 'شارژ هدیه / تعدیل توسط مدیریت' }),
    });
    if (res.ok) {
      const data = await res.json().catch(() => ({}));
      const nextBalance = typeof data?.walletBalance === 'number' ? data.walletBalance : undefined;
      if (nextBalance !== undefined) {
        setPagedCustomers((prev) =>
          prev ? prev.map((c) => (c.id === userId ? { ...c, walletBalance: nextBalance } : c)) : prev,
        );
        setCustomers((prev) =>
          prev.map((c) => (c.id === userId ? { ...c, walletBalance: nextBalance } : c)),
        );
      }
      toast.success('موجودی کیف پول مشتری بروزرسانی شد.');
      setWalletAmounts((p) => ({ ...p, [userId]: '' }));
      void fetchAll();
    }
  };

  const openEditCustomer = (c: AdminCustomer) => {
    setEditingCustomer(c);
    setCustomerEditForm({
      firstName: c.firstName || '',
      lastName: c.lastName || '',
      phone: c.phone || '',
      email: c.email || '',
      role: c.role,
      walletBalance: String(c.walletBalance ?? 0),
      loyaltyPoints: String(c.loyaltyPoints ?? 0),
      recommendedSize: c.recommendedSize || '',
      password: '',
    });
  };

  const handleSaveCustomerEdit = async () => {
    if (!token || !editingCustomer) return;
    setSavingCustomerEdit(true);
    try {
      const payload: Record<string, unknown> = {
        firstName: customerEditForm.firstName.trim(),
        lastName: customerEditForm.lastName.trim(),
        phone: customerEditForm.phone.trim(),
        email: customerEditForm.email.trim(),
        role: customerEditForm.role,
        walletBalance: Math.max(0, Number(customerEditForm.walletBalance) || 0),
        loyaltyPoints: Math.max(0, Number(customerEditForm.loyaltyPoints) || 0),
        recommendedSize: customerEditForm.recommendedSize.trim(),
      };
      if (customerEditForm.password.trim()) {
        payload.password = customerEditForm.password.trim();
      }
      const res = await fetch(`${API_BASE}/admin/users/${editingCustomer.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data?.message || 'ویرایش اطلاعات کاربر انجام نشد.');
        return;
      }
      toast.success('اطلاعات کاربر با موفقیت ذخیره شد.');
      setEditingCustomer(null);
      setCustomerReloadKey((k) => k + 1);
      void fetchAll();
    } catch {
      toast.error('ارتباط با سرور برای ویرایش کاربر برقرار نشد.');
    } finally {
      setSavingCustomerEdit(false);
    }
  };

  const handleDeleteCustomer = (c: AdminCustomer) => {
    if (!token) return;
    const label = [c.firstName, c.lastName].filter(Boolean).join(' ') || c.phone;
    setConfirmState({
      title: 'حذف یا غیرفعال‌سازی کاربر',
      description: `آیا از حذف «${label}» (${c.phone}) اطمینان دارید؟ حساب‌های دارای سفارش یا تراکنش کیف‌پول حذف نمی‌شوند.`,
      confirmLabel: 'حذف کاربر',
      onConfirm: async () => {
        const res = await fetch(`${API_BASE}/admin/users/${c.id}`, {
          method: 'DELETE',
          headers: { Accept: 'application/json', Authorization: `Bearer ${token}` },
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          if (res.status === 409 && data?.code === 'USER_HAS_FINANCIAL_HISTORY') {
            setConfirmState({
              title: 'غیرفعال‌سازی حساب دارای سابقه مالی',
              description:
                data?.message ||
                `«${label}» دارای سفارش یا تراکنش مالی است و حذف نمی‌شود. آیا مایل به غیرفعال‌سازی حساب (قطع دسترسی بدون حذف تاریخچه) هستید؟`,
              confirmLabel: 'غیرفعال‌سازی حساب',
              danger: false,
              onConfirm: async () => {
                const deactRes = await fetch(`${API_BASE}/admin/users/${c.id}?deactivate=true`, {
                  method: 'DELETE',
                  headers: { Accept: 'application/json', Authorization: `Bearer ${token}` },
                });
                if (!deactRes.ok) {
                  toast.error('غیرفعال‌سازی کاربر انجام نشد.');
                  return;
                }
                toast.success('حساب کاربر غیرفعال شد و سوابق مالی حفظ گردید.');
                setCustomerReloadKey((k) => k + 1);
                void fetchAll();
              },
            });
            return;
          }
          toast.error(data?.message || 'حذف کاربر انجام نشد.');
          return;
        }
        toast.success('کاربر حذف شد.');
        setSelectedCustomerIds((prev) => {
          const next = new Set(prev);
          next.delete(c.id);
          return next;
        });
        setCustomerReloadKey((k) => k + 1);
        void fetchAll();
      },
    });
  };

  const handleBulkDeleteCustomers = () => {
    if (!token || selectedCustomerIds.size === 0) return;
    const ids = Array.from(selectedCustomerIds);
    setConfirmState({
      title: 'حذف گروهی کاربران انتخاب‌شده',
      description: `${ids.length.toLocaleString('fa-IR')} کاربر انتخاب‌شده حذف شوند؟ (کاربران دارای سابقه مالی به‌طور خودکار محافظت می‌شوند.)`,
      confirmLabel: 'حذف انتخاب‌شده‌ها',
      onConfirm: async () => {
        const res = await fetch(`${API_BASE}/admin/users/bulk-delete`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ ids }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          if (res.status === 409) {
            setConfirmState({
              title: 'حساب‌های دارای سابقه مالی در انتخاب شما',
              description:
                data?.message ||
                'برخی کاربران انتخاب‌شده دارای سفارش یا تراکنش مالی هستند. مایلید این حساب‌ها غیرفعال شوند و مابقی حذف گردند؟',
              confirmLabel: 'غیرفعال‌سازی محافظت‌شده‌ها و حذف مابقی',
              danger: false,
              onConfirm: async () => {
                const retryRes = await fetch(`${API_BASE}/admin/users/bulk-delete`, {
                  method: 'POST',
                  headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    Authorization: `Bearer ${token}`,
                  },
                  body: JSON.stringify({ ids, deactivateProtected: true }),
                });
                const retryData = await retryRes.json().catch(() => ({}));
                if (!retryRes.ok) {
                  toast.error(retryData?.message || 'عملیات انجام نشد.');
                  return;
                }
                toast.success(
                  `${Number(retryData?.deleted || 0).toLocaleString('fa-IR')} حذف و ${Number(retryData?.deactivated || 0).toLocaleString('fa-IR')} حساب غیرفعال شد.`,
                );
                setSelectedCustomerIds(new Set());
                setCustomerReloadKey((k) => k + 1);
                void fetchAll();
              },
            });
            return;
          }
          toast.error(data?.message || 'حذف گروهی انجام نشد.');
          return;
        }
        toast.success(`${Number(data?.deleted || 0).toLocaleString('fa-IR')} کاربر حذف شد.`);
        setSelectedCustomerIds(new Set());
        setCustomerReloadKey((k) => k + 1);
        void fetchAll();
      },
    });
  };

  const handleDeleteAllCustomers = () => {
    if (!token) return;
    setConfirmState({
      title: 'حذف مشتریان بدون سابقه مالی',
      description:
        'تنها مشتریان بدون سفارش یا تراکنش مالی حذف می‌شوند. حساب‌های مدیر، اپراتور و مشتریان دارای سابقه مالی کاملاً محفوظ می‌مانند.',
      confirmLabel: 'ادامه',
      onConfirm: async () => {
        const res = await fetch(`${API_BASE}/admin/users/bulk-delete`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ deleteAllCustomers: true }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          toast.error(data?.message || 'حذف مشتریان انجام نشد.');
          return;
        }
        const delCount = Number(data?.deleted || 0);
        const skipCount = Number(data?.skipped || 0);
        toast.success(
          `${delCount.toLocaleString('fa-IR')} مشتری حذف شد.${
            skipCount > 0 ? ` (${skipCount.toLocaleString('fa-IR')} حساب دارای سابقه مالی حفظ شد.)` : ''
          }`,
        );
        setSelectedCustomerIds(new Set());
        setCustomerPage(1);
        setCustomerReloadKey((k) => k + 1);
        void fetchAll();
      },
    });
  };

  const filteredOrders = orders.filter((o) => {
    if (orderFilter !== 'ALL' && o.status !== orderFilter) return false;
    const q = orderSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      (o.orderNumber || '').toLowerCase().includes(q) ||
      (o.trackingCode || '').toLowerCase().includes(q) ||
      (o.user?.phone || '').toLowerCase().includes(q) ||
      `${o.user?.firstName || ''} ${o.user?.lastName || ''}`.toLowerCase().includes(q)
    );
  });

  const publishedCount = products.filter((p) => p.status === 'PUBLISHED').length;
  const draftCount = products.filter((p) => p.status === 'DRAFT').length;
  const archivedCount = products.filter((p) => p.status === 'ARCHIVED').length;
  const zeroPriceCount = products.filter((p) => (p.basePrice ?? 0) <= 0).length;
  const outOfStockCount = products.filter((p) => (p.totalStock ?? 0) <= 0).length;

  const filteredProducts = products.filter((p) => {
    const matchesSearch =
      !productSearch.trim() ||
      p.title.includes(productSearch.trim()) ||
      p.slug.toLowerCase().includes(productSearch.trim().toLowerCase());
    if (!matchesSearch) return false;
    if (productQuickFilter === 'published') return p.status === 'PUBLISHED';
    if (productQuickFilter === 'draft') return p.status === 'DRAFT';
    if (productQuickFilter === 'archived') return p.status === 'ARCHIVED';
    if (productQuickFilter === 'zero-price') return (p.basePrice ?? 0) <= 0;
    if (productQuickFilter === 'out-of-stock') return (p.totalStock ?? 0) <= 0;
    return true;
  });

  const effectiveProductPageSize = productPageSize === 0 ? Math.max(1, filteredProducts.length) : productPageSize;
  const totalProductPages = Math.max(1, Math.ceil(filteredProducts.length / effectiveProductPageSize));
  const safeProductPage = Math.min(productPage, totalProductPages);
  const productStartIdx = (safeProductPage - 1) * effectiveProductPageSize;
  const paginatedProducts =
    productPageSize === 0
      ? filteredProducts
      : filteredProducts.slice(productStartIdx, productStartIdx + effectiveProductPageSize);

  const maxDailyRev = Math.max(...(analytics?.dailySales?.map((d) => d.revenue) || [1]), 1);

  const navGroups: Array<{
    key: string;
    title: string;
    icon: React.ReactNode;
    items: Array<{ id: AdminTab; label: string; keywords?: string; icon: React.ReactNode; badge?: number; isAlert?: boolean }>;
  }> = [
    {
      key: 'sales',
      title: 'فروش و مشتریان',
      icon: <ShoppingBag className="h-4 w-4" />,
      items: [
        { id: 'overview', label: 'داشبورد و مالی', keywords: 'آمار گزارش سود کارت به کارت رسید اکسل', icon: <LayoutDashboard className="h-4 w-4" /> },
        { id: 'orders', label: 'سفارش‌ها و چاپ', keywords: 'فاکتور برچسب پستی رهگیری گروهی', icon: <ShoppingBag className="h-4 w-4" />, badge: stats?.pendingOrders, isAlert: true },
        { id: 'returns', label: 'مرجوعی و تعویض', keywords: 'سایز بازگشت وجه', icon: <ArrowRightLeft className="h-4 w-4" />, badge: stats?.openReturns, isAlert: true },
        { id: 'customers', label: 'مشتریان و کیف پول', keywords: 'کاربران نقش دسترسی', icon: <Users className="h-4 w-4" /> },
        { id: 'tickets', label: 'تیکت‌های پشتیبانی', keywords: 'پیام تماس', icon: <MessageSquare className="h-4 w-4" />, badge: stats?.openTickets, isAlert: true },
        { id: 'reviews', label: 'مدیریت نظرات', keywords: 'دیدگاه امتیاز', icon: <Star className="h-4 w-4" />, badge: stats?.pendingReviews, isAlert: true },
      ],
    },
    {
      key: 'catalog',
      title: 'فروشگاه و انبار',
      icon: <Package className="h-4 w-4" />,
      items: [
        { id: 'products', label: 'محصولات', keywords: 'کالا قیمت ویرایش', icon: <Package className="h-4 w-4" />, badge: stats?.totalProducts },
        { id: 'categories-seo', label: 'دسته‌بندی‌ها', keywords: 'زیردسته محتوا faq سئو', icon: <FolderTree className="h-4 w-4" />, badge: categoriesList.length || undefined },
        { id: 'tags-seo', label: 'برچسب‌ها', keywords: 'تگ لندینگ پارچه سئو', icon: <Tag className="h-4 w-4" />, badge: tagsCount || undefined },
        { id: 'attributes', label: 'ویژگی‌ها و سایز', keywords: 'رنگ قدبندی قواره', icon: <SlidersHorizontal className="h-4 w-4" />, badge: attributesList.length || undefined },
        { id: 'bulk-stock', label: 'موجودی گروهی', keywords: 'انبار ناموجود', icon: <Layers className="h-4 w-4" />, badge: stats?.lowStockProducts, isAlert: true },
        { id: 'stock-alerts', label: 'خبرم کن (موجودی)', keywords: 'پیامک ناموجود اطلاع رسانی', icon: <Bell className="h-4 w-4" /> },
      ],
    },
    {
      key: 'growth',
      title: 'رشد، تخفیف و سئو',
      icon: <TrendingUp className="h-4 w-4" />,
      items: [
        { id: 'coupons', label: 'کدهای تخفیف', keywords: 'کوپن کمپین بازاریابی', icon: <Ticket className="h-4 w-4" /> },
        { id: 'seo-studio', label: 'سئو و متاتگ‌ها', keywords: 'گوگل سرچ کنسول ربات sitemap robots meta ریدایرکت 404 410 کنونیکال', icon: <Globe className="h-4 w-4" /> },
      ],
    },
    {
      key: 'magazine',
      title: 'مجله و مقالات',
      icon: <BookOpen className="h-4 w-4" />,
      items: [
        { id: 'magazine-cms', label: 'مجله و مقالات', keywords: 'وبلاگ نوشته محتوا مقاله سئو', icon: <BookOpen className="h-4 w-4" /> },
      ],
    },
    {
      key: 'appearance',
      title: 'ظاهر و ویترین سایت',
      icon: <Palette className="h-4 w-4" />,
      items: [
        { id: 'home-builder', label: 'صفحه اول سایت', keywords: 'خانه لندینگ سکشن چیدمان رنگ فونت سایز تایمر بنر دسته‌بندی', icon: <Home className="h-4 w-4" /> },
        { id: 'header-settings', label: 'سربرگ و منوها', keywords: 'هدر نوار بالا مگامنو مگا منو', icon: <Menu className="h-4 w-4" /> },
        { id: 'footer-settings', label: 'فوتر و پانوشت', keywords: 'شبکه اجتماعی اینستاگرام اینماد', icon: <PanelBottom className="h-4 w-4" /> },
        { id: 'theme-colors', label: 'رنگ‌بندی و فونت سایت', keywords: 'تم رنگ اصلی primary secondary tailwind پالت فونت سایز تایپوگرافی', icon: <Palette className="h-4 w-4" /> },
        { id: 'page-content', label: 'متن صفحات سایت', keywords: 'درباره ما تماس قوانین', icon: <FileText className="h-4 w-4" /> },
      ],
    },
    {
      key: 'media',
      title: 'رسانه و فایل‌ها',
      icon: <ImageIcon className="h-4 w-4" />,
      items: [
        { id: 'media', label: 'کتابخانه رسانه', keywords: 'عکس تصویر آپلود بهینه‌سازی webp', icon: <ImageIcon className="h-4 w-4" /> },
        { id: 'videos', label: 'ویدیوهای مشتری', keywords: 'تجربه ویدیو', icon: <Video className="h-4 w-4" /> },
      ],
    },
    {
      key: 'integrations',
      title: 'درگاه‌ها و اتصال‌ها',
      icon: <Link2 className="h-4 w-4" />,
      items: [
        { id: 'sepehr-settings', label: 'درگاه‌های پرداخت', keywords: 'پرداخت درگاه سپهر شاپرک کارت به کارت بانک صادرات ترمینال', icon: <Wallet className="h-4 w-4" /> },
        { id: 'sms-settings', label: 'پنل پیامک (OTP)', keywords: 'پیامک sms ippanel فراز ملی‌پیامک کاوه‌نگار الگو هشدار تلگرام بله', icon: <MessageSquare className="h-4 w-4" /> },
        { id: 'parsik-settings', label: 'حسابداری پارسیک', keywords: 'پارسیک حسابداری موجودی قیمت فاکتور api توکن مانیتورینگ خطا ارسال مجدد', icon: <Link2 className="h-4 w-4" /> },
        { id: 'virtual-try-on', label: 'پرو مجازی (AI)', keywords: 'پرو هوش مصنوعی تصویر تست لباس', icon: <Sparkles className="h-4 w-4" /> },
      ],
    },
    {
      key: 'settings',
      title: 'تنظیمات و امنیت',
      icon: <Settings className="h-4 w-4" />,
      items: [
        { id: 'site-settings', label: 'تنظیمات عمومی', keywords: 'تلفن برند لوگو فاوآیکون', icon: <Sliders className="h-4 w-4" /> },
        { id: 'shipping', label: 'تنظیمات ارسال', keywords: 'پست تیپاکس پیک رایگان', icon: <Truck className="h-4 w-4" /> },
        { id: 'ux-settings', label: 'تجربه کاربری (UX)', keywords: 'ux چاپ فرستنده مقایسه چادر جستجو لودینگ', icon: <Sparkles className="h-4 w-4" /> },
        { id: 'auth-settings', label: 'ورود و ثبت‌نام', keywords: 'ورود ثبت نام otp پیامک رمز عبور تایمر خوشامدگویی قوانین auth login', icon: <ShieldCheck className="h-4 w-4" /> },
        ...(user?.role === 'ADMIN'
          ? [{ id: 'security-settings' as AdminTab, label: 'امنیت و رفع قفل', keywords: 'امنیت آی پی قفل ip rate limit بلاک لیست سفید سیاه توکن security', icon: <Lock className="h-4 w-4" /> }]
          : []),
        { id: 'maintenance', label: 'حالت تعمیر و به‌زودی', keywords: 'تعمیر راه اندازی بستن سایت موقت maintenance coming soon', icon: <Construction className="h-4 w-4" /> },
        { id: 'growth-system', label: 'سلامت، بکاپ و لاگ سرور', keywords: 'کش‌بک تولد باشگاه مشتریان لاگ پیامک retry بکاپ دیتابیس sql تلگرام سلامت سرور', icon: <ShieldCheck className="h-4 w-4" /> },
        { id: 'audit-logs', label: 'لاگ عملیات مدیران', keywords: 'audit log تاریخچه رویداد گزارش', icon: <History className="h-4 w-4" /> },
      ],
    },
  ];

  const menuQuery = menuSearch.trim().toLowerCase();
  const visibleNavGroups = navGroups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => {
        if (previewContentOnly && !PREVIEW_CONTENT_TABS.includes(item.id)) return false;
        if (isOperator && !OPERATOR_TABS.includes(item.id)) return false;
        if (!menuQuery) return true;
        return (
          item.label.toLowerCase().includes(menuQuery) ||
          (item.keywords?.toLowerCase().includes(menuQuery) ?? false) ||
          group.title.toLowerCase().includes(menuQuery)
        );
      }),
    }))
    .filter((group) => group.items.length > 0);
  const activeTabMeta = navGroups.flatMap((g) => g.items).find((i) => i.id === activeTab);

  const renderSidebarContent = (collapsed = false) => (
    <div
      className={`relative flex h-full flex-col border-l transition-colors duration-300 ${
        darkMode
          ? 'border-[#1f2937] bg-[#10141D] text-stone-200'
          : 'border-stone-200/90 bg-white text-stone-800'
      }`}
    >
      {/* Full-Width Brand Logo Header */}
      <div
        className={`border-b transition-all duration-300 ${
          darkMode ? 'border-white/10' : 'border-stone-100'
        } ${collapsed ? 'px-2 py-4' : 'px-4 py-5'}`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="w-full overflow-hidden">
            {collapsed ? (
              <Link
                href="/"
                aria-label="صفحه اصلی فروشگاه"
                className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--brand-primary)]/10 p-1.5"
              >
                <img
                  src={SITE_ASSETS.logoUrl}
                  alt="حجاب‌سرای چارقد"
                  className="h-6 w-full object-contain"
                />
              </Link>
            ) : (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.18 }}
                className="flex w-full flex-col items-center gap-2"
              >
                <Link
                  href="/"
                  aria-label="صفحه اصلی فروشگاه"
                  className="flex w-full items-center justify-center py-1"
                >
                  <img
                    src={SITE_ASSETS.logoUrl}
                    alt="حجاب‌سرای چارقد"
                    className={`h-11 w-full object-contain transition ${
                      darkMode ? 'brightness-125 contrast-110' : ''
                    }`}
                  />
                </Link>
                <div
                  className={`flex items-center gap-1.5 text-[10px] font-bold ${
                    darkMode ? 'text-amber-400' : 'text-stone-500'
                  }`}
                >
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
                  پنل مدیریت نسخه حرفه‌ای
                </div>
              </motion.div>
            )}
          </div>
          <button
            type="button"
            onClick={() => setMobileNavOpen(false)}
            aria-label="بستن منوی مدیریت"
            className={`flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl lg:hidden ${
              darkMode ? 'text-stone-400 hover:bg-white/10' : 'text-stone-500 hover:bg-stone-100'
            }`}
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Quick Menu Search */}
      {!collapsed && (
        <div className="px-3 pt-3">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 right-3 h-3.5 w-3.5 -translate-y-1/2 text-stone-400" />
            <input
              type="text"
              value={menuSearch}
              onChange={(e) => setMenuSearch(e.target.value)}
              placeholder="جستجو در منو..."
              className={`w-full rounded-xl border py-2 pr-8 pl-7 text-[11px] font-medium outline-none transition ${
                darkMode
                  ? 'border-white/10 bg-white/5 text-stone-200 placeholder:text-stone-500 focus:border-pink-500/60'
                  : 'border-stone-200 bg-stone-50 text-stone-800 placeholder:text-stone-400 focus:border-[var(--brand-primary)] focus:bg-white'
              }`}
            />
            {menuSearch && (
              <button
                type="button"
                onClick={() => setMenuSearch('')}
                aria-label="پاک کردن جستجو"
                className="absolute top-1/2 left-2 -translate-y-1/2 cursor-pointer text-stone-400 hover:text-stone-700"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Navigation Groups (Hidden native scrollbar for clean look) */}
      <div className="flex-1 space-y-2.5 overflow-y-auto px-3 py-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {visibleNavGroups.map((group) => {
          const isStandalone = group.items.length === 1 && !menuQuery;
          const isGroupOpen = isStandalone || collapsed || Boolean(menuQuery) || Boolean(openNavGroups[group.key]);
          const alertSum = group.items.reduce((sum, item) => sum + (item.isAlert && item.badge ? item.badge : 0), 0);

          return (
          <div key={group.key}>
            {!collapsed && !isStandalone ? (
              <button
                type="button"
                aria-expanded={isGroupOpen}
                onClick={() =>
                  setOpenNavGroups((prev) => ({ ...prev, [group.key]: !prev[group.key] }))
                }
                className={`mb-1 flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2 text-[11px] font-extrabold transition ${
                  darkMode
                    ? 'text-stone-400 hover:bg-white/5 hover:text-stone-200'
                    : 'text-stone-500 hover:bg-stone-100/80 hover:text-stone-800'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <span className={`shrink-0 ${darkMode ? 'text-stone-500' : 'text-stone-400'}`}>
                    {group.icon}
                  </span>
                  <span>{group.title}</span>
                  {!isGroupOpen && alertSum > 0 && (
                    <span className="rounded-full bg-[var(--brand-primary)] px-1.5 py-0.5 text-[9px] font-black text-white">
                      {alertSum.toLocaleString('fa-IR')}
                    </span>
                  )}
                </span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform duration-200 ${
                    isGroupOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>
            ) : collapsed ? (
              <div className={`mx-auto mb-2 h-px w-6 ${darkMode ? 'bg-white/10' : 'bg-stone-200'}`} />
            ) : null}

            <AnimatePresence initial={false}>
              {isGroupOpen && (
                <motion.div
                  initial={collapsed ? false : { height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.18, ease: 'easeInOut' }}
                  className="space-y-1 overflow-hidden"
                >
              {group.items.map((item) => {
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    title={collapsed ? item.label : undefined}
                    aria-label={item.label}
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileNavOpen(false);
                    }}
                    className={`group relative flex w-full cursor-pointer items-center rounded-xl text-xs font-bold transition-all ${
                      collapsed ? 'h-11 justify-center px-0' : 'justify-between px-3 py-2.5'
                    } ${
                      isActive
                        ? 'bg-gradient-to-l from-[var(--brand-primary)] to-[#b80766] text-white shadow-lg shadow-pink-600/20'
                        : darkMode
                          ? 'text-stone-300 hover:bg-white/5 hover:text-white'
                          : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 overflow-hidden">
                      <span
                        className={`shrink-0 ${
                          isActive
                            ? 'text-white'
                            : darkMode
                              ? 'text-stone-500 group-hover:text-pink-400'
                              : 'text-stone-400 group-hover:text-[var(--brand-primary)]'
                        }`}
                      >
                        {item.icon}
                      </span>
                      <AnimatePresence initial={false}>
                        {!collapsed && (
                          <motion.span
                            initial={{ opacity: 0, x: 6 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: 6 }}
                            transition={{ duration: 0.15 }}
                            className="whitespace-nowrap"
                          >
                            {item.label}
                          </motion.span>
                        )}
                      </AnimatePresence>
                    </span>

                    {!collapsed && item.badge ? (
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-black ${
                          isActive
                            ? 'bg-white/20 text-white'
                            : darkMode
                              ? 'bg-white/10 text-pink-300'
                              : 'bg-pink-50 text-[var(--brand-primary)]'
                        }`}
                      >
                        {item.badge}
                      </span>
                    ) : null}

                    {collapsed && item.badge ? (
                      <span
                        className={`absolute top-1.5 left-1.5 h-2 w-2 rounded-full bg-[var(--brand-primary)] ring-2 ${
                          darkMode ? 'ring-[#10141D]' : 'ring-white'
                        }`}
                      />
                    ) : null}
                  </button>
                );
              })}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          );
        })}
      </div>

      {/* Footer Admin Card */}
      <div
        className={`border-t transition-all ${
          darkMode ? 'border-white/10' : 'border-stone-100'
        } ${collapsed ? 'p-3' : 'p-4'}`}
      >
        {collapsed ? (
          <Link
            href="/"
            title="مشاهده فروشگاه زنده"
            aria-label="مشاهده فروشگاه زنده"
            className={`mx-auto flex h-10 w-10 items-center justify-center rounded-xl transition hover:bg-[var(--brand-primary)] hover:text-white ${
              darkMode ? 'bg-white/10 text-stone-200' : 'bg-stone-100 text-stone-700'
            }`}
          >
            <ExternalLink className="h-4 w-4" />
          </Link>
        ) : (
          <div className={`rounded-2xl p-3 ${darkMode ? 'bg-white/5' : 'bg-stone-50 border border-stone-200/70'}`}>
            <div className="flex items-center justify-between text-xs">
              <div className="min-w-0">
                <div className={`truncate font-bold ${darkMode ? 'text-white' : 'text-stone-900'}`}>
                  {[user?.firstName, user?.lastName].filter(Boolean).join(' ') || 'مدیر چارقد'}
                </div>
                <div className="font-mono text-[10px] text-stone-400">{user?.phone}</div>
              </div>
              <span
                className={`rounded-lg px-2 py-0.5 text-[10px] font-black ${
                  darkMode ? 'bg-amber-500/20 text-amber-300' : 'bg-amber-100 text-amber-800'
                }`}
              >
                {previewContentOnly ? 'مدیر محتوا' : isOperator ? 'اپراتور' : user?.role}
              </span>
            </div>
            <Link
              href="/"
              className={`mt-2.5 flex items-center justify-center gap-1.5 rounded-xl py-1.5 text-[11px] font-bold transition ${
                darkMode
                  ? 'bg-white/10 text-stone-200 hover:bg-white/15'
                  : 'bg-white text-stone-700 border border-stone-200 hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)]'
              }`}
            >
              مشاهده فروشگاه زنده
              <ExternalLink className="h-3 w-3" />
            </Link>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className={`min-h-screen [scrollbar-gutter:stable] transition-colors duration-300 ${darkMode ? 'admin-dark' : 'bg-[#F6F5F3]'}`}>
      <div className="flex min-h-screen">
        {/* Desktop Collapsible Animated Dark Sidebar */}
        <motion.aside
          initial={false}
          animate={{ width: sidebarCollapsed ? 80 : 272 }}
          transition={{ type: 'spring', stiffness: 320, damping: 32 }}
          className="sticky top-0 z-40 hidden h-dvh shrink-0 lg:block"
        >
          {renderSidebarContent(sidebarCollapsed)}

          {/* Floating Animated Collapse/Expand Handle */}
          <motion.button
            type="button"
            onClick={toggleSidebar}
            whileHover={{ scale: 1.08 }}
            whileTap={{ scale: 0.92 }}
            aria-label={sidebarCollapsed ? 'باز کردن منوی مدیریت' : 'جمع کردن منوی مدیریت'}
            title={sidebarCollapsed ? 'باز کردن منو' : 'جمع کردن منو'}
            className="absolute top-7 -left-3.5 z-50 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-stone-200 bg-white text-stone-700 shadow-md transition hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)]"
          >
            <motion.span
              animate={{ rotate: sidebarCollapsed ? 180 : 0 }}
              transition={{ type: 'spring', stiffness: 380, damping: 28 }}
              className="flex items-center justify-center"
            >
              <ChevronRight className="h-4 w-4" />
            </motion.span>
          </motion.button>
        </motion.aside>

        {/* Mobile Drawer Sidebar */}
        <AnimatePresence>
          {mobileNavOpen && (
            <div className="fixed inset-0 z-50 flex lg:hidden">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setMobileNavOpen(false)}
                className="fixed inset-0 bg-black/60 backdrop-blur-xs"
              />
              <motion.div
                initial={{ x: '100%' }}
                animate={{ x: 0 }}
                exit={{ x: '100%' }}
                transition={{ type: 'spring', damping: 26, stiffness: 280 }}
                className="relative z-10 h-dvh w-72 max-w-[85vw] shadow-2xl"
              >
                {renderSidebarContent()}
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Main Workspace */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Sticky Top Command Bar */}
          <header className="sticky top-0 z-30 border-b border-stone-200/80 bg-white/85 px-3 py-2.5 backdrop-blur-md sm:px-6 sm:py-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3">
              <div className="flex min-w-0 flex-1 items-center gap-2.5 sm:gap-3">
                <button
                  type="button"
                  onClick={() => setMobileNavOpen(true)}
                  aria-label="باز کردن منوی مدیریت"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-stone-200 text-stone-700 hover:bg-stone-50 lg:hidden"
                >
                  <Menu className="h-5 w-5" />
                </button>
                <div className="min-w-0 flex-1">
                  <h1 className="flex min-w-0 items-center gap-1.5 text-sm font-black text-stone-900 sm:gap-2 sm:text-lg">
                    <span className="shrink-0 text-[var(--brand-primary)]">{activeTabMeta?.icon}</span>
                    <span className="truncate">{activeTabMeta?.label}</span>
                  </h1>
                  <p className="hidden truncate text-[11px] text-stone-500 sm:block">
                    متصل به دیتابیس زنده MySQL • {new Date().toLocaleDateString('fa-IR', { weekday: 'long', day: 'numeric', month: 'long' })}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-1.5 sm:gap-2">
                {previewContentOnly && <PreviewGitHubLink />}
                <Link
                  href="/my-account"
                  aria-label="حساب کاربری"
                  title="حساب کاربری"
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-2.5 text-xs font-bold text-stone-700 hover:border-pink-200 hover:text-pink-700 sm:px-3"
                >
                  <UserRound aria-hidden="true" className="h-4 w-4 shrink-0" />
                  <span className="hidden sm:inline">حساب کاربری</span>
                </Link>
                <button
                  type="button"
                  aria-label="خروج از حساب"
                  title="خروج از حساب"
                  onClick={() => {
                    logout();
                    router.replace('/my-account');
                  }}
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-2.5 text-xs font-bold text-rose-700 hover:bg-rose-50 sm:px-3"
                >
                  <LogOut aria-hidden="true" className="h-4 w-4 shrink-0" />
                  <span className="hidden sm:inline">خروج از حساب</span>
                </button>
                <button
                  type="button"
                  onClick={toggleDarkMode}
                  aria-label={darkMode ? 'تغییر به حالت روز' : 'تغییر به حالت شب'}
                  title={darkMode ? 'حالت روز' : 'حالت شب'}
                  className="flex h-10 cursor-pointer items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-2.5 text-xs font-bold text-stone-700 shadow-2xs transition hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)] sm:px-3"
                >
                  {darkMode ? (
                    <>
                      <Sun className="h-4 w-4 shrink-0 text-amber-400" />
                      <span className="hidden sm:inline">حالت روز</span>
                    </>
                  ) : (
                    <>
                      <Moon className="h-4 w-4 shrink-0 text-indigo-500" />
                      <span className="hidden sm:inline">حالت شب</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={fetchAll}
                  disabled={refreshing}
                  aria-label="بروزرسانی اطلاعات"
                  title="بروزرسانی"
                  className="flex h-10 items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-2.5 text-xs font-bold text-stone-700 shadow-2xs transition hover:border-stone-300 hover:bg-stone-50 sm:px-3.5"
                >
                  <RefreshCw className={`h-3.5 w-3.5 shrink-0 ${refreshing ? 'animate-spin text-[var(--brand-primary)]' : ''}`} />
                  <span className="hidden sm:inline">بروزرسانی</span>
                </button>
                {!isOperator && (
                  <button
                    type="button"
                    onClick={() => setShowAddProduct(true)}
                    aria-label="افزودن محصول جدید"
                    className="flex h-10 items-center gap-1.5 rounded-xl bg-gradient-to-l from-[var(--brand-primary)] to-[var(--brand-primary-hover)] px-3 text-xs font-bold text-white shadow-md shadow-pink-500/20 transition hover:brightness-110 sm:px-4"
                  >
                    <Plus className="h-4 w-4 shrink-0" />
                    <span className="hidden sm:inline">محصول جدید</span>
                  </button>
                )}
              </div>
            </div>
          </header>

          {/* Animated Tab Content */}
          <div className="mx-auto w-full max-w-6xl flex-1 p-3.5 sm:p-6">
            {((siteSettings?.storefrontUx as { maintenance?: { enabled?: boolean } } | undefined)?.maintenance?.enabled === true) &&
              activeTab !== 'maintenance' && (
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-300/80 bg-rose-50 px-4 py-3 text-xs text-rose-900 shadow-2xs">
                  <div className="flex items-center gap-2 font-bold">
                    <Construction className="h-4 w-4 shrink-0 text-rose-600" />
                    <span>
                      <strong>حالت تعمیر/راه‌اندازی فعال است:</strong> کاربران عادی فعلاً به صفحات فروشگاه دسترسی ندارند.
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('maintenance')}
                    className="cursor-pointer rounded-xl bg-white px-3 py-1.5 font-bold text-rose-900 ring-1 ring-rose-300 transition hover:bg-rose-100"
                  >
                    مدیریت حالت تعمیر
                  </button>
                </div>
              )}
            {siteSettings?.seo &&
              typeof siteSettings.seo === 'object' &&
              (siteSettings.seo as { siteWideNoIndex?: boolean }).siteWideNoIndex === true &&
              activeTab !== 'seo-studio' && (
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300/80 bg-amber-50 px-4 py-3 text-xs text-amber-900 shadow-2xs">
                  <div className="flex items-center gap-2 font-bold">
                    <ShieldAlert className="h-4 w-4 shrink-0 text-amber-600" />
                    <span>
                      وضعیت ایندکس کل سایت روی <strong>Noindex</strong> است (گوگل فعلاً صفحات را ایندکس نمی‌کند).
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('seo-studio')}
                    className="cursor-pointer rounded-xl bg-white px-3 py-1.5 font-bold text-amber-900 ring-1 ring-amber-300 transition hover:bg-amber-100"
                  >
                    مدیریت سئوی سایت
                  </button>
                </div>
              )}
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18 }}
              >
                {/* 1. OVERVIEW & ANALYTICS */}
                {activeTab === 'overview' && (
                  <div className="space-y-6">
                    {token && !previewContentOnly && (
                      <Finance
                        orders={orders}
                        customers={customers}
                        token={token}
                        admin={user?.role === 'ADMIN'}
                        onRefresh={() => void fetchAll()}
                      />
                    )}
                    {/* Luxury KPI Cards */}
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                      <div className="group relative overflow-hidden rounded-2xl border border-stone-200/80 bg-white p-5 shadow-2xs transition hover:-translate-y-0.5 hover:shadow-md">
                        <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-l from-[var(--brand-primary)] to-pink-400" />
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-stone-500">فروش کل فروشگاه</div>
                            <div className="mt-2 text-xl font-black text-stone-900 tabular-nums sm:text-2xl">
                              {formatPrice(stats?.totalRevenue ?? 0)}
                              <span className="mr-1 text-xs font-medium text-stone-400">تومان</span>
                            </div>
                          </div>
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-pink-50 text-[var(--brand-primary)]">
                            <TrendingUp className="h-5 w-5" />
                          </div>
                        </div>
                        <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[11px] font-bold text-emerald-600">
                          <span className="rounded-md bg-emerald-50 px-1.5 py-0.5">AOV</span>
                          میانگین هر سفارش: {formatPrice(stats?.avgOrderValue ?? 0)} تومان
                        </div>
                      </div>

                      <div className="group relative overflow-hidden rounded-2xl border border-stone-200/80 bg-white p-5 shadow-2xs transition hover:-translate-y-0.5 hover:shadow-md">
                        <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-l from-indigo-500 to-violet-400" />
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-stone-500">سفارش‌های جاری</div>
                            <div className="mt-2 text-xl font-black text-stone-900 tabular-nums sm:text-2xl">
                              {stats?.pendingOrders ?? 0}
                              <span className="mr-1 text-xs font-medium text-stone-400">از {stats?.totalOrders ?? 0} سفارش</span>
                            </div>
                          </div>
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
                            <ShoppingBag className="h-5 w-5" />
                          </div>
                        </div>
                        <div className="mt-3 flex flex-wrap items-center gap-3 text-[11px] font-semibold text-stone-500">
                          <span>{stats?.openReturns ?? 0} مرجوعی باز</span>
                          <span>•</span>
                          <span>{stats?.openTickets ?? 0} تیکت باز</span>
                        </div>
                      </div>

                      <div className="group relative overflow-hidden rounded-2xl border border-stone-200/80 bg-white p-5 shadow-2xs transition hover:-translate-y-0.5 hover:shadow-md">
                        <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-l from-amber-500 to-yellow-400" />
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-stone-500">کاتالوگ فعال</div>
                            <div className="mt-2 text-xl font-black text-stone-900 tabular-nums sm:text-2xl">
                              {stats?.totalProducts ?? 0}
                              <span className="mr-1 text-xs font-medium text-stone-400">محصول</span>
                            </div>
                          </div>
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
                            <Package className="h-5 w-5" />
                          </div>
                        </div>
                        <div className="mt-3 text-[11px] font-bold text-amber-700">
                          {stats?.lowStockProducts ?? 0} محصول در آستانه اتمام موجودی
                        </div>
                      </div>

                      <div className="group relative overflow-hidden rounded-2xl border border-stone-200/80 bg-white p-5 shadow-2xs transition hover:-translate-y-0.5 hover:shadow-md">
                        <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-l from-emerald-500 to-teal-400" />
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-stone-500">مشتریان ثبت‌نام‌شده</div>
                            <div className="mt-2 text-xl font-black text-stone-900 tabular-nums sm:text-2xl">
                              {stats?.totalCustomers ?? 0}
                              <span className="mr-1 text-xs font-medium text-stone-400">عضو</span>
                            </div>
                          </div>
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
                            <Users className="h-5 w-5" />
                          </div>
                        </div>
                        <div className="mt-3 text-[11px] font-bold text-stone-500">
                          {stats?.pendingReviews ?? 0} دیدگاه در انتظار تایید
                        </div>
                      </div>
                    </div>

                    {/* Chart + Right Insights */}
                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                      <div className="rounded-3xl border border-stone-200/80 bg-white p-4 shadow-2xs sm:p-6 lg:col-span-2">
                        <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <h2 className="flex items-center gap-2 text-sm font-black text-stone-900">
                              <BarChart3 className="h-4 w-4 text-[var(--brand-primary)]" />
                              روند فروش ۷ روز اخیر
                            </h2>
                            <p className="mt-0.5 text-[11px] text-stone-400">مقایسه درآمد روزانه و تعداد سفارش‌ها</p>
                          </div>
                          <span className="shrink-0 rounded-full bg-stone-100 px-3 py-1 text-[11px] font-bold text-stone-600">
                            واحد: تومان
                          </span>
                        </div>
                        <div className="overflow-x-auto pb-1">
                        <div className="relative flex h-56 min-w-[420px] items-end gap-2 border-b border-stone-100 pb-2 pt-8 sm:min-w-0 sm:gap-3">
                          {(analytics?.dailySales || []).length === 0 ? (
                            <div className="flex h-full w-full items-center justify-center rounded-2xl border border-dashed border-stone-200 bg-stone-50/70 px-4 text-center text-xs font-semibold text-stone-400">
                              داده‌ی فروش ۷ روز اخیر پس از آپدیت بکند و ثبت سفارش نمایش داده می‌شود.
                            </div>
                          ) : (
                            (analytics?.dailySales || []).map((d, idx) => {
                              const pct = Math.max(10, Math.round((d.revenue / maxDailyRev) * 100));
                              return (
                                <div key={idx} className="group relative flex flex-1 flex-col items-center gap-2">
                                  <div className="pointer-events-none absolute -top-8 z-10 whitespace-nowrap rounded-lg bg-[#1C1917] px-2.5 py-1 text-[10px] font-bold text-white opacity-0 shadow-md transition group-hover:opacity-100">
                                    {formatPrice(d.revenue)} تومان ({d.orders} سفارش)
                                  </div>
                                  <div className="flex h-44 w-full items-end justify-center rounded-2xl bg-stone-50 p-1.5">
                                    <motion.div
                                      initial={{ height: 0 }}
                                      animate={{ height: `${pct}%` }}
                                      transition={{ duration: 0.45, delay: idx * 0.05 }}
                                      className="w-full rounded-xl bg-gradient-to-t from-[var(--brand-primary)] via-pink-500 to-rose-400 shadow-sm group-hover:brightness-110"
                                    />
                                  </div>
                                  <span className="whitespace-nowrap text-[11px] font-bold text-stone-600">{d.date}</span>
                                </div>
                              );
                            })
                          )}
                        </div>
                        </div>
                      </div>

                      <div className="space-y-4">
                        <div className="rounded-3xl border border-stone-200/80 bg-white p-5 shadow-2xs">
                          <h3 className="mb-3 flex items-center gap-2 text-sm font-black text-stone-900">
                            <Sparkles className="h-4 w-4 text-amber-500" />
                            پرفروش‌ترین قد و سایزها
                          </h3>
                          {analytics?.topSizes?.length ? (
                            <div className="space-y-2.5">
                              {analytics.topSizes.map((s) => (
                                <div key={s.label} className="flex items-center justify-between rounded-xl bg-stone-50 px-3 py-2 text-xs">
                                  <span className="font-bold text-stone-700">{s.label}</span>
                                  <span className="rounded-lg bg-pink-100 px-2.5 py-0.5 font-black text-[var(--brand-primary)]">
                                    {s.count} عدد
                                  </span>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <p className="rounded-xl bg-stone-50 p-4 text-center text-xs text-stone-400">
                              پس از ثبت سفارش‌ها، آمار سایزهای محبوب نمایش داده می‌شود.
                            </p>
                          )}
                        </div>

                        <div className="rounded-3xl border border-amber-200/80 bg-gradient-to-br from-amber-50 to-orange-50/40 p-5">
                          <div className="mb-3 flex items-center justify-between">
                            <h3 className="flex items-center gap-1.5 text-sm font-black text-amber-950">
                              <AlertTriangle className="h-4 w-4 text-amber-600" />
                              هشدار اتمام موجودی
                            </h3>
                            <button
                              type="button"
                              onClick={() => setActiveTab('bulk-stock')}
                              className="text-[11px] font-bold text-[var(--brand-primary)] hover:underline"
                            >
                              شارژ سریع
                            </button>
                          </div>
                          <div className="max-h-56 space-y-2 overflow-y-auto pl-1 [scrollbar-width:thin]">
                            {(analytics?.lowStockVariants || []).length === 0 ? (
                              <p className="rounded-xl bg-white/70 px-3 py-4 text-center text-xs text-stone-500">
                                همه تنوع‌های فعال موجودی کافی دارند.
                              </p>
                            ) : (
                              (analytics?.lowStockVariants || []).slice(0, 12).map((v) => {
                                const pTitle = v.productTitle || v.product?.title || 'محصول نامشخص';
                                const pId = v.productId || v.product?.id || '';
                                const pSlug = v.productSlug || v.product?.slug || '';
                                const vLabel = v.variantLabel || v.label || 'تنوع';
                                const isOut = (v.stock ?? 0) <= 0;
                                return (
                                  <button
                                    key={v.id}
                                    type="button"
                                    onClick={() => {
                                      const target = products.find(
                                        (p) => (pId && p.id === pId) || (pSlug && p.slug === pSlug),
                                      );
                                      if (target) {
                                        setEditingProd(target);
                                        return;
                                      }
                                      setActiveTab('products');
                                      const q = pId || pSlug;
                                      if (q && typeof window !== 'undefined') {
                                        window.location.assign(`/admin?tab=products&editProduct=${encodeURIComponent(q)}`);
                                      }
                                    }}
                                    className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl bg-white/95 px-3 py-2 text-right text-xs shadow-2xs ring-1 ring-amber-100 transition hover:bg-white hover:ring-[var(--brand-primary)]/40"
                                  >
                                    <div className="min-w-0">
                                      <div className="truncate font-bold text-stone-900">{pTitle}</div>
                                      <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[10px] text-stone-500">
                                        <span className="truncate">{vLabel}</span>
                                        {v.sku && (
                                          <span dir="ltr" className="rounded bg-stone-100 px-1.5 py-0.5 font-mono text-[9px] font-bold text-stone-600">
                                            {v.sku}
                                          </span>
                                        )}
                                      </div>
                                    </div>
                                    <span
                                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-black tabular-nums ${
                                        isOut
                                          ? 'bg-rose-100 text-rose-700'
                                          : 'bg-amber-100 text-amber-800'
                                      }`}
                                    >
                                      {isOut
                                        ? 'ناموجود'
                                        : `${Number(v.stock).toLocaleString('fa-IR')} عدد`}
                                    </span>
                                  </button>
                                );
                              })
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* 2. PRODUCTS & SEO */}
                {activeTab === 'products' && (
                  <div className="space-y-4">
                    <div className="flex flex-col gap-2.5 rounded-2xl border border-stone-200/80 bg-white p-3 shadow-2xs lg:flex-row lg:items-center lg:justify-between">
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                        <div className="relative w-full sm:w-64 xl:w-72">
                          <Search className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-stone-400" />
                          <input
                            type="text"
                            value={productSearch}
                            onChange={(e) => {
                              setProductSearch(e.target.value);
                              setProductPage(1);
                            }}
                            placeholder="جستجو بر اساس عنوان یا نامک..."
                            className="h-10 w-full rounded-xl border border-stone-200 bg-stone-50/80 pr-9 pl-9 text-base text-stone-800 outline-none transition placeholder:text-stone-400 focus:border-[var(--brand-primary)] focus:bg-white focus:ring-2 focus:ring-[var(--brand-primary)]/10 sm:h-9 sm:text-xs"
                          />
                          {productSearch && (
                            <button
                              type="button"
                              onClick={() => {
                                setProductSearch('');
                                setProductPage(1);
                              }}
                              aria-label="پاک کردن جستجو"
                              className="absolute left-1 top-1/2 flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-stone-400 transition hover:bg-stone-200/70 hover:text-stone-700"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>

                        <div className="flex h-auto max-w-full min-w-0 items-center gap-0.5 overflow-x-auto overflow-y-hidden rounded-xl border border-stone-200/90 bg-stone-50 p-1 text-[11px] font-bold [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:h-9 sm:shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setProductQuickFilter('all');
                              setProductPage(1);
                            }}
                            className={`min-h-8 shrink-0 cursor-pointer whitespace-nowrap rounded-lg px-2.5 py-1 transition sm:h-full sm:min-h-0 sm:py-0 ${
                              productQuickFilter === 'all' ? 'bg-white text-stone-900 shadow-2xs' : 'text-stone-500 hover:text-stone-800'
                            }`}
                          >
                            همه ({products.length.toLocaleString('fa-IR')})
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setProductQuickFilter('published');
                              setProductPage(1);
                            }}
                            className={`min-h-8 shrink-0 cursor-pointer whitespace-nowrap rounded-lg px-2.5 py-1 transition sm:h-full sm:min-h-0 sm:py-0 ${
                              productQuickFilter === 'published' ? 'bg-emerald-600 text-white shadow-2xs' : 'text-emerald-700 hover:bg-emerald-50'
                            }`}
                          >
                            منتشرشده ({publishedCount.toLocaleString('fa-IR')})
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setProductQuickFilter('draft');
                              setProductPage(1);
                            }}
                            className={`min-h-8 shrink-0 cursor-pointer whitespace-nowrap rounded-lg px-2.5 py-1 transition sm:h-full sm:min-h-0 sm:py-0 ${
                              productQuickFilter === 'draft' ? 'bg-amber-500 text-white shadow-2xs' : 'text-amber-700 hover:bg-amber-50'
                            }`}
                          >
                            پیش‌نویس ({draftCount.toLocaleString('fa-IR')})
                          </button>
                          {archivedCount > 0 && (
                            <button
                              type="button"
                              onClick={() => {
                                setProductQuickFilter('archived');
                                setProductPage(1);
                              }}
                              className={`min-h-8 shrink-0 cursor-pointer whitespace-nowrap rounded-lg px-2.5 py-1 transition sm:h-full sm:min-h-0 sm:py-0 ${
                                productQuickFilter === 'archived' ? 'bg-stone-700 text-white shadow-2xs' : 'text-stone-600 hover:bg-stone-200/70'
                              }`}
                            >
                              بایگانی ({archivedCount.toLocaleString('fa-IR')})
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setProductQuickFilter('zero-price');
                              setProductPage(1);
                            }}
                            className={`min-h-8 shrink-0 cursor-pointer whitespace-nowrap rounded-lg px-2.5 py-1 transition sm:h-full sm:min-h-0 sm:py-0 ${
                              productQuickFilter === 'zero-price' ? 'bg-rose-600 text-white shadow-2xs' : 'text-rose-600 hover:bg-rose-50'
                            }`}
                          >
                            قیمت صفر ({zeroPriceCount.toLocaleString('fa-IR')})
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setProductQuickFilter('out-of-stock');
                              setProductPage(1);
                            }}
                            className={`min-h-8 shrink-0 cursor-pointer whitespace-nowrap rounded-lg px-2.5 py-1 transition sm:h-full sm:min-h-0 sm:py-0 ${
                              productQuickFilter === 'out-of-stock' ? 'bg-orange-600 text-white shadow-2xs' : 'text-orange-700 hover:bg-orange-50'
                            }`}
                          >
                            ناموجود ({outOfStockCount.toLocaleString('fa-IR')})
                          </button>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 lg:justify-end">
                        <span className="inline-flex h-9 items-center rounded-xl bg-stone-50 px-3 text-[11px] font-bold text-stone-500">
                          {filteredProducts.length === 0
                            ? '۰ محصول'
                            : `نمایش ${(productStartIdx + 1).toLocaleString('fa-IR')} تا ${Math.min(
                                productStartIdx + paginatedProducts.length,
                                filteredProducts.length,
                              ).toLocaleString('fa-IR')} از ${filteredProducts.length.toLocaleString('fa-IR')}`}
                        </span>
                        <label
                          className={`inline-flex h-9 items-center gap-1.5 rounded-xl border border-stone-200 bg-stone-50/80 px-3 text-xs font-bold text-stone-700 transition hover:bg-stone-100 ${
                            filteredProducts.length === 0 ? 'pointer-events-none opacity-45' : 'cursor-pointer'
                          }`}
                        >
                          <input
                            type="checkbox"
                            disabled={filteredProducts.length === 0}
                            checked={filteredProducts.length > 0 && filteredProducts.every((p) => selectedProductIds.includes(p.id))}
                            onChange={(e) =>
                              setSelectedProductIds(e.target.checked ? filteredProducts.map((p) => p.id) : [])
                            }
                            className="h-3.5 w-3.5 accent-[var(--brand-primary)]"
                          />
                          <span>انتخاب همه{selectedProductIds.length > 0 ? ` (${selectedProductIds.length.toLocaleString('fa-IR')})` : ''}</span>
                        </label>
                        {selectedProductIds.length > 0 && (
                          <button
                            type="button"
                            onClick={handleBulkDeleteProducts}
                            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl bg-rose-600 px-3 text-xs font-bold text-white shadow-sm transition hover:bg-rose-700"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>حذف گروهی ({selectedProductIds.length.toLocaleString('fa-IR')})</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Pretty Mobile Product Cards (<md) */}
                    <div className="space-y-3 md:hidden">
                      {filteredProducts.length === 0 ? (
                        <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-10 text-center text-xs font-bold text-stone-400">
                          محصولی با این فیلتر یافت نشد.
                        </div>
                      ) : (
                        paginatedProducts.map((p) => {
                          const activeVars = (p.variants || []).filter((v) => v.isActive !== false);
                          const minVarPrice =
                            activeVars
                              .map((v) => Number(v.price || 0))
                              .filter((val) => val > 0)
                              .sort((a, b) => a - b)[0] || 0;
                          const effectivePrice = p.basePrice > 0 ? p.basePrice : minVarPrice;
                          const effectiveStock =
                            activeVars.length > 0 && p.totalStock === 0
                              ? activeVars.reduce((sum, v) => sum + Number(v.stock || 0), 0)
                              : p.totalStock;
                          const isSelected = selectedProductIds.includes(p.id);
                          return (
                            <article
                              key={p.id}
                              className={`overflow-hidden rounded-2xl border bg-white p-3.5 shadow-2xs transition ${
                                isSelected ? 'border-[var(--brand-primary)] ring-2 ring-pink-100' : 'border-stone-200/80'
                              }`}
                            >
                              <div className="flex items-start gap-3">
                                <div className="relative shrink-0">
                                  <img
                                    src={p.images?.[0]?.url || '/images/products/laya-2.webp'}
                                    alt={p.title}
                                    className="h-24 w-[70px] rounded-xl border border-stone-100 object-cover shadow-2xs"
                                  />
                                  <label className="absolute -top-1.5 -right-1.5 flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-stone-200 bg-white shadow-sm">
                                    <input
                                      type="checkbox"
                                      aria-label={`انتخاب ${p.title}`}
                                      checked={isSelected}
                                      onChange={(e) =>
                                        setSelectedProductIds((prev) =>
                                          e.target.checked ? [...prev, p.id] : prev.filter((id) => id !== p.id),
                                        )
                                      }
                                      className="h-4 w-4 cursor-pointer accent-[var(--brand-primary)]"
                                    />
                                  </label>
                                </div>

                                <div className="min-w-0 flex-1">
                                  <div className="flex items-start justify-between gap-2">
                                    <h3 className="line-clamp-2 text-[13px] font-extrabold leading-5 text-stone-900">
                                      {p.title}
                                    </h3>
                                  </div>
                                  <div
                                    dir="ltr"
                                    className="mt-0.5 truncate text-right font-mono text-[10px] text-stone-400"
                                  >
                                    /{p.slug}
                                  </div>

                                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                                    <span
                                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                        p.status === 'PUBLISHED'
                                          ? 'bg-emerald-50 text-emerald-700'
                                          : p.status === 'DRAFT'
                                            ? 'bg-amber-50 text-amber-700'
                                            : 'bg-stone-100 text-stone-500'
                                      }`}
                                    >
                                      {p.status === 'PUBLISHED' ? 'منتشرشده' : p.status === 'DRAFT' ? 'پیش‌نویس' : 'بایگانی'}
                                    </span>
                                    <span
                                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold tabular-nums ${
                                        effectiveStock <= 3
                                          ? 'bg-rose-50 text-rose-700'
                                          : 'bg-emerald-50 text-emerald-700'
                                      }`}
                                    >
                                      <span
                                        className={`h-1.5 w-1.5 rounded-full ${
                                          effectiveStock <= 3 ? 'bg-rose-500' : 'bg-emerald-500'
                                        }`}
                                      />
                                      {effectiveStock.toLocaleString('fa-IR')} عدد
                                    </span>
                                    <span
                                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                        p.seoTitle ? 'bg-emerald-50 text-emerald-700' : 'bg-stone-100 text-stone-500'
                                      }`}
                                    >
                                      {p.seoTitle ? 'سئو ✓' : 'سئو پیش‌فرض'}
                                    </span>
                                    {p.isFeatured && (
                                      <span className="rounded-full bg-pink-50 px-2 py-0.5 text-[10px] font-bold text-[var(--brand-primary)]">
                                        منتخب
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>

                              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-stone-50 px-3 py-2">
                                <span className="text-[11px] font-bold text-stone-500">قیمت فروش</span>
                                <div className="text-left">
                                  {effectivePrice <= 0 ? (
                                    <span className="inline-flex rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-bold text-rose-700 ring-1 ring-rose-200/70">
                                      قیمت صفر
                                    </span>
                                  ) : (
                                    <div className="text-sm font-black text-stone-900 tabular-nums">
                                      {formatPrice(effectivePrice)}{' '}
                                      <span className="text-[10px] font-normal text-stone-400">تومان</span>
                                    </div>
                                  )}
                                  {p.compareAtPrice && p.compareAtPrice > effectivePrice && (
                                    <div className="text-[10px] font-semibold text-rose-500 tabular-nums">
                                      قبل: <del>{formatPrice(p.compareAtPrice)}</del>
                                      {p.discountPercent ? ` · ${p.discountPercent.toLocaleString('fa-IR')}٪` : ''}
                                    </div>
                                  )}
                                </div>
                              </div>

                              <div className="mt-2.5 grid grid-cols-4 gap-1.5">
                                <button
                                  type="button"
                                  disabled={syncingParsikId === p.id}
                                  onClick={() => void handleSyncSingleProductParsik(p.id, p.title)}
                                  className="inline-flex h-10 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl border border-emerald-200 bg-emerald-50 text-[10px] font-bold text-emerald-700 transition hover:bg-emerald-600 hover:text-white disabled:opacity-60"
                                >
                                  <RefreshCw className={`h-3.5 w-3.5 ${syncingParsikId === p.id ? 'animate-spin' : ''}`} />
                                  <span>پارسیک</span>
                                </button>
                                <a
                                  href={`/product/${p.slug}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex h-10 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl border border-stone-200 bg-white text-[10px] font-bold text-stone-600 transition hover:border-sky-300 hover:bg-sky-50 hover:text-sky-700"
                                >
                                  <ExternalLink className="h-3.5 w-3.5" />
                                  <span>مشاهده</span>
                                </a>
                                <button
                                  type="button"
                                  onClick={() => setEditingProd(p)}
                                  className="inline-flex h-10 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl border border-pink-200 bg-pink-50/70 text-[10px] font-bold text-[var(--brand-primary)] transition hover:bg-[var(--brand-primary)] hover:text-white"
                                >
                                  <Edit3 className="h-3.5 w-3.5" />
                                  <span>ویرایش</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void handleDeleteProduct(p.id, p.title)}
                                  className="inline-flex h-10 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl border border-rose-200 bg-rose-50 text-[10px] font-bold text-rose-600 transition hover:bg-rose-600 hover:text-white"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                  <span>حذف</span>
                                </button>
                              </div>
                            </article>
                          );
                        })
                      )}
                    </div>

                    {/* Desktop Products Table (md+) */}
                    <div className="hidden overflow-visible rounded-3xl border border-stone-200/80 bg-white shadow-2xs md:block">
                      <div className="overflow-x-auto lg:overflow-x-visible">
                        <table className="w-full min-w-[760px] text-right text-xs lg:min-w-0">
                          <thead className="border-b border-stone-100 bg-stone-50/80 text-stone-500">
                            <tr>
                              <th className="w-9 px-3 py-3">
                                <input
                                  type="checkbox"
                                  aria-label="انتخاب همه محصولات"
                                  disabled={filteredProducts.length === 0}
                                  checked={filteredProducts.length > 0 && filteredProducts.every((p) => selectedProductIds.includes(p.id))}
                                  onChange={(e) =>
                                    setSelectedProductIds(e.target.checked ? filteredProducts.map((p) => p.id) : [])
                                  }
                                  className="h-3.5 w-3.5 cursor-pointer accent-[var(--brand-primary)]"
                                />
                              </th>
                              <th className="px-3 py-3">محصول</th>
                              <th className="whitespace-nowrap px-2.5 py-3">قیمت پایه</th>
                              <th className="whitespace-nowrap px-2.5 py-3">موجودی</th>
                              <th className="whitespace-nowrap px-2.5 py-3">انتشار</th>
                              <th className="whitespace-nowrap px-2.5 py-3">وضعیت سئو</th>
                              <th className="whitespace-nowrap px-3 py-3 text-left">عملیات</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-stone-100">
                            {paginatedProducts.map((p) => (
                              <tr key={p.id} className="transition hover:bg-pink-50/25">
                                <td className="px-3 py-2.5">
                                  <input
                                    type="checkbox"
                                    aria-label={`انتخاب ${p.title}`}
                                    checked={selectedProductIds.includes(p.id)}
                                    onChange={(e) =>
                                      setSelectedProductIds((prev) =>
                                        e.target.checked ? [...prev, p.id] : prev.filter((id) => id !== p.id),
                                      )
                                    }
                                    className="h-3.5 w-3.5 cursor-pointer accent-[var(--brand-primary)]"
                                  />
                                </td>
                                <td className="min-w-[200px] max-w-[260px] px-3 py-2.5">
                                  <div className="flex min-w-0 items-center gap-2.5">
                                    <img
                                      src={p.images?.[0]?.url || '/images/products/laya-2.webp'}
                                      alt={p.title}
                                      className="h-12 w-9 shrink-0 rounded-lg border border-stone-100 object-cover shadow-2xs"
                                    />
                                    <div className="min-w-0">
                                      <div className="truncate font-extrabold text-stone-900" title={p.title}>{p.title}</div>
                                      <div className="mt-0.5 truncate font-mono text-[10px] text-stone-400" title={`/${p.slug}`}>/{p.slug}</div>
                                    </div>
                                  </div>
                                </td>
                                {(() => {
                                  const activeVars = (p.variants || []).filter((v) => v.isActive !== false);
                                  const minVarPrice = activeVars
                                    .map((v) => Number(v.price || 0))
                                    .filter((val) => val > 0)
                                    .sort((a, b) => a - b)[0] || 0;
                                  const effectivePrice = p.basePrice > 0 ? p.basePrice : minVarPrice;
                                  const effectiveStock =
                                    activeVars.length > 0 && p.totalStock === 0
                                      ? activeVars.reduce((sum, v) => sum + Number(v.stock || 0), 0)
                                      : p.totalStock;
                                  return (
                                    <>
                                      <td className="whitespace-nowrap px-2.5 py-2.5 font-black text-stone-900">
                                        {effectivePrice <= 0 ? (
                                          <span className="inline-flex rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-bold text-rose-700 ring-1 ring-rose-200/70">
                                            قیمت صفر
                                          </span>
                                        ) : (
                                          <>
                                            {formatPrice(effectivePrice)} <span className="font-normal text-stone-400">تومان</span>
                                          </>
                                        )}
                                        {p.compareAtPrice && p.compareAtPrice > effectivePrice && (
                                          <div className="mt-0.5 text-[10px] font-normal text-rose-500">
                                            قبل: <del>{formatPrice(p.compareAtPrice)}</del>
                                            {p.discountPercent ? ` · ${p.discountPercent.toLocaleString('fa-IR')}٪` : ''}
                                          </div>
                                        )}
                                      </td>
                                      <td className="whitespace-nowrap px-2.5 py-2.5">
                                        <span
                                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                                            effectiveStock <= 3 ? 'bg-rose-50 text-rose-700' : 'bg-emerald-50 text-emerald-700'
                                          }`}
                                        >
                                          <span className={`h-1.5 w-1.5 rounded-full ${effectiveStock <= 3 ? 'bg-rose-500' : 'bg-emerald-500'}`} />
                                          {effectiveStock} عدد
                                        </span>
                                      </td>
                                    </>
                                  );
                                })()}
                                <td className="whitespace-nowrap px-2.5 py-2.5">
                                  <span className={`rounded-lg px-2 py-0.5 text-[11px] font-bold ${
                                    p.status === 'PUBLISHED'
                                      ? 'bg-emerald-50 text-emerald-700'
                                      : p.status === 'DRAFT'
                                        ? 'bg-amber-50 text-amber-700'
                                        : 'bg-stone-100 text-stone-500'
                                  }`}>
                                    {p.status === 'PUBLISHED' ? 'منتشرشده' : p.status === 'DRAFT' ? 'پیش‌نویس' : 'بایگانی'}
                                  </span>
                                  {p.isFeatured && <div className="mt-0.5 text-[10px] font-bold text-[var(--brand-primary)]">محصول منتخب</div>}
                                </td>
                                <td className="whitespace-nowrap px-2.5 py-2.5">
                                  <span className={`rounded-lg px-2 py-0.5 text-[11px] font-bold ${p.seoTitle ? 'bg-emerald-50 text-emerald-700' : 'bg-stone-100 text-stone-500'}`}>
                                    {p.seoTitle ? 'بهینه ✓' : 'پیش‌فرض'}
                                  </span>
                                </td>
                                <td className="whitespace-nowrap px-3 py-2.5 text-left">
                                  <div className="inline-flex items-center gap-1.5">
                                    <div className="group/tip relative">
                                      <button
                                        type="button"
                                        disabled={syncingParsikId === p.id}
                                        onClick={() => void handleSyncSingleProductParsik(p.id, p.title)}
                                        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-700 transition hover:bg-emerald-600 hover:text-white disabled:opacity-60"
                                        aria-label={`به‌روزرسانی ${p.title} از پارسیک`}
                                      >
                                        <RefreshCw className={`h-3.5 w-3.5 ${syncingParsikId === p.id ? 'animate-spin' : ''}`} />
                                      </button>
                                      <span className="pointer-events-none absolute -top-9 left-1/2 z-30 -translate-x-1/2 translate-y-1 whitespace-nowrap rounded-lg bg-stone-900 px-2.5 py-1 text-[10px] font-bold text-white opacity-0 shadow-lg transition-all duration-100 group-hover/tip:translate-y-0 group-hover/tip:opacity-100">
                                        سینک با پارسیک
                                        <span className="absolute -bottom-1 left-1/2 h-2 w-2 -translate-x-1/2 rotate-45 bg-stone-900" />
                                      </span>
                                    </div>
                                    <div className="group/tip relative">
                                      <a
                                        href={`/product/${p.slug}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className={`inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border transition ${
                                          p.status === 'PUBLISHED'
                                            ? 'border-stone-200 bg-white text-stone-600 hover:border-sky-300 hover:bg-sky-50 hover:text-sky-700'
                                            : 'border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-600 hover:text-white'
                                        }`}
                                        aria-label={
                                          p.status === 'PUBLISHED'
                                            ? `مشاهده ${p.title}`
                                            : `پیش‌نمایش ${p.title}`
                                        }
                                      >
                                        <ExternalLink className="h-3.5 w-3.5" />
                                      </a>
                                      <span className="pointer-events-none absolute -top-9 left-1/2 z-30 -translate-x-1/2 translate-y-1 whitespace-nowrap rounded-lg bg-stone-900 px-2.5 py-1 text-[10px] font-bold text-white opacity-0 shadow-lg transition-all duration-100 group-hover/tip:translate-y-0 group-hover/tip:opacity-100">
                                        {p.status === 'PUBLISHED'
                                          ? 'مشاهده در سایت'
                                          : p.status === 'DRAFT'
                                            ? 'پیش‌نمایش پیش‌نویس'
                                            : 'پیش‌نمایش بایگانی'}
                                        <span className="absolute -bottom-1 left-1/2 h-2 w-2 -translate-x-1/2 rotate-45 bg-stone-900" />
                                      </span>
                                    </div>
                                    <div className="group/tip relative">
                                      <button
                                        type="button"
                                        onClick={() => setEditingProd(p)}
                                        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-stone-200 bg-white text-stone-600 transition hover:border-[var(--brand-primary)] hover:bg-pink-50 hover:text-[var(--brand-primary)]"
                                        aria-label={`ویرایش ${p.title}`}
                                      >
                                        <Edit3 className="h-3.5 w-3.5" />
                                      </button>
                                      <span className="pointer-events-none absolute -top-9 left-1/2 z-30 -translate-x-1/2 translate-y-1 whitespace-nowrap rounded-lg bg-stone-900 px-2.5 py-1 text-[10px] font-bold text-white opacity-0 shadow-lg transition-all duration-100 group-hover/tip:translate-y-0 group-hover/tip:opacity-100">
                                        ویرایش محصول
                                        <span className="absolute -bottom-1 left-1/2 h-2 w-2 -translate-x-1/2 rotate-45 bg-stone-900" />
                                      </span>
                                    </div>
                                    <div className="group/tip relative">
                                      <button
                                        type="button"
                                        onClick={() => void handleDeleteProduct(p.id, p.title)}
                                        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-rose-200 bg-rose-50 text-rose-600 transition hover:bg-rose-600 hover:text-white"
                                        aria-label={`حذف ${p.title}`}
                                      >
                                        <Trash2 className="h-3.5 w-3.5" />
                                      </button>
                                      <span className="pointer-events-none absolute -top-9 left-1/2 z-30 -translate-x-1/2 translate-y-1 whitespace-nowrap rounded-lg bg-rose-700 px-2.5 py-1 text-[10px] font-bold text-white opacity-0 shadow-lg transition-all duration-100 group-hover/tip:translate-y-0 group-hover/tip:opacity-100">
                                        حذف محصول
                                        <span className="absolute -bottom-1 left-1/2 h-2 w-2 -translate-x-1/2 rotate-45 bg-rose-700" />
                                      </span>
                                    </div>
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* Products Pagination Bar */}
                    {filteredProducts.length > 0 && (
                      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200/80 bg-white px-4 py-3 text-xs shadow-2xs">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span className="font-bold text-stone-500">
                            صفحه <b className="text-stone-900">{safeProductPage.toLocaleString('fa-IR')}</b> از{' '}
                            <b className="text-stone-900">{totalProductPages.toLocaleString('fa-IR')}</b> ({filteredProducts.length.toLocaleString('fa-IR')} محصول)
                          </span>
                          <select
                            aria-label="تعداد محصول در هر صفحه"
                            value={productPageSize}
                            onChange={(e) => {
                              setProductPageSize(Number(e.target.value));
                              setProductPage(1);
                            }}
                            className="h-8 cursor-pointer rounded-xl border border-stone-200 bg-stone-50 px-2.5 text-[11px] font-bold text-stone-700 outline-none focus:border-[var(--brand-primary)]"
                          >
                            <option value={20}>۲۰ محصول در صفحه</option>
                            <option value={50}>۵۰ محصول در صفحه</option>
                            <option value={100}>۱۰۰ محصول در صفحه</option>
                            <option value={0}>نمایش همه</option>
                          </select>
                        </div>
                        {productPageSize !== 0 && totalProductPages > 1 && (
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              disabled={safeProductPage <= 1}
                              onClick={() => setProductPage((prev) => Math.max(1, prev - 1))}
                              className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-xl border border-stone-200 bg-white px-3.5 font-bold text-stone-700 transition hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)] disabled:cursor-not-allowed disabled:opacity-40"
                            >
                              <ChevronRight className="h-4 w-4" />
                              قبلی
                            </button>
                            <button
                              type="button"
                              disabled={safeProductPage >= totalProductPages}
                              onClick={() => setProductPage((prev) => Math.min(totalProductPages, prev + 1))}
                              className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-xl border border-stone-200 bg-white px-3.5 font-bold text-stone-700 transition hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)] disabled:cursor-not-allowed disabled:opacity-40"
                            >
                              بعدی
                              <ChevronLeft className="h-4 w-4" />
                            </button>
                          </div>
                        )}
                        {productsServerTotal !== null && products.length < productsServerTotal && (
                          <button
                            type="button"
                            disabled={loadingMoreProducts}
                            onClick={() => void loadMoreProducts()}
                            className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-xl border border-stone-200 bg-stone-50 px-3.5 font-bold text-stone-700 transition hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)] disabled:opacity-50"
                          >
                            {loadingMoreProducts
                              ? 'در حال بارگذاری…'
                              : `بارگذاری ۲۰۰ محصول بعدی (${(productsServerTotal - products.length).toLocaleString('fa-IR')} باقیمانده)`}
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* 3. BULK STOCK & PRICE EDITOR */}
                {activeTab === 'bulk-stock' && token && (() => {
                  const soldBySku: Record<string, number> = {};
                  for (const ord of orders) {
                    if (!['PAID', 'PROCESSING', 'SHIPPED', 'DELIVERED'].includes(ord.status)) continue;
                    for (const it of ord.items || []) {
                      const skuKey = (it.skuSnapshot || '').trim();
                      if (!skuKey) continue;
                      soldBySku[skuKey] = (soldBySku[skuKey] || 0) + (it.quantity || 0);
                    }
                  }
                  const soldByProductId: Record<string, number> = {};
                  for (const tp of analytics?.topProducts || []) {
                    if (tp.soldCount > 0) soldByProductId[tp.id] = tp.soldCount;
                  }
                  return (
                    <BulkStockTab
                      variants={variants}
                      apiBase={API_BASE}
                      token={token}
                      onSaved={fetchAll}
                      isAdmin={user?.role === 'ADMIN'}
                      lastParsikSyncAt={
                        ((siteSettings?.parsik as { lastSyncAt?: string } | undefined)?.lastSyncAt) || null
                      }
                      onOpenStockAlerts={() => setActiveTab('stock-alerts')}
                      soldBySku={soldBySku}
                      soldByProductId={soldByProductId}
                    />
                  );
                })()}

                {activeTab === 'stock-alerts' && token && (
                  <AdminStockAlertsTab
                    apiBase={API_BASE}
                    token={token}
                    smsPatterns={((siteSettings?.sms as { patterns?: SmsPatternItem[] } | undefined)?.patterns) || []}
                  />
                )}

                {/* 4. ORDERS & PRINTING */}
                {activeTab === 'orders' && (
                  <div className="min-h-[70vh] space-y-4">
                    <div className="flex flex-col gap-2 rounded-2xl border border-stone-200/80 bg-white p-2.5 shadow-2xs xl:flex-row xl:flex-nowrap xl:items-center xl:justify-between">
                      <div className="flex min-w-0 flex-wrap items-center gap-2 xl:flex-1">
                        <div className="relative w-full sm:w-52">
                          <Search className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-stone-400" />
                          <input
                            type="text"
                            value={orderSearch}
                            onChange={(e) => setOrderSearch(e.target.value)}
                            placeholder="جستجوی سفارش، موبایل یا کد رهگیری..."
                            className="h-8 w-full rounded-xl border border-stone-200 bg-stone-50 pr-8 pl-2.5 text-xs outline-none focus:border-[var(--brand-primary)] focus:bg-white"
                          />
                        </div>
                        <div className="flex min-w-0 items-center gap-1 overflow-x-auto pb-0.5 [scrollbar-width:none] xl:flex-1 xl:pb-0 [&::-webkit-scrollbar]:hidden">
                        {['ALL', ...Object.keys(ORDER_STATUS_LABELS)].map((st) => (
                          <button
                            key={st}
                            type="button"
                            onClick={() => setOrderFilter(st)}
                            className={`shrink-0 cursor-pointer whitespace-nowrap rounded-xl px-2.5 py-1.5 text-[11px] font-bold transition-colors 2xl:px-3 2xl:text-xs ${
                              orderFilter === st
                                ? 'bg-[#1C1917] text-white shadow-xs'
                                : 'text-stone-600 hover:bg-stone-100'
                            }`}
                          >
                            {st === 'ALL' ? 'همه سفارش‌ها' : ORDER_STATUS_LABELS[st].label}
                          </button>
                        ))}
                        </div>
                      </div>
                      <div className="flex shrink-0 flex-wrap items-center gap-1.5 border-t border-stone-100 pt-2 xl:flex-nowrap xl:border-t-0 xl:border-r xl:border-stone-200 xl:pt-0 xl:pr-2.5">
                        <label
                          className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-stone-200 bg-stone-50 px-2.5 py-1.5 text-[11px] font-bold text-stone-700 transition-opacity 2xl:px-3 2xl:text-xs ${
                            filteredOrders.length === 0 ? 'pointer-events-none opacity-45' : 'cursor-pointer'
                          }`}
                        >
                          <input
                            type="checkbox"
                            disabled={filteredOrders.length === 0}
                            checked={filteredOrders.length > 0 && filteredOrders.every((o) => selectedOrderIds.includes(o.id))}
                            onChange={(e) =>
                              setSelectedOrderIds(e.target.checked ? filteredOrders.map((o) => o.id) : [])
                            }
                            className="h-3.5 w-3.5 shrink-0 accent-[var(--brand-primary)]"
                          />
                          <span>
                            انتخاب همه ({selectedOrderIds.length.toLocaleString('fa-IR')})
                          </span>
                        </label>
                        {selectedOrderIds.length > 0 && (
                          <>
                            <button
                              type="button"
                              onClick={() => setBulkPrintMode('label')}
                              title="چاپ گروهی برچسب"
                              aria-label={`چاپ گروهی برچسب (${selectedOrderIds.length.toLocaleString('fa-IR')})`}
                              className="inline-flex shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-xl bg-[var(--brand-primary)] px-2.5 py-1.5 text-[11px] font-bold text-white transition hover:opacity-90 2xl:px-3 2xl:text-xs"
                            >
                              <Printer className="h-3.5 w-3.5 shrink-0" />
                              <span>
                                <span className="hidden 2xl:inline">چاپ </span>
                                برچسب ({selectedOrderIds.length.toLocaleString('fa-IR')})
                              </span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setBulkPrintMode('invoice')}
                              title="چاپ گروهی فاکتور"
                              aria-label="چاپ گروهی فاکتور"
                              className="inline-flex shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-xl bg-emerald-600 px-2.5 py-1.5 text-[11px] font-bold text-white transition hover:bg-emerald-700 2xl:px-3 2xl:text-xs"
                            >
                              <FileText className="h-3.5 w-3.5 shrink-0" />
                              <span>
                                <span className="hidden 2xl:inline">چاپ </span>
                                فاکتور
                              </span>
                            </button>
                            {user?.role === 'ADMIN' && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => void handleBulkArchiveOrders()}
                                  title="بایگانی گروهی"
                                  className="inline-flex shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-xl border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[11px] font-bold text-amber-800 transition hover:bg-amber-100 2xl:px-3 2xl:text-xs"
                                >
                                  <Archive className="h-3.5 w-3.5 shrink-0" />
                                  <span>بایگانی</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void handleBulkDeleteOrders()}
                                  title="حذف گروهی"
                                  aria-label={`حذف گروهی (${selectedOrderIds.length.toLocaleString('fa-IR')})`}
                                  className="inline-flex shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-xl bg-rose-600 px-2.5 py-1.5 text-[11px] font-bold text-white transition hover:bg-rose-700 2xl:px-3 2xl:text-xs"
                                >
                                  <Trash2 className="h-3.5 w-3.5 shrink-0" />
                                  <span>حذف ({selectedOrderIds.length.toLocaleString('fa-IR')})</span>
                                </button>
                              </>
                            )}
                          </>
                        )}
                      </div>
                    </div>

                    {filteredOrders.length === 0 ? (
                      <div className="flex min-h-[280px] flex-col items-center justify-center rounded-3xl border border-dashed border-stone-300 bg-white p-14 text-center">
                        <ShoppingBag className="mx-auto mb-3 h-10 w-10 text-stone-300" />
                        <p className="text-sm font-bold text-stone-500">سفارشی با این فیلتر یافت نشد.</p>
                      </div>
                    ) : (
                      filteredOrders.map((order) => {
                        const meta = ORDER_STATUS_LABELS[order.status];
                        return (
                          <div key={order.id} className="rounded-3xl border border-stone-200/80 bg-white p-5 shadow-2xs transition hover:shadow-md">
                            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-3 xl:flex-nowrap">
                              <div className="flex min-w-0 flex-wrap items-center gap-1.5 xl:flex-nowrap">
                                <input
                                  type="checkbox"
                                  aria-label={`انتخاب سفارش ${order.orderNumber}`}
                                  checked={selectedOrderIds.includes(order.id)}
                                  onChange={(e) =>
                                    setSelectedOrderIds((prev) =>
                                      e.target.checked ? [...prev, order.id] : prev.filter((id) => id !== order.id),
                                    )
                                  }
                                  className="h-4 w-4 shrink-0 cursor-pointer accent-[var(--brand-primary)]"
                                />
                                <span className="shrink-0 whitespace-nowrap rounded-xl bg-stone-100 px-2.5 py-1 font-mono text-xs font-black text-stone-900">
                                  {order.orderNumber}
                                </span>
                                <span className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${meta?.color || 'bg-stone-100 text-stone-700'}`}>
                                  <span className={`h-1.5 w-1.5 rounded-full ${meta?.dot || 'bg-stone-500'}`} />
                                  {meta?.label || order.status}
                                </span>
                                <span className="shrink-0 whitespace-nowrap text-[11px] text-stone-400">
                                  {formatOrderDateTime(order.createdAt)}
                                </span>
                                {orderSmsLog[order.id] && (
                                  <span
                                    className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 ring-1 ring-emerald-200"
                                    title={`پیامک ارسال‌شده در ${new Date(orderSmsLog[order.id].sentAt).toLocaleString('fa-IR')}`}
                                  >
                                    ✓ پیامک
                                  </span>
                                )}
                                {(() => {
                                  const sync = String(order.accountingSyncStatus || '');
                                  if (sync.startsWith('SENT:')) {
                                    const invNo = sync.slice(5);
                                    return (
                                      <span
                                        className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-sky-50 px-2 py-0.5 text-[10px] font-bold text-sky-700 ring-1 ring-sky-200"
                                        title={`ثبت‌شده در نرم‌افزار حسابداری پارسیک (شماره فاکتور ${invNo})`}
                                      >
                                        <span>پارسیک</span>
                                        <span dir="ltr" className="font-mono [unicode-bidi:isolate]">#{invNo}</span>
                                        <span>✓</span>
                                      </span>
                                    );
                                  }
                                  if (sync === 'REVIEW_REQUIRED') {
                                    return (
                                      <button
                                        type="button"
                                        onClick={() => setActiveTab('parsik-settings')}
                                        className="inline-flex shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-800 ring-1 ring-amber-200 hover:bg-amber-100"
                                        title="نتیجه ارسال قبلی نامشخص است؛ برای بررسی به تب حسابداری پارسیک بروید"
                                      >
                                        بررسی پارسیک
                                      </button>
                                    );
                                  }
                                  if (sync === 'SENDING') {
                                    return (
                                      <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-stone-100 px-2 py-0.5 text-[10px] font-bold text-stone-600 ring-1 ring-stone-200">
                                        در حال ارسال به پارسیک…
                                      </span>
                                    );
                                  }
                                  if (
                                    ['PAID', 'PROCESSING', 'SHIPPED', 'DELIVERED'].includes(order.status)
                                  ) {
                                    return (
                                      <button
                                        type="button"
                                        onClick={() => setActiveTab('parsik-settings')}
                                        className="inline-flex shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-700 ring-1 ring-rose-200 hover:bg-rose-100"
                                        title="این سفارش هنوز به پارسیک ارسال نشده؛ کلیک کنید تا در بخش حسابداری پارسیک بررسی/ارسال کنید"
                                      >
                                        در انتظار پارسیک
                                      </button>
                                    );
                                  }
                                  return null;
                                })()}
                              </div>

                              <div className="flex max-w-full min-w-0 flex-wrap items-center gap-1.5 xl:shrink-0 xl:flex-nowrap xl:gap-1">
                                <button
                                  type="button"
                                  disabled={Boolean(sendingOrderSmsIds[order.id])}
                                  onClick={() => void sendOrderSms(order.id)}
                                  className="inline-flex shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-xl border border-pink-200 bg-pink-50 px-2 py-1 text-[10.5px] font-bold text-[var(--brand-primary-hover)] transition hover:bg-[var(--brand-primary)] hover:text-white disabled:opacity-50"
                                  title={orderSmsLog[order.id] ? 'ارسال مجدد پیامک وضعیت این سفارش' : 'ارسال دستی پیامک وضعیت این سفارش'}
                                >
                                  <Send className="h-3 w-3" />
                                  {sendingOrderSmsIds[order.id]
                                    ? 'ارسال...'
                                    : orderSmsLog[order.id]
                                      ? 'پیامک مجدد'
                                      : 'پیامک'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setPrintState({ order, mode: 'label' })}
                                  className="inline-flex shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-xl border border-stone-200 bg-stone-50 px-2 py-1 text-[10.5px] font-bold text-stone-800 transition hover:border-[var(--brand-primary)] hover:bg-pink-50 hover:text-[var(--brand-primary)]"
                                  title="چاپ برچسب پستی"
                                >
                                  <Printer className="h-3 w-3" />
                                  برچسب
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setPrintState({ order, mode: 'invoice' })}
                                  className="inline-flex shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-xl border border-stone-200 bg-stone-50 px-2 py-1 text-[10.5px] font-bold text-stone-800 transition hover:border-emerald-500 hover:bg-emerald-50 hover:text-emerald-700"
                                  title="چاپ فاکتور رسمی"
                                >
                                  <FileText className="h-3 w-3" />
                                  فاکتور
                                </button>
                                <button
                                  type="button"
                                  onClick={() => openOrderEditor(order)}
                                  className="inline-flex shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-xl border border-stone-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-stone-700 transition hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)]"
                                >
                                  <Edit3 className="h-3 w-3" />
                                  ویرایش
                                </button>
                                {user?.role === 'ADMIN' && (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => void handleArchiveOrder(order.id, order.orderNumber)}
                                      className="inline-flex shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-xl border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[11px] font-bold text-amber-800 transition hover:bg-amber-100"
                                      title="بایگانی سفارش با حفظ سوابق مالی"
                                    >
                                      <Archive className="h-3 w-3" />
                                      بایگانی
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => void handleDeleteOrder(order.id, order.orderNumber)}
                                      className="inline-flex shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-xl border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-[11px] font-bold text-rose-700 transition hover:bg-rose-100"
                                    >
                                      <Trash2 className="h-3 w-3" />
                                      حذف
                                    </button>
                                  </>
                                )}
                                {(() => {
                                  const itemsTotal = (order.items || []).reduce(
                                    (sum, item) => sum + (item.totalPrice || (item.unitPrice || 0) * (item.quantity || 1)),
                                    0,
                                  );
                                  const base = (order.subtotal ?? 0) > 0 ? (order.subtotal ?? 0) : itemsTotal;
                                  const walletUsed = Math.max(0, Number(order.walletUsed ?? 0));
                                  const gatewayTotal = Math.max(0, Number(order.totalAmount ?? 0));
                                  const isWalletPaid =
                                    Boolean(order.paidFullyByWallet) ||
                                    (walletUsed > 0 && gatewayTotal === 0 && ['PAID', 'PROCESSING', 'SHIPPED', 'DELIVERED'].includes(order.status));
                                  const isFullDiscount =
                                    !isWalletPaid &&
                                    gatewayTotal === 0 &&
                                    walletUsed === 0 &&
                                    base > 0 &&
                                    (order.discountAmount ?? 0) >= base;
                                  const displayTotal = gatewayTotal + walletUsed > 0 ? gatewayTotal + walletUsed : Math.max(0, base - (order.discountAmount ?? 0) + (order.shippingCost ?? 0));
                                  return (
                                    <span className="mr-1 inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap text-sm font-black text-[var(--brand-primary)]">
                                      {isWalletPaid && (
                                        <span className="rounded-full bg-emerald-50 px-1.5 py-0.5 text-[9.5px] font-bold text-emerald-700 ring-1 ring-emerald-200">
                                          کیف پول
                                        </span>
                                      )}
                                      {isFullDiscount && (
                                        <span className="rounded-full bg-amber-50 px-1.5 py-0.5 text-[9.5px] font-bold text-amber-700 ring-1 ring-amber-200">
                                          تخفیف ۱۰۰٪
                                        </span>
                                      )}
                                      <span>
                                        {formatPrice(displayTotal)}{' '}
                                        <span className="text-[10px] font-normal">تومان</span>
                                      </span>
                                    </span>
                                  );
                                })()}
                              </div>
                            </div>

                            <div className="mb-4 flex flex-wrap gap-2 text-xs">
                              {order.items.map((item) => (
                                <span key={item.id} className="rounded-xl border border-stone-100 bg-stone-50 px-3 py-1.5 font-semibold text-stone-700">
                                  {item.titleSnapshot} {item.variantLabelSnapshot ? `(${item.variantLabelSnapshot})` : ''} × <b>{item.quantity}</b>
                                </span>
                              ))}
                            </div>

                            <div className="flex flex-wrap items-center gap-2.5">
                              <input
                                type="text"
                                placeholder="کد رهگیری پستی (برای ارسال الزامی)"
                                aria-label={`کد رهگیری سفارش ${order.orderNumber}`}
                                dir="ltr"
                                value={trackingInputs[order.id] ?? order.trackingCode ?? ''}
                                onChange={(e) => setTrackingInputs((p) => ({ ...p, [order.id]: e.target.value }))}
                                disabled={Boolean(updatingOrderIds[order.id])}
                                className="h-10 w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 text-base outline-none transition focus:border-[var(--brand-primary)] focus:bg-white disabled:opacity-60 sm:w-64 sm:text-xs"
                              />
                              <div className="w-full shrink-0 sm:w-48">
                                <CustomSelect
                                  value={order.status}
                                  onChange={(val) => updateOrderStatus(order.id, val, order.trackingCode)}
                                  disabled={Boolean(updatingOrderIds[order.id])}
                                  buttonClassName="h-10 rounded-xl bg-white py-2 text-xs"
                                  options={Object.entries(ORDER_STATUS_LABELS).map(([k, v]) => ({
                                    value: k,
                                    label: v.label,
                                  }))}
                                />
                              </div>
                              <button
                                type="button"
                                disabled={Boolean(updatingOrderIds[order.id])}
                                onClick={() => updateOrderStatus(order.id, 'SHIPPED', order.trackingCode)}
                                className="inline-flex h-10 w-full shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#1C1917] px-4 text-xs font-bold text-white transition hover:bg-[var(--brand-primary)] disabled:cursor-wait disabled:opacity-60 sm:w-auto"
                              >
                                <Truck className="h-3.5 w-3.5" />
                                {updatingOrderIds[order.id] ? 'در حال ثبت...' : 'ثبت ارسال پستی'}
                              </button>
                            </div>
                          </div>
                        );
                      })
                    )}
                    {ordersServerTotal !== null && orders.length < ordersServerTotal && (
                      <div className="flex justify-center pt-2">
                        <button
                          type="button"
                          disabled={loadingMoreOrders}
                          onClick={() => void loadMoreOrders()}
                          className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-2xl border border-stone-200 bg-white px-5 text-xs font-bold text-stone-700 shadow-2xs transition hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)] disabled:opacity-50"
                        >
                          {loadingMoreOrders
                            ? 'در حال بارگذاری…'
                            : `بارگذاری سفارش‌های بیشتر (${(ordersServerTotal - orders.length).toLocaleString('fa-IR')} باقیمانده)`}
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* 5. RETURNS / RMA */}
                {activeTab === 'returns' && token && (
                  <AdminReturnsTab returns={returns} apiBase={API_BASE} token={token} onRefresh={fetchAll} />
                )}

                {/* 6. SUPPORT TICKETS */}
                {activeTab === 'tickets' && token && (
                  <AdminTicketsTab tickets={tickets} apiBase={API_BASE} token={token} onRefresh={fetchAll} />
                )}

                {/* 7. CUSTOMERS, WALLET & RBAC */}
                {activeTab === 'customers' && (() => {
                  const q = customerSearch.trim().toLowerCase();
                  const filteredCustomers = customers
                    .filter((c) => {
                      if (customerRoleFilter !== 'ALL' && c.role !== customerRoleFilter) return false;
                      const orderCount = c._count?.orders ?? 0;
                      if (customerOrderFilter === 'WITH_ORDERS' && orderCount === 0) return false;
                      if (customerOrderFilter === 'NO_ORDERS' && orderCount > 0) return false;
                      if (!q) return true;
                      const fullName = [c.firstName, c.lastName].filter(Boolean).join(' ').toLowerCase();
                      return fullName.includes(q) || (c.phone || '').toLowerCase().includes(q);
                    })
                    .sort((a, b) => {
                      if (customerSort === 'MOST_ORDERS') return (b._count?.orders ?? 0) - (a._count?.orders ?? 0);
                      if (customerSort === 'WALLET_DESC') return (b.walletBalance ?? 0) - (a.walletBalance ?? 0);
                      if (customerSort === 'POINTS_DESC') return (b.loyaltyPoints ?? 0) - (a.loyaltyPoints ?? 0);
                      return 0;
                    });
                  const hasActiveFilter =
                    Boolean(q) ||
                    customerRoleFilter !== 'ALL' ||
                    customerOrderFilter !== 'ALL' ||
                    customerSort !== 'NEWEST';
                  const usingServerPaging = pagedCustomers !== null;
                  const displayTotal = usingServerPaging ? pagedCustomersTotal : filteredCustomers.length;
                  const totalCustomerPages = Math.max(1, Math.ceil(displayTotal / customerPageSize));
                  const safeCustomerPage = Math.min(customerPage, totalCustomerPages);
                  const startIdx = (safeCustomerPage - 1) * customerPageSize;
                  const paginatedCustomers = usingServerPaging
                    ? pagedCustomers
                    : filteredCustomers.slice(startIdx, startIdx + customerPageSize);

                  return (
                  <div className="space-y-4">
                    {/* Customer Search & Filter Bar */}
                    <div className="flex flex-wrap items-center gap-2.5 rounded-2xl border border-stone-200/80 bg-white p-3 shadow-2xs">
                      <div className="relative min-w-0 w-full flex-1 sm:min-w-[200px]">
                        <Search className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-stone-400" />
                        <input
                          type="search"
                          value={customerSearch}
                          onChange={(e) => {
                            setCustomerSearch(e.target.value);
                            setCustomerPage(1);
                          }}
                          placeholder="جستجو بر اساس نام یا شماره موبایل…"
                          className="h-10 w-full rounded-xl border border-stone-200 bg-stone-50/70 pr-9 pl-3 text-base outline-none transition focus:border-[var(--brand-primary)] focus:bg-white focus:ring-2 focus:ring-pink-100 sm:text-xs"
                        />
                      </div>
                      <div className="w-full sm:w-40">
                        <CustomSelect
                          value={customerRoleFilter}
                          onChange={(val) => {
                            setCustomerRoleFilter(val as typeof customerRoleFilter);
                            setCustomerPage(1);
                          }}
                          buttonClassName="rounded-xl py-2 text-xs"
                          options={[
                            { value: 'ALL', label: 'همه نقش‌ها' },
                            { value: 'CUSTOMER', label: 'مشتری (CUSTOMER)' },
                            { value: 'STAFF', label: 'اپراتور (STAFF)' },
                            { value: 'ADMIN', label: 'مدیر کل (ADMIN)' },
                          ]}
                        />
                      </div>
                      <div className="w-full sm:w-36">
                        <CustomSelect
                          value={customerOrderFilter}
                          onChange={(val) => {
                            setCustomerOrderFilter(val as typeof customerOrderFilter);
                            setCustomerPage(1);
                          }}
                          buttonClassName="rounded-xl py-2 text-xs"
                          options={[
                            { value: 'ALL', label: 'همه وضعیت‌ها' },
                            { value: 'WITH_ORDERS', label: 'دارای سفارش' },
                            { value: 'NO_ORDERS', label: 'بدون سفارش' },
                          ]}
                        />
                      </div>
                      <div className="w-full sm:w-44">
                        <CustomSelect
                          value={customerSort}
                          onChange={(val) => {
                            setCustomerSort(val as typeof customerSort);
                            setCustomerPage(1);
                          }}
                          buttonClassName="rounded-xl py-2 text-xs"
                          options={[
                            { value: 'NEWEST', label: 'مرتب‌سازی: جدیدترین' },
                            { value: 'MOST_ORDERS', label: 'بیشترین سفارش' },
                            { value: 'WALLET_DESC', label: 'بیشترین کیف پول' },
                            { value: 'POINTS_DESC', label: 'بیشترین امتیاز' },
                          ]}
                        />
                      </div>
                      {hasActiveFilter && (
                        <button
                          type="button"
                          onClick={() => {
                            setCustomerSearch('');
                            setCustomerRoleFilter('ALL');
                            setCustomerOrderFilter('ALL');
                            setCustomerSort('NEWEST');
                            setCustomerPage(1);
                          }}
                          className="h-10 cursor-pointer rounded-xl border border-stone-200 px-3 text-xs font-bold text-stone-600 transition hover:bg-stone-100"
                        >
                          پاک کردن فیلترها
                        </button>
                      )}
                      <div className="flex w-full flex-wrap items-center justify-between gap-2 sm:mr-auto sm:w-auto sm:justify-end">
                        {selectedCustomerIds.size > 0 && (
                          <button
                            type="button"
                            onClick={handleBulkDeleteCustomers}
                            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl bg-rose-600 px-3 text-[11px] font-bold text-white transition hover:bg-rose-700"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            حذف انتخاب‌شده‌ها ({selectedCustomerIds.size.toLocaleString('fa-IR')})
                          </button>
                        )}
                        {user?.role === 'ADMIN' && (
                          <button
                            type="button"
                            onClick={handleDeleteAllCustomers}
                            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 text-[11px] font-bold text-rose-700 transition hover:bg-rose-100"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            حذف همه
                          </button>
                        )}
                        <span className="whitespace-nowrap px-1 text-[11px] font-bold text-stone-500">
                          {pagedCustomersLoading
                            ? 'در حال دریافت…'
                            : `${displayTotal.toLocaleString('fa-IR')} نفر`}
                        </span>
                      </div>
                    </div>

                    <div className="overflow-hidden rounded-3xl border border-stone-200/80 bg-white shadow-2xs">
                      {/* Pretty Mobile Customer Cards (<md) */}
                      <div className="space-y-3 p-3 md:hidden">
                        {paginatedCustomers.length === 0 ? (
                          <div className="rounded-2xl border border-dashed border-stone-200 py-10 text-center text-xs font-bold text-stone-400">
                            کاربری با این فیلتر یافت نشد.
                          </div>
                        ) : (
                          paginatedCustomers.map((c) => {
                            const isSelected = selectedCustomerIds.has(c.id);
                            const fullName = [c.firstName, c.lastName].filter(Boolean).join(' ') || 'کاربر چارقد';
                            const roleBadge =
                              c.role === 'ADMIN'
                                ? { label: 'مدیر کل', cls: 'bg-pink-50 text-[var(--brand-primary)] ring-pink-200/70' }
                                : c.role === 'STAFF'
                                  ? { label: 'اپراتور', cls: 'bg-amber-50 text-amber-800 ring-amber-200/70' }
                                  : { label: 'مشتری', cls: 'bg-stone-100 text-stone-600 ring-stone-200/70' };
                            return (
                              <article
                                key={c.id}
                                className={`rounded-2xl border bg-white p-3.5 shadow-2xs transition ${
                                  isSelected ? 'border-[var(--brand-primary)] ring-2 ring-pink-100' : 'border-stone-200/80'
                                }`}
                              >
                                <div className="flex items-start gap-3">
                                  <input
                                    type="checkbox"
                                    aria-label={`انتخاب ${c.phone}`}
                                    disabled={c.role === 'ADMIN' || c.id === user?.id}
                                    checked={isSelected}
                                    onChange={(e) => {
                                      setSelectedCustomerIds((prev) => {
                                        const next = new Set(prev);
                                        if (e.target.checked) next.add(c.id);
                                        else next.delete(c.id);
                                        return next;
                                      });
                                    }}
                                    className="mt-2.5 h-4 w-4 shrink-0 cursor-pointer accent-[var(--brand-primary)] disabled:cursor-not-allowed disabled:opacity-40"
                                  />
                                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-pink-100 to-amber-100 text-sm font-black text-[var(--brand-primary)]">
                                    {(c.firstName || 'ک')[0]}
                                  </div>
                                  <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                                      <h3 className="truncate text-[13px] font-extrabold text-stone-900">
                                        {fullName}
                                      </h3>
                                      <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ring-1 ${roleBadge.cls}`}>
                                        {roleBadge.label}
                                      </span>
                                    </div>
                                    <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-stone-500">
                                      <bdi dir="ltr" className="font-mono tabular-nums">{c.phone}</bdi>
                                      <span>·</span>
                                      <span className="tabular-nums">{(c._count?.orders ?? 0).toLocaleString('fa-IR')} سفارش</span>
                                      {c.recommendedSize && (
                                        <span className="rounded-md bg-pink-50 px-1.5 py-0.5 text-[10px] font-bold text-[var(--brand-primary)]">
                                          قد {c.recommendedSize}
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                </div>

                                <div className="mt-3 grid grid-cols-2 gap-2">
                                  <div className="min-w-0 rounded-xl bg-emerald-50/70 px-3 py-2">
                                    <div className="text-[10px] font-bold text-emerald-700/80">کیف پول</div>
                                    <div className="mt-0.5 truncate text-xs font-black text-emerald-800 tabular-nums">
                                      {formatPrice(c.walletBalance)} <span className="text-[10px] font-normal">تومان</span>
                                    </div>
                                  </div>
                                  <div className="min-w-0 rounded-xl bg-amber-50/70 px-3 py-2">
                                    <div className="text-[10px] font-bold text-amber-700/80">امتیاز باشگاه</div>
                                    <div className="mt-0.5 truncate text-xs font-black text-amber-800 tabular-nums">
                                      {c.loyaltyPoints.toLocaleString('fa-IR')} <span className="text-[10px] font-normal">امتیاز</span>
                                    </div>
                                  </div>
                                </div>

                                <div className="mt-3 space-y-2">
                                  <CustomSelect
                                    value={c.role}
                                    onChange={(val) => handleRoleChange(c.id, val as AdminCustomer['role'])}
                                    aria-label={`نقش ${fullName}`}
                                    buttonClassName="h-10 rounded-xl py-2 text-xs"
                                    options={[
                                      { value: 'CUSTOMER', label: 'مشتری (CUSTOMER)' },
                                      { value: 'STAFF', label: 'اپراتور/انبار (STAFF)' },
                                      { value: 'ADMIN', label: 'مدیر کل (ADMIN)' },
                                    ]}
                                  />
                                  <div className="flex items-center gap-2">
                                    <input
                                      type="number"
                                      inputMode="numeric"
                                      placeholder="مبلغ شارژ کیف پول (تومان)"
                                      value={walletAmounts[c.id] || ''}
                                      onChange={(e) => setWalletAmounts((p) => ({ ...p, [c.id]: e.target.value }))}
                                      className="h-10 min-w-0 flex-1 rounded-xl border border-stone-200 bg-stone-50 px-3 text-base outline-none focus:border-[var(--brand-primary)] focus:bg-white sm:text-xs"
                                    />
                                    <button
                                      type="button"
                                      onClick={() => handleCreditWallet(c.id)}
                                      className="inline-flex h-10 shrink-0 cursor-pointer items-center gap-1 rounded-xl bg-emerald-600 px-3.5 text-xs font-bold text-white transition hover:bg-emerald-700"
                                    >
                                      <Wallet className="h-3.5 w-3.5" />
                                      <span>اعمال</span>
                                    </button>
                                  </div>
                                </div>

                                <div className="mt-3 grid grid-cols-2 gap-2 border-t border-stone-100 pt-2.5">
                                  <button
                                    type="button"
                                    onClick={() => openEditCustomer(c)}
                                    className="inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-stone-200 bg-white text-xs font-bold text-stone-700 transition hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)]"
                                  >
                                    <Pencil className="h-3.5 w-3.5" />
                                    <span>ویرایش</span>
                                  </button>
                                  <button
                                    type="button"
                                    disabled={c.id === user?.id}
                                    onClick={() => handleDeleteCustomer(c)}
                                    className="inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 text-xs font-bold text-rose-700 transition hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-40"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                    <span>حذف</span>
                                  </button>
                                </div>
                              </article>
                            );
                          })
                        )}
                      </div>

                      <div role="region" aria-label="جدول مشتریان" tabIndex={0} className="hidden overflow-x-auto md:block">
                        <table className="w-full min-w-[880px] text-right text-xs">
                          <thead className="border-b border-stone-100 bg-stone-50/80 text-stone-500">
                            <tr>
                              <th className="w-10 px-4 py-3.5">
                                <input
                                  type="checkbox"
                                  aria-label="انتخاب همه کاربران این صفحه"
                                  checked={
                                    paginatedCustomers.filter((c) => c.role !== 'ADMIN' && c.id !== user?.id).length > 0 &&
                                    paginatedCustomers
                                      .filter((c) => c.role !== 'ADMIN' && c.id !== user?.id)
                                      .every((c) => selectedCustomerIds.has(c.id))
                                  }
                                  onChange={(e) => {
                                    const selectable = paginatedCustomers
                                      .filter((c) => c.role !== 'ADMIN' && c.id !== user?.id)
                                      .map((c) => c.id);
                                    setSelectedCustomerIds((prev) => {
                                      const next = new Set(prev);
                                      if (e.target.checked) {
                                        selectable.forEach((id) => next.add(id));
                                      } else {
                                        selectable.forEach((id) => next.delete(id));
                                      }
                                      return next;
                                    });
                                  }}
                                  className="h-4 w-4 cursor-pointer accent-[var(--brand-primary)]"
                                />
                              </th>
                              <th className="px-4 py-3.5">کاربر</th>
                              <th className="px-4 py-3.5">قد پیشنهادی</th>
                              <th className="px-4 py-3.5">کیف پول / امتیاز</th>
                              <th className="px-4 py-3.5">نقش (RBAC)</th>
                              <th className="px-4 py-3.5">شارژ کیف پول (تومان)</th>
                              <th className="px-4 py-3.5">عملیات</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-stone-100">
                            {paginatedCustomers.length === 0 ? (
                              <tr>
                                <td colSpan={7} className="px-5 py-12 text-center text-xs font-bold text-stone-400">
                                  کاربری با این فیلتر یافت نشد.
                                </td>
                              </tr>
                            ) : (
                              paginatedCustomers.map((c) => (
                            <tr key={c.id} className="transition hover:bg-stone-50/70">
                              <td className="px-4 py-3.5">
                                <input
                                  type="checkbox"
                                  aria-label={`انتخاب ${c.phone}`}
                                  disabled={c.role === 'ADMIN' || c.id === user?.id}
                                  checked={selectedCustomerIds.has(c.id)}
                                  onChange={(e) => {
                                    setSelectedCustomerIds((prev) => {
                                      const next = new Set(prev);
                                      if (e.target.checked) next.add(c.id);
                                      else next.delete(c.id);
                                      return next;
                                    });
                                  }}
                                  className="h-4 w-4 cursor-pointer accent-[var(--brand-primary)] disabled:cursor-not-allowed disabled:opacity-40"
                                />
                              </td>
                              <td className="px-4 py-3.5">
                                <div className="flex items-center gap-3">
                                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-pink-100 to-amber-100 font-black text-[var(--brand-primary)]">
                                    {(c.firstName || 'ک')[0]}
                                  </div>
                                  <div>
                                    <div className="font-extrabold text-stone-900">
                                      {[c.firstName, c.lastName].filter(Boolean).join(' ') || 'کاربر چارقد'}
                                    </div>
                                    <div className="whitespace-nowrap text-[11px] text-stone-500">
                                      <bdi dir="ltr" className="font-mono">{c.phone}</bdi> · {c._count?.orders ?? 0} سفارش
                                    </div>
                                  </div>
                                </div>
                              </td>
                              <td className="px-5 py-3.5">
                                {c.recommendedSize ? (
                                  <span className="rounded-lg bg-pink-50 px-2.5 py-1 font-bold text-[var(--brand-primary)]">
                                    قد {c.recommendedSize}
                                  </span>
                                ) : (
                                  <span className="text-stone-300">—</span>
                                )}
                              </td>
                              <td className="px-5 py-3.5">
                                <div className="whitespace-nowrap font-black text-emerald-700">{formatPrice(c.walletBalance)} تومان</div>
                                <div className="text-[10px] text-amber-600">{c.loyaltyPoints} امتیاز باشگاه</div>
                              </td>
                              <td className="px-5 py-3.5">
                                <CustomSelect
                                  value={c.role}
                                  onChange={(val) => handleRoleChange(c.id, val as AdminCustomer['role'])}
                                  className="min-w-[170px]"
                                  buttonClassName="rounded-xl py-1.5 text-xs"
                                  options={[
                                    { value: 'CUSTOMER', label: 'مشتری (CUSTOMER)' },
                                    { value: 'STAFF', label: 'اپراتور/انبار (STAFF)' },
                                    { value: 'ADMIN', label: 'مدیر کل (ADMIN)' },
                                  ]}
                                />
                              </td>
                              <td className="px-5 py-3.5">
                                <div className="flex items-center gap-1.5">
                                  <input
                                    type="number"
                                    placeholder="مثلاً 100000"
                                    value={walletAmounts[c.id] || ''}
                                    onChange={(e) => setWalletAmounts((p) => ({ ...p, [c.id]: e.target.value }))}
                                    className="w-28 rounded-xl border border-stone-200 px-2.5 py-1.5 text-xs outline-none focus:border-[var(--brand-primary)]"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => handleCreditWallet(c.id)}
                                    className="flex shrink-0 items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-[11px] font-bold text-white transition hover:bg-emerald-700"
                                  >
                                    <Wallet className="h-3 w-3" /> اعمال
                                  </button>
                                </div>
                              </td>
                              <td className="px-4 py-3.5">
                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => openEditCustomer(c)}
                                    className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-stone-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-stone-700 transition hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)]"
                                  >
                                    <Pencil className="h-3 w-3" /> ویرایش
                                  </button>
                                  <button
                                    type="button"
                                    disabled={c.id === user?.id}
                                    onClick={() => handleDeleteCustomer(c)}
                                    className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-[11px] font-bold text-rose-700 transition hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-40"
                                  >
                                    <Trash2 className="h-3 w-3" /> حذف
                                  </button>
                                </div>
                              </td>
                            </tr>
                              ))
                            )}
                          </tbody>
                        </table>
                      </div>
                      {displayTotal > 0 && (
                        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-stone-100 bg-stone-50/50 px-5 py-3 text-xs">
                          <div className="flex flex-wrap items-center gap-3">
                            <span className="font-semibold text-stone-600">
                              نمایش {(startIdx + 1).toLocaleString('fa-IR')} تا{' '}
                              {Math.min(startIdx + customerPageSize, displayTotal).toLocaleString('fa-IR')} از{' '}
                              {displayTotal.toLocaleString('fa-IR')} نفر
                            </span>
                            <div className="w-36">
                              <CustomSelect
                                value={String(customerPageSize)}
                                onChange={(val) => {
                                  setCustomerPageSize(Number(val));
                                  setCustomerPage(1);
                                }}
                                buttonClassName="rounded-xl py-1.5 text-xs"
                                options={[10, 20, 50, 100].map((n) => ({
                                  value: String(n),
                                  label: `${n.toLocaleString('fa-IR')} نفر در صفحه`,
                                }))}
                              />
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              disabled={safeCustomerPage <= 1}
                              onClick={() => setCustomerPage((p) => Math.max(1, p - 1))}
                              className="cursor-pointer rounded-xl border border-stone-200 bg-white px-3 py-1.5 font-bold text-stone-700 transition hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-40"
                            >
                              قبلی
                            </button>
                            <span className="px-2 font-bold text-stone-700">
                              صفحه {safeCustomerPage.toLocaleString('fa-IR')} از {totalCustomerPages.toLocaleString('fa-IR')}
                            </span>
                            <button
                              type="button"
                              disabled={safeCustomerPage >= totalCustomerPages}
                              onClick={() => setCustomerPage((p) => Math.min(totalCustomerPages, p + 1))}
                              className="cursor-pointer rounded-xl border border-stone-200 bg-white px-3 py-1.5 font-bold text-stone-700 transition hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-40"
                            >
                              بعدی
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                  );
                })()}

                {/* 8. REVIEWS */}
                {activeTab === 'reviews' && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                      {[
                        { label: 'کل نظرات', value: reviews.length, color: 'text-stone-900' },
                        { label: 'در انتظار', value: reviews.filter((review) => review.status === 'PENDING').length, color: 'text-amber-600' },
                        { label: 'تاییدشده', value: reviews.filter((review) => review.status === 'APPROVED').length, color: 'text-emerald-600' },
                        { label: 'ردشده', value: reviews.filter((review) => review.status === 'REJECTED').length, color: 'text-rose-600' },
                      ].map((card) => (
                        <div key={card.label} className="rounded-2xl border border-stone-200/80 bg-white p-4 shadow-2xs">
                          <div className="text-[11px] text-stone-500">{card.label}</div>
                          <div className={`mt-1 text-xl font-black ${card.color}`}>{card.value.toLocaleString('fa-IR')}</div>
                        </div>
                      ))}
                    </div>
                    {reviews.length > 0 && (
                      <div className="flex flex-wrap items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => bulkDeleteReviews(true)}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-bold text-rose-700 transition hover:bg-rose-600 hover:text-white"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>حذف همه نظرات ({reviews.length.toLocaleString('fa-IR')})</span>
                        </button>
                      </div>
                    )}

                    <div className="rounded-3xl border border-stone-200/80 bg-white p-4 shadow-2xs">
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5">
                        <label className="relative sm:col-span-2">
                          <Search className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                          <input
                            value={reviewSearch}
                            onChange={(e) => setReviewSearch(e.target.value)}
                            placeholder="جستجوی متن، مشتری، محصول..."
                            className="h-10 w-full rounded-xl border border-stone-200 bg-stone-50 pr-9 pl-3 text-base outline-none focus:border-[var(--brand-primary)] focus:bg-white sm:text-xs"
                          />
                        </label>
                        <CustomSelect
                          value={reviewStatusFilter}
                          onChange={(val) => setReviewStatusFilter(val as typeof reviewStatusFilter)}
                          buttonClassName="h-10 rounded-xl py-2 text-xs"
                          options={[
                            { value: 'ALL', label: 'همه وضعیت‌ها' },
                            { value: 'PENDING', label: 'در انتظار' },
                            { value: 'APPROVED', label: 'تاییدشده' },
                            { value: 'REJECTED', label: 'ردشده' },
                          ]}
                        />
                        <CustomSelect
                          value={String(reviewRatingFilter)}
                          onChange={(val) => setReviewRatingFilter(val as typeof reviewRatingFilter)}
                          buttonClassName="h-10 rounded-xl py-2 text-xs"
                          options={[
                            { value: 'ALL', label: 'همه امتیازها' },
                            ...[5, 4, 3, 2, 1].map((rating) => ({
                              value: String(rating),
                              label: `${rating} ستاره`,
                            })),
                          ]}
                        />
                        <CustomSelect
                          value={reviewSort}
                          onChange={(val) => setReviewSort(val as typeof reviewSort)}
                          buttonClassName="h-10 rounded-xl py-2 text-xs"
                          options={[
                            { value: 'newest', label: 'جدیدترین' },
                            { value: 'oldest', label: 'قدیمی‌ترین' },
                            { value: 'highest', label: 'بیشترین امتیاز' },
                            { value: 'lowest', label: 'کمترین امتیاز' },
                          ]}
                        />
                      </div>
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                        <label className="flex items-center gap-2 text-xs font-bold text-stone-600">
                          <input
                            type="checkbox"
                            checked={reviewVerifiedOnly}
                            onChange={(e) => setReviewVerifiedOnly(e.target.checked)}
                            className="h-4 w-4 accent-[var(--brand-primary)]"
                          />
                          فقط خریداران تأییدشده
                        </label>
                        <button
                          type="button"
                          onClick={exportReviewsCsv}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 px-3 py-2 text-xs font-bold text-stone-700 hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)]"
                        >
                          <Download className="h-4 w-4" /> خروجی CSV
                        </button>
                      </div>
                    </div>

                    {selectedReviewIds.size > 0 && (
                      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-[var(--brand-primary)]/20 bg-pink-50 px-4 py-3">
                        <span className="ml-auto text-xs font-bold text-stone-700">
                          {selectedReviewIds.size.toLocaleString('fa-IR')} نظر انتخاب‌شده
                        </span>
                        <button type="button" onClick={() => bulkModerateReviews('APPROVED')} className="rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white">تایید گروهی</button>
                        <button type="button" onClick={() => bulkModerateReviews('REJECTED')} className="rounded-xl bg-amber-600 px-3 py-2 text-xs font-bold text-white">رد گروهی</button>
                        <button type="button" onClick={() => bulkDeleteReviews(false)} className="rounded-xl bg-rose-600 px-3 py-2 text-xs font-bold text-white">حذف انتخاب‌شده‌ها</button>
                        <button type="button" onClick={() => setSelectedReviewIds(new Set())} className="rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-bold">لغو انتخاب</button>
                      </div>
                    )}

                    {filteredReviews.length === 0 ? (
                      <div className="rounded-3xl border border-dashed border-stone-300 bg-white p-14 text-center text-sm text-stone-400">
                        هیچ نظری با این فیلترها یافت نشد.
                      </div>
                    ) : (
                      pagedReviews.map((r) => (
                        <div key={r.id} className="rounded-3xl border border-stone-200/80 bg-white p-5 shadow-2xs">
                          <div className="mb-3 flex items-start gap-3">
                            <input
                              type="checkbox"
                              checked={selectedReviewIds.has(r.id)}
                              onChange={(e) =>
                                setSelectedReviewIds((prev) => {
                                  const next = new Set(prev);
                                  e.target.checked ? next.add(r.id) : next.delete(r.id);
                                  return next;
                                })
                              }
                              className="mt-1 h-4 w-4 accent-[var(--brand-primary)]"
                            />
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="text-sm font-extrabold text-stone-900">
                                  {r.product.title} — <span className="text-amber-500">★ {r.rating}</span>
                                </div>
                                <div className="flex items-center gap-2">
                                  {r.isVerifiedBuyer && (
                                    <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-700">خریدار تأییدشده</span>
                                  )}
                                  <span className={`rounded-full px-3 py-1 text-[11px] font-bold ${
                                    r.status === 'APPROVED'
                                      ? 'bg-emerald-50 text-emerald-700'
                                      : r.status === 'REJECTED'
                                        ? 'bg-rose-50 text-rose-700'
                                        : 'bg-amber-50 text-amber-700'
                                  }`}>
                                    {r.status === 'APPROVED' ? 'تاییدشده' : r.status === 'REJECTED' ? 'ردشده' : 'در انتظار'}
                                  </span>
                                </div>
                              </div>
                              <div className="mt-1 text-[11px] text-stone-400">
                                {[r.user.firstName, r.user.lastName].filter(Boolean).join(' ') || r.user.phone} • {new Date(r.createdAt).toLocaleDateString('fa-IR')}
                              </div>
                            </div>
                          </div>
                          {r.title && <div className="mb-1 text-xs font-bold text-stone-800">{r.title}</div>}
                          <p className="mb-4 text-xs leading-6 text-stone-600">{r.body}</p>
                          {r.rejectionReason && (
                            <div className="mb-3 rounded-xl bg-rose-50 px-3 py-2 text-[11px] text-rose-700">دلیل رد: {r.rejectionReason}</div>
                          )}
                          <div className="flex flex-wrap items-end gap-2">
                            <input
                              type="text"
                              placeholder="پاسخ رسمی فروشگاه..."
                              value={replyInputs[r.id] ?? r.storeReply ?? ''}
                              onChange={(e) => setReplyInputs((p) => ({ ...p, [r.id]: e.target.value }))}
                              className="h-10 w-full min-w-0 rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2 text-base outline-none focus:border-[var(--brand-primary)] focus:bg-white sm:flex-1 sm:text-xs"
                            />
                            {r.status === 'PENDING' && (
                              <input
                                type="text"
                                data-rejection-reason={r.id}
                                placeholder="دلیل رد (اختیاری)"
                                className="h-10 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-base outline-none focus:border-rose-400 sm:w-44 sm:text-xs"
                              />
                            )}
                            <button
                              type="button"
                              onClick={() => moderateReview(r.id, 'APPROVED')}
                              className="flex items-center gap-1 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" /> تایید
                            </button>
                            <button
                              type="button"
                              onClick={() => moderateReview(r.id, 'REJECTED')}
                              className="flex items-center gap-1 rounded-xl bg-rose-50 px-4 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100"
                            >
                              <XCircle className="h-3.5 w-3.5" /> رد
                            </button>
                            <button type="button" onClick={() => openEditReview(r)} className="flex items-center gap-1 rounded-xl border border-stone-200 px-3 py-2 text-xs font-bold text-stone-700 hover:border-sky-400 hover:text-sky-700">
                              <Edit3 className="h-3.5 w-3.5" /> ویرایش
                            </button>
                            <button type="button" onClick={() => deleteReview(r.id)} className="flex items-center gap-1 rounded-xl border border-rose-100 px-3 py-2 text-xs font-bold text-rose-600 hover:bg-rose-50">
                              <Trash2 className="h-3.5 w-3.5" /> حذف
                            </button>
                          </div>
                        </div>
                      ))
                    )}

                    {filteredReviews.length > reviewPageSize && (
                      <div className="flex items-center justify-center gap-3">
                        <button type="button" disabled={reviewPage === 1} onClick={() => setReviewPage((page) => Math.max(1, page - 1))} className="rounded-xl border border-stone-200 px-3 py-2 text-xs font-bold disabled:opacity-40">
                          قبلی
                        </button>
                        <span className="text-xs text-stone-500">{reviewPage.toLocaleString('fa-IR')} از {reviewTotalPages.toLocaleString('fa-IR')}</span>
                        <button type="button" disabled={reviewPage === reviewTotalPages} onClick={() => setReviewPage((page) => Math.min(reviewTotalPages, page + 1))} className="rounded-xl border border-stone-200 px-3 py-2 text-xs font-bold disabled:opacity-40">
                          بعدی
                        </button>
                      </div>
                    )}

                    <AnimatePresence>
                      {editingReviewId && (
                        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[80] flex items-center justify-center bg-black/40 p-4" onClick={() => setEditingReviewId(null)}>
                          <motion.div initial={{ y: 20, scale: 0.98 }} animate={{ y: 0, scale: 1 }} exit={{ y: 20, scale: 0.98 }} onClick={(e) => e.stopPropagation()} className="max-h-[90dvh] w-full max-w-xl overflow-y-auto rounded-3xl bg-white p-4 shadow-2xl sm:p-6">
                            <div className="mb-4 flex items-center justify-between">
                              <h3 className="text-sm font-black text-stone-900">ویرایش نظر مشتری</h3>
                              <button type="button" aria-label="بستن" onClick={() => setEditingReviewId(null)} className="flex h-10 w-10 items-center justify-center rounded-xl hover:bg-stone-100"><X className="h-4 w-4" /></button>
                            </div>
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                              <input value={editingReview.title} onChange={(e) => setEditingReview((prev) => ({ ...prev, title: e.target.value }))} placeholder="عنوان نظر" className="rounded-xl border border-stone-200 px-3 py-2.5 text-xs" />
                              <CustomSelect
                                value={String(editingReview.rating)}
                                onChange={(val) => setEditingReview((prev) => ({ ...prev, rating: val }))}
                                buttonClassName="rounded-xl py-2.5 text-xs"
                                options={[5, 4, 3, 2, 1].map((rating) => ({
                                  value: String(rating),
                                  label: `${rating} ستاره`,
                                }))}
                              />
                              <textarea value={editingReview.body} onChange={(e) => setEditingReview((prev) => ({ ...prev, body: e.target.value }))} rows={4} placeholder="متن نظر" className="rounded-xl border border-stone-200 px-3 py-2.5 text-xs sm:col-span-2" />
                              <textarea value={editingReview.storeReply} onChange={(e) => setEditingReview((prev) => ({ ...prev, storeReply: e.target.value }))} rows={3} placeholder="پاسخ رسمی فروشگاه" className="rounded-xl border border-stone-200 px-3 py-2.5 text-xs sm:col-span-2" />
                              <input value={editingReview.rejectionReason} onChange={(e) => setEditingReview((prev) => ({ ...prev, rejectionReason: e.target.value }))} placeholder="دلیل رد" className="rounded-xl border border-stone-200 px-3 py-2.5 text-xs sm:col-span-2" />
                              <label className="flex items-center gap-2 text-xs font-bold sm:col-span-2">
                                <input type="checkbox" checked={editingReview.isRecommended} onChange={(e) => setEditingReview((prev) => ({ ...prev, isRecommended: e.target.checked }))} className="h-4 w-4 accent-[var(--brand-primary)]" />
                                مشتری این محصول را پیشنهاد می‌کند
                              </label>
                            </div>
                            <button type="button" onClick={saveReviewEdit} className="mt-5 w-full rounded-xl bg-[#1C1917] py-3 text-xs font-bold text-white hover:bg-[var(--brand-primary)]">ذخیره تغییرات</button>
                          </motion.div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                )}

                {/* 9. COUPONS */}
                {activeTab === 'coupons' && (
                  <div className="space-y-4">
                    <form
                      noValidate
                      onSubmit={handleCreateCoupon}
                      className="grid grid-cols-1 items-end gap-3 rounded-3xl border border-stone-200/80 bg-white p-4 shadow-2xs sm:grid-cols-2 sm:p-5 xl:grid-cols-[1.2fr_1fr_0.7fr_1.2fr_auto]"
                    >
                      <label className="block min-w-0 space-y-1">
                        <span className="block text-[11px] font-bold text-stone-600">کد تخفیف</span>
                        <input
                          type="text"
                          dir="ltr"
                          value={couponCode}
                          onChange={(e) => setCouponCode(e.target.value)}
                          placeholder="EID1405"
                          title="برای شمارش معکوس عمومی، کد را با PUBLIC- شروع و زمان انقضا را تعیین کنید"
                          className="h-10 w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 text-left font-mono text-base uppercase outline-none focus:border-[var(--brand-primary)] focus:bg-white sm:text-xs"
                        />
                      </label>
                      <div className="min-w-0 space-y-1">
                        <span className="block text-[11px] font-bold text-stone-600">نوع تخفیف</span>
                        <CustomSelect
                          value={couponType}
                          onChange={(val) => setCouponType(val as 'PERCENT' | 'FIXED')}
                          className="w-full"
                          buttonClassName="h-10 rounded-xl bg-white text-xs"
                          options={[
                            { value: 'PERCENT', label: 'درصدی (%)' },
                            { value: 'FIXED', label: 'مبلغ ثابت (تومان)' },
                          ]}
                        />
                      </div>
                      <label className="block min-w-0 space-y-1">
                        <span className="block text-[11px] font-bold text-stone-600">
                          مقدار ({couponType === 'PERCENT' ? '٪' : 'تومان'})
                        </span>
                        <input
                          type="number"
                          dir="ltr"
                          value={couponValue}
                          onChange={(e) => setCouponValue(e.target.value)}
                          placeholder="مثلاً 15"
                          className="h-10 w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 text-base outline-none focus:border-[var(--brand-primary)] focus:bg-white placeholder:text-right sm:text-xs"
                        />
                      </label>
                      <label className="block min-w-0 space-y-1">
                        <span className="block text-[11px] font-bold text-stone-600">شروع (اختیاری)</span>
                        <input
                          type="datetime-local"
                          dir="ltr"
                          value={couponStartsAt}
                          onChange={(event) => setCouponStartsAt(event.target.value)}
                          className="h-10 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 text-base outline-none focus:border-[var(--brand-primary)] focus:bg-white sm:text-xs"
                        />
                      </label>
                      <label className="block min-w-0 space-y-1">
                        <span className="block text-[11px] font-bold text-stone-600">انقضا (اختیاری)</span>
                        <input
                          type="datetime-local"
                          dir="ltr"
                          value={expiry}
                          onChange={(event) => setExpiry(event.target.value)}
                          className="h-10 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 text-base outline-none focus:border-[var(--brand-primary)] focus:bg-white sm:text-xs"
                        />
                      </label>
                      <label className="block min-w-0 space-y-1">
                        <span className="block text-[11px] font-bold text-stone-600">حداقل خرید (تومان)</span>
                        <input
                          type="number"
                          dir="ltr"
                          value={couponMinOrder}
                          onChange={(e) => setCouponMinOrder(e.target.value)}
                          placeholder="اختیاری"
                          className="h-10 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 text-base outline-none focus:border-[var(--brand-primary)] focus:bg-white placeholder:text-right sm:text-xs"
                        />
                      </label>
                      <label className="block min-w-0 space-y-1">
                        <span className="block text-[11px] font-bold text-stone-600">سقف تخفیف (تومان)</span>
                        <input
                          type="number"
                          dir="ltr"
                          value={couponMaxDiscount}
                          onChange={(e) => setCouponMaxDiscount(e.target.value)}
                          placeholder="اختیاری"
                          className="h-10 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 text-base outline-none focus:border-[var(--brand-primary)] focus:bg-white placeholder:text-right sm:text-xs"
                        />
                      </label>
                      <label className="block min-w-0 space-y-1">
                        <span className="block text-[11px] font-bold text-stone-600">سقف کل مصرف</span>
                        <input
                          type="number"
                          dir="ltr"
                          value={couponUsageLimit}
                          onChange={(e) => setCouponUsageLimit(e.target.value)}
                          placeholder="نامحدود"
                          className="h-10 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 text-base outline-none focus:border-[var(--brand-primary)] focus:bg-white placeholder:text-right sm:text-xs"
                        />
                      </label>
                      <label className="block min-w-0 space-y-1">
                        <span className="block text-[11px] font-bold text-stone-600">سقف هر مشتری</span>
                        <input
                          type="number"
                          dir="ltr"
                          value={couponPerUserLimit}
                          onChange={(e) => setCouponPerUserLimit(e.target.value)}
                          placeholder="نامحدود"
                          className="h-10 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 text-base outline-none focus:border-[var(--brand-primary)] focus:bg-white placeholder:text-right sm:text-xs"
                        />
                      </label>
                      <button
                        type="submit"
                        className="h-10 w-full cursor-pointer whitespace-nowrap rounded-xl bg-[var(--brand-primary)] px-5 text-xs font-bold text-white shadow-sm transition hover:bg-[var(--brand-primary-hover)] sm:col-span-2 xl:col-span-1 xl:w-auto"
                      >
                        ساخت کد تخفیف
                      </button>
                    </form>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                      {coupons.map((c) => (
                        <div key={c.id} className={`relative overflow-hidden rounded-3xl border bg-white p-4 shadow-2xs sm:p-5 ${c.isActive ? 'border-stone-200/80' : 'border-stone-200 opacity-65'}`}>
                          <div className={`absolute inset-y-0 right-0 w-1.5 ${c.isActive ? 'bg-[var(--brand-primary)]' : 'bg-stone-300'}`} />
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="break-all font-mono text-base font-black tracking-wider text-[var(--brand-primary)]">{c.code}</div>
                              <div className="mt-1 text-xs font-semibold text-stone-600">
                                {c.type === 'PERCENT' ? `${c.value}% تخفیف` : `${formatPrice(c.value)} تومان`}
                                {c.maxDiscount ? ` (سقف ${formatPrice(c.maxDiscount)})` : ''}
                              </div>
                              <div className="mt-1 flex flex-wrap gap-x-2 gap-y-0.5 text-[11px] text-stone-400">
                                <span>{c.usedCount}{c.usageLimit ? ` / ${c.usageLimit}` : ''} مصرف</span>
                                {c.perUserLimit ? <span>· سقف کاربر: {c.perUserLimit}</span> : null}
                                {c.minOrderAmount ? <span>· حداقل: {formatPrice(c.minOrderAmount)}</span> : null}
                              </div>
                            </div>
                            <div className="flex shrink-0 items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleToggleCouponActive(c)}
                                className={`cursor-pointer rounded-xl px-2.5 py-2 text-[10px] font-bold transition ${
                                  c.isActive
                                    ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                                    : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                                }`}
                              >
                                {c.isActive ? 'فعال' : 'غیرفعال'}
                              </button>
                              <button
                                type="button"
                                aria-label={`حذف کد ${c.code}`}
                                onClick={() => handleDeleteCoupon(c.id)}
                                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-500 transition hover:bg-rose-100"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {activeTab === 'home-builder' && token && (
                  <AdminHomeBuilderTab
                    settings={siteSettings}
                    settingsStatus={settingsStatus}
                    apiBase={API_BASE}
                    token={token}
                    canDelete={!previewContentOnly}
                    banners={banners}
                    redirects={redirects}
                    auditLogs={auditLogs}
                    orders={orders}
                    categories={categoriesList}
                    onRefresh={fetchAll}
                  />
                )}

                {activeTab === 'home-categories' && token && (
                  <AdminHomeCategoriesTab
                    settings={siteSettings}
                    settingsStatus={settingsStatus}
                    apiBase={API_BASE}
                    token={token}
                    categories={categoriesList}
                    onRefresh={fetchAll}
                  />
                )}

                {activeTab === 'theme-colors' && token && (
                  <AdminThemeTab
                    settings={siteSettings}
                    settingsStatus={settingsStatus}
                    apiBase={API_BASE}
                    token={token}
                    isAdmin={user?.role === 'ADMIN'}
                    onRefresh={fetchAll}
                  />
                )}

                {activeTab === 'virtual-try-on' && token && (
                  <AdminVirtualTryOnTab
                    settings={siteSettings}
                    settingsStatus={settingsStatus}
                    categories={categoriesList}
                    apiBase={API_BASE}
                    token={token}
                    isAdmin={user?.role === 'ADMIN'}
                    onRefresh={fetchAll}
                  />
                )}
                {activeTab === 'audit-logs' && (
                  <AdminAuditLogsTab
                    logs={auditLogs}
                    onRefresh={fetchAll}
                    refreshing={refreshing}
                  />
                )}
                {/* 10. SYSTEM: CMS BANNERS, 301 REDIRECTS, PARSIK & AUDIT LOGS */}
                {(activeTab === 'banners' || activeTab === 'system') && token && (
                  <AdminSystemTab
                    canDelete={!previewContentOnly}
                    banners={banners}
                    redirects={redirects}
                    auditLogs={auditLogs}
                    orders={orders}
                    apiBase={API_BASE}
                    token={token}
                    onRefresh={fetchAll}
                    view={activeTab === 'banners' ? 'banners' : 'system'}
                  />
                )}

                {/* 11. CATEGORIES & CATEGORY SEO */}
                {activeTab === 'categories-seo' && token && (
                  <AdminCategoriesSeoTab
                    canDelete={!previewContentOnly}
                    categories={categoriesList}
                    apiBase={API_BASE}
                    token={token}
                    onRefresh={fetchAll}
                    categoryToOpen={categoryToOpen}
                    onCategoryOpened={clearCategoryToOpen}
                  />
                )}

                {/* 11a. SEO TAGS & LANDING PAGES */}
                {activeTab === 'tags-seo' && token && (
                  <AdminTagsSeoTab apiBase={API_BASE} token={token} onCountChange={setTagsCount} />
                )}

                {/* 11b. PRODUCT ATTRIBUTES & VALUES */}
                {activeTab === 'attributes' && token && (
                  <AdminAttributesTab
                    attributes={attributesList}
                    apiBase={API_BASE}
                    token={token}
                    onRefresh={fetchAll}
                  />
                )}

                {/* 12. GLOBAL SEO STUDIO */}
                {activeTab === 'seo-studio' && token && (
                  <AdminSeoStudioTab
                    settings={siteSettings}
                    settingsStatus={settingsStatus}
                    onRetrySettings={() => void loadSections(['settings'], { force: true })}
                    redirects={redirects}
                    apiBase={API_BASE}
                    token={token}
                    onRefresh={fetchAll}
                    onSaved={(key, value) => {
                      setSiteSettings((current) => ({ ...current, [key]: value }));
                    }}
                  />
                )}

                {activeTab === 'media' && token && !previewContentOnly && <MediaLibrary apiBase={API_BASE} token={token} />}

                {/* 13. MAGAZINE BLOG CMS & SEO */}
                {activeTab === 'magazine-cms' && token && (
                  <AdminMagazineCmsTab
                    canDelete={!previewContentOnly}
                    posts={blogPosts}
                    apiBase={API_BASE}
                    token={token}
                    onRefresh={fetchAll}
                    articleToOpen={articleToOpen}
                    onArticleOpened={clearArticleToOpen}
                  />
                )}

                {activeTab === 'page-content' && token && (
                  <AdminPageContentTab
                    initialPage={initialPage}
                    settings={siteSettings}
                    status={settingsStatus}
                    apiBase={API_BASE}
                    token={token}
                    onSaved={(key, value) => setSiteSettings((current) => ({ ...current, [key]: value }))}
                  />
                )}

                {/* 14. FULL SITE SETTINGS & VIDEOS */}
                {activeTab === 'shipping' && token && (
                  <ShippingTab
                    settings={siteSettings}
                    settingsStatus={settingsStatus}
                    onRetrySettings={() => void loadSections(['settings'], { force: true })}
                    apiBase={API_BASE}
                    token={token}
                    onSaved={shipping => setSiteSettings(current => ({ ...current, shipping }))}
                  />
                )}
                {activeTab === 'ux-settings' && token && (
                  <AdminUxSettingsTab
                    settings={siteSettings}
                    settingsStatus={settingsStatus}
                    apiBase={API_BASE}
                    token={token}
                    isAdmin={user?.role === 'ADMIN'}
                    onRefresh={fetchAll}
                    onOpenHomeCategories={() => {
                      const url = new URL(window.location.href);
                      url.searchParams.set('tab', 'home-builder');
                      url.searchParams.set('hbTab', 'categories');
                      window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash);
                      setActiveTab('home-builder');
                    }}
                  />
                )}
                {activeTab === 'auth-settings' && token && (
                  <AdminAuthSettingsTab
                    settings={siteSettings}
                    settingsStatus={settingsStatus}
                    apiBase={API_BASE}
                    token={token}
                    isAdmin={user?.role === 'ADMIN'}
                    onRefresh={fetchAll}
                    onOpenUxSettings={() => setActiveTab('ux-settings')}
                    onOpenSmsSettings={() => setActiveTab('sms-settings')}
                  />
                )}
                {activeTab === 'security-settings' && token && (
                  <AdminSecurityTab
                    apiBase={API_BASE}
                    token={token}
                    isAdmin={user?.role === 'ADMIN'}
                  />
                )}
                {activeTab === 'maintenance' && token && (
                  <AdminMaintenanceTab
                    settings={siteSettings}
                    settingsStatus={settingsStatus}
                    apiBase={API_BASE}
                    token={token}
                    onSaved={(key, value) => {
                      setSiteSettings((current) => ({ ...current, [key]: value }));
                    }}
                  />
                )}
                {activeTab === 'sms-settings' && token && (
                  <AdminSmsSettingsTab
                    settings={siteSettings}
                    settingsStatus={settingsStatus}
                    apiBase={API_BASE}
                    token={token}
                    isAdmin={user?.role === 'ADMIN'}
                    onRefresh={fetchAll}
                  />
                )}
                {activeTab === 'growth-system' && token && (
                  <AdminGrowthSystemTab
                    settings={siteSettings}
                    settingsStatus={settingsStatus}
                    apiBase={API_BASE}
                    token={token}
                    isAdmin={user?.role === 'ADMIN'}
                    onRefresh={fetchAll}
                  />
                )}
                {activeTab === 'parsik-settings' && token && (
                  <AdminParsikTab
                    settings={siteSettings}
                    settingsStatus={settingsStatus}
                    orders={orders}
                    apiBase={API_BASE}
                    token={token}
                    isAdmin={user?.role === 'ADMIN'}
                    onRefresh={fetchAll}
                  />
                )}
                {activeTab === 'sepehr-settings' && token && (
                  <AdminSepehrPayTab
                    settings={siteSettings}
                    settingsStatus={settingsStatus}
                    onRetrySettings={() => void loadSections(['settings'], { force: true })}
                    apiBase={API_BASE}
                    token={token}
                    isAdmin={user?.role === 'ADMIN'}
                    onRefresh={fetchAll}
                    onSaved={(key, value) => {
                      setSiteSettings((current) => ({ ...current, [key]: value }));
                    }}
                  />
                )}
                {activeTab === 'site-settings' && token && (
                  <AdminSiteSettingsTab
                    settings={siteSettings}
                    settingsStatus={settingsStatus}
                    videos={videosList}
                    apiBase={API_BASE}
                    token={token}
                    onRefresh={fetchAll}
                    mode="settings"
                  />
                )}

                {activeTab === 'header-settings' && token && (
                  <AdminHeaderSettingsTab
                    settings={siteSettings}
                    settingsStatus={settingsStatus}
                    apiBase={API_BASE}
                    token={token}
                    onRefresh={fetchAll}
                  />
                )}

                {activeTab === 'footer-settings' && token && (
                  <AdminSiteSettingsTab
                    settings={siteSettings}
                    settingsStatus={settingsStatus}
                    videos={videosList}
                    apiBase={API_BASE}
                    token={token}
                    onRefresh={fetchAll}
                    mode="footer"
                  />
                )}

                {activeTab === 'videos' && token && (
                  <AdminSiteSettingsTab
                    settings={siteSettings}
                    videos={videosList}
                    apiBase={API_BASE}
                    token={token}
                    onRefresh={fetchAll}
                    mode="videos"
                  />
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Edit Product SEO Modal */}

      {(showAddProduct || editingProd) && token && (
        <ProductEditorModal
          product={editingProd}
          allProducts={products}
          seoSettings={siteSettings.seo}
          onSeoSaved={(nextSeo) => {
            setSiteSettings((current) => ({ ...current, seo: nextSeo }));
          }}
          categories={categoriesList}
          attributes={attributesList}
          apiBase={API_BASE}
          token={token}
          canManageMedia={!previewContentOnly}
          onClose={() => {
            setShowAddProduct(false);
            setEditingProd(null);
          }}
          onSaved={fetchAll}
        />
      )}

      {/* Printable Invoice / Postal Label Modal */}
      {printState && (
        <PrintOrderModal
          order={printState.order}
          mode={printState.mode}
          onClose={() => setPrintState(null)}
        />
      )}

      {bulkPrintMode && selectedOrderIds.length > 0 && (
        <BulkPrintModal
          orders={filteredOrders.filter((o) => selectedOrderIds.includes(o.id))}
          mode={bulkPrintMode}
          onClose={() => setBulkPrintMode(null)}
        />
      )}

      {/* Full Order Editor Modal */}
      {editingOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-3xl border border-stone-200 bg-white p-4 shadow-2xl sm:p-6">
            <div className="mb-4 flex items-center justify-between border-b border-stone-100 pb-3">
              <div>
                <h3 className="text-base font-black text-stone-900">ویرایش سفارش</h3>
                <p className="font-mono text-xs text-stone-500">{editingOrder.orderNumber}</p>
              </div>
              <button
                type="button"
                aria-label="بستن"
                onClick={() => setEditingOrder(null)}
                className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-stone-200 text-stone-500 hover:bg-stone-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <label className="mb-1 block font-bold text-stone-700">وضعیت سفارش</label>
                <CustomSelect
                  value={orderEditForm.status}
                  onChange={(val) => setOrderEditForm((f) => ({ ...f, status: val }))}
                  options={Object.entries(ORDER_STATUS_LABELS).map(([k, v]) => ({ value: k, label: v.label }))}
                />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-bold text-stone-700">کد رهگیری پستی</label>
                  <input
                    value={orderEditForm.trackingCode}
                    onChange={(e) => setOrderEditForm((f) => ({ ...f, trackingCode: e.target.value }))}
                    dir="ltr"
                    className="h-10 w-full rounded-xl border border-stone-200 px-3 font-mono text-base outline-none focus:border-[var(--brand-primary)] sm:text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-stone-700">وضعیت/شماره فاکتور پارسیک</label>
                  <input
                    value={orderEditForm.accountingSyncStatus}
                    onChange={(e) => setOrderEditForm((f) => ({ ...f, accountingSyncStatus: e.target.value }))}
                    dir="ltr"
                    placeholder="SENT:278"
                    className="h-10 w-full rounded-xl border border-stone-200 px-3 font-mono text-base outline-none focus:border-[var(--brand-primary)] sm:text-xs"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block font-bold text-stone-700">هزینه ارسال</label>
                  <input
                    type="number"
                    value={orderEditForm.shippingCost}
                    onChange={(e) => setOrderEditForm((f) => ({ ...f, shippingCost: e.target.value }))}
                    className="h-10 w-full rounded-xl border border-stone-200 px-3 text-base outline-none focus:border-[var(--brand-primary)] sm:text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-stone-700">تخفیف</label>
                  <input
                    type="number"
                    value={orderEditForm.discountAmount}
                    onChange={(e) => setOrderEditForm((f) => ({ ...f, discountAmount: e.target.value }))}
                    className="h-10 w-full rounded-xl border border-stone-200 px-3 text-base outline-none focus:border-[var(--brand-primary)] sm:text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-stone-700">مبلغ پرداختی</label>
                  <input
                    type="number"
                    value={orderEditForm.totalAmount}
                    onChange={(e) => setOrderEditForm((f) => ({ ...f, totalAmount: e.target.value }))}
                    className="h-10 w-full rounded-xl border border-stone-200 px-3 text-base outline-none focus:border-[var(--brand-primary)] sm:text-xs"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block font-bold text-stone-700">یادداشت مشتری / سفارش</label>
                <textarea
                  rows={2}
                  value={orderEditForm.customerNote}
                  onChange={(e) => setOrderEditForm((f) => ({ ...f, customerNote: e.target.value }))}
                  className="w-full rounded-xl border border-stone-200 p-3 outline-none focus:border-[var(--brand-primary)]"
                />
              </div>
            </div>
            <div className="mt-5 flex items-center justify-end gap-2 border-t border-stone-100 pt-4">
              <button
                type="button"
                onClick={() => setEditingOrder(null)}
                className="cursor-pointer rounded-xl border border-stone-200 px-4 py-2 text-xs font-bold text-stone-700 hover:bg-stone-100"
              >
                انصراف
              </button>
              <button
                type="button"
                disabled={savingOrderEdit}
                onClick={() => void handleSaveOrderEdit()}
                className="cursor-pointer rounded-xl bg-[var(--brand-primary)] px-5 py-2 text-xs font-bold text-white shadow-sm hover:bg-[var(--brand-primary-hover)] disabled:opacity-60"
              >
                {savingOrderEdit ? 'در حال ذخیره…' : 'ذخیره تغییرات'}
              </button>
            </div>
          </div>
        </div>
      )}
      {editingCustomer && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          onClick={() => setEditingCustomer(null)}
        >
          <div
            className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-3xl border border-stone-200 bg-white p-4 shadow-2xl sm:p-6"
            dir="rtl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between border-b border-stone-100 pb-3">
              <div>
                <h3 className="text-base font-black text-stone-900">ویرایش اطلاعات کاربر</h3>
                <p className="font-mono text-[11px] text-stone-500" dir="ltr">{editingCustomer.phone}</p>
              </div>
              <button
                type="button"
                aria-label="بستن"
                onClick={() => setEditingCustomer(null)}
                className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl text-stone-400 hover:bg-stone-100 hover:text-stone-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold text-stone-600">نام</label>
                <input
                  value={customerEditForm.firstName}
                  onChange={(e) => setCustomerEditForm((p) => ({ ...p, firstName: e.target.value }))}
                  className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-base font-bold outline-none focus:border-[var(--brand-primary)] focus:bg-white sm:text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-stone-600">نام خانوادگی</label>
                <input
                  value={customerEditForm.lastName}
                  onChange={(e) => setCustomerEditForm((p) => ({ ...p, lastName: e.target.value }))}
                  className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-base font-bold outline-none focus:border-[var(--brand-primary)] focus:bg-white sm:text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-stone-600">شماره موبایل</label>
                <input
                  dir="ltr"
                  value={customerEditForm.phone}
                  onChange={(e) => setCustomerEditForm((p) => ({ ...p, phone: e.target.value }))}
                  className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 font-mono text-base font-bold outline-none focus:border-[var(--brand-primary)] focus:bg-white sm:text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-stone-600">ایمیل (اختیاری)</label>
                <input
                  dir="ltr"
                  value={customerEditForm.email}
                  onChange={(e) => setCustomerEditForm((p) => ({ ...p, email: e.target.value }))}
                  className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-base outline-none focus:border-[var(--brand-primary)] focus:bg-white sm:text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-stone-600">نقش کاربری</label>
                <CustomSelect
                  value={customerEditForm.role}
                  onChange={(val) =>
                    setCustomerEditForm((p) => ({ ...p, role: val as AdminCustomer['role'] }))
                  }
                  buttonClassName="rounded-xl py-2 text-xs"
                  options={[
                    { value: 'CUSTOMER', label: 'مشتری (CUSTOMER)' },
                    { value: 'STAFF', label: 'اپراتور/انبار (STAFF)' },
                    { value: 'ADMIN', label: 'مدیر کل (ADMIN)' },
                  ]}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-stone-600">قد پیشنهادی</label>
                <input
                  value={customerEditForm.recommendedSize}
                  onChange={(e) => setCustomerEditForm((p) => ({ ...p, recommendedSize: e.target.value }))}
                  placeholder="مثلاً 170"
                  className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-base outline-none focus:border-[var(--brand-primary)] focus:bg-white sm:text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-stone-600">موجودی کیف پول (تومان)</label>
                <input
                  type="number"
                  min={0}
                  value={customerEditForm.walletBalance}
                  onChange={(e) => setCustomerEditForm((p) => ({ ...p, walletBalance: e.target.value }))}
                  className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-base font-bold outline-none focus:border-[var(--brand-primary)] focus:bg-white sm:text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-stone-600">امتیاز باشگاه</label>
                <input
                  type="number"
                  min={0}
                  value={customerEditForm.loyaltyPoints}
                  onChange={(e) => setCustomerEditForm((p) => ({ ...p, loyaltyPoints: e.target.value }))}
                  className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-base font-bold outline-none focus:border-[var(--brand-primary)] focus:bg-white sm:text-xs"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-bold text-stone-600">رمز عبور جدید (اختیاری - حداقل ۶ کاراکتر)</label>
                <input
                  type="password"
                  dir="ltr"
                  value={customerEditForm.password}
                  onChange={(e) => setCustomerEditForm((p) => ({ ...p, password: e.target.value }))}
                  placeholder="اگر نمی‌خواهید تغییر کند خالی بگذارید"
                  className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-base outline-none focus:border-[var(--brand-primary)] focus:bg-white sm:text-xs"
                />
              </div>
            </div>
            <div className="mt-5 flex items-center justify-end gap-2 border-t border-stone-100 pt-4">
              <button
                type="button"
                onClick={() => setEditingCustomer(null)}
                className="cursor-pointer rounded-xl border border-stone-200 px-4 py-2 text-xs font-bold text-stone-700 hover:bg-stone-100"
              >
                انصراف
              </button>
              <button
                type="button"
                disabled={savingCustomerEdit}
                onClick={() => void handleSaveCustomerEdit()}
                className="cursor-pointer rounded-xl bg-[var(--brand-primary)] px-5 py-2 text-xs font-bold text-white shadow-sm hover:bg-[var(--brand-primary-hover)] disabled:opacity-60"
              >
                {savingCustomerEdit ? 'در حال ذخیره…' : 'ذخیره تغییرات'}
              </button>
            </div>
          </div>
        </div>
      )}
      <ConfirmDialog
        open={Boolean(confirmState)}
        title={confirmState?.title || ''}
        description={confirmState?.description || ''}
        confirmLabel={confirmState?.confirmLabel}
        danger={confirmState?.danger ?? true}
        loading={confirmBusy}
        onCancel={() => !confirmBusy && setConfirmState(null)}
        onConfirm={async () => {
          const invoked = confirmState;
          if (!invoked || confirmBusy) return;
          setConfirmBusy(true);
          try {
            await invoked.onConfirm();
          } catch (err) {
            toast.error(err instanceof Error && err.message ? err.message : 'اجرای عملیات با خطا مواجه شد.');
          } finally {
            setConfirmBusy(false);
            setConfirmState((prev) => (prev === invoked ? null : prev));
          }
        }}
      />
    </div>
  );
}
