import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getServerSessionUser } from "@/lib/serverSession";
import { House, Store } from "lucide-react";

export default async function PilihAreaPage() {
  const cookie = (await cookies()).get("lina_session")?.value;
  const user = await getServerSessionUser(new Request("http://localhost/pilih-area", {
    headers: cookie ? { cookie: `lina_session=${encodeURIComponent(cookie)}` } : {},
  }));
  if (!user) redirect("/login");
  if (user.role === "Tamu") redirect("/produk");
  return <main className="flex min-h-dvh items-center bg-[var(--lina-blush-50)] px-4 py-10 text-[var(--lina-rose-text)]">
    <div className="mx-auto w-full max-w-3xl">
      <p className="text-center font-semibold uppercase tracking-[0.2em] text-[var(--lina-rose-muted)]">Lina Flowers</p>
      <h1 className="mt-2 text-center text-3xl font-bold">Pilih area kerja</h1>
      <p className="mt-2 text-center">Selamat datang, {user.fullName || user.username}.</p>
      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        <Link href="/kasir/dashboard" className="rounded-3xl border border-[var(--lina-blush-200)] bg-white p-7 shadow-sm transition hover:border-[var(--lina-rose-accent)] hover:shadow-lg">
          <House size={34} /><h2 className="mt-5 text-2xl font-bold">Kasir</h2>
          <p className="mt-2 text-sm">POS, nota, transaksi, pelanggan, dan pekerjaan kasir yang biasa dipakai.</p>
        </Link>
        <Link href="/toko/dashboard" className="rounded-3xl border border-[var(--lina-blush-200)] bg-white p-7 shadow-sm transition hover:border-[var(--lina-rose-accent)] hover:shadow-lg">
          <Store size={34} /><h2 className="mt-5 text-2xl font-bold">Marketplace</h2>
          <p className="mt-2 text-sm">Produk retail, pesanan online, ongkir, pembayaran, dan pengaturan toko.</p>
        </Link>
      </div>
    </div>
  </main>;
}
