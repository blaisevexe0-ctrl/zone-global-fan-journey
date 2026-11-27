import { useSyncExternalStore } from "react";

// The cart is a short-lived browser selection; orders, stock and payments live in the database.
export interface CartItem { productId: string; name: string; price: number; currency: string; quantity: number; variant?: string; image?: string | null }
const KEY = "zone-cart-v1";
let listeners: (() => void)[] = [];
let cache: CartItem[] | null = null;

function read(): CartItem[] {
  if (cache) return cache;
  if (typeof window === "undefined") return [];
  try { cache = JSON.parse(localStorage.getItem(KEY) ?? "[]") as CartItem[]; } catch { cache = []; }
  return cache;
}
function write(items: CartItem[]) {
  cache = items;
  localStorage.setItem(KEY, JSON.stringify(items));
  listeners.forEach((l) => l());
}
const EMPTY: CartItem[] = [];
export function useCart() {
  const items = useSyncExternalStore(
    (l) => { listeners.push(l); return () => { listeners = listeners.filter((x) => x !== l); }; },
    read,
    () => EMPTY,
  );
  return {
    items,
    count: items.reduce((s, i) => s + i.quantity, 0),
    add(item: CartItem) {
      const cur = read();
      const idx = cur.findIndex((i) => i.productId === item.productId && i.variant === item.variant);
      if (idx >= 0) write(cur.map((i, n) => (n === idx ? { ...i, quantity: i.quantity + item.quantity } : i)));
      else write([...cur, item]);
    },
    setQty(n: number, q: number) { write(read().map((i, k) => (k === n ? { ...i, quantity: Math.max(1, q) } : i))); },
    remove(n: number) { write(read().filter((_, k) => k !== n)); },
    clear() { write([]); },
  };
}
