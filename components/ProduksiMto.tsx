"use client";

import { useState } from "react";
import { statuses, type MtoFields } from "@/lib/mto";

const input = "mt-1 w-full min-w-0 rounded-lg border border-pink-200 bg-white p-2 text-sm text-slate-800";
export function ProductionFields({ value, onChange, scope }: {
  value: MtoFields; onChange: (v: MtoFields) => void; scope: "Toko" | "Produk" | "Variasi";
}) {
  return <fieldset className="min-w-0 space-y-2 rounded-xl bg-pink-50/70 p-3 text-xs font-semibold text-slate-700">
    {scope !== "Toko" && <label className="block">Status {scope.toLowerCase()}
      <select className={input} required={scope==="Produk"} value={value.mtoStatus ?? ""}
        onChange={e=>onChange({mtoStatus:e.target.value || null})}>
        <option value="">{scope==="Produk" ? "Pilih status" : "Ikuti produk"}</option>
        {Object.entries(statuses).map(([key,label])=><option key={key} value={key}>{label}</option>)}
      </select>
    </label>}
    <div className="grid grid-cols-2 gap-2">
      {(["mtoMin","mtoMax"] as const).map(key=><label className="min-w-0" key={key}>
        {key==="mtoMin"?"Min. hari":"Maks. hari"}
        <input type="number" min={1} step={1} required={scope==="Toko" || value.mtoStatus==="PRE_ORDER"}
          className={input} placeholder={scope==="Variasi"?"Ikuti produk":"Ikuti toko"} value={value[key] ?? ""}
          onChange={e=>onChange({[key]:e.target.value === "" ? null : e.target.valueAsNumber})}/>
      </label>)}
    </div>
    <p className="font-normal">Hari kalender untuk produksi. Waktu pengiriman terpisah.</p>
  </fieldset>;
}

export function ShopDays({onSave}:{onSave:()=>void}) {
  const [days,setDays]=useState<MtoFields>();
  const [message,setMessage]=useState("");
  async function update(save:boolean) {
    try {
      const res=await fetch("/api/pengaturan", save ? {
        method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(days),
      }:{cache:"no-store"});
      const data=await res.json();
      if (!res.ok) { setMessage(data.error || "Pengaturan gagal dimuat."); return; }
      setDays({mtoMin:data.mtoMin,mtoMax:data.mtoMax});
      setMessage(save ? "Waktu produksi disimpan." : "");
      if(save) onSave();
    } catch { setMessage("Koneksi bermasalah. Coba lagi."); }
  }
  return <details className="my-3 rounded-xl border border-pink-100 bg-white p-3 text-sm"
    onToggle={e=>{if(e.currentTarget.open && !days) void update(false);}}>
    <summary className="cursor-pointer font-bold text-pink-700">Waktu produksi bawaan toko</summary>
    {days && <form className="mt-3 max-w-md" onSubmit={e=>{e.preventDefault();void update(true);}}>
      <ProductionFields value={days} scope="Toko" onChange={v=>setDays({...days,...v})}/>
      <button className="mt-2 rounded-xl bg-pink-600 px-4 py-2 font-bold text-white">Simpan waktu produksi</button>
    </form>}
    <span role="status">{message}</span>
  </details>;
}
