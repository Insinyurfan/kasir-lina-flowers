import prisma from "@/lib/prisma";
import { daftarFoto, type FotoProduk } from "@/lib/fotoProduk";
import { hapusGambarR2, pathDariUrlR2 } from "@/lib/r2Storage";
import { deleteProductImageFromStorage, getProductImagePathFromUrl } from "@/lib/supabaseStorage";

export class DataProdukError extends Error {}

type ProdukDenganFoto = FotoProduk & { variants: { gambar: string | null }[] };

export function semuaFoto(produk?: ProdukDenganFoto | null) {
  if (!produk) return [];
  return [...new Set([...daftarFoto(produk), ...produk.variants.flatMap(v => v.gambar ? [v.gambar] : [])])];
}

// Pertahankan URL lama apa adanya. Foto baru harus berasal dari unggahan produk.
export function bacaFoto(value: unknown, lama: string[] = []) {
  if (value == null || value === "") return null;
  if (typeof value === "string" && (lama.includes(value) ||
    (/^produk\/[\w-]+\/[\w.-]+$/.test(pathDariUrlR2(value) ?? "") && !/[?#]/.test(value)))) {
    return value;
  }
  throw new DataProdukError("Alamat foto tidak valid. Silakan unggah ulang foto produk.");
}

export function bacaGaleri(data: FotoProduk, sebelum?: ProdukDenganFoto) {
  const lama = semuaFoto(sebelum);
  const sampul = data.gambar === undefined ? sebelum?.gambar : data.gambar;
  const tambahan = data.gambarTambahan === undefined ? sebelum?.gambarTambahan ?? [] : data.gambarTambahan;
  if (!Array.isArray(tambahan)) throw new DataProdukError("Daftar foto produk tidak valid.");
  const [gambar = null, ...gambarTambahan] = daftarFoto({
    gambar: bacaFoto(sampul, lama),
    gambarTambahan: tambahan.map(url => bacaFoto(url, lama) || ""),
  });
  return { gambar, gambarTambahan };
}

// Cek ulang semua pemakai setelah perubahan tersimpan, termasuk produk arsip.
// Foto dapat berpindah posisi atau dipakai kembali sebagai foto varian.
export async function bersihkanFoto(lama: string[], baru: string[] = []) {
  const kandidat = lama.filter(url => !baru.includes(url));
  if (!kandidat.length) return;
  try {
    const dipakai = await prisma.product.findMany({
      where: { OR: [
        { gambar: { in: kandidat } },
        { gambarTambahan: { hasSome: kandidat } },
        { variants: { some: { gambar: { in: kandidat } } } },
      ] },
      select: { gambar: true, gambarTambahan: true, variants: { select: { gambar: true } } },
    });
    const tersisa = new Set(dipakai.flatMap(semuaFoto));
    await Promise.all(kandidat.map(async url => {
      if (tersisa.has(url)) return;
      if (pathDariUrlR2(url)?.startsWith("produk/")) await hapusGambarR2(url);
      else if (getProductImagePathFromUrl(url)) await deleteProductImageFromStorage(url);
    }));
  } catch (error) {
    console.error("Gagal membersihkan foto produk", error);
  }
}
