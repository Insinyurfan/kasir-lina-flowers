import { createHash, randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { actorFromUser, requireRole } from "@/lib/apiAuth";
import { enqueueRetailEmail } from "@/lib/retailEmail";
import { scheduleRetailEmailDelivery } from "@/lib/retailEmailSchedule";

const headers = { "Cache-Control": "private, no-store" };
export async function POST(request: Request) {
  const auth = await requireRole(request, ["Owner"]);
  if (!auth.ok) { auth.response.headers.set("Cache-Control", "private, no-store"); return auth.response; }
  if (new URL(request.url).search) return NextResponse.json({ error: "Parameter tidak didukung." }, { status: 400, headers });
  const raw = await request.text();
  if (raw.length > 1000) return NextResponse.json({ error: "Permintaan terlalu besar." }, { status: 400, headers });
  let input: unknown;
  try { input = JSON.parse(raw); } catch { input = null; }
  const code = input && typeof input === "object" && !Array.isArray(input) ?
    (input as Record<string, unknown>).code : null;
  if (typeof code !== "string" || !/^LF-[0-9A-F]{12}$/.test(code))
    return NextResponse.json({ error: "Kode pesanan tidak sah." }, { status: 400, headers });
  try {
    const actor = actorFromUser(auth.user);
    const token = randomBytes(32).toString("hex");
    const guestAccessHash = createHash("sha256").update(token).digest("hex");
    const expiresAt = new Date(Date.now() + 180 * 24 * 60 * 60 * 1000);
    const result = await prisma.$transaction(async tx => {
      const before = await tx.onlineOrder.findUnique({ where: { code },
        select: { id: true, guestAccessHash: true, buyerEmail: true } });
      if (!before) return "missing";
      await tx.$queryRaw`SELECT id FROM "OnlineOrder" WHERE id = ${before.id}::uuid FOR UPDATE`;
      const sending = await tx.retailEmailOutbox.findFirst({ where: { onlineOrderId: before.id,
        proofHash: before.guestAccessHash, status: "SENDING", leaseUntil: { gt: new Date() } },
        select: { id: true } });
      if (sending) return "conflict";
      const updated = await tx.onlineOrder.updateMany({ where: { id: before.id,
        guestAccessHash: before.guestAccessHash }, data: { guestAccessHash, guestAccessExpiresAt: expiresAt } });
      if (updated.count !== 1) return "conflict";
      await tx.activityLog.create({ data: { entity: "Akses Pesanan Online", entityId: before.id,
        action: "ROTASI", title: "Akses tamu diterbitkan ulang", description: `Pesanan ${code}`,
        actorId: actor.id, actorName: actor.name, actorRole: actor.role,
        metadata: { code, expiresAt: expiresAt.toISOString() } } });
      await enqueueRetailEmail(tx, { orderId: before.id, eventKey: `order:${before.id}:access:${guestAccessHash}`,
        kind: "ACCESS_ROTATED", toEmail: before.buyerEmail, code,
        proof: token, proofHash: guestAccessHash });
      return "ok";
    });
    if (result === "missing") return NextResponse.json({ error: "Pesanan tidak ditemukan." }, { status: 404, headers });
    if (result === "conflict") return NextResponse.json({ error: "Akses berubah. Muat ulang." }, { status: 409, headers });
    scheduleRetailEmailDelivery();
    return NextResponse.json({ code, guestToken: token, expiresAt }, { headers });
  } catch { return NextResponse.json({ error: "Akses belum dapat diterbitkan ulang." }, { status: 500, headers }); }
}
