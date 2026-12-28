"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Flower2, Search } from "lucide-react";
import { RetailHeader } from "@/components/RetailHeader";
import { useRetailCatalog } from "@/lib/useRetailCatalog";
import { useTampilBertahap } from "@/lib/tampilBertahap";
import { filterRetailProducts, optionStatus, preferredOption, productionText, retailCriteriaKey, rupiah, startingPrice, type RetailAvailability, type RetailProduct, type RetailSort } from "@/lib/retailStorefront";

function CatalogResults({ products }: { products: RetailProduct[] }) {
  const { tampil, adaLagi, penandaRef } = useTampilBertahap(products, 16);
  return <>
    <p className="mb-4 text-sm text-slate-600" aria-live="polite">{products.length} produk ditemukan</p>
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 sm:gap-5">
      {tampil.map(product => {
        const minPrice = startingPrice(product);
        const available = product.options.some(option => option.available);
        const minAvailablePrice = Math.min(...product.options.filter(option => option.available).map(option => option.price));
        const preview = preferredOption(product);
        const image = product.photo ?? product.photos[0] ?? preview.photo;
        const multiplePrices = new Set(product.options.map(option => option.price)).size > 1;
        return <Link key={product.id} href={`/toko/p/${encodeURIComponent(product.slug)}`} className="group overflow-hidden rounded-2xl border border-pink-100 bg-white shadow-sm transition hover:border-pink-300 hover:shadow-lg focus-visible:outline-2 focus-visible:outline-pink-500">
          <div className="relative aspect-square bg-pink-50">
            {image ? <Image src={image} alt={product.name} fill sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw" className="object-cover transition group-hover:scale-105" /> : <div className="flex h-full items-center justify-center text-pink-200"><Flower2 size={48} /></div>}
          </div>
          <div className="space-y-1.5 p-3 sm:p-4">
            {product.category && <p className="text-xs font-bold text-pink-700">{product.category.name}</p>}
            <h2 className="line-clamp-2 font-bold text-rose-950">{product.name}</h2>
            <p className="text-sm font-bold text-slate-900">{multiplePrices ? "Mulai dari " : ""}{rupiah(minPrice)} /pcs</p>
            <p className={`text-xs font-semibold ${available ? "text-emerald-700" : "text-slate-500"}`}>{available ? optionStatus(preview) : "Sementara tidak tersedia"}</p>
            {available && minAvailablePrice > minPrice && <p className="text-xs text-slate-600">Pilihan yang dapat dipesan mulai {rupiah(minAvailablePrice)} /pcs</p>}
            {productionText(preview) && <p className="text-xs text-slate-600">{productionText(preview)}</p>}
          </div>
        </Link>;
      })}
    </div>
    {adaLagi && <div ref={penandaRef} className="mt-7 flex justify-center"><span className="rounded-full bg-white px-4 py-2 text-sm text-slate-500">Memuat produk berikutnya…</span></div>}
  </>;
}

export default function TokoPage() {
  const { products, state, reload } = useRetailCatalog();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [availability, setAvailability] = useState<RetailAvailability>("all");
  const [sort, setSort] = useState<RetailSort>("newest");
  const categories = useMemo(() => [...new Map((products ?? []).flatMap(product => product.category ? [[product.category.slug, product.category] as const] : [])).values()].sort((a, b) => a.name.localeCompare(b.name, "id")), [products]);
  const filtered = useMemo(() => filterRetailProducts(products ?? [], search, category, availability, sort), [products, search, category, availability, sort]);
  const resultsKey = retailCriteriaKey(search, category, availability, sort);

  return <div className="min-h-screen bg-gradient-to-b from-pink-50 to-white text-slate-800">
    <RetailHeader />
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <section className="mb-8 rounded-3xl bg-rose-950 px-6 py-8 text-white sm:px-10">
        <p className="text-xs font-bold uppercase tracking-[.2em] text-pink-200">Lina Flowers Retail</p>
        <h1 className="mt-2 text-3xl font-black sm:text-4xl">Temukan pilihan untuk setiap momen</h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-pink-50 sm:text-base">Sebagian produk dibuat sesuai pesanan (MTO). Harga ditampilkan per pcs; lama produksi tercantum pada setiap pilihan dan belum termasuk pengiriman.</p>
        <p className="mt-3 text-sm text-pink-100">Checkout retail dan perhitungan ongkir otomatis akan tersedia pada tahap berikutnya.</p>
      </section>

      {state === "loading" && <div role="status" className="rounded-2xl bg-white p-8 text-center text-slate-600">Memuat katalog retail…</div>}
      {state === "error" && <div role="alert" className="rounded-2xl border border-red-200 bg-white p-8 text-center"><p className="font-bold text-red-800">Katalog retail belum dapat dimuat.</p><p className="mt-1 text-sm text-slate-600">Layanan katalog sedang tidak tersedia. Coba lagi nanti atau lihat katalog permintaan manual.</p><button onClick={reload} className="mt-4 rounded-full bg-pink-600 px-5 py-2 font-bold text-white">Coba lagi</button><p className="mt-3"><Link href="/" className="text-sm font-semibold text-pink-700 underline">Buka katalog manual</Link></p></div>}
      {state === "ready" && products && <>
        {products.length === 0 ? <div className="rounded-2xl border border-pink-100 bg-white p-10 text-center"><Flower2 className="mx-auto text-pink-300" size={44} /><p className="mt-3 font-bold">Belum ada produk retail yang diterbitkan.</p><p className="mt-1 text-sm text-slate-600">Silakan lihat katalog permintaan manual sementara ini.</p><Link href="/" className="mt-4 inline-block font-bold text-pink-700 underline">Buka katalog manual</Link></div> : <>
          <div className="mb-6 grid gap-3 rounded-2xl border border-pink-100 bg-white p-4 sm:grid-cols-2 lg:grid-cols-4">
            <label className="relative"><span className="mb-1 block text-xs font-bold">Cari produk</span><Search className="absolute bottom-3 left-3 text-slate-400" size={17} /><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Nama atau deskripsi" className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm" /></label>
            <label><span className="mb-1 block text-xs font-bold">Kategori</span><select value={category} onChange={e => setCategory(e.target.value)} className="w-full rounded-xl border border-slate-200 p-2.5 text-sm"><option value="">Semua kategori</option>{categories.map(item => <option key={item.slug} value={item.slug}>{item.name}</option>)}</select></label>
            <label><span className="mb-1 block text-xs font-bold">Ketersediaan</span><select value={availability} onChange={e => setAvailability(e.target.value as RetailAvailability)} className="w-full rounded-xl border border-slate-200 p-2.5 text-sm"><option value="all">Semua</option><option value="available">Dapat dipesan</option><option value="unavailable">Sementara tidak tersedia</option></select></label>
            <label><span className="mb-1 block text-xs font-bold">Urutkan</span><select value={sort} onChange={e => setSort(e.target.value as RetailSort)} className="w-full rounded-xl border border-slate-200 p-2.5 text-sm"><option value="newest">Terbaru</option><option value="name">Nama A–Z</option><option value="low">Harga terendah</option><option value="high">Harga tertinggi</option></select></label>
          </div>
          {filtered.length === 0 ? <div className="rounded-2xl bg-white p-10 text-center"><p className="font-bold">Tidak ada produk yang cocok.</p><button onClick={() => { setSearch(""); setCategory(""); setAvailability("all"); }} className="mt-3 font-semibold text-pink-700 underline">Hapus filter</button></div> : <CatalogResults key={resultsKey} products={filtered} />}
        </>}
      </>}
    </main>
  </div>;
}
