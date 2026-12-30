"use client";

import Link from "next/link";
import { Flower2, ShoppingBag } from "lucide-react";
import { useRetailCart } from "@/lib/RetailCartProvider";

export function RetailHeader() {
  const { count, loaded } = useRetailCart();
  return <header className="border-b border-[#ead9d4] bg-[#fffdfb]">
    <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-4 sm:px-8 lg:px-12">
      <Link href="/toko" className="flex items-center gap-2 font-serif text-xl font-bold text-[#421527]"><Flower2 className="text-[#a53e68]" /> Lina Flowers <span className="ml-1 rounded-full bg-[#f9e5eb] px-2 py-1 font-sans text-[10px] font-bold uppercase tracking-wide text-[#8d2853]">Retail</span></Link>
      <nav aria-label="Navigasi retail" className="flex w-full flex-wrap items-center gap-x-5 gap-y-2 text-xs font-semibold text-[#5b3a44] sm:w-auto sm:text-sm">
        <Link href="/toko" className="hover:text-[#9b315e]">Etalase</Link>
        <Link href="/toko/keranjang" className="inline-flex items-center gap-1 hover:text-[#9b315e]"><ShoppingBag size={17} /> Keranjang{loaded && count > 0 ? ` (${count})` : ""}</Link>
        <Link href="/toko/lacak" className="hover:text-[#9b315e]">Lacak retail</Link>
        <Link href="/lacak" className="hover:text-[#9b315e]">Lacak permintaan</Link>
        <Link href="/" className="rounded-full border border-[#dbc1c9] px-3 py-2 text-[#7b2148] hover:bg-[#faeef1]">Katalog manual / grosir</Link>
      </nav>
    </div>
  </header>;
}
