"use client";

import { useEffect, useState, type FormEvent } from "react";
import { readPackageProfileInput, type PackageProfileInput } from "@/lib/retailPackageProfileInput";

type Profile = PackageProfileInput & { id: number; version: number; approvedAt: string | null };
type Product = { id: number; nama_produk: string; variants: { id: number; name: string }[] };
type Category = { id: number; name: string };
type Data = { profiles: Profile[]; products: Product[]; categories: Category[] };
type Draft = { name: string; scope: PackageProfileInput["scope"]; categoryId: string; productId: string; variantId: string;
  maxPieces: string; weightGrams: string; lengthCm: string; widthCm: string; heightCm: string; active: boolean };
const blank = (): Draft => ({ name: "", scope: "STANDARD", categoryId: "", productId: "", variantId: "",
  maxPieces: "", weightGrams: "", lengthCm: "", widthCm: "", heightCm: "", active: false });
const field = "mt-1 w-full rounded-xl border border-rose-200 bg-white px-3 py-2 text-base";
const mm = (value: string) => /^\d+(?:[.,]\d)?$/.test(value) ? Math.round(Number(value.replace(",", ".")) * 10) : NaN;

export function RetailPackageProfilesManager() {
  const [data, setData] = useState<Data | null>(null);
  const [draft, setDraft] = useState<Draft>(blank);
  const [editing, setEditing] = useState<Profile | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  async function reload() {
    const response = await fetch("/api/profil-paket-retail", { cache: "no-store" });
    if (!response.ok) throw Error("Profil paket belum dapat dimuat.");
    setData(await response.json() as Data);
  }
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/profil-paket-retail", { cache: "no-store", signal: controller.signal })
      .then(async (response) => { if (!response.ok) throw Error("Profil paket belum dapat dimuat."); return response.json() as Promise<Data>; })
      .then((result) => { if (!controller.signal.aborted) setData(result); })
      .catch((error) => { if (!controller.signal.aborted) setMessage(error.message); });
    return () => controller.abort();
  }, []);
  const update = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((current) => ({ ...current, [key]: value }));
  const product = data?.products.find((row) => row.id === Number(draft.productId));
  function edit(profile: Profile) {
    setEditing(profile);
    setDraft({ name: profile.name, scope: profile.scope,
      categoryId: profile.categoryId?.toString() ?? "", productId: profile.productId?.toString() ?? "",
      variantId: profile.variantId?.toString() ?? "", maxPieces: String(profile.maxPieces),
      weightGrams: String(profile.weightGrams), lengthCm: String(profile.lengthMm / 10),
      widthCm: String(profile.widthMm / 10), heightCm: String(profile.heightMm / 10), active: profile.active });
    setMessage("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  async function save(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setMessage("");
    try {
      const input = readPackageProfileInput({ ...(editing && { id: editing.id, version: editing.version }),
        name: draft.name, scope: draft.scope,
        categoryId: draft.scope === "CATEGORY" ? Number(draft.categoryId) : null,
        productId: draft.scope === "PRODUCT" || draft.scope === "VARIANT" ? Number(draft.productId) : null,
        variantId: draft.scope === "VARIANT" ? Number(draft.variantId) : null,
        maxPieces: Number(draft.maxPieces), weightGrams: Number(draft.weightGrams),
        lengthMm: mm(draft.lengthCm), widthMm: mm(draft.widthCm), heightMm: mm(draft.heightCm), active: draft.active,
      }, editing ? "update" : "create");
      setBusy(true);
      const response = await fetch("/api/profil-paket-retail", { method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" }, body: JSON.stringify(input) });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw Error(result.error || "Profil belum dapat disimpan.");
      await reload();
      setDraft(blank()); setEditing(null); setMessage("Profil paket tersimpan.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Profil belum sah."); }
    finally { setBusy(false); }
  }
  return <div className="space-y-6">
    <form onSubmit={save} className="rounded-2xl border border-rose-200 bg-white p-5">
      <div className="flex items-center justify-between gap-3"><h2 className="text-xl font-bold">{editing ? "Ubah profil" : "Profil paket baru"}</h2>
        {editing && <button type="button" className="underline" onClick={() => { setEditing(null); setDraft(blank()); }}>Batal</button>}</div>
      <p className="mt-2 text-sm">Isi ukuran luar dan berat <strong>seluruh paket termasuk isi</strong> untuk kapasitas maksimum. Biarkan nonaktif sampai hasil ukur disetujui. Profil standar tidak berlaku untuk produk tulip; buat profil produk atau varian khusus.</p>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <label>Nama profil<input className={field} value={draft.name} onChange={(e) => update("name", e.target.value)} required maxLength={100}/></label>
        <label>Cakupan<select className={field} value={draft.scope} disabled={Boolean(editing)} onChange={(e) => setDraft({ ...blank(), scope: e.target.value as Draft["scope"] })}>
          <option value="STANDARD">Standar non tulip</option><option value="CATEGORY">Kategori</option><option value="PRODUCT">Produk khusus</option><option value="VARIANT">Varian khusus</option>
        </select></label>
        {draft.scope === "CATEGORY" && <label>Kategori<select className={field} value={draft.categoryId} disabled={Boolean(editing)} onChange={(e) => update("categoryId", e.target.value)} required>
          <option value="">Pilih kategori</option>{data?.categories.map((row) => <option key={row.id} value={row.id}>{row.name}</option>)}
        </select></label>}
        {(draft.scope === "PRODUCT" || draft.scope === "VARIANT") && <label>Produk<select className={field} value={draft.productId} disabled={Boolean(editing)} onChange={(e) => setDraft((current) => ({ ...current, productId: e.target.value, variantId: "" }))} required>
          <option value="">Pilih produk</option>{data?.products.map((row) => <option key={row.id} value={row.id}>{row.nama_produk}</option>)}
        </select></label>}
        {draft.scope === "VARIANT" && <label>Varian<select className={field} value={draft.variantId} disabled={Boolean(editing)} onChange={(e) => update("variantId", e.target.value)} required>
          <option value="">Pilih varian</option>{product?.variants.map((row) => <option key={row.id} value={row.id}>{row.name}</option>)}
        </select></label>}
        {([ ["maxPieces", "Kapasitas maksimal (pcs)"], ["weightGrams", "Berat total paket (gram)"],
          ["lengthCm", "Panjang luar (cm)"], ["widthCm", "Lebar luar (cm)"], ["heightCm", "Tinggi luar (cm)"] ] as const)
          .map(([key, label]) => <label key={key}>{label}<input className={field} type="number" min={key.endsWith("Cm") ? "0.1" : "1"}
            step={key.endsWith("Cm") ? "0.1" : "1"} value={draft[key]} onChange={(e) => update(key, e.target.value)} required /></label>)}
      </div>
      <label className="mt-4 flex items-center gap-2"><input type="checkbox" checked={draft.active} onChange={(e) => update("active", e.target.checked)}/> Aktifkan setelah saya setujui hasil ukur</label>
      <button type="submit" disabled={busy || !data} className="mt-5 rounded-xl bg-[var(--lina-rose-accent)] px-5 py-2.5 font-bold text-white disabled:opacity-50">Simpan profil</button>
      {message && <p role="status" className="mt-3 text-sm">{message}</p>}
    </form>
    <section className="rounded-2xl border border-rose-200 bg-white p-5"><h2 className="text-xl font-bold">Profil tersimpan</h2>
      {!data && !message && <p className="mt-3">Memuat profil...</p>}
      {data && data.profiles.length === 0 && <p className="mt-3">Belum ada profil. Checkout tetap tertahan.</p>}
      <div className="mt-4 space-y-3">{data?.profiles.map((profile) => <article key={profile.id} className="flex flex-wrap justify-between gap-3 rounded-xl border border-rose-100 p-4">
        <div><h3 className="font-bold">{profile.name}</h3><p className="text-sm">{profile.scope} · Maks. {profile.maxPieces} pcs · {profile.weightGrams} g · {profile.lengthMm / 10} × {profile.widthMm / 10} × {profile.heightMm / 10} cm</p>
          <p className="text-xs">{profile.active ? "Aktif dan disetujui" : "Nonaktif"} · Versi {profile.version}</p></div>
        <button type="button" className="font-bold underline" onClick={() => edit(profile)}>Ubah</button>
      </article>)}</div>
    </section>
  </div>;
}
