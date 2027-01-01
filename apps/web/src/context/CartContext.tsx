'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';

export interface CartDrawerItem {
  key: string;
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
  removeOrderedItems: (snapshot: OrderedItemSnapshot[]) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);
const STORAGE_KEY = 'charghad_cart_v1';
const COUPON_STORAGE_KEY = 'charghad_cart_coupon_v1';

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartDrawerItem[]>([]);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const autoCloseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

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
    setItems((prev) => {
      if (quantity <= 0) {
        return prev.filter((i) => i.key !== key);
      }
      return prev.map((i) =>
        i.key === key ? { ...i, quantity: Math.min(i.maxStock, quantity) } : i,
      );
    });
  };

  const removeItem = (key: string) => {
    setItems((prev) => prev.filter((i) => i.key !== key));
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
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
    setAppliedCoupon(null);
  }, []);

  // Wipe private cart state immediately when user logs out on a shared browser.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onLogout = () => {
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
