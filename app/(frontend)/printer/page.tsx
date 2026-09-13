"use client";

// Halaman konfigurasi printer termal.
//
// Ditaruh di kelompok menu "Sistem", bukan di Manajemen Akun: printer menempel
// pada PERANGKAT kasir, bukan pada akun siapa pun. Menaruhnya di halaman akun
// membuat orang mengira setelannya ikut akun — padahal tidak.

import { Printer } from "lucide-react";
import PengaturanPrinterTermal from "@/components/PengaturanPrinterTermal";

export default function HalamanPrinter() {
  return (
    <div>
      <div className="mb-8">
        <h2 className="flex items-center gap-2 text-2xl font-bold">
          <Printer className="text-pink-500" /> Printer Termal
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Hubungkan printer Bluetooth 58mm ke perangkat ini, lalu uji hasil cetaknya.
          Setelan ini berlaku untuk perangkat yang sedang dipakai saja.
        </p>
      </div>

      <div className="max-w-2xl">
        <PengaturanPrinterTermal />
      </div>
    </div>
  );
}
