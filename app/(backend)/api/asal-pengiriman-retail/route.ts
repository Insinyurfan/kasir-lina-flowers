import { NextResponse } from "next/server";
import { Prisma } from "@/lib/generated/prisma";
import prisma from "@/lib/prisma";
import { actorFromUser, requireRole } from "@/lib/apiAuth";
import { OriginInputError, readShippingOriginInput } from "@/lib/shippingOrigin";

const headers = { "Cache-Control": "private, no-store" };
class OriginConflict extends Error {
  constructor(public status: number, message: string) { super(message); }
}
const summary = (value: { id: number; active: boolean; isDefault: boolean; version: number }) =>
  ({ id: value.id, active: value.active, isDefault: value.isDefault, version: value.version });
function failure(error: unknown) {
  if (error instanceof OriginInputError) return NextResponse.json({ error: error.message }, { status: 400, headers });
  if (error instanceof OriginConflict) return NextResponse.json({ error: error.message }, { status: error.status, headers });
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
    return NextResponse.json({ error: "Lokasi default sudah berubah. Muat ulang." }, { status: 409, headers });
  }
  return NextResponse.json({ error: "Gagal mengelola asal pengiriman retail." }, { status: 500, headers });
}
const noQuery = (request: Request) => {
  if (new URL(request.url).search) throw new OriginInputError("Parameter tidak didukung.");
};
async function authorize(request: Request) {
  const auth = await requireRole(request, ["Owner"]);
  if (!auth.ok) auth.response.headers.set("Cache-Control", headers["Cache-Control"]);
  return auth;
}
async function lockOrigins(tx: Prisma.TransactionClient) {
  await tx.$queryRaw`SELECT pg_advisory_xact_lock(614851839)::text AS locked`;
}
export async function GET(request: Request) {
  const auth = await authorize(request);
  if (!auth.ok) return auth.response;
  try {
    noQuery(request);
    const rows = await prisma.retailShippingOrigin.findMany({ orderBy: [{ isDefault: "desc" }, { id: "asc" }] });
    return NextResponse.json(rows, { headers });
  } catch (error) { return failure(error); }
}
export async function POST(request: Request) {
  const auth = await authorize(request);
  if (!auth.ok) return auth.response;
  try {
    noQuery(request);
    const input = readShippingOriginInput(await request.json().catch(() => null), "create");
    const actor = actorFromUser(auth.user);
    const row = await prisma.$transaction(async tx => {
      await lockOrigins(tx);
      if (input.isDefault) await tx.retailShippingOrigin.updateMany({ where: { isDefault: true }, data: { isDefault: false, version: { increment: 1 } } });
      const created = await tx.retailShippingOrigin.create({ data: input });
      await tx.activityLog.create({ data: { entity: "Asal Pengiriman Retail", entityId: String(created.id), action: "TAMBAH",
        title: "Asal pengiriman retail ditambahkan", description: `Lokasi #${created.id}`, actorId: actor.id,
        actorName: actor.name, actorRole: actor.role, metadata: { after: summary(created) } } });
      return created;
    });
    return NextResponse.json(row, { status: 201, headers });
  } catch (error) { return failure(error); }
}
export async function PATCH(request: Request) {
  const auth = await authorize(request);
  if (!auth.ok) return auth.response;
  try {
    noQuery(request);
    const input = readShippingOriginInput(await request.json().catch(() => null), "update");
    const { id, version, ...data } = input;
    if (id === undefined || version === undefined) throw new OriginInputError("ID atau versi lokasi wajib diisi.");
    const actor = actorFromUser(auth.user);
    const row = await prisma.$transaction(async tx => {
      await lockOrigins(tx);
      const before = await tx.retailShippingOrigin.findUnique({ where: { id } });
      if (!before) throw new OriginConflict(404, "Lokasi asal tidak ditemukan.");
      if (before.version !== version) throw new OriginConflict(409, "Lokasi asal sudah berubah. Muat ulang.");
      if (before.isDefault && !data.isDefault) throw new OriginConflict(409, "Pilih lokasi default lain sebelum melepas lokasi ini.");
      if (data.isDefault && !before.isDefault) {
        await tx.retailShippingOrigin.updateMany({ where: { isDefault: true }, data: { isDefault: false, version: { increment: 1 } } });
      }
      const updated = await tx.retailShippingOrigin.update({ where: { id }, data: { ...data, version: { increment: 1 } } });
      await tx.activityLog.create({ data: { entity: "Asal Pengiriman Retail", entityId: String(id), action: "UPDATE",
        title: "Asal pengiriman retail diperbarui", description: `Lokasi #${updated.id}`, actorId: actor.id,
        actorName: actor.name, actorRole: actor.role, metadata: { before: summary(before), after: summary(updated) } } });
      return updated;
    });
    return NextResponse.json(row, { headers });
  } catch (error) { return failure(error); }
}
