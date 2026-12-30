import assert from "node:assert/strict";
import { RETAIL_CHECKOUT_SAVED_INFO_KEY, saveRetailCheckoutInfo, loadRetailCheckoutInfo,
  clearRetailCheckoutInfo } from "../lib/retailCheckoutSavedInfo.ts";

const map = new Map();
const storage = { getItem: (key) => map.get(key) ?? null, setItem: (key, value) => map.set(key, value),
  removeItem: (key) => map.delete(key) };
const info = { email: "uji@example.invalid", firstName: "Sari", lastName: "Bunga",
  address: { country: "Indonesia", phone: "081234567890", address: "Jalan Mawar nomor 1", apartment: "",
    province: "Jawa Barat", city: "Bandung", district: "Coblong", postalCode: "40132",
    latitude: "-6.9", longitude: "107.6", guestToken: "RAHASIA" } };
assert.equal(loadRetailCheckoutInfo(storage, 1000), null);
saveRetailCheckoutInfo(storage, info, 1000);
const raw = map.get(RETAIL_CHECKOUT_SAVED_INFO_KEY);
assert(!raw.includes("latitude") && !raw.includes("longitude") && !raw.includes("guestToken"));
assert.equal(loadRetailCheckoutInfo(storage, 1000).email, info.email);
assert.equal(loadRetailCheckoutInfo(storage, 1000 + 31 * 86400000), null);
saveRetailCheckoutInfo(storage, info, 1000);
clearRetailCheckoutInfo(storage);
assert.equal(map.size, 0);
console.log("Simpan kontak opt-in: 30 hari, tanpa pin/token, dan hapus lulus.");
