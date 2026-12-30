import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { actorFromUser, requireRole } from "@/lib/apiAuth";

const headers = { "Cache-Control": "private, no-store" };
function noQuery(request: Request) { return !new URL(request.url).search; }
export async function GET(request: Request) {
  const auth = await requireRole(request, ["Owner"]);
  if (!auth.ok) return auth.response;
  if (!noQuery(request)) return NextResponse.json({ error: "Parameter tidak didukung." }, { status: 400, headers });
  try {
    const policy = await prisma.retailShippingSurchargePolicy.findUnique({ where: { id: 1 } });
    return NextResponse.json(policy ?? { id: 1, version: 0, active: false, percentage: 100 }, { headers });
  } catch { return NextResponse.json({ error: "Kebijakan ongkir belum dapat dimuat." }, { status: 500, headers }); }
}
export async function PUT(request: Request) {
  const auth = await requireRole(request, ["Owner"]);
  if (!auth.ok) return auth.response;
  if (!noQuery(request)) return NextResponse.json({ error: "Parameter tidak didukung." }, { status: 400, headers });
  try {
    const body = await request.json().catch(() => null) as Record<string, unknown> | null;
    if (!body || typeof body !== "object" || Array.isArray(body) ||
      Object.keys(body).some((key) => !["version", "percentage", "active"].includes(key)) ||
      !Number.isSafeInteger(body.version) || (body.version as number) < 0 ||
      !Number.isSafeInteger(body.percentage) || (body.percentage as number) < 0 || (body.percentage as number) > 1000 ||
      typeof body.active !== "boolean") return NextResponse.json({ error: "Versi atau persentase ongkir tidak sah." }, { status: 400, headers });
    const actor = actorFromUser(auth.user);
    const policy = await prisma.$transaction(async (tx) => {
      const before = await tx.retailShippingSurchargePolicy.findUnique({ where: { id: 1 } });
      if (!before) return null;
      const changed = await tx.retailShippingSurchargePolicy.updateMany({ where: { id: 1, version: body.version as number },
        data: { percentage: body.percentage as number, active: body.active as boolean, version: { increment: 1 },
          approvedById: body.active ? actor.id : before.approvedById,
          approvedAt: body.active ? new Date() : before.approvedAt } });
      if (changed.count !== 1) return null;
      const after = await tx.retailShippingSurchargePolicy.findUniqueOrThrow({ where: { id: 1 } });
      await tx.activityLog.create({ data: { action: "UPDATE", entity: "Kebijakan Ongkir Retail", entityId: "1",
        title: "Kebijakan ongkir diperbarui", description: `${after.percentage}% tambahan`,
        actorId: actor.id, actorName: actor.name, actorRole: actor.role,
        metadata: { before: { version: before.version, active: before.active, percentage: before.percentage },
          after: { version: after.version, active: after.active, percentage: after.percentage } } } });
      return after;
    });
    if (!policy) return NextResponse.json({ error: "Kebijakan berubah atau migrasi belum siap. Muat ulang." }, { status: 409, headers });
    return NextResponse.json(policy, { headers });
  } catch { return NextResponse.json({ error: "Kebijakan ongkir belum dapat disimpan." }, { status: 500, headers }); }
}
