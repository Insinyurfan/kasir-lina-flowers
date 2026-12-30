import Link from "next/link";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { getServerSessionUser } from "@/lib/serverSession";
import { RetailSurchargePolicyForm } from "@/components/RetailSurchargePolicyForm";

export default async function KebijakanOngkirPage() {
  const cookie = (await cookies()).get("lina_session")?.value;
  const user = await getServerSessionUser(new Request("http://localhost/toko/dashboard/ongkir", {
    headers: cookie ? { cookie: `lina_session=${encodeURIComponent(cookie)}` } : {},
  }));
  if (user?.role !== "Owner") notFound();
  return <main className="min-h-dvh bg-[var(--lina-blush-50)] px-4 py-8 text-[var(--lina-rose-text)]">
    <div className="mx-auto max-w-2xl"><Link href="/toko/dashboard" className="font-semibold underline">← Marketplace</Link>
      <h1 className="mb-6 mt-4 text-3xl font-bold">Kebijakan ongkir</h1><RetailSurchargePolicyForm />
    </div>
  </main>;
}
