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
        const mergedQty = Math.min(next[idx].maxStock, next[idx].quantity + Math.max(1, incoming.quantity));
        next[idx] = { ...next[idx], quantity: mergedQty };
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

  const clearCart = () => {
    setItems([]);
    setAppliedCoupon(null);
  };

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
