import { MidtransError, midtransApiHost, readMidtransAmount, readMidtransStatus,
  type MidtransConfig, type MidtransStatus } from "./midtransSnap.ts";

export type MidtransRefundRow = { key: string | null; amount: number; bankConfirmedAt: Date | null };
export type MidtransRefundDetails = { payment: MidtransStatus; refunds: MidtransRefundRow[] };
const object = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const reference = (value: string) => /^[A-Za-z0-9-]{1,100}$/.test(value);

export function readRefundDetails(value: unknown): MidtransRefundDetails {
  const payment = readMidtransStatus(value);
  if (!object(value)) throw new MidtransError("Status refund tidak sah.");
  if (value.refunds === undefined) return { payment, refunds: [] };
  if (!Array.isArray(value.refunds) || value.refunds.length > 100)
    throw new MidtransError("Daftar refund tidak sah.");
  const refunds = value.refunds.map((entry): MidtransRefundRow => {
    if (!object(entry) || typeof entry.refund_amount !== "string" ||
      (entry.refund_key != null && (typeof entry.refund_key !== "string" ||
        entry.refund_key.length > 100)) ||
      (entry.bank_confirmed_at != null && typeof entry.bank_confirmed_at !== "string"))
      throw new MidtransError("Rincian refund tidak sah.");
    let bankConfirmedAt: Date | null = null;
    if (entry.bank_confirmed_at) {
      if (!/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(entry.bank_confirmed_at))
        throw new MidtransError("Waktu konfirmasi refund tidak sah.");
      bankConfirmedAt = new Date(entry.bank_confirmed_at.replace(" ", "T") + "+07:00");
      if (Number.isNaN(bankConfirmedAt.getTime())) throw new MidtransError("Waktu konfirmasi refund tidak sah.");
    }
    return { key: typeof entry.refund_key === "string" ? entry.refund_key : null,
      amount: readMidtransAmount(entry.refund_amount), bankConfirmedAt };
  });
  return { payment, refunds };
}

export async function getMidtransRefundDetails(config: MidtransConfig,
  transactionId: string): Promise<MidtransRefundDetails | null> {
  if (!reference(transactionId)) throw new MidtransError("Referensi transaksi tidak sah.", 400);
  let response: Response;
  try { response = await fetch(`https://${midtransApiHost(config.environment)}/v2/${encodeURIComponent(transactionId)}/status`, {
    redirect: "error", signal: AbortSignal.timeout(8000),
    headers: { Authorization: `Basic ${Buffer.from(`${config.serverKey}:`).toString("base64")}`,
      Accept: "application/json" },
  }); } catch { throw new MidtransError("Status refund belum dapat dipastikan."); }
  if (response.status === 404) return null;
  if (!response.ok) throw new MidtransError("Status refund belum dapat dipastikan.");
  let data: unknown;
  try { data = await response.json(); } catch { throw new MidtransError("Respons status refund tidak sah."); }
  return readRefundDetails(data);
}
