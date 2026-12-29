"use client";

import Link from "next/link";
import { Flower2, ShoppingBag } from "lucide-react";
import { useRetailCart } from "@/lib/RetailCartProvider";

export function RetailHeader() {
  const { count, loaded } = useRetailCart();
  return <header className="border-b border-rose-100 bg-white/95">
    <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
      <Link href="/toko" className="flex items-center gap-2 text-lg font-black text-rose-950"><Flower2 className="text-pink-600" /> Lina Flowers <span className="rounded-full bg-pink-100 px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-pink-800">Retail</span></Link>
      <nav aria-label="Navigasi retail" className="flex flex-wrap items-center gap-3 text-sm font-semibold text-slate-700">
        <Link href="/toko" className="hover:text-pink-700">Etalase</Link>
        <Link href="/toko/keranjang" className="inline-flex items-center gap-1 hover:text-pink-700"><ShoppingBag size={17} /> Keranjang{loaded && count > 0 ? ` (${count})` : ""}</Link>
        <Link href="/toko/lacak" className="hover:text-pink-700">Lacak pesanan retail</Link>
        <Link href="/lacak" className="hover:text-pink-700">Lacak permintaan</Link>
        <Link href="/" className="rounded-full border border-pink-200 px-3 py-2 text-pink-800 hover:bg-pink-50">Katalog permintaan manual/grosir</Link>
      </nav>
    </div>
  </header>;
}
