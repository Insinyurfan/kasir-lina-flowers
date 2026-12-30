import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { getServerSessionUser } from "@/lib/serverSession";

export default async function MarketplaceStaffLayout({ children }: { children: React.ReactNode }) {
  const cookie = (await cookies()).get("lina_session")?.value;
  const request = new Request("http://localhost/toko/dashboard", {
    headers: cookie ? { cookie: `lina_session=${encodeURIComponent(cookie)}` } : {},
  });
  const user = await getServerSessionUser(request);
  if (!user) redirect("/login");
  if (user.role === "Tamu") notFound();
  return <>{children}</>;
}
