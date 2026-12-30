import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import LaporanKanalClient from "@/components/LaporanKanalClient";
import { getServerSessionUser } from "@/lib/serverSession";

export default async function MarketplaceLaporanKanalPage() {
  const cookie = (await cookies()).get("lina_session")?.value;
  const user = await getServerSessionUser(new Request("http://localhost/toko/dashboard/laporan-kanal", {
    headers: cookie ? { cookie: `lina_session=${encodeURIComponent(cookie)}` } : {},
  }));
  if (user?.role !== "Owner") notFound();
  return <LaporanKanalClient />;
}
