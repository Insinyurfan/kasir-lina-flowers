import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireStaff } from "@/lib/apiAuth";
import { awalHariWIB, akhirHariWIB, dariTanggalInputWIB, tanggalWIBString } from "@/lib/waktu";

export async function GET(request: Request) {
  try {
    const auth = await requireStaff(request);
    if (!auth.ok) return auth.response;

    const { searchParams } = new URL(request.url);
    const dateParam = searchParams.get("date");

    const selected = dateParam ? dariTanggalInputWIB(dateParam) : new Date();
    if (!selected) return NextResponse.json({ error: "Tanggal tidak sah." }, { status: 400 });
    const startDate = awalHariWIB(selected);
    const endDate = akhirHariWIB(selected);

    // Menghitung jumlah transaksi dan menjumlahkan total uang (khusus yang Lunas/Paid)
    const aggregations = await prisma.transaction.aggregate({
      where: {
        tanggal: {
          gte: startDate,
          lte: endDate,
        },
        status: "Paid" 
      },
      _count: {
        id: true,
      },
      _sum: {
        total_harga: true,
      },
    });

    return NextResponse.json({
      periode: dateParam || tanggalWIBString(new Date()),
      totalTransaksi: aggregations._count.id || 0,
      pendapatan: aggregations._sum.total_harga || 0,
    });
  } catch {
    return NextResponse.json(
      { error: "Gagal mengambil data dashboard" },
      { status: 500 }
    );
  }
}
