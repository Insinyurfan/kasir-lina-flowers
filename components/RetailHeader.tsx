"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Flower2, ShoppingBag } from "lucide-react";
import { useRetailCart } from "@/lib/RetailCartProvider";

export function RetailHeader() {
  const { count, loaded } = useRetailCart();
  const [brand, setBrand] = useState("Lina Flowers");
  const [logo, setLogo] = useState<string | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/pengaturan?tampilan=1", { cache: "no-store", signal: controller.signal })
      .then(async response => response.ok ? response.json() : null)
      .then(settings => {
        if (controller.signal.aborted || !settings) return;
        setBrand(typeof settings.brand === "string" && settings.brand.trim() ? settings.brand.trim() : "Lina Flowers");
        setLogo(typeof settings.logo === "string" && settings.logo.trim() ? settings.logo : null);
      }).catch(() => {});
    return () => controller.abort();
  }, []);
  return <header className="sticky top-0 z-40 border-b border-pink-100 bg-white/90 shadow-sm shadow-pink-100 backdrop-blur-md">
    <div className="mx-auto flex w-full max-w-[1600px] flex-wrap items-center justify-between gap-3 px-4 py-3 md:px-6 lg:px-8">
      <Link href="/" className="flex min-w-0 items-center gap-3" aria-label={brand}>
        <span className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border-2 border-pink-200 bg-white shadow-sm">
          {logo ? <Image src={logo} unoptimized width={40} height={40} alt="Logo" className="size-full object-contain p-0.5" /> : <Flower2 size={22} className="text-pink-500" />}
        </span>
        <span className="min-w-0"><strong className="block truncate text-base font-black leading-tight text-rose-950">{brand}</strong>
          <small className="block text-[11px] font-semibold text-pink-500">Toko Online</small></span>
      </Link>
      <nav aria-label="Navigasi toko" className="flex w-full flex-wrap items-center gap-2 text-sm font-bold text-pink-700 sm:w-auto">
        <Link href="/toko" className="rounded-xl px-3 py-2 hover:bg-pink-50">Etalase</Link>
        <Link href="/lacak" className="rounded-xl px-3 py-2 hover:bg-pink-50">Lacak pesanan</Link>
        <Link href="/" className="rounded-xl px-3 py-2 hover:bg-pink-50">Galeri foto</Link>
        <Link href="/toko/keranjang" className="inline-flex items-center gap-1 rounded-xl bg-pink-600 px-3 py-2 text-white shadow-sm shadow-pink-200 hover:bg-pink-700"><ShoppingBag size={17} /> Keranjang{loaded && count > 0 ? ` (${count})` : ""}</Link>
      </nav>
    </div>
  </header>;
}
