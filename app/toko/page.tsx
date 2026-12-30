"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowDown, ArrowRight, Flower2, Search, ShoppingBag, Truck } from "lucide-react";
import { RetailHeader } from "@/components/RetailHeader";
import { useRetailCatalog } from "@/lib/useRetailCatalog";
import { useRetailCheckoutStatus } from "@/lib/useRetailCheckoutStatus";
import { isRetailReviewProduct } from "@/lib/retailReviewProducts";
import { useTampilBertahap } from "@/lib/tampilBertahap";
import { filterRetailProducts, optionStatus, preferredOption, productionText, retailCriteriaKey, rupiah, startingPrice, type RetailAvailability, type RetailProduct, type RetailSort } from "@/lib/retailStorefront";

function CatalogResults({ products }: { products: RetailProduct[] }) {
  const { tampil, adaLagi, penandaRef } = useTampilBertahap(products, 16);
  return <>
    <p className="mb-4 text-sm text-stone-600" aria-live="polite">{products.length} produk ditemukan</p>
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">
      {tampil.map(product => {
        const minPrice = startingPrice(product);
        const available = product.options.some(option => option.available);
        const minAvailablePrice = Math.min(...product.options.filter(option => option.available).map(option => option.price));
        const preview = preferredOption(product);
        const image = product.photo ?? product.photos[0] ?? preview.photo;
        const multiplePrices = new Set(product.options.map(option => option.price)).size > 1;
        return <Link key={product.id} href={`/toko/p/${encodeURIComponent(product.slug)}`} className="group overflow-hidden rounded-2xl border border-[#e8dad4] bg-white shadow-sm transition hover:-translate-y-1 hover:border-[#b96c83] hover:shadow-xl focus-visible:outline-2 focus-visible:outline-[#9b315e]">
          <div className="relative aspect-square overflow-hidden bg-[#f4ebe8]">
            {image ? <Image src={image} alt={product.name} fill sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw" className="object-cover transition duration-500 group-hover:scale-105" /> : <div className="flex h-full items-center justify-center text-[#d9a8b7]"><Flower2 size={48} /></div>}
          </div>
          <div className="space-y-1.5 p-3 sm:p-4">
            {isRetailReviewProduct(product.slug) && <p className="text-xs font-bold uppercase tracking-wide text-[#a02c47]">Produk uji · harga simulasi</p>}
            {product.category && <p className="text-xs font-bold uppercase tracking-wider text-[#9b315e]">{product.category.name}</p>}
            <h2 className="line-clamp-2 font-bold text-[#421527]">{product.name}</h2>
            <p className="text-sm font-bold text-[#421527]">{multiplePrices ? "Mulai dari " : ""}{rupiah(minPrice)} /pcs</p>
            <p className={`text-xs font-semibold ${available ? "text-emerald-700" : "text-stone-500"}`}>{available ? optionStatus(preview) : "Sementara tidak tersedia"}</p>
            {available && minAvailablePrice > minPrice && <p className="text-xs text-stone-600">Pilihan yang dapat dipesan mulai {rupiah(minAvailablePrice)} /pcs</p>}
            {productionText(preview) && <p className="text-xs text-stone-600">{productionText(preview)}</p>}
          </div>
        </Link>;
      })}
    </div>
    {adaLagi && <div ref={penandaRef} className="mt-7 flex justify-center"><span className="rounded-full bg-white px-4 py-2 text-sm text-stone-500">Memuat produk berikutnya…</span></div>}
  </>;
}

export default function TokoPage() {
  const { products, state, reload } = useRetailCatalog();
  const checkoutEnabled = useRetailCheckoutStatus();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [availability, setAvailability] = useState<RetailAvailability>("all");
  const [sort, setSort] = useState<RetailSort>("newest");
  const categories = useMemo(() => [...new Map((products ?? []).flatMap(product => product.category ? [[product.category.slug, product.category] as const] : [])).values()].sort((a, b) => a.name.localeCompare(b.name, "id")), [products]);
  const filtered = useMemo(() => filterRetailProducts(products ?? [], search, category, availability, sort), [products, search, category, availability, sort]);
  const resultsKey = retailCriteriaKey(search, category, availability, sort);

  return <div className="min-h-screen bg-[#fbf7f4] text-[#421527]">
    <RetailHeader />
    <main>
      <section className="relative isolate min-h-[410px] overflow-hidden bg-[#461125] text-white sm:min-h-[470px]">
        <Image src="/retail/hero-studio.webp" alt="" fill priority sizes="100vw" className="object-cover object-[64%_center]" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#310916]/95 via-[#451326]/82 to-[#451326]/15 sm:from-[#310916]/94 sm:via-[#451326]/68 sm:to-transparent" />
        <div className="relative mx-auto flex min-h-[410px] max-w-7xl flex-col justify-center px-5 py-12 sm:min-h-[470px] sm:px-8 lg:px-12">
          <p className="mb-5 w-fit border-b border-[#eebecb]/70 pb-2 text-xs font-bold uppercase tracking-[.27em] text-[#f7dbe4]">Lina Flowers · koleksi retail</p>
          <h1 className="max-w-2xl font-serif text-4xl leading-[1.1] font-semibold sm:text-6xl">Pilihan istimewa untuk momen yang berarti.</h1>
          <p className="mt-6 max-w-xl text-sm leading-7 text-[#fcecf0] sm:text-base">Jelajahi koleksi retail yang diterbitkan. Setiap pilihan menampilkan harga per pcs, ketersediaan, dan waktu produksi. Beberapa dibuat khusus setelah dipesan.</p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <a href="#koleksi" className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[#f7dce5] px-6 py-2.5 text-sm font-bold text-[#501029] transition hover:bg-white focus-visible:outline-2 focus-visible:outline-white">Lihat koleksi <ArrowDown size={17} /></a>
            <Link href="/" className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/70 px-6 py-2.5 text-sm font-bold text-white transition hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-white">Katalog permintaan manual <ArrowRight size={17} /></Link>
          </div>
        </div>
      </section>

      <div className="border-b border-[#eedfda] bg-white">
        <div className="mx-auto grid max-w-7xl gap-5 px-5 py-5 text-sm text-[#5d3e46] sm:grid-cols-3 sm:gap-8 sm:px-8 lg:px-12">
          <p className="flex items-center gap-3"><Flower2 className="shrink-0 text-[#a64569]" size={22} /> Pilihan retail dari Lina Flowers</p>
          <p className="flex items-center gap-3"><ShoppingBag className="shrink-0 text-[#a64569]" size={22} /> Harga jelas per pcs pada setiap pilihan</p>
          <p className="flex items-center gap-3"><Truck className="shrink-0 text-[#a64569]" size={22} /> {checkoutEnabled ? "Ongkir dihitung dari alamat saat checkout" : "Ongkir berdasarkan alamat saat checkout dibuka"}</p>
        </div>
      </div>

      <section id="koleksi" className="mx-auto max-w-7xl scroll-mt-6 px-5 py-12 sm:px-8 sm:py-16 lg:px-12">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-3">
          <div><p className="text-xs font-bold uppercase tracking-[.22em] text-[#9b315e]">Etalase retail</p><h2 className="mt-2 font-serif text-3xl font-semibold sm:text-4xl">Koleksi yang tersedia</h2></div>
          <p className="max-w-md text-sm leading-6 text-stone-600">{checkoutEnabled ? "Pilih produk untuk keranjang. Ongkir dihitung setelah alamat dan layanan dipilih saat checkout." : "Pemesanan online belum dibuka. Katalog permintaan manual tetap dapat digunakan."}</p>
        </div>
        {state === "loading" && <div role="status" className="rounded-2xl border border-[#e8dad4] bg-white p-10 text-center text-stone-600">Memuat katalog retail…</div>}
        {state === "error" && <div role="alert" className="rounded-2xl border border-red-200 bg-white p-8 text-center"><p className="font-bold text-red-800">Katalog retail belum dapat dimuat.</p><p className="mt-2 text-sm text-stone-600">Layanan katalog sedang tidak tersedia. Coba lagi nanti atau lihat katalog permintaan manual.</p><button onClick={reload} className="mt-5 rounded-full bg-[#9b315e] px-5 py-2.5 font-bold text-white">Coba lagi</button><p className="mt-4"><Link href="/" className="text-sm font-semibold text-[#8d2853] underline">Buka katalog manual</Link></p></div>}
        {state === "ready" && products && <>
          {products.length === 0 ? <div className="grid overflow-hidden rounded-[2rem] border border-[#e9d8d2] bg-white shadow-sm lg:grid-cols-[1.1fr_.9fr]">
            <div className="p-7 sm:p-10 lg:p-12"><span className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-[#fae8ec] text-[#ac4771]"><Flower2 size={29} /></span><p className="mt-7 text-xs font-bold uppercase tracking-[.2em] text-[#9b315e]">Koleksi sedang disiapkan</p><h3 className="mt-3 max-w-lg font-serif text-3xl leading-tight font-semibold sm:text-4xl">Belum ada produk retail yang diterbitkan.</h3><p className="mt-5 max-w-lg text-sm leading-7 text-stone-600">Kami sedang melengkapi informasi setiap pilihan sebelum ditampilkan di sini. Untuk kebutuhan saat ini, Anda tetap bisa melihat katalog permintaan manual dan mengajukan permintaan seperti biasa.</p><Link href="/" className="mt-7 inline-flex min-h-11 items-center gap-2 rounded-full bg-[#7b2148] px-6 py-2.5 text-sm font-bold text-white transition hover:bg-[#591530]">Buka katalog permintaan manual <ArrowRight size={17} /></Link></div>
            <div className="flex flex-col justify-center border-t border-[#eedfda] bg-[#f6ede9] p-7 sm:p-10 lg:border-t-0 lg:border-l"><p className="text-xs font-bold uppercase tracking-[.2em] text-[#9b315e]">Saat koleksi terbit</p><ol className="mt-6 space-y-6"><li className="flex gap-4"><span className="font-serif text-2xl text-[#a64569]">01</span><span><strong className="block">Pilih produk dan variasi</strong><span className="mt-1 block text-sm leading-6 text-stone-600">Lihat harga, ketersediaan, dan estimasi produksi tiap pilihan.</span></span></li><li className="flex gap-4"><span className="font-serif text-2xl text-[#a64569]">02</span><span><strong className="block">Periksa keranjang</strong><span className="mt-1 block text-sm leading-6 text-stone-600">Tinjau jumlah dan rincian sebelum melanjutkan.</span></span></li><li className="flex gap-4"><span className="font-serif text-2xl text-[#a64569]">03</span><span><strong className="block">Tentukan alamat dan pengiriman</strong><span className="mt-1 block text-sm leading-6 text-stone-600">Tarif yang tersedia dihitung pada checkout saat pemesanan online dibuka.</span></span></li></ol></div>
          </div> : <>
            <div className="mb-6 grid gap-3 rounded-2xl border border-[#e8dad4] bg-white p-4 sm:grid-cols-2 lg:grid-cols-4">
              <label className="relative"><span className="mb-1 block text-xs font-bold">Cari produk</span><Search className="absolute bottom-3 left-3 text-stone-400" size={17} /><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Nama atau deskripsi" className="w-full rounded-xl border border-stone-300 py-2.5 pl-9 pr-3 text-sm" /></label>
              <label><span className="mb-1 block text-xs font-bold">Kategori</span><select value={category} onChange={e => setCategory(e.target.value)} className="w-full rounded-xl border border-stone-300 p-2.5 text-sm"><option value="">Semua kategori</option>{categories.map(item => <option key={item.slug} value={item.slug}>{item.name}</option>)}</select></label>
              <label><span className="mb-1 block text-xs font-bold">Ketersediaan</span><select value={availability} onChange={e => setAvailability(e.target.value as RetailAvailability)} className="w-full rounded-xl border border-stone-300 p-2.5 text-sm"><option value="all">Semua</option><option value="available">Dapat dipesan</option><option value="unavailable">Sementara tidak tersedia</option></select></label>
              <label><span className="mb-1 block text-xs font-bold">Urutkan</span><select value={sort} onChange={e => setSort(e.target.value as RetailSort)} className="w-full rounded-xl border border-stone-300 p-2.5 text-sm"><option value="newest">Terbaru</option><option value="name">Nama A–Z</option><option value="low">Harga terendah</option><option value="high">Harga tertinggi</option></select></label>
            </div>
            {filtered.length === 0 ? <div className="rounded-2xl bg-white p-10 text-center"><p className="font-bold">Tidak ada produk yang cocok.</p><button onClick={() => { setSearch(""); setCategory(""); setAvailability("all"); }} className="mt-3 font-semibold text-[#8d2853] underline">Hapus filter</button></div> : <CatalogResults key={resultsKey} products={filtered} />}
          </>}
        </>}
      </section>
    </main>
  </div>;
}
