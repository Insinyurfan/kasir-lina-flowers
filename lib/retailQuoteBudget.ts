import { createHmac } from "node:crypto";
import prisma from "./prisma";

export class RetailQuoteBudgetError extends Error {
  constructor(public status: 429 | 503, public retryAfterSeconds: number, message: string) { super(message); }
}

const configuredLimit = (raw: string | undefined, fallback: number, ceiling: number) => {
  const value = raw && /^\d+$/.test(raw) ? Number(raw) : NaN;
  return Number.isSafeInteger(value) && value >= 1 && value <= ceiling ? value : fallback;
};

/** Reserve one provider quote request across all application instances. */
export async function reserveRetailQuoteBudget(ip: string, now = new Date()) {
  const secret = process.env.SESSION_SECRET?.trim();
  if (!secret || secret.length < 16) {
    throw new RetailQuoteBudgetError(503, 0, "Pemeriksaan ongkir belum dikonfigurasi.");
  }
  const ipLimit = configuredLimit(process.env.RETAIL_QUOTE_IP_PER_MINUTE, 6, 100);
  const globalLimit = configuredLimit(process.env.RETAIL_QUOTE_GLOBAL_PER_HOUR, 120, 10000);
  const minute = Math.floor(now.getTime() / 60_000);
  const hour = Math.floor(now.getTime() / 3_600_000);
  const fingerprint = createHmac("sha256", secret).update(ip).digest("hex");
  const minuteKey = `ip:${minute}:${fingerprint}`;
  const hourKey = `global:${hour}`;
  await prisma.$transaction(async tx => {
    const global = await tx.retailQuoteBudget.upsert({ where: { bucketKey: hourKey },
      create: { bucketKey: hourKey, hits: 1 }, update: { hits: { increment: 1 } } });
    if (global.hits > globalLimit) throw new RetailQuoteBudgetError(429,
      Math.max(1, Math.ceil(((hour + 1) * 3_600_000 - now.getTime()) / 1000)), "Batas cek ongkir toko tercapai. Coba lagi nanti.");
    const local = await tx.retailQuoteBudget.upsert({ where: { bucketKey: minuteKey },
      create: { bucketKey: minuteKey, hits: 1 }, update: { hits: { increment: 1 } } });
    if (local.hits > ipLimit) throw new RetailQuoteBudgetError(429,
      Math.max(1, Math.ceil(((minute + 1) * 60_000 - now.getTime()) / 1000)), "Terlalu banyak cek ongkir. Coba lagi sebentar.");
    if (global.hits % 60 === 0) {
      await tx.retailQuoteBudget.deleteMany({ where: { createdAt: { lt: new Date(now.getTime() - 48 * 3_600_000) } } });
    }
  });
}
