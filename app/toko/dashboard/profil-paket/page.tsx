import Link from "next/link";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { getServerSessionUser } from "@/lib/serverSession";
import { RetailPackageProfilesManager } from "@/components/RetailPackageProfilesManager";

export default async function ProfilPaketPage() {
  const cookie = (await cookies()).get("lina_session")?.value;
  const user = await getServerSessionUser(new Request("http://localhost/toko/dashboard/profil-paket", {
    headers: cookie ? { cookie: `lina_session=${encodeURIComponent(cookie)}` } : {},
  }));
  if (user?.role !== "Owner") notFound();
  return <main className="min-h-dvh bg-[var(--lina-blush-50)] px-4 py-8 text-[var(--lina-rose-text)] sm:px-8">
    <div className="mx-auto max-w-5xl"><Link href="/toko/dashboard" className="font-semibold underline">← Marketplace</Link>
      <h1 className="mb-6 mt-4 text-3xl font-bold">Profil paket retail</h1><RetailPackageProfilesManager />
    </div>
  </main>;
}
