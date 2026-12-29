import { MidtransError, midtransApiHost, type MidtransConfig } from "./midtransSnap.ts";

const refundable = new Set(["credit_card", "gopay", "shopeepay", "dana", "ovo", "qris", "kredivo", "akulaku"]);
export const refundGateOpen = (config: MidtransConfig | null): config is MidtransConfig =>
  process.env.RETAIL_REFUNDS_ENABLED === "true" && config !== null &&
  (config.environment === "sandbox" || process.env.MIDTRANS_PRODUCTION_ENABLED === "true");

export function refundMethodSupported(paymentType: string | null, amount: number, paidAmount: number) {
  if (!paymentType || !refundable.has(paymentType.toLowerCase())) return false;
  if (paymentType.toLowerCase() === "ovo" && amount !== paidAmount) return false;
  return true;
}

export async function requestMidtransRefund(config: MidtransConfig, transactionId: string,
  refundKey: string, amount: number, reason: string) {
  if (!/^[A-Za-z0-9-]{1,100}$/.test(transactionId) || !/^RF-[a-f0-9]{32}$/.test(refundKey) ||
    !Number.isSafeInteger(amount) || amount <= 0 || amount > 2147483647 ||
    !reason.trim() || reason.length > 500) throw new MidtransError("Instruksi refund tidak sah.", 400);
  let response: Response;
  try {
    response = await fetch(`https://${midtransApiHost(config.environment)}/v2/${encodeURIComponent(transactionId)}/refund`, {
      method: "POST", redirect: "error", signal: AbortSignal.timeout(8000),
      headers: { Authorization: `Basic ${Buffer.from(`${config.serverKey}:`).toString("base64")}`,
        Accept: "application/json", "Content-Type": "application/json" },
      body: JSON.stringify({ refund_key: refundKey, amount, reason: reason.slice(0, 255) }),
    });
  } catch { throw new MidtransError("Status pengiriman refund belum pasti."); }
  if (!response.ok) throw new MidtransError("Refund belum dapat dipastikan dari provider.");
  let data: unknown;
  try { data = await response.json(); } catch { throw new MidtransError("Respons refund tidak sah."); }
  if (!data || typeof data !== "object" || Array.isArray(data)) throw new MidtransError("Respons refund tidak sah.");
  const value = data as Record<string, unknown>;
  if (value.status_code !== "200" || value.refund_key !== refundKey ||
    value.transaction_status !== "refund" && value.transaction_status !== "partial_refund")
    throw new MidtransError("Refund belum dapat dipastikan dari provider.");
  return { accepted: true };
}
