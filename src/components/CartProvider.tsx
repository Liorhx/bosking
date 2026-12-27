"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { trackMetaAddToCart } from "@/lib/meta-pixel";
import type { CartItem } from "@/types";

interface CartContextValue {
  items: CartItem[];
  isOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  addItem: (
    item: Omit<CartItem, "quantity">,
    qty?: number,
    openDrawer?: boolean
  ) => void;
  updateQuantity: (key: string, quantity: number) => void;
  removeItem: (key: string) => void;
  clearCart: () => void;
  totalItems: number;
  subtotalInr: number;
}

const CartContext = createContext<CartContextValue | null>(null);
const STORAGE_KEY = "boskin_cart_v1";

export function getCartItemKey(item: Pick<CartItem, "cartKey" | "variantId" | "sizeMl">): string {
  return item.cartKey || `${item.variantId}::${item.sizeMl}`;
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) {
          setItems(JSON.parse(saved) as CartItem[]);
        }
      } catch {
        // ignore storage errors
      }
      setHydrated(true);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // ignore storage errors
    }
  }, [items, hydrated]);

  const openCart = useCallback(() => setIsOpen(true), []);
  const closeCart = useCallback(() => setIsOpen(false), []);

  const addItem = useCallback(
    (item: Omit<CartItem, "quantity">, qty = 1, openDrawer = true) => {
      const targetKey = getCartItemKey(item);
      setItems((prev) => {
        const existing = prev.find((i) => getCartItemKey(i) === targetKey);
        if (existing) {
          return prev.map((i) =>
            getCartItemKey(i) === targetKey
              ? { ...i, quantity: Math.min(20, i.quantity + qty) }
              : i
          );
        }
        return [...prev, { ...item, cartKey: targetKey, quantity: qty }];
      });
      if (openDrawer) {
        setIsOpen(true);
      }
      trackMetaAddToCart({
        contentId: item.slug || item.productId,
        name: item.name,
        valueInr: item.priceInr,
        quantity: qty,
      });
    },
    []
  );

  const updateQuantity = useCallback((key: string, quantity: number) => {
    if (quantity <= 0) {
      setItems((prev) => prev.filter((i) => getCartItemKey(i) !== key));
      return;
    }
    setItems((prev) =>
      prev.map((i) =>
        getCartItemKey(i) === key
          ? { ...i, quantity: Math.min(20, quantity) }
          : i
      )
    );
  }, []);

  const removeItem = useCallback((key: string) => {
    setItems((prev) => prev.filter((i) => getCartItemKey(i) !== key));
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const totalItems = useMemo(
    () => items.reduce((sum, i) => sum + i.quantity, 0),
    [items]
  );

  const subtotalInr = useMemo(
    () => items.reduce((sum, i) => sum + i.priceInr * i.quantity, 0),
    [items]
  );

  return (
    <CartContext.Provider
      value={{
        items,
        isOpen,
        openCart,
        closeCart,
        addItem,
        updateQuantity,
        removeItem,
        clearCart,
        totalItems,
        subtotalInr,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart must be used within CartProvider");
  }
  return ctx;
}
