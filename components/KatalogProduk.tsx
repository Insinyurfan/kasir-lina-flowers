"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { X } from "lucide-react";

type MeasureDraft = {weightGrams:string;lengthMm:string;widthMm:string;heightMm:string};
type Saved = {id:number;name:string;categoryId:number|null;catalogSlug:string|null;catalogDescription:string|null;
  posEnabled:boolean;retailEnabled:boolean;catalogSlugLocked:boolean;catalogVersion:number;
  measurements:{weightGrams:number|null;lengthMm:number|null;widthMm:number|null;heightMm:number|null};
  photo:string|null;extraPhotos:string[];
  variants:{id:number;name:string;photo:string|null;retailPublished:boolean;measurements:Saved["measurements"]}[]};
type Option = {variantId:number|null;name:string;published:boolean;displayIssues:string[];orderIssues:string[];
  catalogNotes:string[];publishable:boolean;visible:boolean;buyable:boolean;price:number|null};
type Result = {product:Saved;readiness:{options:Option[]}};
type Category = {id:number;name:string;slug:string;active:boolean;version:number;_count:{products:number}};
type VariantDraft = {id:number;name:string;retailPublished:boolean;measurements:MeasureDraft};
type Draft = {categoryId:string;catalogSlug:string;catalogDescription:string;posEnabled:boolean;retailEnabled:boolean;
  measurements:MeasureDraft;variants:VariantDraft[]};
const field = "mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-base text-slate-800 focus:border-pink-500 focus:outline-none";
const toDraft = (row:Saved["measurements"]):MeasureDraft=>({
  weightGrams:row.weightGrams?.toString() ?? "",
  lengthMm:row.lengthMm === null ? "" : (row.lengthMm/10).toString(),
  widthMm:row.widthMm === null ? "" : (row.widthMm/10).toString(),
  heightMm:row.heightMm === null ? "" : (row.heightMm/10).toString(),
});
const draftOf = (saved:Saved):Draft=>({categoryId:saved.categoryId?.toString() ?? "",catalogSlug:saved.catalogSlug ?? "",
  catalogDescription:saved.catalogDescription ?? "",posEnabled:saved.posEnabled,retailEnabled:saved.retailEnabled,
  measurements:toDraft(saved.measurements),variants:saved.variants.map(v=>({id:v.id,name:v.name,
    retailPublished:v.retailPublished,measurements:toDraft(v.measurements)}))});
function measureValue(value:string,cm:boolean) {
  if (!value.trim()) return null;
  if (cm ? !/^\d+(?:[.,]\d)?$/.test(value) : !/^\d+$/.test(value)) throw Error("Berat harus gram bulat. Dimensi cm memakai maksimal satu angka desimal.");
  const number = Number(value.replace(",",".")) * (cm?10:1);
  if (!Number.isSafeInteger(number) || number < 1 || number > (cm?1000000:10000000)) throw Error("Pengukuran di luar rentang yang didukung.");
  return number;
}
function payload(measurements:MeasureDraft) {
  return {weightGrams:measureValue(measurements.weightGrams,false),lengthMm:measureValue(measurements.lengthMm,true),
    widthMm:measureValue(measurements.widthMm,true),heightMm:measureValue(measurements.heightMm,true)};
}
function Measurements({value,change,prefix}: {value:MeasureDraft;change:(next:MeasureDraft)=>void;prefix:string}) {
  return <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
    {([ ["weightGrams","Berat (gram)"], ["lengthMm","Panjang (cm)"], ["widthMm","Lebar (cm)"], ["heightMm","Tinggi (cm)"] ] as const).map(([key,label])=>
      <label key={key} className="text-sm font-semibold">{prefix} {label}
        <input className={field} aria-label={`${prefix} ${label}`} inputMode="decimal" value={value[key]}
          onChange={event=>change({...value,[key]:event.target.value})} placeholder="Belum diukur"/>
      </label>)}
  </div>;
}

export function KatalogProduk({product,close,editPhotos}: {product:{id:number;nama_produk:string};close:()=>void;editPhotos:()=>void}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [result,setResult] = useState<Result>();
  const [categories,setCategories] = useState<Category[]>([]);
  const [draft,setDraft] = useState<Draft>();
  const [newCategory,setNewCategory] = useState({name:"",slug:""});
  const [editingCategory,setEditingCategory] = useState<{id:number;name:string;slug:string;version:number}|null>(null);
  const [message,setMessage] = useState("");
  const [busy,setBusy] = useState(false);
  const url = `/api/produk/${product.id}/katalog`;
  const load = useCallback(async()=>{
    const [productResponse,categoryResponse] = await Promise.all([fetch(url,{cache:"no-store"}),fetch("/api/kategori-katalog",{cache:"no-store"})]);
    if (!productResponse.ok || !categoryResponse.ok) throw Error("Data katalog gagal dimuat.");
    const productData = await productResponse.json() as Result;
    setResult(productData);setDraft(draftOf(productData.product));
    setCategories(await categoryResponse.json() as Category[]);
  },[url]);
  useEffect(()=>{
    const element = dialog.current!;
    element.showModal();
    const timer = window.setTimeout(()=>load().catch(error=>setMessage(error.message)),0);
    return ()=>{window.clearTimeout(timer);element.close();};
  },[load]);
  async function save() {
    if (!result || !draft || busy) return;
    setBusy(true);setMessage("");
    try {
      const body = {version:result.product.catalogVersion,
        categoryId:draft.categoryId ? Number(draft.categoryId) : null,
        catalogSlug:draft.catalogSlug.trim() || null,catalogDescription:draft.catalogDescription.trim() || null,
        posEnabled:draft.posEnabled,retailEnabled:draft.retailEnabled,...payload(draft.measurements),
        variants:draft.variants.map(v=>({id:v.id,retailPublished:v.retailPublished,...payload(v.measurements)}))};
      const response = await fetch(url,{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
      const data = await response.json();
      if (!response.ok) throw Error(data.error || "Katalog gagal disimpan.");
      setResult(data);setDraft(draftOf(data.product));setMessage("Katalog disimpan.");
    } catch(error) { setMessage(error instanceof Error ? error.message : "Katalog gagal disimpan."); }
    finally {setBusy(false);}
  }
  async function categoryAction(method:"POST"|"PATCH"|"DELETE",body:Record<string,unknown>) {
    if (busy) return;
    setBusy(true);setMessage("");
    try {
      const response = await fetch("/api/kategori-katalog",{method,headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
      const data = await response.json();
      if (!response.ok) throw Error(data.error || "Kategori gagal disimpan.");
      setCategories(await (await fetch("/api/kategori-katalog",{cache:"no-store"})).json());
      if (method==="POST") setNewCategory({name:"",slug:""});
      setEditingCategory(null);
      setMessage("Kategori diperbarui.");
    } catch(error) {setMessage(error instanceof Error ? error.message : "Kategori gagal disimpan.");}
    finally {setBusy(false);}
  }
  return <dialog ref={dialog} aria-label="Katalog retail produk" onCancel={event=>{event.preventDefault();if(!busy) close();}}
    className="m-auto max-h-[92dvh] w-[min(96vw,52rem)] overflow-y-auto rounded-3xl bg-white p-0 text-slate-800 shadow-2xl backdrop:bg-slate-950/40">
    <header className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b bg-white px-5 py-4">
      <div><h2 className="text-lg font-black">Katalog retail produk</h2><p className="text-sm text-pink-700">{product.nama_produk}</p></div>
      <button aria-label="Tutup katalog retail" onClick={close} disabled={busy} className="rounded-full bg-slate-100 p-2"><X size={18}/></button>
    </header>
    <div className="space-y-5 p-5 text-sm">
      {!draft && !message && <p>Memuat katalog…</p>}
      {draft && result && <fieldset disabled={busy} className="space-y-5 disabled:opacity-60">
        <section className="space-y-3 rounded-2xl bg-slate-50 p-4">
          <h3 className="font-bold">Identitas katalog</h3>
          <label className="block font-semibold">Kategori
            <select className={field} value={draft.categoryId} onChange={event=>setDraft({...draft,categoryId:event.target.value})}>
              <option value="">Belum dipilih</option>
              {categories.filter(c=>c.active || String(c.id)===draft.categoryId).map(c=><option key={c.id} value={c.id}>{c.name}{c.active?"":" (nonaktif)"}</option>)}
            </select>
          </label>
          <label className="block font-semibold">Slug URL
            <input className={field} value={draft.catalogSlug} disabled={result.product.catalogSlugLocked}
              onChange={event=>setDraft({...draft,catalogSlug:event.target.value})} placeholder="bando-bunga"/>
          </label>
          {result.product.catalogSlugLocked && <p className="text-slate-600">Slug terkunci setelah penerbitan pertama.</p>}
          <label className="block font-semibold">Deskripsi
            <textarea className={field} rows={3} value={draft.catalogDescription}
              onChange={event=>setDraft({...draft,catalogDescription:event.target.value})} placeholder="Jelaskan produk untuk pembeli"/>
          </label>
        </section>
        <section className="space-y-3 rounded-2xl border p-4">
          <h3 className="font-bold">Pengukuran per pcs</h3>
          <p className="text-slate-600">Biarkan keempat kolom kosong sampai barang diukur. Varian kosong mewarisi seluruh ukuran produk.</p>
          <Measurements prefix="Produk" value={draft.measurements} change={measurements=>setDraft({...draft,measurements})}/>
        </section>
        <section className="space-y-3 rounded-2xl border p-4">
          <h3 className="font-bold">Kanal</h3>
          <label className="flex gap-2"><input type="checkbox" checked={draft.posEnabled} onChange={event=>setDraft({...draft,posEnabled:event.target.checked})}/> Tersedia untuk penjualan baru POS</label>
          <label className="flex gap-2"><input type="checkbox" checked={draft.retailEnabled} onChange={event=>setDraft({...draft,retailEnabled:event.target.checked})}/> Terbitkan produk di katalog retail</label>
          <p className="text-slate-600">Harga retail diatur melalui tombol Harga retail. Foto diubah melalui edit produk.</p>
          <button type="button" className="font-bold text-pink-700 underline" onClick={editPhotos}>Ubah foto produk</button>
        </section>
        {draft.variants.map((variant,index)=>{
          const option = result.readiness.options.find(o=>o.variantId===variant.id);
          return <section key={variant.id} className="space-y-3 rounded-2xl border p-4">
            <h3 className="font-bold">Varian {variant.name}</h3>
            <Measurements prefix={variant.name} value={variant.measurements} change={measurements=>setDraft({...draft,variants:draft.variants.map((v,i)=>i===index?{...v,measurements}:v)})}/>
            <label className="flex gap-2"><input type="checkbox" checked={variant.retailPublished}
              onChange={event=>setDraft({...draft,variants:draft.variants.map((v,i)=>i===index?{...v,retailPublished:event.target.checked}:v)})}/>
              Terbitkan varian {variant.name}</label>
            {option && <p className="text-slate-600">Harga tersimpan: {option.price===null?"belum ada":`Rp${option.price.toLocaleString("id-ID")}`}</p>}
          </section>;
        })}
        <section className="space-y-2 rounded-2xl bg-amber-50 p-4">
          <h3 className="font-bold">Kesiapan saat ini</h3>
          {result.readiness.options.map(option=><div key={option.variantId ?? 0} className="border-t border-amber-200 pt-2">
            <b>{option.name}</b> · {option.visible ? option.buyable ? "Tampil dan bisa dipesan" : "Tampil, sementara tidak tersedia" : "Belum tampil"}
            {[...option.displayIssues,...option.orderIssues].map(issue=><p key={issue} className="text-amber-900">• {issue}</p>)}
            {option.catalogNotes.map(note=><p key={note} className="text-slate-600">{note}</p>)}
          </div>)}
        </section>
        <button type="button" onClick={save} className="w-full rounded-xl bg-pink-600 p-3 font-bold text-white">Simpan katalog</button>
      </fieldset>}
      <section className="space-y-3 border-t pt-4">
        <h3 className="font-bold">Kategori katalog</h3>
        <div className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
          <input aria-label="Nama kategori baru" className={field} placeholder="Nama kategori" value={newCategory.name} onChange={event=>setNewCategory({...newCategory,name:event.target.value})}/>
          <input aria-label="Slug kategori baru" className={field} placeholder="slug-kategori" value={newCategory.slug} onChange={event=>setNewCategory({...newCategory,slug:event.target.value})}/>
          <button disabled={busy} className="rounded-xl bg-slate-800 px-4 py-2 font-bold text-white" onClick={()=>categoryAction("POST",newCategory)}>Tambah</button>
        </div>
        {categories.map(category=><div key={category.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 p-3">
          <span><b>{category.name}</b> · {category._count.products} produk · {category.active?"Aktif":"Nonaktif"}</span>
          <div className="flex gap-3">
            <button className="font-bold text-slate-700" disabled={busy} onClick={()=>setEditingCategory({id:category.id,name:category.name,slug:category.slug,version:category.version})}>Edit</button>
            <button className="font-bold text-pink-700" disabled={busy} onClick={()=>categoryAction("PATCH",{id:category.id,version:category.version,active:!category.active})}>{category.active?"Nonaktifkan":"Aktifkan"}</button>
            <button className="font-bold text-rose-700" disabled={busy || category._count.products>0} onClick={()=>categoryAction("DELETE",{id:category.id,version:category.version})}>Hapus</button>
          </div>
          {editingCategory?.id===category.id && <div className="grid w-full gap-2 sm:grid-cols-[1fr_1fr_auto]">
            <input aria-label="Edit nama kategori" className={field} value={editingCategory.name} onChange={event=>setEditingCategory({...editingCategory,name:event.target.value})}/>
            <input aria-label="Edit slug kategori" className={field} value={editingCategory.slug} onChange={event=>setEditingCategory({...editingCategory,slug:event.target.value})}/>
            <button className="rounded-xl bg-slate-800 px-4 py-2 font-bold text-white" disabled={busy}
              onClick={()=>categoryAction("PATCH",editingCategory)}>Simpan kategori</button>
          </div>}
        </div>)}
      </section>
      <button type="button" className="font-bold text-slate-600 underline" disabled={busy} onClick={()=>load().catch(error=>setMessage(error.message))}>Muat ulang</button>
      <p role="status" className="font-semibold text-slate-700">{message}</p>
    </div>
  </dialog>;
}
