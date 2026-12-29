import { createHash, timingSafeEqual } from "node:crypto";

export type RetailGuestProof = { code: string; guestToken: string };
export function readRetailGuestProof(value: unknown): RetailGuestProof | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const input = value as Record<string, unknown>;
  if (Object.keys(input).some(key => !["code", "guestToken"].includes(key)) ||
    typeof input.code !== "string" || !/^LF-[0-9A-F]{12}$/.test(input.code) ||
    typeof input.guestToken !== "string" || !/^[0-9a-f]{64}$/.test(input.guestToken)) return null;
  return { code: input.code, guestToken: input.guestToken };
}
export function validRetailGuestProof(storedHash: string, expiresAt: Date, token: string): boolean {
  if (expiresAt <= new Date()) return false;
  const supplied = createHash("sha256").update(token).digest();
  const stored = Buffer.from(storedHash, "hex");
  return stored.length === supplied.length && timingSafeEqual(stored, supplied);
}
