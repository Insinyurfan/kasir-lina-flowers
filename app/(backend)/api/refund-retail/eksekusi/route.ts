import { NextResponse } from "next/server";
import { Prisma } from "@/lib/generated/prisma";
import { requireRole } from "@/lib/apiAuth";
import { executeApprovedRefund } from "@/lib/retailRefundWorkflow";
import { RetailRefundError } from "@/lib/retailRefundService";

const headers = { "Cache-Control": "private, no-store" };
export async function POST(request: Request) {
  const auth = await requireRole(request, ["Owner"]);
  if (!auth.ok) { auth.response.headers.set("Cache-Control", "private, no-store"); return auth.response; }
  if (new URL(request.url).search) return NextResponse.json({ error: "Parameter tidak didukung." }, { status: 400, headers });
  try {
    const raw = await request.text();
    if (raw.length > 500) return NextResponse.json({ error: "Permintaan terlalu besar." }, { status: 400, headers });
    const input: unknown = JSON.parse(raw);
    if (!input || typeof input !== "object" || Array.isArray(input) ||
      Object.keys(input).some(key => !["id", "expectedVersion"].includes(key)))
      return NextResponse.json({ error: "Permintaan tidak sah." }, { status: 400, headers });
    const { id, expectedVersion } = input as Record<string, unknown>;
    if (typeof id !== "string" || !/^[0-9a-f-]{36}$/i.test(id) ||
      !Number.isSafeInteger(expectedVersion) || Number(expectedVersion) < 0)
      return NextResponse.json({ error: "Referensi tidak sah." }, { status: 400, headers });
    return NextResponse.json(await executeApprovedRefund(id, Number(expectedVersion), auth.user), { headers });
  } catch (error) {
    if (error instanceof RetailRefundError) return NextResponse.json({ error: error.message },
      { status: error.statusCode, headers });
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2034")
      return NextResponse.json({ error: "Refund sedang diproses. Muat ulang." }, { status: 409, headers });
    return NextResponse.json({ error: "Refund belum dapat dikirim." }, { status: 503, headers });
  }
}
