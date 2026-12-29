import { NextResponse } from "next/server";
import { Prisma } from "@/lib/generated/prisma";
import prisma from "@/lib/prisma";
import { actorFromUser, requireRole } from "@/lib/apiAuth";
import { PackingFeeInputError, readRetailPackingFeeInput } from "@/lib/retailPackingFee";

const headers = { "Cache-Control": "private, no-store" };
class PolicyConflict extends Error {}
async function authorize(request: Request) {
  const auth = await requireRole(request, ["Owner"]);
  if (!auth.ok) auth.response.headers.set("Cache-Control", headers["Cache-Control"]);
  return auth;
}
function failure(error: unknown) {
  if (error instanceof PackingFeeInputError) return NextResponse.json({ error: error.message }, { status: 400, headers });
  if (error instanceof PolicyConflict || error instanceof Prisma.PrismaClientKnownRequestError &&
    ["P2002", "P2034"].includes(error.code)) {
    return NextResponse.json({ error: "Kebijakan berubah. Muat ulang lalu periksa kembali." }, { status: 409, headers });
  }
  return NextResponse.json({ error: "Kebijakan biaya packing belum dapat diproses." }, { status: 500, headers });
}
const noQuery = (request: Request) => {
  if (new URL(request.url).search) throw new PackingFeeInputError("Parameter tidak didukung.");
};

export async function GET(request: Request) {
  const auth = await authorize(request);
  if (!auth.ok) return auth.response;
  try {
    noQuery(request);
    const policy = await prisma.retailPackingFeePolicy.findUnique({ where: { id: 1 } });
    return NextResponse.json({ policy }, { headers });
  } catch (error) { return failure(error); }
}

export async function PUT(request: Request) {
  const auth = await authorize(request);
  if (!auth.ok) return auth.response;
  try {
    noQuery(request);
    const raw = await request.text();
    if (raw.length > 10000) throw new PackingFeeInputError("Kebijakan terlalu besar.");
    let parsed: unknown;
    try { parsed = JSON.parse(raw); } catch { throw new PackingFeeInputError("JSON tidak sah."); }
    const input = readRetailPackingFeeInput(parsed);
    const actor = actorFromUser(auth.user);
    const policy = await prisma.$transaction(async tx => {
      const before = await tx.retailPackingFeePolicy.findUnique({ where: { id: 1 } });
      let after;
      if (!before) {
        if (input.expectedVersion !== null) throw new PolicyConflict();
        after = await tx.retailPackingFeePolicy.create({ data: { id: 1, version: 0, active: input.active,
          basis: input.basis, maxOrderFee: input.maxOrderFee, tiers: input.tiers } });
      } else {
        if (input.expectedVersion !== before.version) throw new PolicyConflict();
        const changed = await tx.retailPackingFeePolicy.updateMany({ where: { id: 1, version: before.version },
          data: { version: { increment: 1 }, active: input.active, basis: input.basis,
            maxOrderFee: input.maxOrderFee, tiers: input.tiers } });
        if (changed.count !== 1) throw new PolicyConflict();
        after = await tx.retailPackingFeePolicy.findUniqueOrThrow({ where: { id: 1 } });
      }
      await tx.activityLog.create({ data: { entity: "Biaya Packing Retail", entityId: "1", action: before ? "UPDATE" : "TAMBAH",
        title: "Kebijakan biaya packing retail diperbarui", description: `Versi ${after.version}`,
        actorId: actor.id, actorName: actor.name, actorRole: actor.role,
        metadata: { beforeVersion: before?.version ?? null, afterVersion: after.version,
          basis: after.basis, maxOrderFee: after.maxOrderFee, active: after.active, tiers: input.tiers } } });
      return after;
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    return NextResponse.json({ policy }, { headers });
  } catch (error) { return failure(error); }
}
