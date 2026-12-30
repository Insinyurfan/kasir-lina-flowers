import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getServerSessionUser } from "@/lib/serverSession";
import { House, Store } from "lucide-react";
import { StoreBrand } from "@/components/StoreBrand";

export default async function PilihAreaPage() {
  const cookie = (await cookies()).get("lina_session")?.value;
  const user = await getServerSessionUser(new Request("http://localhost/pilih-area", {
    headers: cookie ? { cookie: `lina_session=${encodeURIComponent(cookie)}` } : {},
  }));
  if (!user) redirect("/login");
  if (user.role === "Tamu") redirect("/produk");
  return <div className="min-h-dvh bg-[var(--lina-blush-50)] text-[var(--lina-rose-text)]">
    <header className="border-b border-pink-100 bg-white px-4 py-3 shadow-sm"><div className="mx-auto flex max-w-3xl items-center justify-between gap-3"><StoreBrand subtitle="Pilih area kerja" href="/pilih-area" /></div></header>
    <main className="mx-auto w-full max-w-3xl px-4 py-10 sm:py-16">
      <h1 className="mt-2 text-center text-3xl font-bold">Pilih area kerja</h1>
      <p className="mt-2 text-center">Selamat Datang, {user.fullName || user.username}.</p>
      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        <Link href="/kasir/dashboard" className="rounded-3xl border border-[var(--lina-blush-200)] bg-white p-7 shadow-sm transition hover:border-[var(--lina-rose-accent)] hover:shadow-lg focus-visible:outline-2 focus-visible:outline-pink-700 motion-safe:hover:-translate-y-1 motion-safe:focus-visible:-translate-y-1 motion-reduce:transition-none">
          <House size={34} /><h2 className="mt-5 text-2xl font-bold">Kasir</h2>
          <p className="mt-2 text-sm">POS, nota, transaksi, pelanggan, dan pekerjaan kasir yang biasa dipakai.</p>
        </Link>
        <Link href="/toko/dashboard" className="rounded-3xl border border-[var(--lina-blush-200)] bg-white p-7 shadow-sm transition hover:border-[var(--lina-rose-accent)] hover:shadow-lg focus-visible:outline-2 focus-visible:outline-pink-700 motion-safe:hover:-translate-y-1 motion-safe:focus-visible:-translate-y-1 motion-reduce:transition-none">
          <Store size={34} /><h2 className="mt-5 text-2xl font-bold">Marketplace</h2>
          <p className="mt-2 text-sm">Produk retail, pesanan online, ongkir, pembayaran, dan pengaturan toko.</p>
        </Link>
      </div>
    </main>
  </div>;
}
