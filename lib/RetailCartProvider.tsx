"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { fetchRetailCatalog, type RetailProduct } from "./retailStorefront";
import { RETAIL_CART_STORAGE_KEY, addRetailCartRow, findCartOption, optionSnapshot, parseRetailCart, removeRetailCartRow, setRetailCartQuantity, type RetailCartRow } from "./retailCart";

type CartResult = { ok: boolean; message: string };
type RetailCartContextValue = {
  rows: RetailCartRow[];
  loaded: boolean;
  count: number;
  add: (productId: number, variantId: number | null, quantity: number) => Promise<CartResult>;
  setQuantity: (productId: number, variantId: number | null, quantity: number, products: RetailProduct[]) => CartResult;
  remove: (productId: number, variantId: number | null) => void;
  clear: () => void;
  acknowledge: (productId: number, variantId: number | null, products: RetailProduct[]) => void;
};

const RetailCartContext = createContext<RetailCartContextValue | null>(null);

export function RetailCartProvider({ children }: { children: ReactNode }) {
  const [rows, setRows] = useState<RetailCartRow[]>([]);
  const [loaded, setLoaded] = useState(false);
  const rowsRef = useRef<RetailCartRow[]>([]);

  const replace = useCallback((next: RetailCartRow[]) => {
    rowsRef.current = next;
    setRows(next);
  }, []);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      try { replace(parseRetailCart(window.localStorage.getItem(RETAIL_CART_STORAGE_KEY))); }
      catch { replace([]); }
      setLoaded(true);
    }, 0);
    const onStorage = (event: StorageEvent) => {
      if (event.key === RETAIL_CART_STORAGE_KEY || event.key === null) {
        try { replace(parseRetailCart(window.localStorage.getItem(RETAIL_CART_STORAGE_KEY))); }
        catch { replace([]); }
      }
    };
    window.addEventListener("storage", onStorage);
    return () => { window.clearTimeout(timeout); window.removeEventListener("storage", onStorage); };
  }, [replace]);

  useEffect(() => {
    if (!loaded) return;
    try { window.localStorage.setItem(RETAIL_CART_STORAGE_KEY, JSON.stringify(rows)); }
    catch { /* Keranjang tetap tersedia dalam memori. */ }
  }, [loaded, rows]);

  const add = useCallback(async (productId: number, variantId: number | null, quantity: number): Promise<CartResult> => {
    if (!loaded) return { ok: false, message: "Keranjang sedang dimuat." };
    let products: RetailProduct[];
    try { products = await fetchRetailCatalog(); }
    catch { return { ok: false, message: "Katalog retail belum dapat diperiksa. Coba lagi." }; }
    const current = findCartOption(products, { productId, variantId });
    if (!current?.option.available) return { ok: false, message: "Pilihan tidak lagi tersedia untuk keranjang." };
    const next = addRetailCartRow(rowsRef.current, current.product, current.option, quantity, products);
    if (!next) return { ok: false, message: "Jumlah tidak sah atau subtotal melampaui batas." };
    replace(next);
    return { ok: true, message: "Produk ditambahkan ke keranjang retail." };
  }, [loaded, replace]);

  const setQuantity = useCallback((productId: number, variantId: number | null, quantity: number, products: RetailProduct[]): CartResult => {
    const next = setRetailCartQuantity(rowsRef.current, productId, variantId, quantity, products);
    if (!next) return { ok: false, message: "Jumlah harus bilangan bulat positif dan subtotal tidak boleh melampaui batas." };
    replace(next);
    return { ok: true, message: "Jumlah diperbarui." };
  }, [replace]);

  const remove = useCallback((productId: number, variantId: number | null) => {
    replace(removeRetailCartRow(rowsRef.current, productId, variantId));
  }, [replace]);
  const clear = useCallback(() => replace([]), [replace]);
  const acknowledge = useCallback((productId: number, variantId: number | null, products: RetailProduct[]) => {
    const current = findCartOption(products, { productId, variantId });
    if (!current?.option.available) return;
    replace(rowsRef.current.map(row => row.productId === productId && row.variantId === variantId
      ? { ...row, seen: optionSnapshot(current.option) } : row));
  }, [replace]);

  const count = rows.reduce((total, row) => total + row.quantity, 0);
  return <RetailCartContext.Provider value={{ rows, loaded, count, add, setQuantity, remove, clear, acknowledge }}>{children}</RetailCartContext.Provider>;
}

export function useRetailCart() {
  const context = useContext(RetailCartContext);
  if (!context) throw new Error("RetailCartProvider belum tersedia.");
  return context;
}
