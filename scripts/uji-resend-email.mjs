import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { sendResendRetailEmail } from "../lib/resendRetailEmail.ts";

const keys = ["RETAIL_EMAIL_OUTBOX_KEY", "RETAIL_PUBLIC_BASE_URL", "RESEND_API_KEY",
  "RETAIL_EMAIL_FROM", "RETAIL_EMAIL_ENABLED"].map(name => [name, process.env[name]]);
const originalFetch = global.fetch;
const id = randomUUID();
const input = { id, from: "test@example.invalid", to: "buyer@example.invalid",
  message: { subject: "Pesanan", text: "Kode LF-ABCDEF123456" } };
try {
  process.env.RETAIL_EMAIL_OUTBOX_KEY = randomBytes(32).toString("base64url");
  process.env.RETAIL_PUBLIC_BASE_URL = "https://linaflowers.example.invalid";
  process.env.RESEND_API_KEY = "re_testing_key_only_not_real";
  process.env.RETAIL_EMAIL_FROM = input.from;
  delete process.env.RETAIL_EMAIL_ENABLED;
  global.fetch = () => assert.fail("Gate mati tidak boleh memanggil provider.");
  assert.equal((await sendResendRetailEmail(input)).code, "NOT_CONFIGURED");
  process.env.RETAIL_EMAIL_ENABLED = "true";
  let calls = 0;
  global.fetch = async (url, init) => {
    calls++;
    assert.equal(url, "https://api.resend.com/emails");
    assert.equal(init.headers["Idempotency-Key"], `retail-email:${id}`);
    assert.deepEqual(JSON.parse(init.body), { from: input.from, to: [input.to], ...input.message });
    return { ok: true, status: 200, json: async () => ({ id: randomUUID() }) };
  };
  assert.equal((await sendResendRetailEmail(input)).kind, "SENT");
  assert.equal(calls, 1);
  global.fetch = async () => { throw Error("koneksi putus"); };
  assert.deepEqual(await sendResendRetailEmail(input), { kind: "UNKNOWN", code: "NETWORK_AMBIGUOUS" });
  global.fetch = async () => ({ ok: false, status: 409,
    json: async () => ({ name: "invalid_idempotent_request" }) });
  assert.equal((await sendResendRetailEmail(input)).kind, "REVIEW");
  global.fetch = async () => ({ ok: false, status: 409,
    json: async () => ({ name: "concurrent_idempotent_requests" }) });
  assert.equal((await sendResendRetailEmail(input)).kind, "RETRY");
  global.fetch = async () => ({ ok: false, status: 400, json: async () => ({}) });
  assert.equal((await sendResendRetailEmail(input)).kind, "FAILED");
  console.log("Resend email: gate, kunci stabil, sukses, timeout, konflik dan penolakan OK");
} finally {
  global.fetch = originalFetch;
  for (const [name, value] of keys) {
    if (value === undefined) delete process.env[name]; else process.env[name] = value;
  }
}
