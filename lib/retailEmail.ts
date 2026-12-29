import { createCipheriv, createDecipheriv, createHash, randomBytes, randomUUID } from "node:crypto";
import type { Prisma } from "./generated/prisma";

export type RetailEmailKind = "ORDER_CREATED" | "ACCESS_ROTATED" | "PAYMENT_READY" |
  "PAYMENT_PAID" | "PAYMENT_EXPIRED" | "REFUND_CONFIRMED" | "SHIPMENT_RECORDED";
export type RetailEmailMessage = { subject: string; text: string };
type EmailEvent = { orderId: string; eventKey: string; kind: RetailEmailKind; toEmail: string;
  code: string; proof?: string; proofHash?: string; amount?: number; parcelIndex?: number };

export function retailEmailKey(): Buffer | null {
  const raw = process.env.RETAIL_EMAIL_OUTBOX_KEY?.trim();
  if (!raw || !/^[A-Za-z0-9_-]{43}$/.test(raw)) return null;
  const key = Buffer.from(raw, "base64url");
  return key.length === 32 && key.toString("base64url") === raw ? key : null;
}

export function retailEmailBaseUrl(): string | null {
  const raw = process.env.RETAIL_PUBLIC_BASE_URL?.trim();
  if (!raw) return null;
  try {
    const url = new URL(raw);
    if (url.protocol !== "https:" || url.username || url.password || url.port ||
      !url.hostname.includes(".") || url.pathname !== "/" || url.search || url.hash)
      return null;
    return url.origin;
  } catch { return null; }
}

export function retailEmailProviderReady() {
  const key = process.env.RESEND_API_KEY?.trim();
  const from = process.env.RETAIL_EMAIL_FROM?.trim();
  return !!(key && /^re_[A-Za-z0-9_]{12,}$/.test(key) && from &&
    /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(from) && retailEmailBaseUrl());
}

export function retailEmailEnabled() {
  return retailEmailConfigurationIssue() === null;
}

export function retailEmailConfigurationIssue(): string | null {
  if (process.env.RETAIL_EMAIL_ENABLED !== "true") return "Sakelar email belum diaktifkan.";
  if (!retailEmailKey()) return "Kunci enkripsi email belum siap.";
  if (!retailEmailBaseUrl()) return "Alamat publik HTTPS belum siap.";
  if (!retailEmailProviderReady()) return "Kredensial atau alamat pengirim belum siap.";
  return null;
}

export function retailEmailCheckoutReady() {
  return !!retailEmailKey() && retailEmailProviderReady() && retailEmailEnabled();
}

export function sealRetailEmail(eventKey: string, message: RetailEmailMessage, key: Buffer): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  cipher.setAAD(Buffer.from(eventKey, "utf8"));
  const encrypted = Buffer.concat([cipher.update(JSON.stringify(message), "utf8"), cipher.final()]);
  return [iv, cipher.getAuthTag(), encrypted].map(value => value.toString("base64url")).join(".");
}

export function openRetailEmail(eventKey: string, sealed: string, key: Buffer): RetailEmailMessage {
  const parts = sealed.split(".");
  if (parts.length !== 3) throw Error("Pesan email tidak sah.");
  const [iv, tag, encrypted] = parts.map(value => Buffer.from(value, "base64url"));
  if (iv.length !== 12 || tag.length !== 16 || encrypted.length > 20000)
    throw Error("Pesan email tidak sah.");
  const cipher = createDecipheriv("aes-256-gcm", key, iv);
  cipher.setAAD(Buffer.from(eventKey, "utf8"));
  cipher.setAuthTag(tag);
  const parsed: unknown = JSON.parse(Buffer.concat([cipher.update(encrypted), cipher.final()]).toString("utf8"));
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed) ||
    typeof (parsed as RetailEmailMessage).subject !== "string" ||
    typeof (parsed as RetailEmailMessage).text !== "string") throw Error("Pesan email tidak sah.");
  return parsed as RetailEmailMessage;
}

export function composeRetailEmail(event: EmailEvent, base: string): RetailEmailMessage {
  const link = `${base}/toko/lacak`;
  const intro = `Lina Flowers\nKode pesanan: ${event.code}\nLacak pesanan: ${link}\n`;
  const proof = event.proof ? `\nKunci akses pribadi: ${event.proof}\nJangan bagikan kunci ini. Masukkan di formulir pelacakan; kunci tidak ada di tautan.\n` : "";
  const descriptions: Record<RetailEmailKind, string> = {
    ORDER_CREATED: "Pesanan Anda tercatat dan menunggu pembayaran.",
    ACCESS_ROTATED: "Kunci akses pesanan telah diterbitkan ulang oleh toko.",
    PAYMENT_READY: "Tautan pembayaran tersedia. Buka pelacakan pesanan untuk melanjutkan.",
    PAYMENT_PAID: "Pembayaran telah diverifikasi. Toko akan memproses pesanan sesuai informasi di pelacakan.",
    PAYMENT_EXPIRED: "Waktu pembayaran pesanan berakhir. Hubungi toko bila Anda sudah membayar.",
    REFUND_CONFIRMED: `Pengembalian dana ${event.amount ?? 0} rupiah telah dikonfirmasi provider.`,
    SHIPMENT_RECORDED: `Resi untuk paket ${(event.parcelIndex ?? 0) + 1} telah dicatat toko. Periksa pelacakan pesanan.`,
  };
  return { subject: `Lina Flowers - ${event.code} - ${event.kind.replaceAll("_", " ")}`,
    text: `${intro}\n${descriptions[event.kind]}${proof}\nBalas email ini atau hubungi toko jika memerlukan bantuan.` };
}

export async function enqueueRetailEmail(tx: Prisma.TransactionClient, event: EmailEvent) {
  const key = retailEmailKey();
  const base = retailEmailBaseUrl();
  const ready = !!key && !!base;
  const proofHash = event.proof ? createHash("sha256").update(event.proof).digest("hex") : null;
  if (event.proof && proofHash !== event.proofHash)
    throw Error("Bukti akses email belum siap.");
  const ciphertext = ready ? sealRetailEmail(event.eventKey, composeRetailEmail(event, base), key) : null;
  await tx.retailEmailOutbox.createMany({ data: [{ id: randomUUID(), onlineOrderId: event.orderId,
    eventKey: event.eventKey, kind: event.kind, toEmail: event.toEmail,
    fromEmail: process.env.RETAIL_EMAIL_FROM?.trim() || null, ciphertext, proofHash,
    status: ready ? "PENDING" : "REVIEW", errorCode: ready ? null : "NOT_CONFIGURED" }],
    skipDuplicates: true });
}
