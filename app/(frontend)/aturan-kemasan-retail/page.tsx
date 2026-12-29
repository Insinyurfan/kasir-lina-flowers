"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore, type FormEvent } from "react";
import { getSavedUserSession } from "@/lib/userSession";
import { PackingRuleInputError, readRetailPackingRuleInput, type RetailPackingRule } from "@/lib/retailPackingRule";

type ProductChoice = { id: number; nama_produk: string; variants: { id: number; name: string }[] };
type Draft = { productId: string; variantId: string; maxPieces: string; tareGrams: string;
  lengthCm: string; widthCm: string; heightCm: string; active: boolean };
const blank = (): Draft => ({ productId: "", variantId: "", maxPieces: "", tareGrams: "",
  lengthCm: "", widthCm: "", heightCm: "", active: true });
const ownerSnapshot = () => {
  try { return getSavedUserSession<{ role: string }>()?.role === "Owner"; } catch { return false; }
};
const subscribe = (changed: () => void) => {
  window.addEventListener("user_lina_updated", changed);
  window.addEventListener("storage", changed);
  return () => { window.removeEventListener("user_lina_updated", changed); window.removeEventListener("storage", changed); };
};
const cmToMm = (value: string) => /^\d+(?:\.\d)?$/.test(value.trim()) ? Math.round(Number(value) * 10) : NaN;
const inputClass = "mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-slate-900";

export default function RetailPackingRulesPage() {
  const isOwner = useSyncExternalStore(subscribe, ownerSnapshot, () => false);
  const [products, setProducts] = useState<ProductChoice[]>([]);
  const [rules, setRules] = useState<RetailPackingRule[]>([]);
  const [draft, setDraft] = useState<Draft>(blank);
  const [editing, setEditing] = useState<RetailPackingRule | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  useEffect(() => {
    if (!isOwner) return;
    const controller = new AbortController();
    fetch("/api/aturan-kemasan-retail", { cache: "no-store", signal: controller.signal })
      .then(async response => { if (!response.ok) throw Error(); return response.json(); })
      .then((data: { products: ProductChoice[]; rules: RetailPackingRule[] }) => {
        if (!controller.signal.aborted) { setProducts(data.products); setRules(data.rules); setState("ready"); }
      }).catch(() => { if (!controller.signal.aborted) setState("error"); });
    return () => controller.abort();
  }, [isOwner]);
  const reload = async () => {
    const response = await fetch("/api/aturan-kemasan-retail", { cache: "no-store" });
    if (!response.ok) throw Error("Daftar aturan belum dapat dimuat.");
    const data: { products: ProductChoice[]; rules: RetailPackingRule[] } = await response.json();
    setProducts(data.products); setRules(data.rules); setState("ready");
  };
  const setField = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft(current => ({ ...current, [key]: value }));
  const edit = (rule: RetailPackingRule) => {
    setEditing(rule);
    setDraft({ productId: String(rule.productId), variantId: rule.variantId === null ? "" : String(rule.variantId),
      maxPieces: String(rule.maxPieces), tareGrams: String(rule.tareGrams),
      lengthCm: String(rule.lengthMm / 10), widthCm: String(rule.widthMm / 10), heightCm: String(rule.heightMm / 10), active: rule.active });
    setMessage("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    setMessage("");
    try {
      const payload = readRetailPackingRuleInput({
        ...(editing && { id: editing.id, version: editing.version }),
        productId: Number(draft.productId), variantId: draft.variantId ? Number(draft.variantId) : null,
        maxPieces: Number(draft.maxPieces), tareGrams: Number(draft.tareGrams),
        lengthMm: cmToMm(draft.lengthCm), widthMm: cmToMm(draft.widthCm), heightMm: cmToMm(draft.heightCm), active: draft.active,
      }, editing ? "update" : "create");
      setBusy(true);
      const response = await fetch("/api/aturan-kemasan-retail", { method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const result: { error?: string } = await response.json().catch(() => ({}));
      if (!response.ok) throw Error(result.error ?? "Aturan belum dapat disimpan.");
      await reload();
      setEditing(null); setDraft(blank());
      setMessage("Aturan kemasan tersimpan.");
    } catch (error) {
      setMessage(error instanceof PackingRuleInputError || error instanceof Error ? error.message : "Aturan belum sah.");
    } finally { setBusy(false); }
  };
  const selected = products.find(product => product.id === Number(draft.productId));
  const nameOf = (rule: RetailPackingRule) => {
    const product = products.find(item => item.id === rule.productId);
    const variant = product?.variants.find(item => item.id === rule.variantId);
    return `${product?.nama_produk ?? `Produk #${rule.productId}`}${variant ? ` · ${variant.name}` : " · semua varian tanpa aturan khusus"}`;
  };

  if (!isOwner) return <main className="mx-auto max-w-3xl p-6"><h1 className="text-2xl font-bold">Aturan kemasan retail</h1><p className="mt-3">Halaman ini khusus Owner.</p></main>;
  return <main className="mx-auto max-w-5xl space-y-6 px-4 py-8 text-slate-800 sm:px-6">
    <div><h1 className="text-3xl font-black text-rose-950">Aturan kemasan retail</h1>
      <p className="mt-2 text-sm text-slate-600">Isi kemasan hasil ukur untuk jumlah 1 sampai kapasitas maksimum. Setiap pilihan dikemas terpisah. Ukur dimensi luar dan berat pembungkus yang benar; tidak ada ukuran awal otomatis.</p>
      <p className="mt-2 text-sm"><Link href="/produk" className="font-bold text-pink-700 underline">Produk</Link> · <Link href="/asal-pengiriman-retail" className="font-bold text-pink-700 underline">Asal pengiriman</Link> · <Link href="/biaya-kemasan-retail" className="font-bold text-pink-700 underline">Biaya packing</Link></p>
    </div>
    <form onSubmit={save} className="rounded-2xl border border-pink-100 bg-white p-5 shadow-sm">
      <div className="flex justify-between gap-3"><h2 className="text-xl font-bold">{editing ? "Ubah aturan" : "Tambah aturan"}</h2>
        {editing && <button type="button" onClick={() => { setEditing(null); setDraft(blank()); setMessage(""); }} className="text-sm font-bold text-pink-700 underline">Batal</button>}</div>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-semibold">Produk
          <select className={inputClass} value={draft.productId} disabled={Boolean(editing)} onChange={event => setDraft(current => ({ ...current, productId: event.target.value, variantId: "" }))} required>
            <option value="">Pilih produk</option>{products.map(product => <option key={product.id} value={product.id}>{product.nama_produk}</option>)}
          </select></label>
        <label className="text-sm font-semibold">Varian (opsional)
          <select className={inputClass} value={draft.variantId} disabled={Boolean(editing) || !selected} onChange={event => setField("variantId", event.target.value)}>
            <option value="">Aturan produk</option>{selected?.variants.map(variant => <option key={variant.id} value={variant.id}>{variant.name}</option>)}
          </select></label>
        {([ ["maxPieces", "Maksimum pcs per paket"], ["tareGrams", "Berat kemasan (gram)"],
          ["lengthCm", "Panjang luar (cm)"], ["widthCm", "Lebar luar (cm)"], ["heightCm", "Tinggi luar (cm)"] ] as const)
          .map(([key, label]) => <label key={key} className="text-sm font-semibold">{label}
            <input className={inputClass} type="number" min={key === "tareGrams" ? 0 : key === "maxPieces" ? 1 : 0.1}
              step={key === "maxPieces" || key === "tareGrams" ? 1 : 0.1} value={draft[key]}
              onChange={event => setField(key, event.target.value)} required /></label>)}
      </div>
      <label className="mt-4 flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={draft.active} onChange={event => setField("active", event.target.checked)} /> Aturan aktif</label>
      <button type="submit" disabled={busy || state !== "ready"} className="mt-5 rounded-xl bg-pink-600 px-5 py-2.5 font-bold text-white disabled:opacity-50">{busy ? "Menyimpan…" : "Simpan aturan"}</button>
      {message && <p role="status" className="mt-3 rounded-xl bg-pink-50 p-3 text-sm text-rose-900">{message}</p>}
    </form>
    <section className="rounded-2xl border border-pink-100 bg-white p-5"><h2 className="text-xl font-bold">Aturan tersimpan</h2>
      {state === "loading" && <p role="status" className="mt-3">Memuat…</p>}
      {state === "error" && <button type="button" onClick={() => void reload().catch(() => setState("error"))} className="mt-3 font-bold text-pink-700 underline">Gagal memuat. Coba lagi</button>}
      {state === "ready" && rules.length === 0 && <p className="mt-3 text-slate-600">Belum ada aturan terukur. Ongkir otomatis belum dapat dihitung.</p>}
      {state === "ready" && <div className="mt-4 space-y-3">{rules.map(rule => <article key={rule.id} className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-slate-200 p-4">
        <div><h3 className="font-bold">{nameOf(rule)}</h3><p className="mt-1 text-sm">Maks. {rule.maxPieces} pcs · Kemasan {rule.tareGrams} g · Luar {rule.lengthMm / 10} × {rule.widthMm / 10} × {rule.heightMm / 10} cm</p>
          <p className="text-xs text-slate-500">{rule.active ? "Aktif" : "Nonaktif"} · Versi {rule.version}</p></div>
        <button type="button" onClick={() => edit(rule)} className="font-bold text-pink-700 underline">Ubah</button>
      </article>)}</div>}
    </section>
  </main>;
}
