import Link from "next/link";
import { cookies } from "next/headers";
import { getServerSessionUser } from "@/lib/serverSession";

const groups = [
  { title: "Produk dan harga", description: "Terbitkan pilihan dan atur harga retail.", links: [
    { href: "/toko/dashboard/produk", label: "Produk dan harga retail", ownerOnly: true },
  ] },
  { title: "Pengiriman dan kemasan", description: "Siapkan asal, paket, tarif, dan biaya.", links: [
    { href: "/toko/dashboard/asal-pengiriman", label: "Asal pengiriman", ownerOnly: true },
    { href: "/toko/dashboard/profil-paket", label: "Profil paket", ownerOnly: true },
    { href: "/toko/dashboard/ongkir", label: "Kebijakan ongkir", ownerOnly: true },
    { href: "/toko/dashboard/aturan-kemasan", label: "Aturan kemasan", ownerOnly: true },
    { href: "/toko/dashboard/biaya-kemasan", label: "Biaya kemasan", ownerOnly: true },
    { href: "/toko/dashboard/pengiriman", label: "Pengiriman", ownerOnly: true },
  ] },
  { title: "Pesanan dan pembayaran", description: "Kelola promosi, pembayaran, produksi, dan tindak lanjut.", links: [
    { href: "/toko/dashboard/voucher", label: "Voucher", ownerOnly: false },
    { href: "/toko/dashboard/pembayaran", label: "Pembayaran", ownerOnly: false },
    { href: "/toko/dashboard/produksi", label: "Produksi", ownerOnly: false },
    { href: "/toko/dashboard/refund", label: "Refund", ownerOnly: false },
    { href: "/toko/dashboard/email", label: "Email", ownerOnly: false },
  ] },
  { title: "Laporan", description: "Periksa transaksi dan penerimaan per kanal.", links: [
    { href: "/toko/dashboard/laporan-kanal", label: "Laporan Kanal", ownerOnly: true },
  ] },
];

export default async function MarketplaceDashboard() {
  const cookie = (await cookies()).get("lina_session")?.value;
  const user = await getServerSessionUser(new Request("http://localhost/toko/dashboard", {
    headers: cookie ? { cookie: `lina_session=${encodeURIComponent(cookie)}` } : {},
  }));
  return <main className="mx-auto min-h-dvh max-w-6xl px-4 py-8 text-[var(--lina-rose-text)] sm:px-8">
    <div className="mb-7"><p className="text-sm font-semibold uppercase tracking-widest text-pink-700">Area kerja</p><h1 className="mt-1 text-3xl font-bold">Marketplace</h1><p className="mt-2 text-sm text-slate-600">Pilih pekerjaan yang ingin diselesaikan.</p></div>
    <div className="grid gap-4 md:grid-cols-2">{groups.map(group => {
      const links = group.links.filter(link => !link.ownerOnly || user?.role === "Owner");
      if (!links.length) return null;
      return <section key={group.title} className="rounded-2xl border border-[var(--lina-blush-200)] bg-white p-5 shadow-sm">
        <h2 className="text-xl font-bold">{group.title}</h2><p className="mt-1 text-sm text-slate-600">{group.description}</p>
        <ul className="mt-4 grid gap-2">{links.map(link => <li key={link.href}><Link href={link.href} className="block rounded-xl border border-pink-100 px-4 py-3 text-sm font-semibold text-pink-800 transition hover:border-pink-300 hover:bg-pink-50 focus-visible:outline-2 focus-visible:outline-pink-700">{link.label}</Link></li>)}</ul>
      </section>;
    })}</div>
  </main>;
}
