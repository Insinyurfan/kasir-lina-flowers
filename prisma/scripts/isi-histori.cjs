/* eslint-disable @typescript-eslint/no-require-imports -- CLI Node, terpisah dari aplikasi. */
// Pratinjau secara default. --apply mengisi satu kelompok sekaligus dan bisa diulang.
// URL wajib disediakan khusus oleh operator. Tidak memuat .env atau mencetak identitas.
const { PrismaClient } = require("../../lib/generated/prisma");

function sumber(baris) {
  const { transaction: nota, product } = baris;
  const order = nota.orderRequest;
  const same = other => other.productId === baris.productId &&
    (other.variantId || 0) === (baris.variantId || 0);
  const matches = order?.items.filter(same) ?? [];
  const [item] = matches;
  const valid = baris.jumlah > 0 && baris.subtotal === (baris.basePrice + (baris.priceModifier ?? 0)) * baris.jumlah;
  const unique = valid && order?.status === "Diterima" && nota.total_harga === order.totalPrice &&
    matches.length === 1 && nota.items.filter(same).length === 1 && !baris.label &&
    item.variantName === baris.variantName && item.quantity === baris.jumlah &&
    item.subtotal === baris.subtotal && item.unitPrice * item.quantity === item.subtotal &&
    item.unitSnapshot && item.unitSnapshot === baris.satuanHarga && item.productName.trim();
  const fallback = product?.nama_produk?.trim() ? product.nama_produk : null;
  const productName = baris.nameSource ? baris.productName : baris.productName ?? (unique ? item.productName : fallback);
  const nameSource = baris.nameSource ?? (!productName?.trim() ? "unknown" : baris.productName ? "legacy" : unique ? "request" : "transition");
  const unitSource = baris.unitSource ?? (!baris.satuanHarga?.trim() ? "unknown" : unique ? "request" : "legacy");
  return { productName, nameSource, unitSource, valid };
}

async function isiHistori(db, { apply = false, batchSize = 50, maxBatches = Infinity } = {}) {
  const counts = { checked:0, written:0, transition:0, unknown:0, inconsistent:0, request:0 };
  let after = -2147483649;
  for (let n=0; n<maxBatches; n++) {
    const rows = await db.$transaction(async tx => {
      const ids = await tx.$queryRaw`SELECT id FROM "TransactionItem"
        WHERE id > ${after} AND ("nameSource" IS NULL OR "unitSource" IS NULL)
        ORDER BY id LIMIT ${batchSize} FOR UPDATE`;
      if (!ids.length) return [];
      const entries = await tx.transactionItem.findMany({
        where: {id:{in:ids.map(r=>r.id)}}, orderBy:{id:"asc"},
        include: {
          product:{select:{nama_produk:true}},
          transaction:{select:{
            total_harga:true, items:{select:{productId:true,variantId:true}},
            orderRequest:{select:{status:true,totalPrice:true,items:true}},
          }},
        },
      });
      for (const row of entries) {
        const { valid, ...data } = sumber(row);
        counts.checked++;
        if (!valid) counts.inconsistent++;
        if (["transition","unknown","request"].includes(data.nameSource)) counts[data.nameSource]++;
        if (apply) {
          await tx.transactionItem.update({where:{id:row.id},data});
          counts.written++;
        }
      }
      return entries;
    }, {timeout:30000});
    if (rows.length < batchSize) break;
    after = rows.at(-1).id;
  }
  return counts;
}

module.exports = { isiHistori, sumber };
if (require.main === module) {
  const url = process.env.HISTORY_DATABASE_URL;
  const args = process.argv.slice(2);
  if (!url || args.some(a=>a!=="--apply")) {
    console.error("Tetapkan HISTORY_DATABASE_URL khusus tujuan. Pilihan tulis hanya --apply.");
    process.exitCode=1;
  } else {
    const db = new PrismaClient({datasourceUrl:url});
    isiHistori(db,{apply:args.includes("--apply")})
      .then(counts=>console.log(counts))
      .catch(()=>{ console.error("Pengisian terhenti. Periksa skema dan akses sebelum mengulang."); process.exitCode=1; })
      .finally(()=>db.$disconnect());
  }
}
