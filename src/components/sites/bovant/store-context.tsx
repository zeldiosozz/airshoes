"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { findProduct, type Variant } from "./catalog";

export interface CartLine { handle: string; variantId: number; quantity: number }
interface StoreState {
  lines: CartLine[];
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  addItem: (handle: string, variant: Variant, quantity: number, open?: boolean) => void;
  updateQuantity: (variantId: number, quantity: number) => void;
  clearCart: () => void;
}
const StoreContext = createContext<StoreState | null>(null);
const key = "bovant-local-cart-v1";

export function StoreProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [ready, setReady] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      try {
        const saved: unknown = JSON.parse(localStorage.getItem(key) || "[]");
        if (Array.isArray(saved)) {
          setLines(saved.filter((line): line is CartLine => {
            if (!line || typeof line.handle !== "string" || !Number.isInteger(line.quantity) || line.quantity < 1) return false;
            return !!findProduct(line.handle)?.variants.some(v => v.id === line.variantId && v.available);
          }).map(line => ({ ...line, quantity: Math.min(99, line.quantity) })));
        }
      } catch { /* Ignore invalid saved carts. */ }
      setReady(true);
    });
    return () => { active = false; };
  }, []);
  useEffect(() => {
    if (ready) localStorage.setItem(key, JSON.stringify(lines));
  }, [lines, ready]);
  function addItem(handle: string, variant: Variant, quantity: number, open = true) {
    if (!variant.available) return;
    const count = Math.max(1, Math.min(99, Math.floor(quantity)));
    setLines(current => {
      const existing = current.find(line => line.variantId === variant.id);
      return existing
        ? current.map(line => line.variantId === variant.id ? { ...line, quantity: Math.min(99, line.quantity + count) } : line)
        : [...current, { handle, variantId: variant.id, quantity: count }];
    });
    if (open) setCartOpen(true);
  }
  function updateQuantity(variantId: number, quantity: number) {
    setLines(current => quantity <= 0 ? current.filter(l => l.variantId !== variantId)
      : current.map(l => l.variantId === variantId ? { ...l, quantity: Math.min(99, Math.floor(quantity)) } : l));
  }
  return <StoreContext.Provider value={{ lines, cartOpen, setCartOpen, addItem, updateQuantity, clearCart: () => setLines([]) }}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const context = useContext(StoreContext);
  if (!context) throw new Error("useStore requires StoreProvider");
  return context;
}
