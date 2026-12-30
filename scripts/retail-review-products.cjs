/* eslint-disable @typescript-eslint/no-require-imports -- Skrip operasional CommonJS. */
// node scripts/retail-review-products.cjs --check | --seed | --remove
// Tulis hanya dengan RETAIL_REVIEW_ALLOW_WRITE=1, setelah backup dan verifikasi gate.
const { PrismaClient } = require("../lib/generated/prisma");

const categorySlug = "uji-retail";
const categoryName = "Contoh Pengujian Retail";
const specs = [
  {
    slug: "uji-retail-buket-mini",
    name: "[UJI] Buket Mini Simulasi",
    description: "PRODUK UJI — foto, harga Rp25.000, berat, dan ukuran hanya simulasi untuk meninjau tampilan. Belum dijual. Jangan gunakan untuk permintaan atau transaksi nyata.",
    photo: "/retail/uji-buket-mini.webp",
    price: 25000,
    weightGrams: 250, lengthMm: 250, widthMm: 180, heightMm: 350,
    variants: [],
  },
  {
    slug: "uji-retail-bando-bunga",
    name: "[UJI] Bando Bunga Simulasi",
    description: "PRODUK UJI — foto, harga, berat, dan ukuran hanya simulasi untuk meninjau variasi. Belum dijual. Pilihan warna tidak mewakili stok toko.",
    photo: "/retail/uji-bando-bunga.webp",
    price: 30000,
    weightGrams: 80, lengthMm: 180, widthMm: 160, heightMm: 55,
    variants: [
      { name: "Pink", photo: "/retail/uji-bando-bunga.webp", price: 30000 },
      { name: "Marun", photo: "/retail/uji-bando-marun.webp", price: 32000 },
    ],
  },
];

async function inspect(db) {
  const products = await db.product.findMany({
    where: { catalogSlug: { in: specs.map(row => row.slug) } },
    include: { variants: true, retailUnits: true, category: true },
    orderBy: { catalogSlug: "asc" },
  });
  return products;
}

function assertOwned(products) {
  for (const product of products) {
    const expected = specs.find(row => row.slug === product.catalogSlug);
    if (!expected || product.nama_produk !== expected.name || product.category?.slug !== categorySlug ||
        product.posEnabled !== false || !product.nama_produk.startsWith("[UJI]")) {
      throw new Error("Identitas produk uji berubah. Tidak akan mengubah data ini.");
    }
  }
}

async function seed(db) {
  return db.$transaction(async tx => {
    const existing = await inspect(tx);
    assertOwned(existing);
    if (existing.length === specs.length) return specs.map(row => ({
      id: existing.find(product => product.catalogSlug === row.slug).id, slug: row.slug,
    }));
    if (existing.length) throw new Error("Seed hanya sebagian; periksa database sebelum melanjutkan.");
    const category = await tx.catalogCategory.upsert({
      where: { slug: categorySlug },
      create: { slug: categorySlug, name: categoryName, active: true },
      update: {},
    });
    if (category.name !== categoryName || !category.active) throw new Error("Kategori uji sudah dipakai atau tidak aktif.");
    const created = [];
    for (const row of specs) {
      const product = await tx.product.create({
        data: {
          nama_produk: row.name, harga: row.price, satuanHarga: "pcs", stok: 0,
          fulfillment: "MTO", mtoStockUnknown: true, mtoStatus: "PRE_ORDER", mtoMin: 2, mtoMax: 4,
          posEnabled: false, retailEnabled: true, catalogSlugLocked: true, catalogVersion: 1,
          catalogSlug: row.slug, catalogDescription: row.description,
          categoryId: category.id, gambar: row.photo,
          weightGrams: row.weightGrams, lengthMm: row.lengthMm, widthMm: row.widthMm, heightMm: row.heightMm,
          variants: {
            create: row.variants.map((option, index) => ({
              name: option.name, gambar: option.photo, order: index,
              retailPublished: true, mtoStatus: "PRE_ORDER", mtoMin: 2, mtoMax: 4,
            })),
          },
        },
        include: { variants: true },
      });
      await tx.productUnit.create({ data: { productId: product.id, code: "pcs", factor: 1, active: true, version: 1 } });
      const rules = row.variants.length
        ? product.variants.map(variant => ({
            productId: product.id, unitCode: "pcs", variantId: variant.id, channel: "RETAIL",
            mode: "OWN", amount: row.variants.find(option => option.name === variant.name).price,
          }))
        : [{ productId: product.id, unitCode: "pcs", variantId: null, channel: "RETAIL", mode: "OWN", amount: row.price }];
      await tx.productPrice.createMany({ data: rules });
      created.push({ id: product.id, slug: row.slug });
    }
    await tx.activityLog.create({ data: {
      action: "TAMBAH", entity: "Review Retail", title: "Dua produk simulasi diterbitkan",
      description: "Seed produk uji retail; bukan data penjualan resmi.",
      actorName: "Skrip review", actorRole: "System", metadata: { products: created },
    } });
    return created;
  });
}

async function remove(db) {
  return db.$transaction(async tx => {
    const products = await inspect(tx);
    assertOwned(products);
    if (products.length !== 0 && products.length !== specs.length) throw new Error("Seed hanya sebagian; pembersihan dibatalkan.");
    for (const product of products) {
      const id = product.id;
      const references = await Promise.all([
        tx.transactionItem.count({ where: { productId: id } }),
        tx.orderRequestItem.count({ where: { productId: id } }),
        tx.onlineOrderItem.count({ where: { productId: id } }),
        tx.userCartItem.count({ where: { productId: id } }),
        tx.retailPackingRule.count({ where: { productId: id } }),
      ]);
      if (references.some(count => count > 0)) throw new Error("Produk uji memiliki rujukan; pembersihan dibatalkan.");
      await tx.productPrice.deleteMany({ where: { productId: id } });
      await tx.productUnit.deleteMany({ where: { productId: id } });
      await tx.productVariant.deleteMany({ where: { productId: id } });
      await tx.product.delete({ where: { id } });
    }
    const category = await tx.catalogCategory.findUnique({ where: { slug: categorySlug } });
    if (category && category.name === categoryName &&
        !(await tx.product.count({ where: { categoryId: category.id } }))) {
      await tx.catalogCategory.delete({ where: { id: category.id } });
    }
    if (products.length) await tx.activityLog.create({ data: {
      action: "HAPUS", entity: "Review Retail", title: "Produk simulasi dibersihkan",
      description: "Pembersihan dua produk uji retail tanpa rujukan transaksi.",
      actorName: "Skrip review", actorRole: "System",
      metadata: { products: products.map(row => ({ id: row.id, slug: row.catalogSlug })) },
    } });
    return products.map(row => ({ id: row.id, slug: row.catalogSlug }));
  });
}

async function main() {
  const mode = process.argv[2] || "--check";
  if (!["--check", "--seed", "--remove"].includes(mode)) throw new Error("Pilih --check, --seed atau --remove.");
  if (mode !== "--check" && process.env.RETAIL_REVIEW_ALLOW_WRITE !== "1") {
    throw new Error("Operasi tulis memerlukan RETAIL_REVIEW_ALLOW_WRITE=1.");
  }
  require("@next/env").loadEnvConfig(process.cwd());
  const db = new PrismaClient();
  try {
    const result = mode === "--seed" ? await seed(db) : mode === "--remove" ? await remove(db) :
      (await inspect(db)).map(row => ({ id: row.id, slug: row.catalogSlug }));
    console.log(JSON.stringify({ mode, products: result }));
  } finally { await db.$disconnect(); }
}

if (require.main === module) main().catch(error => { console.error(error.code || error.name, error.message); process.exitCode = 1; });
module.exports = { specs, inspect, seed, remove };
