"use client";

import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { GaleriProduk } from "@/components/GaleriProduk";
import { RetailHeader } from "@/components/RetailHeader";
import { useRetailCart } from "@/lib/RetailCartProvider";
import { validRetailQuantity } from "@/lib/retailCart";
import { optionStatus, preferredOption, productionText, retailGallery, rupiah, type RetailOption } from "@/lib/retailStorefront";
import { useRetailCatalog } from "@/lib/useRetailCatalog";
import { useRetailCheckoutStatus } from "@/lib/useRetailCheckoutStatus";
import { isRetailReviewProduct } from "@/lib/retailReviewProducts";

function ProductDetails({ product, variantId }: { product: NonNullable<ReturnType<typeof useRetailCatalog>["products"]>[number]; variantId: number }) {
  const { add, loaded } = useRetailCart();
  const checkoutEnabled = useRetailCheckoutStatus();
  const initial = preferredOption(product);
  const [selectedId, setSelectedId] = useState<number | null>(
    variantId > 0 && product.options.some(option => option.id === variantId) ? variantId : initial.id);
  const [quantity, setQuantity] = useState("1");
  const [pending, setPending] = useState(false);
  const [feedback, setFeedback] = useState("");
  const selected = product.options.find(option => option.id === selectedId) ?? initial;
  const galleryProduct = retailGallery(product);
  const galleryOption = { name: selected.name, gambar: selected.photo };
  const isReviewProduct = isRetailReviewProduct(product.slug);
  return <>
    <nav aria-label="Jejak halaman" className="mb-5 text-sm text-slate-600"><Link href="/toko" className="hover:text-pink-700">Etalase</Link> <span aria-hidden="true">/</span> {product.name}</nav>
    <div className="grid gap-7 lg:grid-cols-2 lg:gap-10">
      <div className="relative aspect-square overflow-hidden rounded-3xl border border-pink-100 bg-white shadow-sm">
        <GaleriProduk key={`${product.slug}-${selected.id ?? "base"}`} produk={galleryProduct} varian={galleryOption} />
      </div>
      <div>
        {isReviewProduct && <div role="note" className="mb-5 rounded-2xl border border-rose-300 bg-rose-100 p-4 text-sm font-bold text-rose-950">PRODUK UJI — Foto, harga, berat dan ukuran hanya simulasi. Produk ini belum dijual.</div>}
        {product.category && <p className="mb-2 text-sm font-bold text-pink-700">{product.category.name}</p>}
        <h1 className="text-3xl font-black text-rose-950 sm:text-4xl">{product.name}</h1>
        <p className="mt-5 whitespace-pre-line text-slate-700">{product.description}</p>
        {product.options.length > 1 && <fieldset className="mt-7"><legend className="font-bold text-slate-900">Pilih variasi</legend><div className="mt-3 flex flex-wrap gap-2">{product.options.map((option: RetailOption) => <button key={option.id ?? "base"} type="button" aria-pressed={selected.id === option.id} onClick={() => setSelectedId(option.id)} className={`rounded-xl border px-4 py-2 text-left text-sm ${selected.id === option.id ? "border-pink-600 bg-pink-50 text-pink-900" : "border-slate-200 bg-white"}`}><span className="block font-bold">{option.name}</span>{!option.available && <span className="block text-xs text-slate-500">Sementara tidak tersedia</span>}</button>)}</div></fieldset>}
        <div className="mt-7 rounded-2xl border border-pink-100 bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Harga pilihan</p>
          <p className="mt-1 text-2xl font-black text-rose-950">{rupiah(selected.price)} <span className="text-base font-semibold text-slate-500">/pcs {isReviewProduct ? "· simulasi" : ""}</span></p>
          <p className={`mt-3 font-bold ${selected.available ? "text-emerald-700" : "text-slate-600"}`}>{optionStatus(selected)}</p>
          {productionText(selected) && <p className="mt-1 text-sm text-slate-700">{productionText(selected)}</p>}
          <p className="mt-3 text-xs text-slate-500">Estimasi di atas adalah waktu produksi dalam hari kalender, bukan waktu pengiriman.</p>
        </div>
        <div className="mt-5 rounded-2xl border border-pink-100 bg-white p-5">
          <label className="block text-sm font-bold text-slate-900" htmlFor="retail-quantity">Jumlah (pcs)</label>
          <input id="retail-quantity" type="number" inputMode="numeric" min="1" step="1" value={quantity} onChange={event => { setQuantity(event.target.value); setFeedback(""); }} className="mt-2 w-28 rounded-xl border border-slate-300 px-3 py-2" />
          <button type="button" disabled={!selected.available || !loaded || pending} onClick={async () => {
            const value = Number(quantity);
            if (!validRetailQuantity(value)) { setFeedback("Jumlah harus bilangan bulat positif."); return; }
            setPending(true);
            const result = await add(product.id, selected.id, value);
            setFeedback(result.message);
            setPending(false);
          }} className="ml-3 rounded-xl bg-pink-600 px-5 py-2.5 font-bold text-white disabled:cursor-not-allowed disabled:bg-slate-300">{pending ? "Memeriksa…" : "Tambah ke keranjang"}</button>
          {!selected.available && <p className="mt-2 text-sm text-slate-600">Pilihan ini sementara tidak dapat dimasukkan ke keranjang.</p>}
          {feedback && <p role="status" className="mt-2 text-sm text-slate-700">{feedback} {feedback.startsWith("Produk ditambahkan") && <Link href="/toko/keranjang" className="font-bold text-pink-700 underline">Lihat keranjang</Link>}</p>}
        </div>
        <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-950"><p className="font-bold">{checkoutEnabled ? "Pengiriman dihitung saat checkout" : "Pemesanan online belum dibuka"}</p><p className="mt-1">{checkoutEnabled ? "Biaya pengiriman dihitung setelah alamat dan layanan pengiriman dipilih di checkout. Harga produk di atas belum termasuk pengiriman." : "Anda dapat melihat pilihan dan menyiapkan keranjang. Checkout dan pembayaran belum dapat diselesaikan saat ini."}</p><p className="mt-2">Untuk permintaan manual atau grosir, gunakan <Link href="/" className="font-bold underline">katalog permintaan manual</Link>.</p></div>
      </div>
    </div>
  </>;
}

function RetailProductContent() {
  const { slug } = useParams<{ slug: string }>();
  const searchParams = useSearchParams();
  const variantId = Number(searchParams.get("varian"));
  const { products, state, reload } = useRetailCatalog();
  const product = products?.find(item => item.slug === slug);
  return <div className="min-h-screen bg-gradient-to-b from-pink-50 to-white text-slate-800"><RetailHeader /><main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
    {state === "loading" && <div role="status" className="rounded-2xl bg-white p-10 text-center">Memuat detail produk…</div>}
    {state === "error" && <div role="alert" className="rounded-2xl bg-white p-10 text-center"><p className="font-bold">Detail produk belum dapat dimuat.</p><button onClick={reload} className="mt-4 rounded-full bg-pink-600 px-5 py-2 font-bold text-white">Coba lagi</button><p className="mt-4"><Link href="/toko" className="text-pink-700 underline">Kembali ke etalase</Link></p></div>}
    {state === "ready" && !product && <div className="rounded-2xl bg-white p-10 text-center"><h1 className="text-xl font-bold">Produk tidak ditemukan atau tidak lagi ditampilkan.</h1><Link href="/toko" className="mt-5 inline-flex items-center gap-2 font-bold text-pink-700"><ArrowLeft size={17} /> Kembali ke etalase</Link></div>}
    {state === "ready" && product && <ProductDetails key={`${product.slug}-${variantId}`} product={product} variantId={variantId} />}
  </main></div>;
}

export default function RetailProductPage() {
  return <Suspense fallback={<div className="min-h-screen bg-pink-50" />}><RetailProductContent /></Suspense>;
}
