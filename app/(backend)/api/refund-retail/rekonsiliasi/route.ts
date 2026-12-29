import { NextResponse } from "next/server";
import { Prisma } from "@/lib/generated/prisma";
import { requireRole } from "@/lib/apiAuth";
import { reconcileRefund } from "@/lib/retailRefundWorkflow";
import { RetailRefundError } from "@/lib/retailRefundService";
import { scheduleRetailEmailDelivery } from "@/lib/retailEmailSchedule";

const headers = { "Cache-Control": "private, no-store" };
export async function POST(request: Request) {
  const auth = await requireRole(request, ["Owner", "Admin"]);
  if (!auth.ok) { auth.response.headers.set("Cache-Control", "private, no-store"); return auth.response; }
  if (new URL(request.url).search) return NextResponse.json({ error: "Parameter tidak didukung." }, { status: 400, headers });
  try {
    const raw = await request.text();
    if (raw.length > 500) return NextResponse.json({ error: "Permintaan terlalu besar." }, { status: 400, headers });
    const input: unknown = JSON.parse(raw);
    if (!input || typeof input !== "object" || Array.isArray(input) ||
      Object.keys(input).some(key => key !== "id"))
      return NextResponse.json({ error: "Permintaan tidak sah." }, { status: 400, headers });
    const id = (input as Record<string, unknown>).id;
    if (typeof id !== "string" || !/^[0-9a-f-]{36}$/i.test(id))
      return NextResponse.json({ error: "Referensi tidak sah." }, { status: 400, headers });
    const result = await reconcileRefund(id);
    scheduleRetailEmailDelivery();
    return NextResponse.json(result, { headers });
  } catch (error) {
    if (error instanceof RetailRefundError) return NextResponse.json({ error: error.message },
      { status: error.statusCode, headers });
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2034")
      return NextResponse.json({ error: "Status berubah. Coba kembali." }, { status: 409, headers });
    return NextResponse.json({ error: "Refund belum dapat diperiksa." }, { status: 503, headers });
  }
}
