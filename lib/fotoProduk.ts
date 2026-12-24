export type FotoProduk = {
  gambar?: string | null;
  gambarTambahan?: string[];
  gambarPosX?: number;
  gambarPosY?: number;
};

export type FotoVarian = { id: number; gambar?: string | null };

export function daftarFoto(produk: FotoProduk, varian?: { gambar?: string | null }) {
  const foto = [varian?.gambar, produk.gambar, ...(produk.gambarTambahan ?? [])];
  return [...new Set(foto.filter((url): url is string => Boolean(url)))];
}

export function fotoItem(produk: FotoProduk & { variants?: FotoVarian[] }, variantId?: number | null) {
  const varian = produk.variants?.find((v) => v.id === variantId);
  return varian?.gambar || produk.gambar || null;
}
