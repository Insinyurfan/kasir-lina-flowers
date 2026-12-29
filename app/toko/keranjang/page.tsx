"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, Flower2, Trash2 } from "lucide-react";
import { RetailHeader } from "@/components/RetailHeader";
import RetailShippingDestinationForm from "@/components/RetailShippingDestinationForm";
import { useRetailCart } from "@/lib/RetailCartProvider";
import { findCartOption, optionChanged, retailCartTotal, type RetailCartRow } from "@/lib/retailCart";
import { optionStatus, productionText, rupiah, type RetailProduct } from "@/lib/retailStorefront";
import { useRetailCatalog } from "@/lib/useRetailCatalog";

function CartLine({ row, products, onMessage }: { row: RetailCartRow; products: RetailProduct[]; onMessage: (value: string) => void }) {
  const { setQuantity, remove, acknowledge } = useRetailCart();
  const current = findCartOption(products, row);
  const option = current?.option;
  const product = current?.product;
  const changed = option ? optionChanged(row.seen, option) : false;
  const image = option?.photo ?? product?.photo ?? product?.photos[0] ?? null;
  const enabled = Boolean(option?.available);
  const label = current?.product.name ?? "Pilihan tidak lagi ditampilkan";
  const update = (quantity: number) => {
    const result = setQuantity(row.productId, row.variantId, quantity, products);
    onMessage(result.ok ? "" : result.message);
    return result.ok;
  };

  return <article className="flex gap-4 rounded-2xl border border-pink-100 bg-white p-4 sm:p-5">
    <div className="relative size-20 shrink-0 overflow-hidden rounded-xl bg-pink-50 sm:size-28">
      {image ? <Image src={image} alt="" fill sizes="112px" className="object-cover" /> : <div className="flex size-full items-center justify-center text-pink-300"><Flower2 size={32} /></div>}
    </div>
    <div className="min-w-0 flex-1">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div><h2 className="font-bold text-rose-950">{current ? <Link href={`/toko/p/${encodeURIComponent(current.product.slug)}`} className="hover:underline">{label}</Link> : label}</h2>
          {option && product?.options.length !== 1 && <p className="text-sm text-slate-600">{option.name}</p>}
        </div>
        <button type="button" onClick={() => remove(row.productId, row.variantId)} className="inline-flex items-center gap-1 text-sm font-semibold text-red-700"><Trash2 size={16} /> Hapus</button>
      </div>
      {option ? <>
        <p className="mt-2 font-bold">{rupiah(option.price)} /pcs</p>
        <p className={`text-sm ${enabled ? "text-emerald-700" : "text-slate-600"}`}>{optionStatus(option)}</p>
        {productionText(option) && <p className="text-sm text-slate-600">{productionText(option)}</p>}
      </> : <p className="mt-2 text-sm text-slate-600">Produk atau variasi ini telah ditarik dari etalase.</p>}
      {changed && <div className="mt-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-950">
        <p>Harga, status, atau estimasi pilihan berubah. Tinjau informasi terbaru di atas.</p>
        {enabled && <button type="button" onClick={() => acknowledge(row.productId, row.variantId, products)} className="mt-1 font-bold underline">Saya sudah meninjau</button>}
      </div>}
      {option && !enabled && <p className="mt-2 text-sm font-semibold text-amber-800">Pilihan ini tidak masuk subtotal sementara.</p>}
      {option && <div className="mt-3 flex flex-wrap items-center gap-2">
        <label className="text-sm font-semibold" htmlFor={`qty-${row.productId}-${row.variantId ?? "base"}`}>Jumlah pcs</label>
        <button type="button" disabled={!enabled || row.quantity <= 1} onClick={() => update(row.quantity - 1)} className="size-9 rounded-lg border border-slate-300 disabled:opacity-40" aria-label={`Kurangi jumlah ${label}`}>−</button>
        <input key={`${row.productId}-${row.variantId}-${row.quantity}`} id={`qty-${row.productId}-${row.variantId ?? "base"}`} type="number" min="1" step="1" defaultValue={row.quantity} disabled={!enabled} onBlur={event => { if (!update(Number(event.currentTarget.value))) event.currentTarget.value = String(row.quantity); }} className="w-20 rounded-lg border border-slate-300 px-2 py-1.5 text-center disabled:bg-slate-100" />
        <button type="button" disabled={!enabled} onClick={() => update(row.quantity + 1)} className="size-9 rounded-lg border border-slate-300 disabled:opacity-40" aria-label={`Tambah jumlah ${label}`}>+</button>
      </div>}
    </div>
  </article>;
}

export default function RetailCartPage() {
  const { rows, loaded, clear } = useRetailCart();
  const { products, state, reload } = useRetailCatalog();
  const [message, setMessage] = useState("");
  const [checkoutAvailable, setCheckoutAvailable] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/checkout-retail/status", { cache: "no-store", signal: controller.signal })
      .then(async response => response.ok ? response.json() : { enabled: false })
      .then(data => { if (!controller.signal.aborted) setCheckoutAvailable(data.enabled === true); })
      .catch(() => { if (!controller.signal.aborted) setCheckoutAvailable(false); });
    return () => controller.abort();
  }, []);
  const total = products ? retailCartTotal(rows, products) : null;
  const availableCount = products ? rows.reduce((count, row) => count + (findCartOption(products, row)?.option.available ? row.quantity : 0), 0) : 0;
  const quoteKey = products ? JSON.stringify(rows.map(row => {
    const current = findCartOption(products, row);
    return [row.productId, row.variantId, row.quantity, current?.option.price, current?.option.available,
      current?.option.status, current?.option.estimate];
  })) : "";
  const checkoutReady = checkoutAvailable && products && total !== null && rows.every(row => {
    const option = findCartOption(products, row)?.option;
    return option?.available && !optionChanged(row.seen, option);
  });

  return <div className="min-h-screen bg-gradient-to-b from-pink-50 to-white text-slate-800"><RetailHeader />
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <Link href="/toko" className="inline-flex items-center gap-2 text-sm font-bold text-pink-700"><ArrowLeft size={17} /> Kembali ke etalase</Link>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3"><h1 className="text-3xl font-black text-rose-950">Keranjang retail</h1>{rows.length > 0 && <button type="button" onClick={() => { clear(); setMessage(""); }} className="text-sm font-semibold text-red-700 underline">Kosongkan keranjang</button>}</div>
      <p className="mt-2 text-sm text-slate-600">Pilihan di perangkat ini disimpan untuk Anda. Harga dan ketersediaan diperiksa ulang saat halaman dibuka.</p>
      {!loaded && <p role="status" className="mt-6 rounded-2xl bg-white p-6">Memuat keranjang…</p>}
      {loaded && rows.length === 0 && <div className="mt-6 rounded-2xl bg-white p-10 text-center"><Flower2 className="mx-auto text-pink-300" size={40} /><p className="mt-3 font-bold">Keranjang retail masih kosong.</p><Link href="/toko" className="mt-3 inline-block font-semibold text-pink-700 underline">Jelajahi etalase</Link></div>}
      {loaded && rows.length > 0 && state === "loading" && <p role="status" className="mt-6 rounded-2xl bg-white p-6">Memeriksa harga dan ketersediaan terbaru…</p>}
      {loaded && rows.length > 0 && state === "error" && <div role="alert" className="mt-6 rounded-2xl bg-white p-6"><p className="font-bold text-red-800">Katalog retail belum dapat dimuat.</p><p className="mt-1 text-sm">Harga tersimpan tidak ditampilkan sebagai harga terkini.</p><button type="button" onClick={reload} className="mt-3 rounded-xl bg-pink-600 px-4 py-2 font-bold text-white">Coba lagi</button></div>}
      {loaded && rows.length > 0 && state === "ready" && products && <>
        {message && <p role="alert" className="mt-5 rounded-xl bg-amber-50 p-3 text-sm text-amber-950">{message}</p>}
        <div className="mt-6 space-y-3">{rows.map(row => <CartLine key={`${row.productId}:${row.variantId ?? "base"}`} row={row} products={products} onMessage={setMessage} />)}</div>
        <section className="mt-6 rounded-2xl border border-pink-100 bg-white p-5" aria-label="Ringkasan keranjang">
          <div className="flex justify-between gap-4"><span>Jumlah pcs tersedia</span><strong>{availableCount}</strong></div>
          <div className="mt-3 flex justify-between gap-4 text-lg"><span>Subtotal sementara</span><strong>{total === null ? "Periksa jumlah" : rupiah(total)}</strong></div>
          <p className="mt-3 text-sm text-slate-600">Subtotal berasal dari harga retail per pcs saat ini. Ongkir dapat diperiksa setelah alamat dan pin diisi. {checkoutAvailable ? "Rincian akhir akan diperiksa ulang di checkout." : "Checkout dan pembayaran retail belum tersedia."}</p>
          {checkoutReady && <Link href="/toko/checkout" className="mt-4 inline-block rounded-xl bg-pink-600 px-5 py-2.5 font-bold text-white">Lanjut ke checkout</Link>}
        </section>
        <RetailShippingDestinationForm key={quoteKey}
          rows={rows.map(row => ({ productId: row.productId, variantId: row.variantId, quantity: row.quantity }))} />
      </>}
    </main>
  </div>;
}
