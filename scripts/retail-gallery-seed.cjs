"use strict";
/* eslint-disable @typescript-eslint/no-require-imports -- Skrip Node CommonJS untuk pratinjau dan seed. */

const fs = require("node:fs");
const path = require("node:path");
const { PrismaClient } = require("../lib/generated/prisma");
const { FACTOR, retailPcsPrice, productPriceOptions } = require("./retail-gallery-pricing.cjs");
const manifest = require("./retail-gallery-manifest.json");

function loadLocalEnv() {
  if (process.env.DATABASE_URL) return;
  const content = fs.readFileSync(path.join(__dirname, "..", ".env"), "utf8");
  const line = content.split(/\r?\n/).find((row) => row.startsWith("DIRECT_URL="));
  if (!line) throw new Error("DIRECT_URL tidak ditemukan");
  process.env.DATABASE_URL = line.slice("DIRECT_URL=".length).trim().replace(/^['"]|['"]$/g, "");
}

function slugFor(product) {
  const base = product.nama_produk.normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 108).replace(/-$/g, "");
  return `${base || "produk"}-${product.id}`;
}

function planProduct(product, seeded) {
  const options = productPriceOptions(product);
  const invalid = options.filter((row) => row.amount === null);
  return {
    id: product.id,
    name: product.nama_produk,
    slug: product.catalogSlug || slugFor(product),
    basis: product.satuanHarga,
    sourceBase: product.harga,
    alreadySeeded: seeded,
    options,
    invalid: invalid.map((row) => ({ variantId: row.variantId, reason: row.reason })),
    publishableOptions: options.filter((row) => row.amount !== null).length,
  };
}

async function main() {
  const apply = process.argv.includes("--apply");
  const isLocal = process.argv.includes("--local-copy");
  const outArg = process.argv.find((arg) => arg.startsWith("--out="));
  if (apply && !isLocal && !process.argv.includes("--target-reviewed")) {
    throw new Error("Target nyata memerlukan --target-reviewed setelah pratinjau Owner dan cadangan.");
  }
  loadLocalEnv();
  const host = new URL(process.env.DATABASE_URL).hostname;
  if (isLocal && !["127.0.0.1", "localhost"].includes(host)) throw new Error("--local-copy hanya untuk database lokal");
  const prisma = new PrismaClient();
  try {
    const ids = manifest.productIds;
    if (new Set(ids).size !== ids.length) throw new Error("ID pada manifest ganda");
    const products = await prisma.product.findMany({
      where: { id: { in: ids } }, include: { variants: { orderBy: { id: "asc" } }, retailUnits: true },
    });
    const byId = new Map(products.map((row) => [row.id, row]));
    if (ids.some((id) => !byId.has(id) || byId.get(id).isArchived)) {
      throw new Error("Produk manifest hilang atau diarsipkan. Perbarui pratinjau sebelum Apply.");
    }
    const existing = await prisma.activityLog.findMany({
      where: { entity: "RetailGallerySeed", entityId: { in: ids.map(String) } }, select: { entityId: true },
    });
    const seeded = new Set(existing.map((row) => Number(row.entityId)));
    const plan = ids.map((id) => planProduct(byId.get(id), seeded.has(id)));
    const preview = { count: plan.length, ready: plan.filter((p) => p.publishableOptions).length,
      exceptions: plan.filter((p) => p.invalid.length), alreadySeeded: plan.filter((p) => p.alreadySeeded).length,
      products: plan };
    if (outArg) fs.writeFileSync(outArg.slice(6), JSON.stringify(preview, null, 2));
    console.log(JSON.stringify({ count: preview.count, ready: preview.ready,
      exceptions: preview.exceptions.length, alreadySeeded: preview.alreadySeeded,
      previewFile: outArg ? outArg.slice(6) : null, applied: apply }));
    if (!apply) return;
    if (preview.ready !== preview.count || preview.exceptions.length) throw new Error("Ada harga pengecualian; periksa pratinjau dahulu.");
    await prisma.$transaction(async (tx) => {
      for (const p of plan) {
        if (p.alreadySeeded) continue;
        const product = byId.get(p.id);
        const factor = FACTOR[p.basis];
        if (!factor) throw new Error(`Satuan produk ${p.id} tidak dikenal`);
        for (const [code, value] of [["pcs", 1], [p.basis, factor]]) {
          const old = await tx.productUnit.findUnique({ where: { productId_code: { productId: p.id, code } } });
          if (old && (old.factor !== value || !old.active)) throw new Error(`Satuan produk ${p.id} perlu tinjauan Owner`);
          if (!old) await tx.productUnit.create({ data: { productId: p.id, code, factor: value } });
        }
        const sources = [{ variantId: null, source: "Product.harga", sourceAmount: product.harga,
          ...retailPcsPrice(product.harga, product.satuanHarga) },
          ...product.variants.map((v) => ({ variantId: v.id, source: "ProductVariant.priceModifier (absolut)",
            sourceAmount: v.priceModifier, ...retailPcsPrice(v.priceModifier, product.satuanHarga) }))];
        for (const row of sources) {
          if (row.amount === null) continue;
          const old = await tx.productPrice.findFirst({ where: { productId: p.id, variantId: row.variantId,
            channel: "RETAIL", unitCode: "pcs" } });
          if (old) throw new Error(`Harga retail produk ${p.id} sudah ada tanpa audit seed; periksa manual`);
          await tx.productPrice.create({ data: { productId: p.id, variantId: row.variantId,
            unitCode: "pcs", channel: "RETAIL", mode: "OWN", amount: row.amount } });
        }
        for (const option of p.options) {
          if (option.variantId !== null && option.amount !== null) {
            await tx.productVariant.update({ where: { id: option.variantId }, data: { retailPublished: true } });
          }
        }
        await tx.product.update({ where: { id: p.id }, data: { catalogSlug: p.slug,
          catalogSlugLocked: true, retailEnabled: true, catalogVersion: { increment: 1 } } });
        await tx.activityLog.create({ data: { action: "TAMBAH", entity: "RetailGallerySeed",
          entityId: String(p.id), title: "Harga retail awal dari galeri",
          description: "Konversi satuan sumber ke pcs; harga POS tidak diubah.",
          actorName: "Sistem", actorRole: "Sistem",
          metadata: { basis: p.basis, options: sources.map(({ variantId, source, sourceAmount, amount }) =>
            ({ variantId, source, sourceAmount, retailPcs: amount })) } } });
      }
    }, { timeout: 120000 });
  } finally { await prisma.$disconnect(); }
}

if (require.main === module) main().catch((error) => { console.error(error.message); process.exitCode = 1; });
module.exports = { planProduct, slugFor };
