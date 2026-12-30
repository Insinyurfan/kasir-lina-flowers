import Link from "next/link";
import { StoreBrand } from "@/components/StoreBrand";

export function StaffWorkspaceHeader() {
  return <header className="border-b border-pink-100 bg-white/95 shadow-sm backdrop-blur-md">
    <div className="mx-auto flex min-h-16 w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-8">
      <StoreBrand subtitle="Marketplace" href="/toko/dashboard" />
      <nav aria-label="Antar area kerja" className="flex flex-wrap items-center gap-2 text-sm font-bold text-pink-700">
        <Link href="/kasir/dashboard" className="rounded-xl border border-pink-200 px-3 py-2 hover:bg-pink-50 focus-visible:outline-2 focus-visible:outline-pink-700">Kasir</Link>
        <Link href="/pilih-area" className="rounded-xl border border-pink-200 px-3 py-2 hover:bg-pink-50 focus-visible:outline-2 focus-visible:outline-pink-700">Pilih area</Link>
        <Link href="/toko" className="rounded-xl bg-pink-600 px-3 py-2 text-white hover:bg-pink-700 focus-visible:outline-2 focus-visible:outline-pink-700">Toko publik</Link>
      </nav>
    </div>
  </header>;
}
