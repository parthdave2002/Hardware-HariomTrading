"use client";
import { createContext, useContext, useEffect, useMemo, useState } from "react";

export type CartItem = {
  productId: string; sku: string; slug: string; title: string; image?: string;
  variantLabel?: string; price: number; mrp?: number; qty: number;
};

type Ctx = {
  items: CartItem[];
  count: number;
  subtotal: number;
  add: (i: CartItem) => void;
  setQty: (productId: string, sku: string, qty: number) => void;
  remove: (productId: string, sku: string) => void;
  clear: () => void;
  ready: boolean;
};

const CartCtx = createContext<Ctx>(null as never);
export const useCart = () => useContext(CartCtx);
const KEY = "hw_cart_v1";

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [ready, setReady] = useState(false);

  // Guest cart lives in the browser, so shoppers can browse and fill it without an account.
  useEffect(() => {
    try { setItems(JSON.parse(localStorage.getItem(KEY) || "[]")); } catch {}
    setReady(true);
  }, []);
  useEffect(() => { if (ready) localStorage.setItem(KEY, JSON.stringify(items)); }, [items, ready]);

  const value = useMemo<Ctx>(() => ({
    items, ready,
    count: items.reduce((n, i) => n + i.qty, 0),
    subtotal: items.reduce((n, i) => n + i.qty * i.price, 0),
    add: (i) => setItems((cur) => {
      const f = cur.find((x) => x.productId === i.productId && x.sku === i.sku);
      return f ? cur.map((x) => (x === f ? { ...x, qty: x.qty + i.qty } : x)) : [...cur, i];
    }),
    setQty: (p, s, q) => setItems((cur) => cur.map((x) => (x.productId === p && x.sku === s ? { ...x, qty: Math.max(1, q) } : x))),
    remove: (p, s) => setItems((cur) => cur.filter((x) => !(x.productId === p && x.sku === s))),
    clear: () => setItems([]),
  }), [items, ready]);

  return <CartCtx.Provider value={value}>{children}</CartCtx.Provider>;
}
