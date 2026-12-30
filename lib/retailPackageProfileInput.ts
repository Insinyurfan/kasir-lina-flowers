export type PackageProfileInput = {
  id?: number; version?: number; name: string; scope: "STANDARD" | "CATEGORY" | "PRODUCT" | "VARIANT";
  categoryId: number | null; productId: number | null; variantId: number | null;
  maxPieces: number; weightGrams: number; lengthMm: number; widthMm: number; heightMm: number; active: boolean;
};

export class PackageProfileInputError extends Error {}
const record = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
const integer = (value: unknown, min: number, max: number) => typeof value === "number" && Number.isSafeInteger(value) && value >= min && value <= max;
const keys = new Set(["id", "version", "name", "scope", "categoryId", "productId", "variantId", "maxPieces",
  "weightGrams", "lengthMm", "widthMm", "heightMm", "active"]);

export function readPackageProfileInput(input: unknown, mode: "create" | "update"): PackageProfileInput {
  if (!record(input) || Object.keys(input).some((key) => !keys.has(key))) throw new PackageProfileInputError("Kolom profil paket tidak sah.");
  if (mode === "create" ? "id" in input || "version" in input : !integer(input.id, 1, 2147483647) || !integer(input.version, 0, 2147483647)) {
    throw new PackageProfileInputError("ID atau versi profil tidak sah.");
  }
  const { name, scope, categoryId, productId, variantId } = input;
  if (typeof name !== "string" || !name.trim() || name.trim().length > 100 ||
    !["STANDARD", "CATEGORY", "PRODUCT", "VARIANT"].includes(String(scope)) ||
    !(categoryId === null || integer(categoryId, 1, 2147483647)) ||
    !(productId === null || integer(productId, 1, 2147483647)) ||
    !(variantId === null || integer(variantId, 1, 2147483647)) ||
    !integer(input.maxPieces, 1, 10000) || !integer(input.weightGrams, 1, 100000000) ||
    !integer(input.lengthMm, 1, 1000000) || !integer(input.widthMm, 1, 1000000) ||
    !integer(input.heightMm, 1, 1000000) || typeof input.active !== "boolean") {
    throw new PackageProfileInputError("Nama, kapasitas, berat total atau ukuran luar belum sah.");
  }
  const scopeValid =
    scope === "STANDARD" && categoryId === null && productId === null && variantId === null ||
    scope === "CATEGORY" && categoryId !== null && productId === null && variantId === null ||
    scope === "PRODUCT" && categoryId === null && productId !== null && variantId === null ||
    scope === "VARIANT" && categoryId === null && productId !== null && variantId !== null;
  if (!scopeValid) throw new PackageProfileInputError("Cakupan kategori, produk atau varian belum sesuai.");
  return { ...(mode === "update" ? { id: input.id as number, version: input.version as number } : {}),
    name: name.trim(), scope: scope as PackageProfileInput["scope"], categoryId: categoryId as number | null,
    productId: productId as number | null, variantId: variantId as number | null,
    maxPieces: input.maxPieces as number, weightGrams: input.weightGrams as number,
    lengthMm: input.lengthMm as number, widthMm: input.widthMm as number, heightMm: input.heightMm as number,
    active: input.active as boolean };
}
