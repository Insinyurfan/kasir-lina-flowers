"use client";

import { useState } from "react";
import ManualTrackingClient from "@/components/ManualTrackingClient";
import RetailOrderTrackingClient from "@/components/RetailOrderTrackingClient";
import { RetailCartProvider } from "@/lib/RetailCartProvider";

export default function LacakPage() {
  const [mode, setMode] = useState<"retail" | "manual">("retail");
  return <>
    <nav aria-label="Jenis pesanan" className="sticky top-0 z-50 flex justify-center gap-2 border-b border-pink-100 bg-white px-4 py-2">
      <button type="button" aria-current={mode === "retail" ? "page" : undefined} onClick={() => setMode("retail")}
        className={mode === "retail" ? "rounded-xl bg-pink-600 px-4 py-2 text-sm font-bold text-white" : "rounded-xl px-4 py-2 text-sm font-bold text-pink-700 hover:bg-pink-50"}>Pesanan toko online</button>
      <button type="button" aria-current={mode === "manual" ? "page" : undefined} onClick={() => setMode("manual")}
        className={mode === "manual" ? "rounded-xl bg-pink-600 px-4 py-2 text-sm font-bold text-white" : "rounded-xl px-4 py-2 text-sm font-bold text-pink-700 hover:bg-pink-50"}>Permintaan lama</button>
    </nav>
    {mode === "retail" ? <RetailCartProvider><RetailOrderTrackingClient /></RetailCartProvider> : <ManualTrackingClient />}
  </>;
}
