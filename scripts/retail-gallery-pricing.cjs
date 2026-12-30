"use strict";

const FACTOR = Object.freeze({ pcs: 1, lusin: 12, setengah_gross: 72, gross: 144 });
const MAX_RUPIAH = 2147483647;

function retailPcsPrice(amount, basis) {
  const factor = FACTOR[basis];
  if (!factor || !Number.isSafeInteger(amount) || amount < 0 || amount > MAX_RUPIAH) {
    return { amount: null, reason: "Satuan atau harga sumber tidak sah" };
  }
  const result = Math.round(amount / factor);
  return result > 0 ? { amount: result, reason: null } : { amount: null, reason: "Harga awal per pcs belum positif" };
}

function productPriceOptions(product) {
  const base = retailPcsPrice(product.harga, product.satuanHarga);
  if (!product.variants.length) return [{ variantId: null, source: "Product.harga", ...base }];
  return product.variants.map((variant) => ({
    variantId: variant.id,
    source: "ProductVariant.priceModifier (harga absolut)",
    ...retailPcsPrice(variant.priceModifier, product.satuanHarga),
  }));
}

module.exports = { FACTOR, retailPcsPrice, productPriceOptions };
