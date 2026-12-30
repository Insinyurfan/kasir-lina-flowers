import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import MarketplaceProductsClient from "@/components/MarketplaceProductsClient";
import { getServerSessionUser } from "@/lib/serverSession";

export default async function MarketplaceProductsPage() {
  const cookie = (await cookies()).get("lina_session")?.value;
  const user = await getServerSessionUser(new Request("http://localhost/toko/dashboard/produk", {
    headers: cookie ? { cookie: `lina_session=${encodeURIComponent(cookie)}` } : {},
  }));
  if (user?.role !== "Owner") notFound();
  return <MarketplaceProductsClient />;
}
