"use client";

import { useEffect, useRef, useState } from "react";
import { Calculator, X } from "lucide-react";
import type { PriceConfig, PriceOption, PricePreview, PriceRule } from "@/lib/hargaRetail";
import { faktorPcs } from "@/lib/satuan";
import { positive } from "@/lib/mto";

const money = (n: number | null) => n === null ? "Belum siap" : "Rp" + n.toLocaleString("id-ID");
const input = "mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-base font-semibold text-slate-800 focus:border-pink-500 focus:outline-none";
type Props = {product:{id:number; nama_produk:string}; close:()=>void};

export function HargaRetail({product,close}:Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const url = "/api/produk/" + product.id + "/harga-retail";
  const [config,setConfig] = useState<PriceConfig>();
  const [variantId,setVariantId] = useState<number|null>(null);
  const [mode,setMode] = useState<PriceRule["mode"]>("OFF");
  const [amount,setAmount] = useState("");
  const [quantity,setQuantity] = useState("1");
  const [result,setResult] = useState<PricePreview>();
  const [message,setMessage] = useState("");
  const [busy,setBusy] = useState(false);
  const [conflict,setConflict] = useState(false);
  const option = config?.options.find(o=>o.variantId===variantId);
  const draft = mode==="OWN" ? Number(amount) : null;
  const dirty = option && (option.mode!==mode || option.amount!==draft);

  function select(row:PriceOption) {
    setVariantId(row.variantId);
    setMode(row.mode);
    setAmount(row.amount?.toString() ?? "");
    setMessage("");
    setResult(undefined);
    setConflict(false);
  }

  useEffect(()=>{
    const element = dialog.current!;
    element.showModal();
    const controller = new AbortController();
    fetch(url,{cache:"no-store",signal:controller.signal}).then(async response=>{
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      if (!controller.signal.aborted) {
        setConfig(data);
        select(data.options[0]);
      }
    }).catch(()=>{if (!controller.signal.aborted) setMessage("Harga gagal dimuat. Tutup dan coba lagi.");});
    return ()=>{controller.abort();element.close();};
  },[url]);

  function dismiss() {
    if (!busy && (!dirty || confirm("Tutup dan batalkan perubahan harga?"))) close();
  }

  async function submit(save:boolean) {
    if (!config || busy) return;
    setBusy(true);
    setMessage("");
    setResult(undefined);
    try {
      const res = await fetch(save ? url : url+"/pratinjau",{
        method:save?"PUT":"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify(save
          ? {basis:config.basis,version:config.version,rules:[{variantId,mode,amount:draft}]}
          : {variantId,quantity:Number(quantity)}),
      });
      const data = await res.json();
      if (res.status===409 || (!save && res.ok && data.version!==config.version)) {
        setConflict(true);
        const latest = await fetch(url,{cache:"no-store"});
        if (!latest.ok) throw new Error();
        setConfig(await latest.json());
        setMessage("Harga berubah di sesi lain. Draf tetap ada. Periksa harga tersimpan sebelum melanjutkan.");
      } else if (!res.ok) setMessage(data.error || "Periksa masukan harga.");
      else if (save) {
        setConfig(data);
        setMessage("Harga retail disimpan.");
      } else setResult(data);
    } catch {
      setMessage("Koneksi terganggu. Muat ulang untuk memeriksa harga tersimpan.");
    } finally {setBusy(false);}
  }

  return <dialog ref={dialog} aria-labelledby="judul-harga-retail"
    onCancel={e=>{e.preventDefault();dismiss();}}
    className="m-auto max-h-[90dvh] w-[min(94vw,30rem)] rounded-3xl bg-white p-0 text-slate-800 shadow-2xl backdrop:bg-slate-950/40">
    <header className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-pink-100 bg-white px-5 py-4">
      <div className="min-w-0">
        <h2 id="judul-harga-retail" className="text-lg font-black">Harga retail per pcs</h2>
        <p className="break-words text-sm font-bold text-pink-700">{product.nama_produk}</p>
      </div>
      <button type="button" aria-label="Tutup harga retail" disabled={busy} onClick={dismiss}
        className="rounded-full bg-slate-100 p-2"><X size={18}/></button>
    </header>
    <div className="space-y-4 p-5 text-sm">
      {!config && !message && <p>Memuat harga…</p>}
      {config && <fieldset disabled={busy} className="min-w-0 space-y-4 disabled:opacity-70">
        <p className="text-xs leading-5 text-slate-500">
          Satuan dasar <b>{config.basis || "belum diisi"}</b>
          {faktorPcs(config.basis) && ` · ${faktorPcs(config.basis)} pcs`}. Harga retail disimpan terpisah. Produk tetap perlu diterbitkan untuk dijual online.
        </p>
        {config.unitIssue && <p className="rounded-xl bg-amber-50 p-3 text-amber-900">{config.unitIssue}</p>}
        {config.options.length>1 && <label className="block font-bold">Pilihan harga
          <select className={input} value={variantId ?? 0} onChange={e=>{
            if (!dirty || confirm("Ganti pilihan dan batalkan draf?")) {
              select(config.options.find(o=>(o.variantId ?? 0)===Number(e.target.value))!);
            }
          }}>
            {config.options.map(o=><option key={o.variantId ?? 0} value={o.variantId ?? 0}>{o.name}</option>)}
          </select>
        </label>}
        <div className="flex items-center justify-between gap-2 rounded-xl bg-pink-50 p-3">
          <span>Harga tersimpan</span>
          <strong className="text-pink-800">{money(option?.effective ?? null)}</strong>
        </div>
        <label className="block font-bold">Aturan harga
          <select className={input} value={mode} onChange={e=>{setMode(e.target.value as PriceRule["mode"]);setResult(undefined);setMessage("");}}>
            <option value="OFF">Nonaktif</option>
            <option value="OWN">Harga sendiri</option>
            {variantId!==null && <option value="INHERIT">Ikuti harga produk</option>}
          </select>
        </label>
        {mode==="OWN" && <label className="block font-bold">Harga per pcs (Rp)
          <input className={input} inputMode="numeric" placeholder="Masukkan rupiah" value={amount}
            onChange={e=>{setAmount(e.target.value);setResult(undefined);setMessage("");}}/>
          {(!/^\d+$/.test(amount) || !positive(draft)) && <span className="text-xs font-medium text-rose-700">Gunakan rupiah bulat positif.</span>}
        </label>}
        {conflict && option && <div className="space-y-2 rounded-xl bg-amber-50 p-3 text-amber-900">
          <p>Periksa harga terbaru di atas sebelum menyimpan draf ini.</p>
          <button type="button" className="mr-4 font-bold underline" onClick={()=>select(option)}>Pakai data terbaru</button>
          <button type="button" className="font-bold underline" onClick={()=>{setConflict(false);setMessage("");}}>Pertahankan draf</button>
        </div>}
        <button type="button" onClick={()=>submit(true)}
          disabled={!option || conflict || !faktorPcs(config.basis) || (mode==="OWN" && (!/^\d+$/.test(amount) || !positive(draft)))}
          className="w-full rounded-xl bg-pink-600 px-4 py-3 font-bold text-white hover:bg-pink-700 disabled:opacity-50">
          Simpan harga retail
        </button>
        {option?.blocked && <p className="text-amber-800">{option.blocked}</p>}
        {option && (variantId!==null || config.options.length===1) && <div className="space-y-2 border-t border-slate-100 pt-4">
          <div className="flex items-end gap-3">
            <label className="min-w-0 flex-1 font-bold">Jumlah pcs
              <input className={input} inputMode="numeric" value={quantity} onChange={e=>{setQuantity(e.target.value);setResult(undefined);}}/>
            </label>
            <button type="button" onClick={()=>submit(false)} disabled={conflict || dirty || !/^\d+$/.test(quantity) || !positive(Number(quantity))}
              className="flex items-center gap-2 rounded-xl bg-slate-800 px-4 py-3 font-bold text-white disabled:opacity-50">
              <Calculator size={16}/> Pratinjau
            </button>
          </div>
          {dirty && <p className="text-xs text-slate-500">Simpan harga untuk menghitung subtotal.</p>}
          {result && <div aria-live="polite" className="rounded-xl bg-slate-50 p-3">
            <p>Subtotal <strong className="float-right">{money(result.subtotal)}</strong></p>
            {result.blocked && <p className="mt-1 text-amber-800">{result.blocked}</p>}
          </div>}
        </div>}
      </fieldset>}
      <p role="status" className="font-semibold text-slate-700">{message}</p>
    </div>
  </dialog>;
}
