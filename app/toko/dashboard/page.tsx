import Link from "next/link";
import { cookies } from "next/headers";
import { getServerSessionUser } from "@/lib/serverSession";
import { getRetailGalleryPreview } from "@/lib/retailGalleryPreview";

const rupiah = (value: number) => new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(value);

export default async function MarketplaceDashboard() {
  const cookie = (await cookies()).get("lina_session")?.value;
  const user = await getServerSessionUser(new Request("http://localhost/toko/dashboard", {
    headers: cookie ? { cookie: `lina_session=${encodeURIComponent(cookie)}` } : {},
  }));
  const preview = user?.role === "Owner" ? await getRetailGalleryPreview() : null;
  const links = [
    { href: "/toko/dashboard/produk", label: "Produk dan harga retail", ownerOnly: true },
    { href: "/toko/dashboard/asal-pengiriman", label: "Asal pengiriman", ownerOnly: true },
    { href: "/toko/dashboard/profil-paket", label: "Profil paket", ownerOnly: true },
    { href: "/toko/dashboard/ongkir", label: "Kebijakan ongkir", ownerOnly: true },
    { href: "/toko/dashboard/aturan-kemasan", label: "Aturan kemasan", ownerOnly: true },
    { href: "/toko/dashboard/biaya-kemasan", label: "Biaya kemasan", ownerOnly: true },
    { href: "/toko/dashboard/pengiriman", label: "Pengiriman", ownerOnly: true },
    { href: "/toko/dashboard/voucher", label: "Voucher", ownerOnly: false },
    { href: "/toko/dashboard/pembayaran", label: "Pembayaran", ownerOnly: false },
    { href: "/toko/dashboard/produksi", label: "Produksi", ownerOnly: false },
    { href: "/toko/dashboard/refund", label: "Refund", ownerOnly: false },
    { href: "/toko/dashboard/email", label: "Email", ownerOnly: false },
  ];
  return <main className="min-h-dvh bg-[var(--lina-blush-50)] px-4 py-8 text-[var(--lina-rose-text)] sm:px-8">
    <div className="mx-auto max-w-6xl space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--lina-blush-200)] pb-5">
        <div><p className="text-sm font-semibold uppercase tracking-widest">Lina Flowers</p><h1 className="text-3xl font-bold">Marketplace</h1></div>
        <div className="flex gap-3"><Link className="rounded-full border border-[var(--lina-blush-300)] px-4 py-2" href="/pilih-area">Pilih area</Link>
          <Link className="rounded-full border border-[var(--lina-blush-300)] px-4 py-2" href="/kasir/dashboard">Kasir</Link>
          <Link className="rounded-full bg-[var(--lina-rose-accent)] px-4 py-2 text-white" href="/toko">Lihat toko</Link></div>
      </header>
      <section className="rounded-2xl border border-[var(--lina-blush-200)] bg-white p-5">
        <h2 className="text-xl font-bold">Pengaturan dan operasional toko</h2>
        <div className="mt-4 flex flex-wrap gap-3">{links.filter((item) => !item.ownerOnly || user?.role === "Owner")
          .map((item) => <Link key={item.href} className="underline" href={item.href}>{item.label}</Link>)}</div>
      </section>
      {preview && <section className="rounded-2xl border border-[var(--lina-blush-200)] bg-white p-5">
        <h2 className="text-xl font-bold">Pratinjau harga awal galeri</h2>
        <p className="mt-1 text-sm">Harga awal per pcs dihitung dari harga POS per gross dibagi 144 dan dibulatkan. Harga retail dapat diubah sendiri setelah inisialisasi.</p>
        <p className="mt-2 text-sm font-semibold">{preview.length} produk · {preview.filter((row) => row.status === "DIINISIALISASI").length} sudah diinisialisasi · {preview.flatMap((row) => row.options).filter((row) => row.amount === null).length} pilihan perlu tinjauan</p>
        <div className="mt-4 max-h-[60vh] overflow-auto"><table className="min-w-full text-left text-sm"><thead><tr className="border-b"><th className="p-2">Produk</th><th className="p-2">Pilihan</th><th className="p-2">Harga awal / pcs</th><th className="p-2">Harga retail kini</th><th className="p-2">Status</th></tr></thead>
          <tbody>{preview.flatMap((product) => product.options.map((option) => <tr key={`${product.id}:${option.variantId ?? 0}`} className="border-b align-top">
            <td className="p-2">{product.name} <span className="text-xs">#{product.id}</span></td><td className="p-2">{option.name}</td>
            <td className="p-2">{option.amount === null ? option.reason : rupiah(option.amount)}</td>
            <td className="p-2">{option.currentRetail === null ? "Belum ada" : rupiah(option.currentRetail)}</td>
            <td className="p-2">{product.status}</td>
          </tr>))}</tbody></table></div>
      </section>}
    </div>
  </main>;
}
