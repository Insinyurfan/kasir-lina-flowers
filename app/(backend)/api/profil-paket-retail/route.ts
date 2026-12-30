import { NextResponse } from "next/server";
import { Prisma } from "@/lib/generated/prisma";
import prisma from "@/lib/prisma";
import { actorFromUser, requireRole } from "@/lib/apiAuth";
import { PackageProfileInputError, readPackageProfileInput, type PackageProfileInput } from "@/lib/retailPackageProfileInput";

const headers = { "Cache-Control": "private, no-store" };
class ProfileConflict extends Error { constructor(public status: number, message: string) { super(message); } }
const fail = (error: unknown) => {
  if (error instanceof PackageProfileInputError) return NextResponse.json({ error: error.message }, { status: 400, headers });
  if (error instanceof ProfileConflict) return NextResponse.json({ error: error.message }, { status: error.status, headers });
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") return NextResponse.json({ error: "Profil aktif untuk cakupan ini sudah ada." }, { status: 409, headers });
  return NextResponse.json({ error: "Profil paket belum dapat diproses." }, { status: 500, headers });
};
async function checkScope(tx: Prisma.TransactionClient, input: PackageProfileInput) {
  if (input.scope === "CATEGORY") {
    const category = await tx.catalogCategory.findUnique({ where: { id: input.categoryId! } });
    if (!category?.active) throw new ProfileConflict(400, "Kategori aktif tidak ditemukan.");
  }
  if (input.scope === "PRODUCT" || input.scope === "VARIANT") {
    const product = await tx.product.findUnique({ where: { id: input.productId! }, select: { isArchived: true } });
    if (!product || product.isArchived) throw new ProfileConflict(400, "Produk aktif tidak ditemukan.");
  }
  if (input.scope === "VARIANT" && !(await tx.productVariant.findFirst({ where: { id: input.variantId!, productId: input.productId! } }))) {
    throw new ProfileConflict(400, "Varian bukan milik produk.");
  }
}
function noQuery(request: Request) {
  if (new URL(request.url).search) throw new PackageProfileInputError("Parameter tidak didukung.");
}
export async function GET(request: Request) {
  const auth = await requireRole(request, ["Owner"]);
  if (!auth.ok) return auth.response;
  try {
    noQuery(request);
    const [profiles, categories, products] = await prisma.$transaction([
      prisma.retailPackageProfile.findMany({ orderBy: [{ scope: "asc" }, { id: "asc" }] }),
      prisma.catalogCategory.findMany({ where: { active: true }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
      prisma.product.findMany({ where: { isArchived: false }, select: { id: true, nama_produk: true,
        variants: { select: { id: true, name: true }, orderBy: { order: "asc" } } }, orderBy: { nama_produk: "asc" } }),
    ]);
    return NextResponse.json({ profiles, categories, products }, { headers });
  } catch (error) { return fail(error); }
}
async function write(request: Request, mode: "create" | "update") {
  const auth = await requireRole(request, ["Owner"]);
  if (!auth.ok) return auth.response;
  try {
    noQuery(request);
    const input = readPackageProfileInput(await request.json().catch(() => null), mode);
    const actor = actorFromUser(auth.user);
    const result = await prisma.$transaction(async (tx) => {
      await checkScope(tx, input);
      const { id, version, ...data } = input;
      if (mode === "create") {
        const profile = await tx.retailPackageProfile.create({ data: { ...data, version: 0,
          approvedById: data.active ? actor.id : null, approvedAt: data.active ? new Date() : null } });
        await tx.retailPackageProfileEvent.create({ data: { profileId: profile.id, version: 0, actorId: actor.id,
          snapshot: { ...data, approvedById: profile.approvedById, approvedAt: profile.approvedAt?.toISOString() } } });
        return profile;
      }
      const before = await tx.retailPackageProfile.findUnique({ where: { id } });
      if (!before) throw new ProfileConflict(404, "Profil tidak ditemukan.");
      if (before.version !== version) throw new ProfileConflict(409, "Profil sudah berubah. Muat ulang.");
      if (before.scope !== data.scope || before.categoryId !== data.categoryId || before.productId !== data.productId || before.variantId !== data.variantId) {
        throw new ProfileConflict(400, "Cakupan profil tidak dapat diubah. Nonaktifkan dan buat profil baru.");
      }
      const changed = await tx.retailPackageProfile.updateMany({ where: { id, version }, data: { ...data,
        version: { increment: 1 }, approvedById: data.active ? actor.id : before.approvedById,
        approvedAt: data.active ? new Date() : before.approvedAt } });
      if (changed.count !== 1) throw new ProfileConflict(409, "Profil sudah berubah. Muat ulang.");
      const profile = await tx.retailPackageProfile.findUniqueOrThrow({ where: { id } });
      await tx.retailPackageProfileEvent.create({ data: { profileId: profile.id, version: profile.version, actorId: actor.id,
        snapshot: { before: { ...before, createdAt: before.createdAt.toISOString(), updatedAt: before.updatedAt.toISOString(),
          approvedAt: before.approvedAt?.toISOString() ?? null }, after: { ...data,
          approvedById: profile.approvedById, approvedAt: profile.approvedAt?.toISOString() ?? null } } } });
      return profile;
    });
    return NextResponse.json(result, { status: mode === "create" ? 201 : 200, headers });
  } catch (error) { return fail(error); }
}
export const POST = (request: Request) => write(request, "create");
export const PATCH = (request: Request) => write(request, "update");
