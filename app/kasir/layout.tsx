import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { getServerSessionUser } from "@/lib/serverSession";

export default async function KasirLayout({ children }: { children: React.ReactNode }) {
  const cookie = (await cookies()).get("lina_session")?.value;
  const user = await getServerSessionUser(new Request("http://localhost/kasir/dashboard", {
    headers: cookie ? { cookie: `lina_session=${encodeURIComponent(cookie)}` } : {},
  }));
  if (!user) redirect("/login");
  if (user.role === "Tamu") notFound();
  return <>{children}</>;
}
