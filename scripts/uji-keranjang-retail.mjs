import assert from "node:assert/strict";
import { RETAIL_CART_STORAGE_KEY, addRetailCartRow, findCartOption, optionChanged, optionSnapshot, parseRetailCart, removeRetailCartRow, retailCartTotal, setRetailCartQuantity } from "../lib/retailCart.ts";

const red = { id: 10, name: "Merah", photo: null, price: 3000, available: true, status: "AVAILABLE", estimate: { min: 2, max: 4 } };
const blue = { id: 11, name: "Biru", photo: null, price: 4000, available: true, status: "PRE_ORDER", estimate: { min: 3, max: 5 } };
const product = { id: 5, slug: "bando-uji", name: "Bando Uji", description: "Uji", category: null, photo: null, photos: [], options: [red, blue] };
const products = [product];

assert.notEqual(RETAIL_CART_STORAGE_KEY, "lina_katalog_keranjang");
assert.deepEqual(parseRetailCart(null), []);
assert.deepEqual(parseRetailCart("broken"), []);
assert.deepEqual(parseRetailCart(JSON.stringify([{ productId: -1, variantId: null, quantity: 2 }])), []);
assert.deepEqual(parseRetailCart(JSON.stringify([{ productId: 5, variantId: 10, quantity: 1.5 }])), []);
assert.deepEqual(parseRetailCart(JSON.stringify([
  { productId: 5, variantId: 10, quantity: 2, seen: optionSnapshot(red) },
  { productId: 5, variantId: 10, quantity: 3, seen: optionSnapshot(red) },
  { productId: 5, variantId: 11, quantity: 1, seen: { price: -1 } },
])).map(row => [row.variantId, row.quantity, row.seen?.price ?? null]), [[10, 5, 3000], [11, 1, null]]);

let cart = addRetailCartRow([], product, red, 1, products);
assert(cart);
cart = addRetailCartRow(cart, product, red, 12, products);
assert.equal(cart?.length, 1);
assert.equal(cart?.[0].quantity, 13);
cart = addRetailCartRow(cart, product, blue, 1, products);
assert.equal(cart?.length, 2);
assert.equal(retailCartTotal(cart, products), 43000);
assert.equal(findCartOption(products, cart[1])?.option.name, "Biru");
assert.equal(addRetailCartRow(cart, product, red, 0, products), null);
assert.equal(addRetailCartRow(cart, product, { ...red, available: false }, 1, products), null);
assert.equal(setRetailCartQuantity(cart, 5, 10, 1.5, products), null);
assert.equal(setRetailCartQuantity(cart, 5, 10, 7200, products)?.[0].quantity, 7200);
assert.equal(setRetailCartQuantity(cart, 5, 10, 720000, products), null);
assert.deepEqual(parseRetailCart(JSON.stringify(cart)), cart);
assert.deepEqual(setRetailCartQuantity(cart, 5, 10, 2, products)?.map(row => row.quantity), [2, 1]);
assert.deepEqual(removeRetailCartRow(cart, 5, 10).map(row => row.variantId), [11]);
assert.deepEqual(removeRetailCartRow(cart, 5, 99), cart);
assert.deepEqual(removeRetailCartRow(cart, 5, 11).map(row => row.variantId), [10]);
assert.equal(retailCartTotal(cart, [{ ...product, options: [{ ...red, price: 200000000 }, blue] }]), null);
assert.equal(optionChanged(optionSnapshot(red), red), false);
assert.equal(optionChanged(optionSnapshot(red), { ...red, price: 3500 }), true);
assert.equal(optionChanged(optionSnapshot(red), { ...red, estimate: { min: 2, max: 5 } }), true);
assert.equal(optionChanged(optionSnapshot(red), { ...red, available: false }), true);
assert.equal(optionChanged(null, red), true);
assert.equal(findCartOption([], cart[0]), null);
assert.equal(findCartOption([{ ...product, options: [red] }], cart[1]), null);
assert.equal(retailCartTotal(cart, [{ ...product, options: [{ ...red, available: false }, blue] }]), 4000);
console.log("Model keranjang retail lulus.");
