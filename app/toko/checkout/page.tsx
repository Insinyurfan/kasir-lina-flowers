import Link from "next/link";
import { connection } from "next/server";
import { RetailHeader } from "@/components/RetailHeader";
import RetailCheckoutClient from "@/components/RetailCheckoutClient";
import { checkoutEnabled } from "@/lib/retailCheckoutServer";

export default async function RetailCheckoutPage() {
  await connection();
  if (!checkoutEnabled()) return <div className="min-h-screen bg-pink-50"><RetailHeader />
    <main className="mx-auto max-w-3xl px-4 py-12 text-slate-800"><h1 className="text-3xl font-black text-rose-950">Checkout retail belum dibuka</h1>
      <p className="mt-3">Anda tetap dapat melihat produk dan menyiapkan keranjang. Pembayaran online akan dibuka setelah layanan siap.</p>
      <Link href="/toko/keranjang" className="mt-5 inline-block font-bold text-pink-700 underline">Kembali ke keranjang</Link>
    </main></div>;
  return <RetailCheckoutClient />;
}
