"use client";

import { useState } from "react";
import { FormFotoVarian, FormGaleri, unggahFoto, type FotoDraf } from "@/components/FotoProdukForm";

export type MarketplaceProduct = {
  id: number;
  nama_produk: string;
  gambar: string | null;
  gambarTambahan: string[];
  variants: { id: number; name: string; gambar: string | null }[];
};

export function RetailMediaEditor({ product, close, refreshed }: {
  product: MarketplaceProduct; close: () => void; refreshed: () => Promise<void>;
}) {
  const [gallery, setGallery] = useState<FotoDraf[]>([product.gambar, ...product.gambarTambahan]
    .filter((value): value is string => Boolean(value)).map(src => ({ src })));
  const [variants, setVariants] = useState<Record<number, FotoDraf | undefined>>(
    Object.fromEntries(product.variants.map(row => [row.id, row.gambar ? { src: row.gambar } : undefined])));
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");
  const save = async () => {
    if (busy || uploading) return;
    setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/produk", { cache: "no-store" });
      if (!response.ok) throw Error("Produk gagal dimuat ulang.");
      const list = await response.json() as MarketplaceProduct[];
      const fresh = list.find(row => row.id === product.id);
      if (!fresh) throw Error("Produk tidak tersedia.");
      const oldGallery = [product.gambar, ...product.gambarTambahan].filter(Boolean);
      const newGallery = [fresh.gambar, ...fresh.gambarTambahan].filter(Boolean);
      if (JSON.stringify(oldGallery) !== JSON.stringify(newGallery) ||
        product.variants.some(row => fresh.variants.find(item => item.id === row.id)?.gambar !== row.gambar)) {
        throw Error("Foto produk telah berubah di tempat lain. Tutup editor dan buka ulang.");
      }
      const urls = [];
      for (const photo of gallery) urls.push(await unggahFoto(photo, product.nama_produk));
      const galleryResponse = await fetch("/api/produk", { method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: product.id, nama_produk: fresh.nama_produk,
          gambar: urls[0] ?? null, gambarTambahan: urls.slice(1) }) });
      const galleryData = await galleryResponse.json();
      if (!galleryResponse.ok) throw Error(galleryData.error ?? "Galeri gagal disimpan.");
      for (const row of product.variants) {
        const photo = variants[row.id];
        const url = photo ? await unggahFoto(photo, product.nama_produk) : null;
        if (url === row.gambar) continue;
        const variantResponse = await fetch(`/api/produk/${product.id}/variants`, { method: "PATCH",
          headers: { "Content-Type": "application/json" }, body: JSON.stringify({ variantId: row.id, gambar: url }) });
        const variantData = await variantResponse.json();
        if (!variantResponse.ok) throw Error(variantData.error ?? `Foto variasi ${row.name} gagal disimpan.`);
      }
      await refreshed();
      close();
    } catch (error) { setMessage(error instanceof Error ? error.message : "Foto gagal disimpan."); }
    finally { setBusy(false); }
  };
  return <div role="dialog" aria-modal="true" aria-label={`Foto ${product.nama_produk}`}
    className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3">
    <div className="max-h-[90dvh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-5 text-slate-800">
      <h2 className="text-xl font-bold">Foto {product.nama_produk}</h2>
      <p className="mt-1 text-sm text-slate-600">Foto produk dan variasi dipakai bersama oleh galeri, POS, dan toko online.</p>
      <div className="mt-5"><FormGaleri foto={gallery} onChange={setGallery} onBusy={setUploading} /></div>
      {product.variants.length > 0 && <section className="mt-5"><h3 className="font-bold">Foto variasi</h3>
        <div className="mt-3 grid grid-cols-2 gap-4 sm:grid-cols-3">{product.variants.map(row =>
          <div key={row.id} className="rounded-xl border border-pink-100 p-3">
            <p className="mb-2 text-sm font-semibold">{row.name}</p>
            <FormFotoVarian foto={variants[row.id]} nama={row.name} galeri={gallery}
              onChange={photo => setVariants(current => ({ ...current, [row.id]: photo }))} onBusy={setUploading} />
          </div>)}</div></section>}
      {message && <p role="alert" className="mt-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">{message}</p>}
      <div className="mt-5 flex justify-end gap-3"><button type="button" onClick={close} disabled={busy} className="rounded-xl border px-4 py-2">Tutup</button>
        <button type="button" onClick={() => void save()} disabled={busy || uploading}
          className="rounded-xl bg-pink-600 px-4 py-2 font-bold text-white disabled:opacity-50">{busy ? "Menyimpan…" : "Simpan foto"}</button></div>
    </div>
  </div>;
}
