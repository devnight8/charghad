'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { requestIntent } from '@/lib/request-intent';
import { toast } from 'sonner';
import { useAuth } from '@/context/AuthContext';
import { clientApiUrl as API_URL } from '@/lib/client-api-url';

export interface CartDrawerItem {
  key: string;
  serverItemId?: string;
  productId: string;
  slug: string;
  title: string;
  imageUrl?: string;
  variantId?: string;
  variantLabel?: string;
  unitPrice: number;
  quantity: number;
  maxStock: number;
}

interface ServerCartItem {
  id: string;
  productId: string;
  variantId: string | null;
  variantLabel: string | null;
  quantity: number;
  unitPrice: number;
  availableStock: number;
  product: {
    id: string;
    title: string;
    slug: string;
    basePrice: number;
    images?: { url: string }[];
  };
}

function mapServerCartItems(rawItems: ServerCartItem[]): CartDrawerItem[] {
  return rawItems
    .filter((row) => row && row.product)
    .map((row) => {
      const variantId = row.variantId ? String(row.variantId) : undefined;
      const productId = String(row.productId);
      return {
        key: `${productId}::${variantId ?? 'default'}`,
        serverItemId: String(row.id),
        productId,
        slug: row.product.slug,
        title: row.product.title,
        imageUrl: row.product.images?.[0]?.url,
        variantId,
        variantLabel: row.variantLabel || undefined,
        unitPrice: Number(row.unitPrice) || 0,
        quantity: Math.max(1, Number(row.quantity) || 1),
        maxStock: Math.max(0, Number(row.availableStock) || 0),
      };
    });
}

const isRealToken = (tok: string | null | undefined): tok is string => Boolean(tok && !tok.startsWith('dev-jwt-'));

export interface AppliedCartCoupon {
  code: string;
  type: 'PERCENT' | 'FIXED';
  value: number;
  maxDiscount: number | null;
  minOrderAmount: number | null;
  subtotal: number;
  discountAmount: number;
}

export interface OrderedItemSnapshot {
  productId: string;
  variantId?: string;
  quantity: number;
}

interface CartContextValue {
  items: CartDrawerItem[];
  isDrawerOpen: boolean;
  totalQuantity: number;
  subtotal: number;
  appliedCoupon: AppliedCartCoupon | null;
  setAppliedCoupon: (coupon: AppliedCartCoupon | null) => void;
  openDrawer: () => void;
  closeDrawer: () => void;
  cancelAutoClose: () => void;
  addItem: (item: Omit<CartDrawerItem, 'key'>) => void;
  updateQuantity: (key: string, quantity: number) => void;
  removeItem: (key: string) => void;
  refreshCart: () => Promise<void>;
  removeOrderedItems: (snapshot: OrderedItemSnapshot[]) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);
const STORAGE_KEY = 'charghad_cart_v1';
const COUPON_STORAGE_KEY = 'charghad_cart_coupon_v1';

export function CartProvider({ children }: { children: React.ReactNode }) {
  const { token, user } = useAuth();
  const [items, setItems] = useState<CartDrawerItem[]>([]);
  const itemsRef = useRef<CartDrawerItem[]>([]);
  const activeTokenRef = useRef<string | null>(null);
  const syncedTokenRef = useRef<string | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const autoCloseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  useEffect(() => {
    activeTokenRef.current = token;
  }, [token]);

  const cancelAutoClose = useCallback(() => {
    if (autoCloseTimerRef.current) {
      clearTimeout(autoCloseTimerRef.current);
      autoCloseTimerRef.current = null;
    }
  }, []);

  useEffect(() => () => cancelAutoClose(), [cancelAutoClose]);
  const [appliedCoupon, setAppliedCoupon] = useState<AppliedCartCoupon | null>(null);
  const [storageLoaded, setStorageLoaded] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setItems(parsed);
        } else {
          localStorage.removeItem(STORAGE_KEY);
        }
      }
      const savedCoupon = localStorage.getItem(COUPON_STORAGE_KEY);
      if (savedCoupon) {
        const parsedCoupon = JSON.parse(savedCoupon);
        if (parsedCoupon && typeof parsedCoupon === 'object' && typeof parsedCoupon.code === 'string') {
          setAppliedCoupon(parsedCoupon);
        } else {
          localStorage.removeItem(COUPON_STORAGE_KEY);
        }
      }
    } catch {
      setAppliedCoupon(null);
    } finally {
      setStorageLoaded(true);
    }
  }, []);

  useEffect(() => {
    if (!storageLoaded) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage errors
    }
  }, [items, storageLoaded]);

  useEffect(() => {
    if (!storageLoaded) return;
    try {
      if (appliedCoupon) {
        localStorage.setItem(COUPON_STORAGE_KEY, JSON.stringify(appliedCoupon));
      } else {
        localStorage.removeItem(COUPON_STORAGE_KEY);
      }
    } catch {
      // Ignore storage errors
    }
  }, [appliedCoupon, storageLoaded]);

  const refreshCart = useCallback(async () => {
    const session = activeTokenRef.current;
    const previous = itemsRef.current;
    if (!isRealToken(session) || previous.some(it => !it.serverItemId)) return;
    try {
      const res = await fetch(API_URL + '/cart', { cache: 'no-store', headers: {
        Authorization: 'Bearer ' + session, Accept: 'application/json',
      } });
      if (!res.ok) return;
      const payload = (await res.json()) as { items?: ServerCartItem[] };
      if (activeTokenRef.current === session && previous === itemsRef.current && Array.isArray(payload.items)) {
        setItems(mapServerCartItems(payload.items));
      }
    } catch { /* Retry on next focus. */ }
  }, []);
  useEffect(() => {
    window.addEventListener('focus', refreshCart);
    return () => window.removeEventListener('focus', refreshCart);
  }, [refreshCart]);

  // Guests retry the same merge even if a response is lost.
  useEffect(() => {
    if (!storageLoaded) return;
    if (!isRealToken(token)) {
      syncedTokenRef.current = null;
      return;
    }
    if (syncedTokenRef.current === token) return;
    syncedTokenRef.current = token;
    const sessionToken = token;
    const snapshot = [...itemsRef.current];
    const guestItems = snapshot.filter((it) => !it.serverItemId && /^\d+$/.test(it.productId));
    let active = true;

    const syncCart = async () => {
      try {
        const headers = {
          Authorization: `Bearer ${sessionToken}`,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        };
        if (guestItems.length > 0) {
          const operation = await requestIntent('cart-merge', [user?.id, guestItems.map(g => [g.productId, g.slug, g.variantId, g.quantity])]);
          if (!active || activeTokenRef.current !== sessionToken) return;
          const syncRes = await fetch(`${API_URL}/cart/sync`, {
            method: 'POST',
            headers,
            body: JSON.stringify({
              operationId: operation.key,
              items: guestItems.map((g) => ({
                productId: g.productId,
                slug: g.slug,
                variantId: g.variantId ?? null,
                quantity: g.quantity,
              })),
              mode: 'merge',
            }),
          }).catch(() => null);
          if (!syncRes || !syncRes.ok) {
            if (active) toast.warning('سبد محلی حفظ شد. برای همگام‌سازی دوباره صفحه را باز کنید.');
            // Transient network/server failure -> keep guest items locally intact instead of overwriting!
            return;
          }
          if (!active || activeTokenRef.current !== sessionToken) return;
          const syncPayload = (await syncRes.json()) as {
            cart?: { items?: ServerCartItem[] };
            rejectedItems?: Array<{ title?: string; reason?: string }>;
          };
          if (Array.isArray(syncPayload.rejectedItems) && syncPayload.rejectedItems.length > 0) {
            for (const rej of syncPayload.rejectedItems) {
              toast.warning(`${rej.title ? `«${rej.title}»: ` : ''}${rej.reason || 'امکان افزودن این کالا وجود نداشت.'}`);
            }
          }
          if (Array.isArray(syncPayload.cart?.items)) {
            const merged = mapServerCartItems(syncPayload.cart.items);
            setItems(merged);
            if (!merged.length) setAppliedCoupon(null);
            localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
            operation.finish();
            return;
          }
        }
        if (!active || activeTokenRef.current !== sessionToken) return;
        const res = await fetch(`${API_URL}/cart`, { headers, cache: 'no-store' });
        if (!res.ok || !active || activeTokenRef.current !== sessionToken) return;
        const payload = (await res.json()) as { items?: ServerCartItem[] };
        if (!Array.isArray(payload.items)) return;
        const mapped = mapServerCartItems(payload.items);

        let priceChanged = false;
        let stockChanged = false;
        for (const serverItem of mapped) {
          const prev = snapshot.find((s) => s.key === serverItem.key);
          if (!prev) continue;
          if (prev.unitPrice > 0 && serverItem.unitPrice > 0 && prev.unitPrice !== serverItem.unitPrice) {
            priceChanged = true;
          }
          if (prev.quantity > serverItem.quantity || serverItem.maxStock < serverItem.quantity) {
            stockChanged = true;
          }
        }
        if (priceChanged) {
          toast.warning('قیمت برخی کالاهای سبد خرید مطابق آخرین نرخ فروشگاه به‌روزرسانی شد.');
        }
        if (stockChanged) {
          toast.warning('موجودی برخی کالاهای سبد خرید تغییر کرده است؛ لطفاً قبل از پرداخت بررسی کنید.');
        }
        setItems(mapped);
        if (!mapped.length) setAppliedCoupon(null);
      } catch {
        // Keep local cart when temporarily offline
      }
    };

    void syncCart();
    return () => {
      active = false;
      if (syncedTokenRef.current === sessionToken) syncedTokenRef.current = null;
    };
  }, [token, storageLoaded, user?.id]);

  const addItem = (incoming: Omit<CartDrawerItem, 'key'>) => {
    if (!Number.isFinite(incoming.maxStock) || incoming.maxStock <= 0) {
      toast.error('این کالا در حال حاضر ناموجود است.');
      return;
    }
    const key = `${incoming.productId}::${incoming.variantId ?? 'default'}`;
    setItems((prev) => {
      const idx = prev.findIndex((i) => i.key === key);
      if (idx >= 0) {
        const next = [...prev];
        const freshMaxStock = Math.max(1, incoming.maxStock);
        const mergedQty = Math.min(freshMaxStock, next[idx].quantity + Math.max(1, incoming.quantity));
        next[idx] = {
          ...next[idx],
          title: incoming.title,
          imageUrl: incoming.imageUrl ?? next[idx].imageUrl,
          variantLabel: incoming.variantLabel ?? next[idx].variantLabel,
          unitPrice: incoming.unitPrice,
          maxStock: freshMaxStock,
          quantity: mergedQty,
        };
        return next;
      }
      return [...prev, { ...incoming, quantity: Math.min(incoming.maxStock, Math.max(1, incoming.quantity)), key }];
    });

    if (isRealToken(token) && /^\d+$/.test(incoming.productId)) {
      const sessionToken = token;
      void fetch(`${API_URL}/cart/items`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${sessionToken}`,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          productId: incoming.productId,
          variantId: incoming.variantId ?? null,
          quantity: Math.max(1, incoming.quantity),
        }),
      })
        .then(async (res) => {
          if (activeTokenRef.current !== sessionToken) return;
          if (!res.ok) {
            const err = (await res.json().catch(() => ({}))) as { message?: string };
            if (err.message) toast.error(err.message);
            return;
          }
          const payload = (await res.json()) as { items?: ServerCartItem[] };
          if (Array.isArray(payload.items)) {
            setItems(mapServerCartItems(payload.items));
          }
        })
        .catch(() => {
          // Keep optimistic local item while offline
        });
    }

    cancelAutoClose();
    setIsDrawerOpen(true);
    autoCloseTimerRef.current = setTimeout(() => {
      setIsDrawerOpen(false);
      autoCloseTimerRef.current = null;
    }, 4000);
    toast.success(`«${incoming.title}» به سبد خرید اضافه شد`, {
      description: incoming.variantLabel || undefined,
    });
  };

  const updateQuantity = (key: string, quantity: number) => {
    const target = itemsRef.current.find((i) => i.key === key);
    setItems((prev) => {
      if (quantity <= 0) {
        return prev.filter((i) => i.key !== key);
      }
      return prev.map((i) =>
        i.key === key ? { ...i, quantity: Math.min(i.maxStock, quantity) } : i,
      );
    });
    if (isRealToken(token) && target?.serverItemId) {
      const sessionToken = token;
      const clampedQty = quantity <= 0 ? 0 : Math.min(target.maxStock, quantity);
      void fetch(`${API_URL}/cart/items/${encodeURIComponent(target.serverItemId)}`, {
        method: clampedQty === 0 ? 'DELETE' : 'PATCH',
        headers: {
          Authorization: `Bearer ${sessionToken}`,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        ...(clampedQty === 0 ? {} : { body: JSON.stringify({ quantity: clampedQty }) }),
      })
        .then(async (res) => {
          if (activeTokenRef.current !== sessionToken) return;
          if (!res.ok) {
            const err = (await res.json().catch(() => ({}))) as { message?: string };
            if (err.message) toast.error(err.message);
            return;
          }
          const payload = (await res.json()) as { items?: ServerCartItem[] };
          if (Array.isArray(payload.items)) setItems(mapServerCartItems(payload.items));
        })
        .catch(() => {
          // ignore temporary offline errors
        });
    }
  };

  const removeItem = (key: string) => {
    const target = itemsRef.current.find((i) => i.key === key);
    setItems((prev) => prev.filter((i) => i.key !== key));
    if (isRealToken(token) && target?.serverItemId) {
      const sessionToken = token;
      void fetch(`${API_URL}/cart/items/${encodeURIComponent(target.serverItemId)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${sessionToken}`, Accept: 'application/json' },
      })
        .then(async (res) => {
          if (activeTokenRef.current !== sessionToken || !res.ok) return;
          const payload = (await res.json()) as { items?: ServerCartItem[] };
          if (Array.isArray(payload.items)) setItems(mapServerCartItems(payload.items));
        })
        .catch(() => {});
    }
    toast.info('کالا از سبد خرید حذف شد');
  };

  // Deduct only the purchased snapshot quantities so newly added items survive payment redirect.
  const removeOrderedItems = useCallback((snapshot: OrderedItemSnapshot[]) => {
    if (!Array.isArray(snapshot) || snapshot.length === 0) return;
    const toRemove = new Map<string, number>();
    for (const row of snapshot) {
      const k = `${row.productId}::${row.variantId ?? 'default'}`;
      toRemove.set(k, (toRemove.get(k) ?? 0) + Math.max(0, Number(row.quantity) || 0));
    }
    const currentSnapshot = itemsRef.current;
    setItems((prev) =>
      prev
        .map((item) => {
          const orderedQty = toRemove.get(item.key) ?? 0;
          if (orderedQty <= 0) return item;
          const remainingQty = item.quantity - orderedQty;
          return remainingQty > 0 ? { ...item, quantity: remainingQty } : null;
        })
        .filter((item): item is CartDrawerItem => item !== null),
    );
    setAppliedCoupon(null);

    const sessionToken = activeTokenRef.current;
    if (isRealToken(sessionToken)) {
      const headers = {
        Authorization: `Bearer ${sessionToken}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      };
      for (const item of currentSnapshot) {
        const orderedQty = toRemove.get(item.key) ?? 0;
        if (orderedQty <= 0 || !item.serverItemId) continue;
        const remainingQty = Math.max(0, item.quantity - orderedQty);
        void fetch(`${API_URL}/cart/items/${encodeURIComponent(item.serverItemId)}`, {
          method: remainingQty === 0 ? 'DELETE' : 'PATCH',
          headers,
          ...(remainingQty === 0 ? {} : { body: JSON.stringify({ quantity: remainingQty }) }),
        }).catch(() => {});
      }
    }
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
    setAppliedCoupon(null);
    const sessionToken = activeTokenRef.current;
    if (isRealToken(sessionToken)) {
      void fetch(`${API_URL}/cart`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${sessionToken}`, Accept: 'application/json' },
      }).catch(() => {});
    }
  }, []);

  // Wipe private cart state immediately when user logs out on a shared browser.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onLogout = () => {
      syncedTokenRef.current = null;
      setItems([]);
      setAppliedCoupon(null);
    };
    window.addEventListener('charghad:auth-logout', onLogout);
    return () => window.removeEventListener('charghad:auth-logout', onLogout);
  }, []);

  const totalQuantity = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items],
  );

  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0),
    [items],
  );

  return (
    <CartContext.Provider
      value={{
        items,
        isDrawerOpen,
        totalQuantity,
        subtotal,
        appliedCoupon,
        setAppliedCoupon,
        openDrawer: () => {
          cancelAutoClose();
          setIsDrawerOpen(true);
        },
        closeDrawer: () => {
          cancelAutoClose();
          setIsDrawerOpen(false);
        },
        cancelAutoClose,
        addItem,
        updateQuantity,
        removeItem,
        refreshCart,
        removeOrderedItems,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used within CartProvider');
  }
  return ctx;
}
