'use client';

import { clientApiUrl as API_URL } from '@/lib/client-api-url';
import { clearAdminCacheDb } from '@/lib/admin-cache';

import { recommendChadorSize } from '@charghad/shared';
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';

export interface AuthUser {
  id: string;
  phone: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  role: 'CUSTOMER' | 'ADMIN' | 'STAFF';
  previewPageEditor?: boolean;
  walletBalance?: number;
  loyaltyPoints?: number;
  heightCm?: number | null;
  recommendedSize?: string | null;
  fitPreference?: string | null;
  preferredStyle?: string | null;
}

export interface UserAddress {
  id: string;
  title: string;
  recipientName: string;
  recipientPhone: string;
  province: string;
  city: string;
  postalCode: string;
  fullAddress: string;
  isDefault: boolean;
}

export type LocalOrderStatus =
  | 'PENDING_PAYMENT'
  | 'PAID'
  | 'PROCESSING'
  | 'SHIPPED'
  | 'DELIVERED'
  | 'CANCELLED';

export interface LocalOrder {
  id: string;
  orderNumber: string;
  createdAt: string;
  status: LocalOrderStatus;
  subtotal: number;
  discountAmount: number;
  shippingCost: number;
  totalAmount: number;
  paymentGateway: string;
  shippingMethod: string;
  trackingCode?: string;
  address: UserAddress;
  items: {
    productId: string;
    title: string;
    variantLabel?: string;
    quantity: number;
    unitPrice: number;
    imageUrl?: string;
  }[];
}

interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  addresses: UserAddress[];
  orders: LocalOrder[];
  wishlistIds: string[];
  wishlistProducts: SavedProduct[];
  sendOtp: (phone: string, allowLocal?: boolean) => Promise<{ ok: boolean; devCode?: string }>;
  verifyOtp: (phone: string, code: string, allowLocal?: boolean, onVerified?: () => Promise<void>) => Promise<boolean>;
  loginWithPassword: (phone: string, password: string) => Promise<boolean>;
  registerWithPassword: (data: { phone: string; password: string; firstName?: string; lastName?: string }) => Promise<boolean>;
  sendPreviewOtp: (phone: string) => Promise<boolean>;
  verifyPreviewOtp: (phone: string, code: string, onVerified?: () => Promise<void>) => Promise<boolean>;
  finishPreviewGitHubLogin: () => Promise<boolean>;
  updateProfile: (data: { firstName?: string; lastName?: string; email?: string }) => Promise<boolean>;
  saveSizeProfile: (data: {
    heightCm: number;
    fitPreference: string;
    preferredStyle: string;
  }) => Promise<string | null>;
  refreshProfile: () => Promise<void>;
  logout: () => void;
  addAddress: (addr: Omit<UserAddress, 'id'>) => Promise<UserAddress | null>;
  updateAddress: (id: string, addr: Omit<UserAddress, 'id'>) => Promise<UserAddress | null>;
  removeAddress: (id: string) => Promise<void>;
  toggleWishlist: (productId: string, title?: string, product?: SavedProduct) => void;
  createLocalOrder: (order: Omit<LocalOrder, 'id' | 'orderNumber' | 'createdAt'>) => LocalOrder;
  updateOrderStatus: (orderId: string, status: LocalOrderStatus, trackingCode?: string) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const USER_KEY = 'charghad_user_v1';
const ADDR_KEY = 'charghad_addresses_v1';
const ORDERS_KEY = 'charghad_orders_v1';
type SavedProduct = Pick<import('@/lib/catalog').StoreProduct, 'id' | 'title' | 'slug' | 'imageUrl' | 'basePrice'>;
const WISHLIST_KEY = 'charghad_wishlist_v1';
const wishlistKeyFor = (userId?: string | null) => `${WISHLIST_KEY}:${userId || 'guest'}`;
const isRealToken = (tok: string | null | undefined): tok is string => Boolean(tok && !tok.startsWith('dev-jwt-'));
const PREVIEW_ENABLED = process.env.NEXT_PUBLIC_PREVIEW === 'true';

const DEFAULT_ADDRESSES: UserAddress[] = [
  {
    id: 'addr-default-1',
    title: 'منزل',
    recipientName: 'زهرا محمدی',
    recipientPhone: '09123456789',
    province: 'خوزستان',
    city: 'اهواز',
    postalCode: '6133512345',
    fullAddress: 'کیانپارس، خیابان اصلی، پلاک ۴۲، واحد ۳',
    isDefault: true,
  },
];

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const profileRevision = useRef(0);
  const activeToken = useRef<string | null>(null);
  const syncedWishlistToken = useRef<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [addresses, setAddresses] = useState<UserAddress[]>(DEFAULT_ADDRESSES);
  const [orders, setOrders] = useState<LocalOrder[]>([]);
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [wishlistProducts, setWishlistProducts] = useState<SavedProduct[]>([]);
  const [pendingOtp, setPendingOtp] = useState<{ phone: string; code: string } | null>(null);

  useEffect(() => {
    function readSession() {
      try {
        const savedUser = localStorage.getItem(USER_KEY);
        const session = savedUser ? JSON.parse(savedUser) : null;
        const nextToken = session?.token ?? null;
        activeToken.current = nextToken;
        setToken(nextToken);
        setUser(session?.user ?? null);
      } catch {
        // Keep the in-memory session if browser storage is unavailable.
      }
    }

    function syncSession(event: StorageEvent) {
      if (event.key === USER_KEY || event.key === null) readSession();
    }

    readSession();
    window.addEventListener('storage', syncSession);
    try {
      const savedAddr = localStorage.getItem(ADDR_KEY);
      if (savedAddr) setAddresses(JSON.parse(savedAddr));
      const savedOrders = localStorage.getItem(ORDERS_KEY);
      if (savedOrders) setOrders(JSON.parse(savedOrders));
      const savedUser = localStorage.getItem(USER_KEY);
      const session = savedUser ? JSON.parse(savedUser) : null;
      const uid: string | null = session?.user?.id ?? null;
      const wKey = wishlistKeyFor(uid);
      const savedWish = localStorage.getItem(wKey) ?? (!uid ? localStorage.getItem(WISHLIST_KEY) : null);
      if (savedWish) {
        const parsed = JSON.parse(savedWish);
        if (Array.isArray(parsed)) setWishlistIds(parsed.map(String));
      }
      const products = localStorage.getItem(wKey + '_products') ?? (!uid ? localStorage.getItem(WISHLIST_KEY + '_products') : null);
      if (products) {
        const parsedProducts = JSON.parse(products);
        if (Array.isArray(parsedProducts)) setWishlistProducts(parsedProducts);
      }
    } catch {
      // Ignore storage read errors
    } finally {
      setIsLoading(false);
    }
    return () => window.removeEventListener('storage', syncSession);
  }, []);

  const persistUser = useCallback((nextUser: AuthUser | null, nextToken: string | null) => {
    activeToken.current = nextToken;
    setUser(nextUser);
    setToken(nextToken);
    try {
      if (nextUser) {
        localStorage.setItem(USER_KEY, JSON.stringify({ user: nextUser, token: nextToken }));
      } else {
        localStorage.removeItem(USER_KEY);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    if (!token) return;
    let active = true;
    fetch(`${API_URL}/auth/me`, {
      cache: 'no-store',
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(async (res) => {
        if (!active) return;
        if (res.status === 401) {
          persistUser(null, null);
          return;
        }
        if (res.ok) {
          const profile = await res.json();
          if (active && profile?.id) persistUser(profile, token);
        }
      })
      .catch(() => {
        // Keep current session if API is temporarily offline
      });
    return () => { active = false; };
  }, [token, persistUser]);

  // Sync authenticated user's wishlist with Laravel and merge guest items once without bleeding across accounts.
  useEffect(() => {
    if (!isRealToken(token) || !user?.id) {
      syncedWishlistToken.current = null;
      return;
    }
    if (syncedWishlistToken.current === token) return;
    syncedWishlistToken.current = token;
    const sessionToken = token;
    const userKey = wishlistKeyFor(user.id);
    let active = true;

    const syncWishlist = async () => {
      try {
        const headers = { Authorization: `Bearer ${sessionToken}`, Accept: 'application/json' };
        const res = await fetch(`${API_URL}/wishlist`, { headers, cache: 'no-store' });
        if (!res.ok || !active || activeToken.current !== sessionToken) return;
        const rows = (await res.json()) as Array<{
          productId: string;
          product?: { id?: string; title?: string; slug?: string; basePrice?: number; images?: { url: string }[] } | null;
        }>;
        const serverList = Array.isArray(rows) ? rows : [];
        const serverIds = serverList.map((r) => String(r.productId));

        // Read guest wishlist before clearing; ONLY clear guest storage after server confirms merge.
        let guestIds: string[] = [];
        try {
          const rawGuest = localStorage.getItem(wishlistKeyFor(null)) ?? localStorage.getItem(WISHLIST_KEY);
          if (rawGuest) {
            const parsed = JSON.parse(rawGuest);
            if (Array.isArray(parsed)) guestIds = parsed.map(String).filter((id) => /^\d+$/.test(id));
          }
        } catch {
          // ignore storage errors
        }

        const missingOnServer = guestIds.filter((id) => !serverIds.includes(id));
        if (missingOnServer.length > 0) {
          const mergeRes = await fetch(`${API_URL}/wishlist/merge`, {
            method: 'POST',
            headers: { ...headers, 'Content-Type': 'application/json' },
            body: JSON.stringify({ productIds: missingOnServer }),
          }).catch(() => null);
          if (!active || activeToken.current !== sessionToken) return;
          if (mergeRes && mergeRes.ok) {
            try {
              localStorage.removeItem(wishlistKeyFor(null));
              localStorage.removeItem(wishlistKeyFor(null) + '_products');
              localStorage.removeItem(WISHLIST_KEY);
              localStorage.removeItem(WISHLIST_KEY + '_products');
            } catch {
              // ignore storage errors
            }
            const refreshedRows = (await mergeRes.json()) as typeof serverList;
            if (Array.isArray(refreshedRows)) {
              const ids = refreshedRows.map((r) => String(r.productId));
              const mapped: SavedProduct[] = refreshedRows
                .filter((r) => r.product && r.product.id)
                .map((r) => ({
                  id: String(r.product!.id),
                  title: r.product!.title || 'محصول',
                  slug: r.product!.slug || '',
                  imageUrl: r.product!.images?.[0]?.url || '',
                  basePrice: Number(r.product!.basePrice) || 0,
                }));
              setWishlistIds(ids);
              setWishlistProducts(mapped);
              try {
                localStorage.setItem(userKey, JSON.stringify(ids));
                localStorage.setItem(userKey + '_products', JSON.stringify(mapped));
              } catch {
                // ignore
              }
              return;
            }
          }
        } else if (guestIds.length > 0) {
          try {
            localStorage.removeItem(wishlistKeyFor(null));
            localStorage.removeItem(wishlistKeyFor(null) + '_products');
            localStorage.removeItem(WISHLIST_KEY);
            localStorage.removeItem(WISHLIST_KEY + '_products');
          } catch {
            // ignore storage errors
          }
        }

        const mapped: SavedProduct[] = serverList
          .filter((r) => r.product && r.product.id)
          .map((r) => ({
            id: String(r.product!.id),
            title: r.product!.title || 'محصول',
            slug: r.product!.slug || '',
            imageUrl: r.product!.images?.[0]?.url || '',
            basePrice: Number(r.product!.basePrice) || 0,
          }));
        setWishlistIds(serverIds);
        setWishlistProducts(mapped);
        try {
          localStorage.setItem(userKey, JSON.stringify(serverIds));
          localStorage.setItem(userKey + '_products', JSON.stringify(mapped));
        } catch {
          // ignore
        }
      } catch {
        // Keep local cache when temporarily offline
      }
    };

    void syncWishlist();
    return () => { active = false; };
  }, [token, user?.id]);

  function isCurrentSession(sessionToken: string | null) {
    if (!sessionToken || activeToken.current !== sessionToken) return false;
    try {
      const saved = localStorage.getItem(USER_KEY);
      return Boolean(saved && JSON.parse(saved).token === sessionToken);
    } catch {
      return true;
    }
  }

  const sendOtp = async (phone: string, allowLocal = false): Promise<{ ok: boolean; devCode?: string }> => {
    const canFallback = allowLocal && process.env.NODE_ENV !== 'production';
    if (!/^09\d{9}$/.test(phone)) {
      toast.error('شماره موبایل معتبر نیست (مثال: 09123456789)');
      return { ok: false };
    }

    try {
      const res = await fetch(`${API_URL}/auth/otp/send`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone }),
      });
      if (res.ok) {
        const data = await res.json();
        setPendingOtp(canFallback ? { phone, code: data.devCode || '123456' } : null);
        toast.success('کد تایید ارسال شد', {
          description: data.devCode ? `کد تست محیط توسعه: ${data.devCode}` : undefined,
        });
        return { ok: true, devCode: data.devCode };
      }
      if (!canFallback) {
        const error = await res.json().catch(() => ({}));
        toast.error(typeof error.message === 'string' ? error.message : 'ارسال کد تأیید انجام نشد');
        return { ok: false };
      }
    } catch {
      // Fallback only in non-production local dev when API is offline
    }

    if (!canFallback) {
      toast.error('اتصال به سامانهٔ ورود برقرار نشد');
      return { ok: false };
    }

    const fallbackCode = '123456';
    setPendingOtp({ phone, code: fallbackCode });
    toast.success('کد تایید به شماره شما ارسال شد', {
      description: `کد تست محیط لوکال: ${fallbackCode}`,
    });
    return { ok: true, devCode: fallbackCode };
  };

  const verifyOtp = async (phone: string, code: string, allowLocal = false, onVerified?: () => Promise<void>): Promise<boolean> => {
    const canFallback = allowLocal && process.env.NODE_ENV !== 'production';
    if (code.trim().length !== 6) {
      toast.error('کد تایید باید ۶ رقم باشد');
      return false;
    }

    try {
      const res = await fetch(`${API_URL}/auth/otp/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, code }),
      });
      if (res.ok) {
        const data = await res.json();
        await onVerified?.();
        persistUser(data.user, data.accessToken);
        toast.success('ورود شما با موفقیت انجام شد');
        return true;
      }
      if (!canFallback) {
        const error = await res.json().catch(() => ({}));
        toast.error(typeof error.message === 'string' ? error.message : 'کد تایید نامعتبر است');
        return false;
      }
    } catch {
      // Fallback only in non-production local dev
    }

    if (!canFallback) {
      toast.error('اتصال به سامانهٔ ورود برقرار نشد');
      return false;
    }

    if (pendingOtp && pendingOtp.phone === phone && (code === pendingOtp.code || code === '123456')) {
      const devAdminPhone = process.env.NEXT_PUBLIC_DEV_ADMIN_PHONE || '';
      const isAdminPhone = Boolean(devAdminPhone && phone === devAdminPhone);
      const localUser: AuthUser = {
        id: `usr-${phone}`,
        phone,
        firstName: isAdminPhone ? 'مدیر' : 'کاربر',
        lastName: isAdminPhone ? 'چارقد' : 'گرامی',
        role: isAdminPhone ? 'ADMIN' : 'CUSTOMER',
      };
      await onVerified?.();
      persistUser(localUser, `dev-jwt-${Date.now()}`);
      toast.success(
        isAdminPhone ? 'خوش آمدید مدیر چارقد! (دسترسی پنل ادمین فعال است)' : 'با موفقیت وارد شدید',
      );
      return true;
    }

    toast.error('کد تایید اشتباه است (کد تست: 123456)');
    return false;
  };

  const loginWithPassword = async (phone: string, password: string): Promise<boolean> => {
    try {
      const res = await fetch(`${API_URL}/auth/password/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ phone, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.accessToken && data.user) {
        persistUser(data.user, data.accessToken);
        toast.success('با موفقیت وارد شدید');
        return true;
      }
      const message = Array.isArray(data.message) ? data.message[0] : data.message;
      toast.error(typeof message === 'string' ? message : 'شماره موبایل یا رمز عبور اشتباه است.');
      return false;
    } catch {
      toast.error('اتصال به سامانهٔ ورود برقرار نشد');
      return false;
    }
  };

  const registerWithPassword = async (payload: {
    phone: string;
    password: string;
    firstName?: string;
    lastName?: string;
  }): Promise<boolean> => {
    try {
      const res = await fetch(`${API_URL}/auth/password/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.accessToken && data.user) {
        persistUser(data.user, data.accessToken);
        toast.success('حساب کاربری شما با موفقیت ساخته شد');
        return true;
      }
      const message = Array.isArray(data.message) ? data.message[0] : data.message;
      toast.error(typeof message === 'string' ? message : 'ثبت‌نام انجام نشد.');
      return false;
    } catch {
      toast.error('اتصال به سامانهٔ ثبت‌نام برقرار نشد');
      return false;
    }
  };

  const requestPreviewOtp = async (action: 'send' | 'verify', body: { phone: string; code?: string }) => {
    if (!PREVIEW_ENABLED) return undefined;
    try {
      const res = await fetch(`${API_URL}/auth/preview-otp/${action}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (res.ok) return data;
      const message = Array.isArray(data.message) ? data.message[0] : data.message;
      toast.error(typeof message === 'string' ? message : 'درخواست ورود تستی انجام نشد');
    } catch {
      toast.error('اتصال به سامانهٔ ورود تستی برقرار نشد');
    }
  };

  const sendPreviewOtp = async (phone: string): Promise<boolean> => {
    const data = await requestPreviewOtp('send', { phone });
    if (!data) return false;
    toast.success('کد تأیید تستی', { description: data.devCode, duration: 20000 });
    return true;
  };

  const verifyPreviewOtp = async (phone: string, code: string, onVerified?: () => Promise<void>): Promise<boolean> => {
    const data = await requestPreviewOtp('verify', { phone, code });
    if (!data) return false;
    await onVerified?.();
    persistUser(data.user, data.accessToken);
    toast.success('وارد حساب تستی شدید');
    return true;
  };

  const finishPreviewGitHubLogin = useCallback(async () => {
    if (!PREVIEW_ENABLED) return false;
    try {
      const response = await fetch(`${API_URL}/auth/preview-github/session`, { method: 'POST' });
      if (!response.ok) return false;
      const data = await response.json();
      if (data.user?.role !== 'ADMIN' || !data.accessToken) return false;
      setAddresses([]);
      persistUser(data.user, data.accessToken);
      return true;
    } catch {
      return false;
    }
  }, [persistUser]);

  const updateProfile = async (data: { firstName?: string; lastName?: string; email?: string }) => {
    if (!user || !isCurrentSession(token)) return false;
    const fields = {
      firstName: data.firstName?.trim(),
      lastName: data.lastName?.trim(),
      email: data.email === undefined ? undefined : data.email.trim() || null,
    };
    if (token?.startsWith('dev-jwt-')) {
      persistUser({
        ...user,
        firstName: fields.firstName ?? user.firstName,
        lastName: fields.lastName ?? user.lastName,
        email: fields.email === undefined ? user.email : fields.email ?? '',
      }, token);
      toast.info('تغییرات حساب آزمایشی فقط در این مرورگر ذخیره شد.');
      return true;
    }
    try {
      const response = await fetch(`${API_URL}/auth/me`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(fields),
      });
      const saved = await response.json();
      if (!isCurrentSession(token)) return false;
      if (!response.ok || saved?.id !== user.id) {
        const message = Array.isArray(saved?.message) ? saved.message[0] : saved?.message;
        toast.error(response.status === 401 ? 'دوباره وارد حساب شوید.' :
          response.status === 400 && message ? message : 'اطلاعات ذخیره نشد. دوباره تلاش کنید.');
        return false;
      }
      profileRevision.current++;
      persistUser({ ...user, ...saved }, token);
      toast.success('اطلاعات حساب کاربری ذخیره شد');
      return true;
    } catch {
      toast.error('ذخیره تأیید نشد. اتصال را بررسی و دوباره تلاش کنید.');
      return false;
    }
  };

  const refreshProfile = useCallback(async () => {
    if (!token || token.startsWith('dev-jwt-')) return;
    try {
      const headers = { Authorization: `Bearer ${token}` };
      const revision = profileRevision.current;
      const res = await fetch(`${API_URL}/auth/me`, {
        cache: 'no-store',
        headers,
      });
      if (res.ok) {
        const me = await res.json();
        if (activeToken.current !== token) return;
        if (me && me.id && revision === profileRevision.current) {
          const nextUser: AuthUser = {
            id: me.id,
            phone: me.phone,
            firstName: me.firstName,
            lastName: me.lastName,
            email: me.email,
            role: me.role,
            previewPageEditor: me.previewPageEditor,
            walletBalance: me.walletBalance,
            loyaltyPoints: me.loyaltyPoints,
            heightCm: me.heightCm,
            recommendedSize: me.recommendedSize,
            fitPreference: me.fitPreference,
            preferredStyle: me.preferredStyle,
          };
          setUser(nextUser);
        }
      }

      const addressRes = await fetch(`${API_URL}/addresses`, { headers });
      if (addressRes.ok) {
        const remoteAddresses = (await addressRes.json()) as UserAddress[];
        if (activeToken.current !== token) return;
        if (Array.isArray(remoteAddresses)) {
          setAddresses(remoteAddresses);
          localStorage.setItem(ADDR_KEY, JSON.stringify(remoteAddresses));
        }
      }
    } catch {
      // ignore offline
    }
  }, [token]);

  const saveSizeProfile = async (data: {
    heightCm: number;
    fitPreference: string;
    preferredStyle: string;
  }): Promise<string | null> => {
    if (!user) return null;
    let recommendedSize = recommendChadorSize(data.heightCm, data.fitPreference);

    if (token && !token.startsWith('dev-jwt-')) {
      try {
        const res = await fetch(`${API_URL}/account/size-profile`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(data),
        });
        if (res.ok) {
          const saved = await res.json();
          recommendedSize = saved.recommendedSize || recommendedSize;
        }
      } catch {
        // fallback local calculation
      }
    }

    if (!isCurrentSession(token)) return null;
    const updated: AuthUser = {
      ...user,
      heightCm: data.heightCm,
      fitPreference: data.fitPreference,
      preferredStyle: data.preferredStyle,
      recommendedSize,
    };
    persistUser(updated, token);
    toast.success(`پروفایل سایز شما ذخیره شد — قد پیشنهادی: ${recommendedSize}`);
    return recommendedSize;
  };

  const toggleWishlist = (productId: string, title?: string, product?: SavedProduct) => {
    const exists = wishlistIds.includes(productId);
    const prevIds = wishlistIds;
    const prevProducts = wishlistProducts;
    const next = exists ? wishlistIds.filter(id => id !== productId) : [productId, ...wishlistIds];
    const products = wishlistProducts.filter(item => item.id !== productId);
    if (!exists && product) {
      const { id, title: name, slug, imageUrl, basePrice } = product;
      products.unshift({ id, title: name, slug, imageUrl, basePrice });
    }
    const wKey = wishlistKeyFor(user?.id);
    setWishlistIds(next);
    setWishlistProducts(products);
    try {
      localStorage.setItem(wKey, JSON.stringify(next));
      localStorage.setItem(wKey + '_products', JSON.stringify(products));
    } catch {
      toast.error('ذخیره دائمی در این مرورگر ممکن نیست');
      return;
    }
    if (isRealToken(token) && /^\d+$/.test(productId)) {
      const sessionToken = token;
      void fetch(`${API_URL}/wishlist/${encodeURIComponent(productId)}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${sessionToken}`, Accept: 'application/json' },
      })
        .then((res) => {
          if (!res.ok && activeToken.current === sessionToken) {
            setWishlistIds(prevIds);
            setWishlistProducts(prevProducts);
            try {
              localStorage.setItem(wKey, JSON.stringify(prevIds));
              localStorage.setItem(wKey + '_products', JSON.stringify(prevProducts));
            } catch {
              // ignore
            }
            toast.error('ذخیره علاقه‌مندی روی سرور انجام نشد.');
          }
        })
        .catch(() => {
          // Keep optimistic local state when temporarily offline
        });
    }
    toast.success(exists ? 'از علاقه‌مندی‌ها حذف شد' : `«${title || 'محصول'}» به علاقه‌مندی‌ها اضافه شد`);
  };

  const logout = useCallback(() => {
    const currentToken = token;
    const currentUserId = user?.id;
    if (currentToken && !currentToken.startsWith('dev-jwt-')) {
      void fetch(`${API_URL}/auth/logout`, {
        method: 'POST',
        headers: { Accept: 'application/json', Authorization: `Bearer ${currentToken}` },
      }).catch(() => {});
    }
    void fetch('/api/admin-preview-cookie', { method: 'DELETE' }).catch(() => {});
    void clearAdminCacheDb();
    syncedWishlistToken.current = null;
    persistUser(null, null);
    setAddresses([]);
    setOrders([]);
    setWishlistIds([]);
    setWishlistProducts([]);
    setPendingOtp(null);
    try {
      localStorage.removeItem(ADDR_KEY);
      localStorage.removeItem(ORDERS_KEY);
      localStorage.removeItem(WISHLIST_KEY);
      localStorage.removeItem(WISHLIST_KEY + '_products');
      localStorage.removeItem(wishlistKeyFor(null));
      localStorage.removeItem(wishlistKeyFor(null) + '_products');
      if (currentUserId) {
        localStorage.removeItem(wishlistKeyFor(currentUserId));
        localStorage.removeItem(wishlistKeyFor(currentUserId) + '_products');
      }
      localStorage.removeItem('charghad_cart_v1');
      localStorage.removeItem('charghad_cart_coupon_v1');
      sessionStorage.removeItem('charghad_checkout_addresses_v1');
      window.dispatchEvent(new Event('charghad:auth-logout'));
    } catch {
      // ignore storage errors
    }
    toast.info('از حساب کاربری خارج شدید');
  }, [persistUser, token, user?.id]);

  const updateAddress = async (id: string, addr: Omit<UserAddress, 'id'>): Promise<UserAddress | null> => {
    let updated: UserAddress = { ...addr, id };

    if (token && !token.startsWith('dev-jwt-')) {
      try {
        const res = await fetch(`${API_URL}/addresses/${encodeURIComponent(id)}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(addr),
        });
        if (res.ok) {
          updated = await res.json();
        } else {
          const err = await res.json().catch(() => ({}));
          toast.error(typeof err.message === 'string' ? err.message : 'ویرایش آدرس انجام نشد.');
          return null;
        }
      } catch {
        toast.error('ارتباط با سرور برای ویرایش آدرس برقرار نشد.');
        return null;
      }
    }

    setAddresses((prev) => {
      const next = prev.map((a) => (a.id === id ? updated : updated.isDefault ? { ...a, isDefault: false } : a));
      try {
        localStorage.setItem(ADDR_KEY, JSON.stringify(next));
        sessionStorage.removeItem('charghad_checkout_addresses_v1');
      } catch {
        // ignore storage errors
      }
      return next;
    });
    toast.success('آدرس با موفقیت ویرایش شد.');
    return updated;
  };

  const addAddress = async (addr: Omit<UserAddress, 'id'>): Promise<UserAddress | null> => {
    let created: UserAddress = { ...addr, id: `addr-${Date.now()}` };

    if (token && !token.startsWith('dev-jwt-')) {
      try {
        const res = await fetch(`${API_URL}/addresses`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(addr),
        });
        if (res.ok) {
          created = await res.json();
        } else {
          const err = await res.json().catch(() => ({}));
          toast.error(typeof err.message === 'string' ? err.message : 'اطلاعات آدرس نامعتبر است');
          return null;
        }
      } catch {
        toast.error('آدرس روی سرور ذخیره نشد. لطفاً دوباره تلاش کنید.');
        return null;
      }
    }

    const next = created.isDefault
      ? [created, ...addresses.map((a) => ({ ...a, isDefault: false }))]
      : [created, ...addresses];
    setAddresses(next);
    try {
      localStorage.setItem(ADDR_KEY, JSON.stringify(next));
      sessionStorage.removeItem('charghad_checkout_addresses_v1');
    } catch {
      // ignore
    }
    toast.success('آدرس جدید با موفقیت ذخیره شد');
    return created;
  };

  const removeAddress = async (id: string) => {
    if (token && !token.startsWith('dev-jwt-')) {
      try {
        const res = await fetch(`${API_URL}/addresses/${encodeURIComponent(id)}`, {
          method: 'DELETE',
          headers: { Accept: 'application/json', Authorization: `Bearer ${token}` },
        });
        if (!res.ok && res.status !== 404) {
          const err = await res.json().catch(() => ({}));
          toast.error(err?.message || 'حذف آدرس روی سرور انجام نشد.');
          return;
        }
      } catch {
        toast.error('خطای ارتباط با سرور در حذف آدرس.');
        return;
      }
    }
    try {
      sessionStorage.removeItem('charghad_checkout_addresses_v1');
    } catch {
      // ignore
    }
    const next = addresses.filter((a) => a.id !== id);
    setAddresses(next);
    try {
      localStorage.setItem(ADDR_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
    toast.info('آدرس حذف شد');
  };

  const createLocalOrder = (
    incoming: Omit<LocalOrder, 'id' | 'orderNumber' | 'createdAt'>,
  ): LocalOrder => {
    const created: LocalOrder = {
      ...incoming,
      id: `ord-${Date.now()}`,
      orderNumber: `CHG-${Date.now().toString().slice(-6)}`,
      createdAt: new Date().toLocaleDateString('fa-IR'),
    };
    const next = [created, ...orders];
    setOrders(next);
    try {
      localStorage.setItem(ORDERS_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
    return created;
  };

  const updateOrderStatus = (
    orderId: string,
    status: LocalOrderStatus,
    trackingCode?: string,
  ) => {
    const next = orders.map((o) =>
      o.id === orderId ? { ...o, status, ...(trackingCode !== undefined ? { trackingCode } : {}) } : o,
    );
    setOrders(next);
    try {
      localStorage.setItem(ORDERS_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
    toast.success('وضعیت سفارش به‌روزرسانی شد');
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: Boolean(user && token),
        isLoading,
        addresses,
        orders,
        wishlistIds,
        wishlistProducts,
        sendOtp,
        verifyOtp,
        loginWithPassword,
        registerWithPassword,
        sendPreviewOtp,
        verifyPreviewOtp,
        finishPreviewGitHubLogin,
        updateProfile,
        saveSizeProfile,
        refreshProfile,
        logout,
        addAddress,
        updateAddress,
        removeAddress,
        toggleWishlist,
        createLocalOrder,
        updateOrderStatus,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
