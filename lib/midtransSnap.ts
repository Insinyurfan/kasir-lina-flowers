import { createHash, timingSafeEqual } from "node:crypto";

export type MidtransEnvironment = "sandbox" | "production";
export type MidtransConfig = { environment: MidtransEnvironment; serverKey: string; merchantId: string };
export type PaymentPhase = "PAID" | "PENDING" | "FAILED" | "EXPIRED" | "REVIEW";
export type MidtransStatus = { orderId: string; transactionId: string | null; merchantId: string;
  amount: number; currency: "IDR"; transactionStatus: string; statusCode: string;
  fraudStatus: string | null; paymentType: string | null; phase: PaymentPhase };
export class MidtransError extends Error {
  status: number;
  constructor(message: string, status = 502) { super(message); this.status = status; }
}

const object = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const safeText = (value: unknown, max: number): value is string =>
  typeof value === "string" && value.length > 0 && value.length <= max;
export const paymentsEnabled = () => process.env.RETAIL_PAYMENTS_ENABLED === "true";

export function midtransConfig(): MidtransConfig | null {
  const environment = process.env.MIDTRANS_ENVIRONMENT;
  if (environment !== "sandbox" && environment !== "production") return null;
  const serverKey = process.env.MIDTRANS_SERVER_KEY?.trim();
  const merchantId = process.env.MIDTRANS_MERCHANT_ID?.trim();
  if (!serverKey || serverKey.length < 12 || /\s/.test(serverKey) ||
    !merchantId || !/^[A-Za-z0-9_-]{3,64}$/.test(merchantId)) return null;
  return { environment, serverKey, merchantId };
}
export const canCreateMidtransPayments = (config: MidtransConfig | null): config is MidtransConfig =>
  paymentsEnabled() && config !== null &&
  (config.environment === "sandbox" || process.env.MIDTRANS_PRODUCTION_ENABLED === "true");

const snapHost = (environment: MidtransEnvironment) => environment === "sandbox" ?
  "app.sandbox.midtrans.com" : "app.midtrans.com";
const apiHost = (environment: MidtransEnvironment) => environment === "sandbox" ?
  "api.sandbox.midtrans.com" : "api.midtrans.com";
export const midtransApiHost = apiHost;
const auth = (config: MidtransConfig) => `Basic ${Buffer.from(`${config.serverKey}:`).toString("base64")}`;

export function readSnapUrl(value: unknown, environment: MidtransEnvironment): string {
  if (!safeText(value, 2048)) throw new MidtransError("Tautan Snap tidak sah.");
  let url: URL;
  try { url = new URL(value); } catch { throw new MidtransError("Tautan Snap tidak sah."); }
  if (url.protocol !== "https:" || url.hostname !== snapHost(environment) || url.port ||
    url.username || url.password || !url.pathname.startsWith("/snap/")) {
    throw new MidtransError("Asal tautan Snap tidak sah.");
  }
  return url.toString();
}

export function readMidtransAmount(value: unknown): number {
  if (!safeText(value, 20) || !/^[1-9]\d*(?:\.00)?$/.test(value)) throw new MidtransError("Nominal provider tidak sah.");
  const amount = Number(value);
  if (!Number.isSafeInteger(amount) || amount > 2147483647) throw new MidtransError("Nominal provider tidak sah.");
  return amount;
}

export function readMidtransStatus(value: unknown): MidtransStatus {
  if (!object(value) || !safeText(value.order_id, 50) || !safeText(value.merchant_id, 64) ||
    !safeText(value.transaction_status, 40) || !safeText(value.status_code, 3) ||
    value.currency !== "IDR" || (value.transaction_id !== undefined && !safeText(value.transaction_id, 100)) ||
    (value.payment_type !== undefined && !safeText(value.payment_type, 50)) ||
    (value.fraud_status !== undefined && !safeText(value.fraud_status, 30))) {
    throw new MidtransError("Status provider tidak sah.");
  }
  const amount = readMidtransAmount(value.gross_amount);
  const status = value.transaction_status.toLowerCase();
  const fraud = typeof value.fraud_status === "string" ? value.fraud_status.toLowerCase() : null;
  let phase: PaymentPhase;
  if (["settlement", "capture"].includes(status) && value.status_code === "200" &&
    (fraud === null || fraud === "accept")) phase = "PAID";
  else if (status === "pending") phase = "PENDING";
  else if (status === "expire") phase = "EXPIRED";
  else if (["cancel", "deny", "failure"].includes(status)) phase = "FAILED";
  else phase = "REVIEW";
  return { orderId: value.order_id, merchantId: value.merchant_id, amount, currency: "IDR",
    transactionId: typeof value.transaction_id === "string" ? value.transaction_id : null,
    transactionStatus: status, statusCode: value.status_code, fraudStatus: fraud,
    paymentType: typeof value.payment_type === "string" ? value.payment_type : null, phase };
}

export function validMidtransSignature(value: unknown, serverKey: string): boolean {
  if (!object(value) || !safeText(value.order_id, 50) || !safeText(value.status_code, 3) ||
    !safeText(value.gross_amount, 20) || !safeText(value.signature_key, 128) ||
    !/^[a-f0-9]{128}$/i.test(value.signature_key)) return false;
  const expected = createHash("sha512").update(value.order_id + value.status_code +
    value.gross_amount + serverKey).digest();
  const actual = Buffer.from(value.signature_key, "hex");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export async function createSnapTransaction(config: MidtransConfig, providerOrderId: string, amount: number) {
  if (!/^[A-Za-z0-9_.~-]{1,50}$/.test(providerOrderId) || !Number.isSafeInteger(amount) ||
    amount < 1 || amount > 2147483647) throw new MidtransError("Tagihan Snap tidak sah.", 400);
  let response: Response;
  const startTime = new Date().toISOString().replace("T", " ").replace(/\.\d{3}Z$/, " +0000");
  try { response = await fetch(`https://${snapHost(config.environment)}/snap/v1/transactions`, {
    method: "POST", redirect: "error", signal: AbortSignal.timeout(8000),
    headers: { Authorization: auth(config), Accept: "application/json", "Content-Type": "application/json" },
    body: JSON.stringify({ transaction_details: { order_id: providerOrderId, gross_amount: amount },
      expiry: { start_time: startTime, duration: 30, unit: "minute" },
      page_expiry: { duration: 30, unit: "minute" } }),
  }); } catch { throw new MidtransError("Koneksi Snap belum pasti. Periksa status sebelum mencoba lagi."); }
  if (response.status !== 201 && response.status !== 200) throw new MidtransError("Snap belum membuat tagihan.");
  let data: unknown;
  try { data = await response.json(); } catch { throw new MidtransError("Respons Snap tidak sah."); }
  if (!object(data)) throw new MidtransError("Respons Snap tidak sah.");
  return { redirectUrl: readSnapUrl(data.redirect_url, config.environment) };
}

export async function getMidtransStatus(config: MidtransConfig, providerOrderId: string): Promise<MidtransStatus | null> {
  if (!/^[A-Za-z0-9_.~-]{1,50}$/.test(providerOrderId)) throw new MidtransError("Referensi Snap tidak sah.", 400);
  let response: Response;
  try { response = await fetch(`https://${apiHost(config.environment)}/v2/${encodeURIComponent(providerOrderId)}/status`, {
    redirect: "error", signal: AbortSignal.timeout(8000),
    headers: { Authorization: auth(config), Accept: "application/json" },
  }); } catch { throw new MidtransError("Status Snap belum dapat dipastikan."); }
  if (response.status === 404) return null;
  if (!response.ok) throw new MidtransError("Status Snap belum dapat dipastikan.");
  let data: unknown;
  try { data = await response.json(); } catch { throw new MidtransError("Respons status Snap tidak sah."); }
  return readMidtransStatus(data);
}
