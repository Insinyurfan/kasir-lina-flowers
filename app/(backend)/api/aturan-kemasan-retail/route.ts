import { NextResponse } from "next/server";
import { Prisma } from "@/lib/generated/prisma";
import prisma from "@/lib/prisma";
import { actorFromUser, requireRole } from "@/lib/apiAuth";
import { PackingRuleInputError, readRetailPackingRuleInput } from "@/lib/retailPackingRule";

const headers = { "Cache-Control": "private, no-store" };
class RuleConflict extends Error {
  constructor(public status: number, message: string) { super(message); }
}
const summary = (rule: { id: number; productId: number; variantId: number | null; maxPieces: number;
  tareGrams: number; lengthMm: number; widthMm: number; heightMm: number; active: boolean; version: number }) =>
  ({ id: rule.id, productId: rule.productId, variantId: rule.variantId, maxPieces: rule.maxPieces,
    tareGrams: rule.tareGrams, lengthMm: rule.lengthMm, widthMm: rule.widthMm, heightMm: rule.heightMm,
    active: rule.active, version: rule.version });
function failure(error: unknown) {
  if (error instanceof PackingRuleInputError) return NextResponse.json({ error: error.message }, { status: 400, headers });
  if (error instanceof RuleConflict) return NextResponse.json({ error: error.message }, { status: error.status, headers });
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
    return NextResponse.json({ error: "Aturan pilihan sudah ada. Muat ulang." }, { status: 409, headers });
  }
  return NextResponse.json({ error: "Aturan kemasan belum dapat diproses." }, { status: 500, headers });
}
async function authorize(request: Request) {
  const auth = await requireRole(request, ["Owner"]);
  if (!auth.ok) auth.response.headers.set("Cache-Control", headers["Cache-Control"]);
  return auth;
}
const noQuery = (request: Request) => {
  if (new URL(request.url).search) throw new PackingRuleInputError("Parameter tidak didukung.");
};
async function checkSelection(tx: Prisma.TransactionClient, productId: number, variantId: number | null) {
  const product = await tx.product.findUnique({ where: { id: productId }, select: { id: true, isArchived: true } });
  if (!product || product.isArchived) throw new RuleConflict(404, "Produk aktif tidak ditemukan.");
  if (variantId !== null && !(await tx.productVariant.findFirst({ where: { id: variantId, productId }, select: { id: true } }))) {
    throw new RuleConflict(400, "Varian bukan milik produk.");
  }
}

export async function GET(request: Request) {
  const auth = await authorize(request);
  if (!auth.ok) return auth.response;
  try {
    noQuery(request);
    const [rules, products] = await prisma.$transaction([
      prisma.retailPackingRule.findMany({ orderBy: [{ productId: "asc" }, { variantId: "asc" }] }),
      prisma.product.findMany({ where: { isArchived: false }, select: { id: true, nama_produk: true,
        variants: { select: { id: true, name: true }, orderBy: [{ order: "asc" }, { id: "asc" }] } }, orderBy: { nama_produk: "asc" } }),
    ]);
    return NextResponse.json({ rules, products }, { headers });
  } catch (error) { return failure(error); }
}

export async function POST(request: Request) {
  const auth = await authorize(request);
  if (!auth.ok) return auth.response;
  try {
    noQuery(request);
    const input = readRetailPackingRuleInput(await request.json().catch(() => null), "create");
    const actor = actorFromUser(auth.user);
    const created = await prisma.$transaction(async tx => {
      await checkSelection(tx, input.productId, input.variantId);
      const rule = await tx.retailPackingRule.create({ data: { ...input, version: 0 } });
      await tx.activityLog.create({ data: { entity: "Aturan Kemasan Retail", entityId: String(rule.id), action: "TAMBAH",
        title: "Aturan kemasan retail ditambahkan", description: `Aturan #${rule.id}`,
        actorId: actor.id, actorName: actor.name, actorRole: actor.role,
        metadata: { after: summary(rule) } } });
      return rule;
    });
    return NextResponse.json(created, { status: 201, headers });
  } catch (error) { return failure(error); }
}

export async function PATCH(request: Request) {
  const auth = await authorize(request);
  if (!auth.ok) return auth.response;
  try {
    noQuery(request);
    const input = readRetailPackingRuleInput(await request.json().catch(() => null), "update");
    const { id, version, ...data } = input;
    if (id === undefined || version === undefined) throw new PackingRuleInputError("ID atau versi aturan wajib diisi.");
    const actor = actorFromUser(auth.user);
    const updated = await prisma.$transaction(async tx => {
      const before = await tx.retailPackingRule.findUnique({ where: { id } });
      if (!before) throw new RuleConflict(404, "Aturan kemasan tidak ditemukan.");
      if (before.version !== version) throw new RuleConflict(409, "Aturan sudah berubah. Muat ulang.");
      if (before.productId !== data.productId || before.variantId !== data.variantId) {
        throw new RuleConflict(400, "Pilihan produk aturan tidak boleh diubah.");
      }
      await checkSelection(tx, data.productId, data.variantId);
      const changed = await tx.retailPackingRule.updateMany({ where: { id, version },
        data: { maxPieces: data.maxPieces, tareGrams: data.tareGrams, lengthMm: data.lengthMm,
          widthMm: data.widthMm, heightMm: data.heightMm, active: data.active, version: { increment: 1 } } });
      if (changed.count !== 1) throw new RuleConflict(409, "Aturan sudah berubah. Muat ulang.");
      const rule = await tx.retailPackingRule.findUniqueOrThrow({ where: { id } });
      await tx.activityLog.create({ data: { entity: "Aturan Kemasan Retail", entityId: String(rule.id), action: "UPDATE",
        title: "Aturan kemasan retail diperbarui", description: `Aturan #${rule.id}`,
        actorId: actor.id, actorName: actor.name, actorRole: actor.role,
        metadata: { before: summary(before), after: summary(rule) } } });
      return rule;
    });
    return NextResponse.json(updated, { headers });
  } catch (error) { return failure(error); }
}
