"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { HargaRetail } from "@/components/HargaRetail";
import { KatalogProduk } from "@/components/KatalogProduk";
import { RetailMediaEditor, type MarketplaceProduct } from "@/components/RetailMediaEditor";

export default function MarketplaceProductsClient() {
  const [products, setProducts] = useState<MarketplaceProduct[]>([]);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState<MarketplaceProduct | null>(null);
  const [dialog, setDialog] = useState<"price" | "catalog" | "media" | null>(null);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const reload = useCallback(async () => {
    const response = await fetch("/api/produk", { cache: "no-store" });
    if (!response.ok) throw Error("Produk belum dapat dimuat.");
    setProducts(await response.json() as MarketplaceProduct[]);
    setLoading(false);
  }, []);
  useEffect(() => {
    const timer = window.setTimeout(() => void reload().catch(error => { setMessage(error.message); setLoading(false); }), 0);
    return () => window.clearTimeout(timer);
  }, [reload]);
  const filtered = useMemo(() => products.filter(row => row.nama_produk.toLocaleLowerCase("id").includes(query.toLocaleLowerCase("id"))), [products, query]);
  const open = (row: MarketplaceProduct, mode: "price" | "catalog" | "media") => { setActive(row); setDialog(mode); };
  const close = () => { setDialog(null); setActive(null); void reload().catch(error => setMessage(error.message)); };
  return <main className="min-h-dvh bg-pink-50 px-4 py-8 text-rose-950 sm:px-8">
    <div className="mx-auto max-w-6xl">
      <Link href="/toko/dashboard" className="font-semibold text-pink-700 underline">Kembali ke Marketplace</Link>
      <h1 className="mt-4 text-3xl font-black">Produk toko online</h1>
      <p className="mt-2 max-w-3xl text-sm text-slate-600">Atur harga per pcs, foto, variasi, dan status terbit. Harga POS tetap dikelola di Kasir. Foto dan variasi produk digunakan bersama oleh kedua area.</p>
      <label className="mt-6 block max-w-lg text-sm font-semibold">Cari produk
        <input className="mt-1 w-full rounded-xl border border-pink-200 bg-white px-4 py-2.5" value={query} onChange={event => setQuery(event.target.value)} placeholder="Nama produk" /></label>
      {message && <p role="alert" className="mt-4 rounded-xl bg-amber-50 p-3 text-sm">{message}</p>}
      {loading ? <p className="mt-6">Memuat produk…</p> : <p className="mt-4 text-sm">{filtered.length} produk</p>}
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{filtered.map(row =>
        <article key={row.id} className="flex gap-3 rounded-2xl border border-pink-100 bg-white p-4">
          <div className="relative size-20 shrink-0 overflow-hidden rounded-xl bg-pink-50">
            {row.gambar && <Image src={row.gambar} alt="" fill sizes="80px" className="object-cover" />}
          </div>
          <div className="min-w-0 flex-1"><h2 className="font-bold">{row.nama_produk}</h2>
            <p className="mt-1 text-xs text-slate-500">#{row.id} · {row.variants.length} variasi</p>
            <div className="mt-3 flex flex-wrap gap-2 text-xs font-bold">
              <button type="button" className="rounded-lg bg-pink-100 px-2 py-1.5 text-pink-800" onClick={() => open(row, "price")}>Harga per pcs</button>
              <button type="button" className="rounded-lg bg-pink-100 px-2 py-1.5 text-pink-800" onClick={() => open(row, "catalog")}>Terbit & pilihan</button>
              <button type="button" className="rounded-lg bg-pink-100 px-2 py-1.5 text-pink-800" onClick={() => open(row, "media")}>Foto</button>
            </div>
          </div>
        </article>)}</div>
    </div>
    {active && dialog === "price" && <HargaRetail key={active.id} product={active} close={close} />}
    {active && dialog === "catalog" && <KatalogProduk key={active.id} product={active} close={close} editPhotos={() => setDialog("media")} />}
    {active && dialog === "media" && <RetailMediaEditor key={active.id} product={active} close={close} refreshed={reload} />}
  </main>;
}
