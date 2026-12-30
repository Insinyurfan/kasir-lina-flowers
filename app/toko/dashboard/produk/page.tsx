import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import MarketplaceProductsClient from "@/components/MarketplaceProductsClient";
import { getServerSessionUser } from "@/lib/serverSession";
import { getRetailGalleryPreview } from "@/lib/retailGalleryPreview";

const rupiah = (value: number) => new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(value);

export default async function MarketplaceProductsPage() {
  const cookie = (await cookies()).get("lina_session")?.value;
  const user = await getServerSessionUser(new Request("http://localhost/toko/dashboard/produk", {
    headers: cookie ? { cookie: `lina_session=${encodeURIComponent(cookie)}` } : {},
  }));
  if (user?.role !== "Owner") notFound();
  const preview = await getRetailGalleryPreview();
  return <><MarketplaceProductsClient />
    <section className="mx-auto mb-8 max-w-6xl rounded-2xl border border-[var(--lina-blush-200)] bg-white p-5">
      <h2 className="text-xl font-bold">Pratinjau harga awal galeri</h2>
      <p className="mt-1 text-sm">Harga awal per pcs dihitung dari harga POS per gross dibagi 144 dan dibulatkan. Harga retail dapat diubah sendiri setelah inisialisasi.</p>
      <p className="mt-2 text-sm font-semibold">{preview.length} produk · {preview.filter(row => row.status === "DIINISIALISASI").length} sudah diinisialisasi · {preview.flatMap(row => row.options).filter(row => row.amount === null).length} pilihan perlu tinjauan</p>
      <div className="mt-4 max-h-[60vh] overflow-auto"><table className="min-w-full text-left text-sm"><thead><tr className="border-b"><th className="p-2">Produk</th><th className="p-2">Pilihan</th><th className="p-2">Harga awal / pcs</th><th className="p-2">Harga retail kini</th><th className="p-2">Status</th></tr></thead>
        <tbody>{preview.flatMap(product => product.options.map(option => <tr key={`${product.id}:${option.variantId ?? 0}`} className="border-b align-top">
          <td className="p-2">{product.name} <span className="text-xs">#{product.id}</span></td><td className="p-2">{option.name}</td>
          <td className="p-2">{option.amount === null ? option.reason : rupiah(option.amount)}</td>
          <td className="p-2">{option.currentRetail === null ? "Belum ada" : rupiah(option.currentRetail)}</td>
          <td className="p-2">{product.status}</td>
        </tr>))}</tbody></table></div>
    </section>
  </>;
}
