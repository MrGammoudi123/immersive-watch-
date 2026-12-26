"use client";

import { createContext, useCallback, useContext, useMemo, useSyncExternalStore, type ReactNode } from "react";
import { products } from "@/catalog/products";

export interface Line {
  slug: string;
  renderId: string;
  qty: number;
}
interface Bag {
  lines: Line[];
  gift: boolean;
}

const KEY = "emeraude-concept-bag";
const EMPTY: Bag = { lines: [], gift: false };
let cache: Bag | null = null;
const listeners = new Set<() => void>();

/** Only product ids and quantities are kept, locally. No personal data. */
function read(): Bag {
  if (cache) return cache;
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "null") as Bag | null;
    cache = raw ? { gift: !!raw.gift, lines: raw.lines.filter((l) => products.some((p) => p.slug === l.slug)) } : EMPTY;
  } catch {
    cache = EMPTY;
  }
  return cache;
}
function write(next: Bag) {
  cache = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {}
  listeners.forEach((l) => l());
}
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export function lineDetails(line: Line) {
  const product = products.find((p) => p.slug === line.slug)!;
  const variant = product.variants?.find((v) => v.renderId === line.renderId);
  return { product, reference: variant?.reference ?? product.reference, price: variant?.price ?? product.price, label: variant?.label };
}

function useBagValue() {
  const bag = useSyncExternalStore(subscribe, read, () => EMPTY);
  const add = useCallback((slug: string, renderId: string) => {
    const b = read();
    const found = b.lines.find((l) => l.renderId === renderId);
    write({
      ...b,
      lines: found ? b.lines.map((l) => (l === found ? { ...l, qty: Math.min(3, l.qty + 1) } : l)) : [...b.lines, { slug, renderId, qty: 1 }],
    });
  }, []);
  const setQty = useCallback((renderId: string, qty: number) => {
    const b = read();
    write({ ...b, lines: b.lines.flatMap((l) => (l.renderId !== renderId ? [l] : qty < 1 ? [] : [{ ...l, qty: Math.min(3, qty) }])) });
  }, []);
  const setGift = useCallback((gift: boolean) => write({ ...read(), gift }), []);
  const clear = useCallback(() => write(EMPTY), []);
  return useMemo(() => {
    const count = bag.lines.reduce((s, l) => s + l.qty, 0);
    const total = bag.lines.reduce((s, l) => s + lineDetails(l).price * l.qty, 0);
    return { ...bag, count, total, add, setQty, setGift, clear };
  }, [bag, add, setQty, setGift, clear]);
}

const Ctx = createContext<ReturnType<typeof useBagValue> | null>(null);
export function CartProvider({ children }: { children: ReactNode }) {
  return <Ctx.Provider value={useBagValue()}>{children}</Ctx.Provider>;
}
export const useCart = () => useContext(Ctx)!;
