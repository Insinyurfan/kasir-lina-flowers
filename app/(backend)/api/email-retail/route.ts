import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { Prisma } from "@/lib/generated/prisma";
import prisma from "@/lib/prisma";
import { requireRole } from "@/lib/apiAuth";
import { openRetailEmail, retailEmailConfigurationIssue, retailEmailEnabled, retailEmailKey, sealRetailEmail } from "@/lib/retailEmail";
import { processRetailEmailOutbox } from "@/lib/retailEmailWorker";

const headers = { "Cache-Control": "private, no-store" };
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function GET(request: Request) {
  const auth = await requireRole(request, ["Owner", "Admin"]);
  if (!auth.ok) { auth.response.headers.set("Cache-Control", "private, no-store"); return auth.response; }
  if (new URL(request.url).search) return NextResponse.json({ error: "Parameter tidak didukung." }, { status: 400, headers });
  try {
    const rows = await prisma.retailEmailOutbox.findMany({ orderBy: { createdAt: "desc" }, take: 100,
      include: { order: { select: { code: true } } } });
    return NextResponse.json({ enabled: retailEmailEnabled(), configurationIssue: retailEmailConfigurationIssue(), rows: rows.map(row => ({
      id: row.id, code: row.order.code, kind: row.kind, toEmail: row.toEmail,
      status: row.status, version: row.version, attemptCount: row.attemptCount, errorCode: row.errorCode,
      hasMessage: !!row.ciphertext, createdAt: row.createdAt, sentAt: row.sentAt,
    })) }, { headers });
  } catch { return NextResponse.json({ error: "Antrean email belum dapat dimuat." }, { status: 500, headers }); }
}

export async function POST(request: Request) {
  const auth = await requireRole(request, ["Owner", "Admin"]);
  if (!auth.ok) { auth.response.headers.set("Cache-Control", "private, no-store"); return auth.response; }
  if (new URL(request.url).search) return NextResponse.json({ error: "Parameter tidak didukung." }, { status: 400, headers });
  try {
    const raw = await request.text();
    if (raw.length > 1000) return NextResponse.json({ error: "Permintaan terlalu besar." }, { status: 400, headers });
    const input: unknown = JSON.parse(raw);
    if (!input || typeof input !== "object" || Array.isArray(input))
      return NextResponse.json({ error: "Permintaan tidak sah." }, { status: 400, headers });
    const data = input as Record<string, unknown>;
    if (data.action === "PROCESS" && Object.keys(data).length === 1) {
      return NextResponse.json(await processRetailEmailOutbox(3), { headers });
    }
    if (auth.user.role !== "Owner") return NextResponse.json({ error: "Hanya Owner yang boleh memutuskan." },
      { status: 403, headers });
    if (Object.keys(data).some(key => !["action", "id", "version", "reason", "providerChecked"].includes(key)) ||
      !["RETRY", "CANCEL", "RESEND_NEW"].includes(String(data.action)) ||
      typeof data.id !== "string" || !uuid.test(data.id) ||
      !Number.isSafeInteger(data.version) || Number(data.version) < 0 ||
      typeof data.reason !== "string" || !data.reason.trim() || data.reason.length > 500 ||
      (data.action === "RESEND_NEW" && data.providerChecked !== true))
      return NextResponse.json({ error: "Keputusan tidak sah." }, { status: 400, headers });
    const reason = data.reason.trim();
    const result = await prisma.$transaction(async tx => {
      await tx.$queryRaw`SELECT id FROM "RetailEmailOutbox" WHERE id = ${data.id}::uuid FOR UPDATE`;
      const row = await tx.retailEmailOutbox.findUnique({ where: { id: data.id as string } });
      if (!row) return { status: 404, error: "Pekerjaan tidak ditemukan." };
      if (row.version !== data.version || row.status !== "REVIEW")
        return { status: 409, error: "Status pekerjaan berubah." };
      const firstAge = row.firstAttemptAt ? Date.now() - row.firstAttemptAt.getTime() : 0;
      if (data.action === "RETRY" && (!row.ciphertext || firstAge >= 23 * 60 * 60 * 1000 ||
        row.attemptCount >= 5)) return { status: 409, error: "Pekerjaan perlu keputusan baru atau akses baru." };
      if (data.action === "RESEND_NEW" && (!row.ciphertext || !row.firstAttemptAt ||
        firstAge < 23 * 60 * 60 * 1000))
        return { status: 409, error: "Tinjau provider setelah jendela retry berakhir." };
      if (data.action === "RESEND_NEW") {
        const key = retailEmailKey();
        if (!key) return { status: 503, error: "Kunci email belum tersedia." };
        let message;
        try { message = openRetailEmail(row.eventKey, row.ciphertext!, key); }
        catch { return { status: 409, error: "Isi email tidak dapat dipulihkan." }; }
        const nextId = randomUUID();
        const nextKey = `${row.eventKey}:manual:${nextId}`;
        await tx.retailEmailOutbox.create({ data: { id: nextId, onlineOrderId: row.onlineOrderId,
          eventKey: nextKey, kind: row.kind, toEmail: row.toEmail, fromEmail: row.fromEmail,
          proofHash: row.proofHash, ciphertext: sealRetailEmail(nextKey, message, key), status: "PENDING" } });
      }
      await tx.retailEmailOutbox.update({ where: { id: row.id }, data: {
        status: data.action === "RETRY" ? "PENDING" : "CANCELLED",
        ...(data.action === "RETRY" ? { nextAttemptAt: null, errorCode: null } : { ciphertext: null }),
        version: { increment: 1 } } });
      await tx.activityLog.create({ data: { entity: "Email Retail", entityId: row.id,
        action: String(data.action), title: "Keputusan email retail",
        description: reason, actorId: auth.user.id,
        actorName: auth.user.fullName || auth.user.username, actorRole: auth.user.role,
        metadata: { code: row.eventKey, status: row.status, providerChecked: data.providerChecked === true } } });
      return { status: 200, action: data.action };
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    return NextResponse.json(result.status === 200 ? { action: result.action } : { error: result.error },
      { status: result.status, headers });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2034")
      return NextResponse.json({ error: "Pekerjaan berubah. Muat ulang." }, { status: 409, headers });
    return NextResponse.json({ error: "Keputusan email belum dapat disimpan." }, { status: 500, headers });
  }
}
