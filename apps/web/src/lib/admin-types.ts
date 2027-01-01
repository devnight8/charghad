import type { EditKind } from './admin-edit';
import type { PrintableOrder } from '@/components/admin/PrintOrderModal';
import type { AdminProductEditorData } from '@/components/admin/ProductEditorModal';

export type AdminTab =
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

export const ALL_ADMIN_TABS: readonly AdminTab[] = [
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

export interface StatsData {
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

export interface AnalyticsData {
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

export interface AdminOrder extends PrintableOrder {
  status: string;
  walletUsed?: number;
  refundedAmount?: number;
  paidFullyByWallet?: boolean;
  customerNote?: string | null;
  accountingSyncStatus?: string;
}

export interface AdminCustomer {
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

export interface AdminReview {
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

export interface AdminCoupon {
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

export type AdminProduct = AdminProductEditorData;

export const ORDER_STATUS_LABELS: Record<string, { label: string; color: string; dot: string }> = {
  PENDING_PAYMENT: { label: 'در انتظار پرداخت', color: 'bg-amber-50 text-amber-800 border-amber-200', dot: 'bg-amber-500' },
  PAID: { label: 'پرداخت شده', color: 'bg-sky-50 text-sky-700 border-sky-200', dot: 'bg-sky-500' },
  PROCESSING: { label: 'در حال آماده‌سازی', color: 'bg-indigo-50 text-indigo-700 border-indigo-200', dot: 'bg-indigo-500' },
  SHIPPED: { label: 'تحویل به پست', color: 'bg-purple-50 text-purple-700 border-purple-200', dot: 'bg-purple-500' },
  DELIVERED: { label: 'تحویل شده', color: 'bg-emerald-50 text-emerald-700 border-emerald-200', dot: 'bg-emerald-500' },
  CANCELLED: { label: 'لغو شده', color: 'bg-rose-50 text-rose-700 border-rose-200', dot: 'bg-rose-500' },
  REFUNDED: { label: 'مرجوع شده', color: 'bg-stone-100 text-stone-700 border-stone-200', dot: 'bg-stone-500' },
};

export type StorefrontEdit = { kind: EditKind; slug: string };
