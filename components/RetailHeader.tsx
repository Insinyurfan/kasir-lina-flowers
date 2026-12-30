"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ShoppingBag } from "lucide-react";
import { StoreBrand } from "@/components/StoreBrand";
import { useRetailCart } from "@/lib/RetailCartProvider";

export function RetailHeader() {
  const pathname = usePathname();
  const { count, loaded } = useRetailCart();
  const cartCount = loaded ? count : 0;
  return <header className="sticky top-0 z-40 border-b border-pink-100 bg-white/95 shadow-sm shadow-pink-100 backdrop-blur-md">
    <div className="mx-auto flex w-full max-w-[1600px] flex-wrap items-center justify-between gap-3 px-4 py-3 md:px-6 lg:px-8">
      <StoreBrand subtitle="Toko Online" href="/toko" />
      <nav aria-label="Navigasi toko" className="flex w-full flex-wrap items-center gap-1 text-sm font-bold text-pink-700 sm:w-auto sm:gap-2">
        {pathname === "/toko" ? <span aria-current="page" className="rounded-xl bg-pink-50 px-3 py-2">Etalase</span>
          : <Link href="/toko" className="rounded-xl px-3 py-2 hover:bg-pink-50 focus-visible:outline-2 focus-visible:outline-pink-700">Etalase</Link>}
        <Link href="/lacak" className="rounded-xl px-3 py-2 hover:bg-pink-50 focus-visible:outline-2 focus-visible:outline-pink-700">Lacak pesanan</Link>
        <Link href="/" className="rounded-xl px-3 py-2 hover:bg-pink-50 focus-visible:outline-2 focus-visible:outline-pink-700">Galeri foto</Link>
        <Link href="/toko/keranjang" aria-label={`Keranjang, ${cartCount} barang`} title="Keranjang" className="relative inline-flex size-10 items-center justify-center rounded-xl bg-pink-600 text-white shadow-sm shadow-pink-200 hover:bg-pink-700 focus-visible:outline-2 focus-visible:outline-pink-700">
          <ShoppingBag size={19} aria-hidden="true" />
          {cartCount > 0 && <span aria-hidden="true" className="absolute -right-1.5 -top-1.5 flex min-w-5 items-center justify-center rounded-full bg-rose-950 px-1 text-[10px] font-black text-white">{cartCount}</span>}
        </Link>
      </nav>
    </div>
  </header>;
}
