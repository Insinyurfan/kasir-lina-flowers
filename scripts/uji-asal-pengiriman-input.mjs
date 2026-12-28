import assert from "node:assert/strict";
import { OriginInputError, readShippingOriginInput } from "../lib/shippingOrigin.ts";

const valid = { name: " Rumah ", contactName: "Owner", phone: "081234567890", address: "Jl. Contoh 1",
  province: "DKI Jakarta", city: "Jakarta Pusat", district: "Gambir", postalCode: "10110",
  latitude: null, longitude: null, pickupNotes: null, active: true, isDefault: true };
const input = readShippingOriginInput(valid, "create");
assert.equal(input.name, "Rumah");
assert.equal(input.address, "Jl. Contoh 1");
assert.equal(input.latitude, null);
assert.deepEqual(readShippingOriginInput({ ...valid, id: 3, version: 1, latitude: -6.1754, longitude: 106.8272 }, "update").version, 1);
const bad = (patch, mode = "create") => assert.throws(() => readShippingOriginInput({ ...valid, ...patch }, mode), OriginInputError);
bad({ address: "" });
bad({ province: "X".repeat(121) });
bad({ phone: "08-12" });
bad({ postalCode: "1234" });
bad({ pickupNotes: "A".repeat(501) });
bad({ latitude: -6.1 });
bad({ latitude: -91, longitude: 106 });
bad({ latitude: Infinity, longitude: 106 });
bad({ active: false });
bad({ unexpected: "x" });
bad({ id: 1 });
bad({ id: 1, version: -1 }, "update");
assert.equal(readShippingOriginInput({ ...valid, pickupNotes: "" }, "create").pickupNotes, null);
console.log("Validasi asal pengiriman retail lulus.");
