import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { retailEmailKey, retailEmailBaseUrl, retailEmailConfigurationIssue, sealRetailEmail, openRetailEmail, composeRetailEmail } from "../lib/retailEmail.ts";

const before = process.env.RETAIL_EMAIL_OUTBOX_KEY;
const beforeUrl = process.env.RETAIL_PUBLIC_BASE_URL;
const beforeEnabled = process.env.RETAIL_EMAIL_ENABLED;
try {
  process.env.RETAIL_EMAIL_ENABLED = "false";
  assert.equal(retailEmailConfigurationIssue(), "Sakelar email belum diaktifkan.");
  process.env.RETAIL_EMAIL_OUTBOX_KEY = randomBytes(32).toString("base64url");
  process.env.RETAIL_PUBLIC_BASE_URL = "https://linaflowers.my.id";
  const key = retailEmailKey();
  assert.equal(key?.length, 32);
  assert.equal(retailEmailBaseUrl(), "https://linaflowers.my.id");
  const token = "a".repeat(64);
  const message = composeRetailEmail({ orderId: "1", eventKey: "order:1", kind: "ORDER_CREATED",
    code: "LF-ABCDEF123456", toEmail: "buyer@example.com", proof: token }, retailEmailBaseUrl());
  assert.match(message.text, /Kunci akses pribadi/);
  assert.doesNotMatch(message.text, /lacak\?[\s\S]*a{64}/);
  const ciphertext = sealRetailEmail("order:1", message, key);
  assert.doesNotMatch(ciphertext, /a{64}|buyer@example.com|LF-ABCDEF123456/);
  assert.deepEqual(openRetailEmail("order:1", ciphertext, key), message);
  assert.throws(() => openRetailEmail("order:2", ciphertext, key));
  process.env.RETAIL_PUBLIC_BASE_URL = "http://localhost:3000";
  assert.equal(retailEmailBaseUrl(), null);
  process.env.RETAIL_EMAIL_OUTBOX_KEY = "not-a-key";
  assert.equal(retailEmailKey(), null);
  console.log("Email retail: AES-GCM, AAD event, tautan tanpa token dan konfigurasi tertutup OK");
} finally {
  if (before === undefined) delete process.env.RETAIL_EMAIL_OUTBOX_KEY;
  else process.env.RETAIL_EMAIL_OUTBOX_KEY = before;
  if (beforeUrl === undefined) delete process.env.RETAIL_PUBLIC_BASE_URL;
  else process.env.RETAIL_PUBLIC_BASE_URL = beforeUrl;
  if (beforeEnabled === undefined) delete process.env.RETAIL_EMAIL_ENABLED;
  else process.env.RETAIL_EMAIL_ENABLED = beforeEnabled;
}
