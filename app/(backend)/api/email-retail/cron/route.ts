import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { processRetailEmailOutbox } from "@/lib/retailEmailWorker";

const headers = { "Cache-Control": "no-store" };
export async function GET(request: Request) {
  if (new URL(request.url).search) return NextResponse.json({ error: "Parameter tidak didukung." }, { status: 400, headers });
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret || secret.length < 32) return NextResponse.json({ error: "Jadwal belum dikonfigurasi." },
    { status: 503, headers });
  const supplied = request.headers.get("authorization") || "";
  const expected = `Bearer ${secret}`;
  const a = Buffer.from(supplied);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b))
    return NextResponse.json({ error: "Akses ditolak." }, { status: 401, headers });
  try { return NextResponse.json(await processRetailEmailOutbox(5), { headers }); }
  catch { return NextResponse.json({ error: "Antrean belum dapat diproses." }, { status: 503, headers }); }
}
