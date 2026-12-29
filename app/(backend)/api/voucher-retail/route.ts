import { NextResponse } from "next/server";
import { Prisma } from "@/lib/generated/prisma";
import prisma from "@/lib/prisma";
import { actorFromUser, requireRole } from "@/lib/apiAuth";
import { readVoucherInput, RetailVoucherError } from "@/lib/retailVoucher";

const headers = { "Cache-Control": "private, no-store" };
class Conflict extends Error { constructor(public status: number, message: string) { super(message); } }
const failure = (error: unknown) => {
  if (error instanceof RetailVoucherError) return NextResponse.json({ error: error.message }, { status: 400, headers });
  if (error instanceof Conflict) return NextResponse.json({ error: error.message }, { status: error.status, headers });
  if (error instanceof Prisma.PrismaClientKnownRequestError && ["P2002", "P2034"].includes(error.code))
    return NextResponse.json({ error: "Kode atau versi voucher berubah. Muat ulang." }, { status: 409, headers });
  return NextResponse.json({ error: "Voucher belum dapat dikelola." }, { status: 500, headers });
};
async function authorize(request: Request) {
  const auth = await requireRole(request, ["Owner", "Admin"]);
  if (!auth.ok) auth.response.headers.set("Cache-Control", "private, no-store");
  return auth;
}
const summary = (value: { code: string; kind: string; amount: number; quota: number | null;
  active: boolean; version: number }) => ({ code: value.code, kind: value.kind, amount: value.amount,
  quota: value.quota, active: value.active, version: value.version });
const parse = (raw: string): unknown => {
  try { return JSON.parse(raw); } catch { throw new RetailVoucherError("JSON tidak sah."); }
};

export async function GET(request: Request) {
  const auth = await authorize(request);
  if (!auth.ok) return auth.response;
  try {
    const url = new URL(request.url);
    if (url.searchParams.size === 0) {
      const vouchers = await prisma.retailVoucher.findMany({ orderBy: { id: "desc" }, take: 100 });
      const groups = vouchers.length ? await prisma.retailVoucherClaim.groupBy({ by: ["voucherId", "status"],
        where: { voucherId: { in: vouchers.map(item => item.id) } }, _count: { _all: true } }) : [];
      return NextResponse.json(vouchers.map(voucher => ({ ...voucher,
        reserved: groups.find(group => group.voucherId === voucher.id && group.status === "RESERVED")?._count._all ?? 0,
        redeemed: groups.find(group => group.voucherId === voucher.id && group.status === "REDEEMED")?._count._all ?? 0 })), { headers });
    }
    const id = url.searchParams.get("id");
    if (url.searchParams.size !== 1 || !id || !/^\d+$/.test(id)) throw new RetailVoucherError("ID voucher tidak sah.");
    const voucherId = Number(id);
    if (!Number.isSafeInteger(voucherId) || voucherId < 1) throw new RetailVoucherError("ID voucher tidak sah.");
    const voucher = await prisma.retailVoucher.findUnique({ where: { id: voucherId } });
    if (!voucher) throw new Conflict(404, "Voucher tidak ditemukan.");
    const claims = await prisma.retailVoucherClaim.findMany({ where: { voucherId },
      orderBy: { id: "desc" }, take: 100, include: { order: { select: { code: true } } } });
    return NextResponse.json({ voucher, claims: claims.map(claim => ({ orderCode: claim.order.code,
      status: claim.status, discount: claim.discount, reservedUntil: claim.reservedUntil,
      createdAt: claim.createdAt })) }, { headers });
  } catch (error) { return failure(error); }
}

export async function POST(request: Request) {
  const auth = await authorize(request);
  if (!auth.ok) return auth.response;
  try {
    if (new URL(request.url).search) throw new RetailVoucherError("Parameter tidak didukung.");
    const raw = await request.text();
    if (raw.length > 4000) throw new RetailVoucherError("Permintaan terlalu besar.");
    const parsed = parse(raw);
    const { expectedVersion: _version, ...input } = readVoucherInput(parsed);
    void _version;
    const actor = actorFromUser(auth.user);
    const voucher = await prisma.$transaction(async tx => {
      const created = await tx.retailVoucher.create({ data: input });
      await tx.activityLog.create({ data: { entity: "Voucher Retail", entityId: String(created.id),
        action: "TAMBAH", title: "Voucher retail dibuat", description: `Kode ${created.code}`,
        actorId: actor.id, actorName: actor.name, actorRole: actor.role,
        metadata: { after: summary(created) } } });
      return created;
    });
    return NextResponse.json(voucher, { status: 201, headers });
  } catch (error) { return failure(error); }
}

export async function PATCH(request: Request) {
  const auth = await authorize(request);
  if (!auth.ok) return auth.response;
  try {
    if (new URL(request.url).search) throw new RetailVoucherError("Parameter tidak didukung.");
    const raw = await request.text();
    if (raw.length > 4000) throw new RetailVoucherError("Permintaan terlalu besar.");
    const parsed = parse(raw);
    const { id, expectedVersion, ...input } = readVoucherInput(parsed);
    if (!id || expectedVersion === null) throw new RetailVoucherError("ID dan versi wajib diisi.");
    const actor = actorFromUser(auth.user);
    const voucher = await prisma.$transaction(async tx => {
      await tx.$queryRaw`SELECT pg_advisory_xact_lock(69817511, ${id}::integer)::text AS locked`;
      const before = await tx.retailVoucher.findUnique({ where: { id } });
      if (!before) throw new Conflict(404, "Voucher tidak ditemukan.");
      if (before.version !== expectedVersion) throw new Conflict(409, "Voucher sudah berubah. Muat ulang.");
      const activeClaims = await tx.retailVoucherClaim.count({ where: { voucherId: id,
        status: { in: ["RESERVED", "REDEEMED"] } } });
      if (input.quota !== null && input.quota < activeClaims) throw new Conflict(409, "Kuota di bawah hak yang sudah tertahan atau terpakai.");
      const updated = await tx.retailVoucher.update({ where: { id }, data: { ...input, version: { increment: 1 } } });
      await tx.activityLog.create({ data: { entity: "Voucher Retail", entityId: String(id),
        action: "UPDATE", title: "Voucher retail diperbarui", description: `Kode ${updated.code}`,
        actorId: actor.id, actorName: actor.name, actorRole: actor.role,
        metadata: { before: summary(before), after: summary(updated) } } });
      return updated;
    });
    return NextResponse.json(voucher, { headers });
  } catch (error) { return failure(error); }
}
