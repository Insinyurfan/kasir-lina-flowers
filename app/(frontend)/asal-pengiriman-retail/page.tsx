"use client";

import { useCallback, useEffect, useState, useSyncExternalStore, type FormEvent } from "react";
import { MapPin, Plus } from "lucide-react";
import LocationPinPicker from "@/components/LocationPinPicker";
import { getSavedUserSession } from "@/lib/userSession";
import { OriginInputError, readShippingOriginInput, type ShippingOriginInput } from "@/lib/shippingOrigin";

type OriginRow = ShippingOriginInput & { id: number; version: number };
type FormValues = Omit<ShippingOriginInput, "latitude" | "longitude"> & { latitude: string; longitude: string };
const emptyForm = (): FormValues => ({ name: "", contactName: "", phone: "", address: "", province: "", city: "",
  district: "", postalCode: "", latitude: "", longitude: "", pickupNotes: null, active: true, isDefault: false });
const inputClass = "w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-slate-900";
const api = "/api/asal-pengiriman-retail";
const ownerSnapshot = () => {
  try { return getSavedUserSession<{ role: string }>()?.role === "Owner"; }
  catch { return false; }
};
const subscribeOwner = (changed: () => void) => {
  window.addEventListener("user_lina_updated", changed);
  window.addEventListener("storage", changed);
  return () => { window.removeEventListener("user_lina_updated", changed); window.removeEventListener("storage", changed); };
};

export default function ShippingOriginsPage() {
  const isOwner = useSyncExternalStore(subscribeOwner, ownerSnapshot, () => false);
  const [rows, setRows] = useState<OriginRow[]>([]);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [editing, setEditing] = useState<OriginRow | null>(null);
  const [form, setForm] = useState<FormValues>(emptyForm);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const loadRows = useCallback(async () => {
    try {
      const response = await fetch(api, { cache: "no-store" });
      if (!response.ok) throw new Error("Daftar lokasi belum dapat dimuat.");
      const payload: unknown = await response.json();
      if (!Array.isArray(payload)) throw new Error("Daftar lokasi tidak sah.");
      setRows(payload as OriginRow[]);
      setState("ready");
    } catch { setRows([]); setState("error"); }
  }, []);
  const reload = useCallback(() => { setState("loading"); void loadRows(); }, [loadRows]);
  useEffect(() => {
    if (!isOwner) return;
    const controller = new AbortController();
    fetch(api, { cache: "no-store", signal: controller.signal }).then(async response => {
      if (!response.ok) throw new Error("Daftar lokasi belum dapat dimuat.");
      const payload: unknown = await response.json();
      if (!Array.isArray(payload)) throw new Error("Daftar lokasi tidak sah.");
      return payload as OriginRow[];
    }).then(payload => { if (!controller.signal.aborted) { setRows(payload); setState("ready"); } })
      .catch(() => { if (!controller.signal.aborted) { setRows([]); setState("error"); } });
    return () => controller.abort();
  }, [isOwner]);

  const setField = <K extends keyof FormValues>(key: K, value: FormValues[K]) =>
    setForm(current => ({ ...current, [key]: value }));
  const startEdit = (row: OriginRow) => {
    setEditing(row);
    setForm({ name: row.name, contactName: row.contactName, phone: row.phone, address: row.address,
      province: row.province, city: row.city, district: row.district, postalCode: row.postalCode,
      latitude: row.latitude === null ? "" : String(row.latitude),
      longitude: row.longitude === null ? "" : String(row.longitude), pickupNotes: row.pickupNotes,
      active: row.active, isDefault: row.isDefault });
    setMessage("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const reset = () => { setEditing(null); setForm(emptyForm()); setMessage(""); };
  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    setMessage("");
    let payload: ShippingOriginInput & { id?: number; version?: number };
    try {
      payload = readShippingOriginInput({ ...form,
        latitude: form.latitude.trim() === "" ? null : Number(form.latitude),
        longitude: form.longitude.trim() === "" ? null : Number(form.longitude),
        ...(editing && { id: editing.id, version: editing.version }),
      }, editing ? "update" : "create");
    } catch (error) {
      setMessage(error instanceof OriginInputError ? error.message : "Data lokasi belum sah.");
      return;
    }
    setBusy(true);
    try {
      const response = await fetch(api, { method: editing ? "PATCH" : "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload) });
      const result: { error?: string } = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error ?? "Lokasi belum dapat disimpan.");
      setEditing(null);
      setForm(emptyForm());
      await loadRows();
      setMessage("Lokasi asal berhasil disimpan.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Lokasi belum dapat disimpan."); }
    finally { setBusy(false); }
  };

  if (!isOwner) return <main className="mx-auto max-w-3xl p-6"><h1 className="text-2xl font-bold">Asal pengiriman retail</h1><p className="mt-3">Halaman ini khusus Owner.</p></main>;
  return <main className="mx-auto max-w-5xl space-y-6 px-4 py-8 text-slate-800 sm:px-6">
    <div><h1 className="flex items-center gap-2 text-3xl font-black text-rose-950"><MapPin /> Asal pengiriman retail</h1>
      <p className="mt-2 text-sm text-slate-600">Isi lokasi penjemputan yang nyata. Data ini hanya untuk Owner. Koordinat diperlukan nanti untuk mengecek kurir instan; penyimpanan lokasi belum membuat order atau ongkir.</p></div>
    <form onSubmit={save} className="rounded-2xl border border-pink-100 bg-white p-5 shadow-sm">
      <div className="mb-4 flex items-center justify-between"><h2 className="text-xl font-bold">{editing ? `Ubah ${editing.name}` : "Tambah lokasi"}</h2>{editing && <button type="button" onClick={reset} className="text-sm font-semibold text-pink-700 underline">Batal mengubah</button>}</div>
      <div className="grid gap-4 sm:grid-cols-2">
        {([
          ["name", "Nama lokasi"], ["contactName", "Nama kontak penjemputan"], ["phone", "Telepon operasional"],
          ["province", "Provinsi"], ["city", "Kota/kabupaten"], ["district", "Kecamatan"], ["postalCode", "Kode pos"],
        ] as const).map(([key, label]) => <label key={key} className="block text-sm font-semibold">{label}
          <input className={`${inputClass} mt-1`} value={form[key]} onChange={event => setField(key, event.target.value)} required maxLength={key === "postalCode" ? 5 : 120} inputMode={key === "phone" || key === "postalCode" ? "numeric" : "text"} />
        </label>)}
        <label className="block text-sm font-semibold sm:col-span-2">Alamat lengkap
          <textarea className={`${inputClass} mt-1 min-h-24`} value={form.address} onChange={event => setField("address", event.target.value)} required maxLength={500} />
        </label>
        <label className="block text-sm font-semibold">Latitude (opsional, isi bersama longitude)
          <input className={`${inputClass} mt-1`} type="number" step="any" min="-90" max="90" value={form.latitude} onChange={event => setField("latitude", event.target.value)} />
        </label>
        <label className="block text-sm font-semibold">Longitude (opsional, isi bersama latitude)
          <input className={`${inputClass} mt-1`} type="number" step="any" min="-180" max="180" value={form.longitude} onChange={event => setField("longitude", event.target.value)} />
        </label>
        <LocationPinPicker latitude={form.latitude.trim() === "" ? null : Number(form.latitude)}
          longitude={form.longitude.trim() === "" ? null : Number(form.longitude)}
          onChange={(latitude, longitude) => setForm(current => ({ ...current,
            latitude: String(latitude), longitude: String(longitude) }))} />
        <label className="block text-sm font-semibold sm:col-span-2">Catatan penjemputan (opsional)
          <textarea className={`${inputClass} mt-1`} value={form.pickupNotes ?? ""} onChange={event => setField("pickupNotes", event.target.value)} maxLength={500} />
        </label>
      </div>
      <div className="mt-4 flex flex-wrap gap-5 text-sm">
        <label className="flex items-center gap-2"><input type="checkbox" checked={form.active} disabled={Boolean(editing?.isDefault)} onChange={event => setField("active", event.target.checked)} /> Lokasi aktif</label>
        <label className="flex items-center gap-2"><input type="checkbox" checked={form.isDefault} disabled={Boolean(editing?.isDefault)} onChange={event => setField("isDefault", event.target.checked)} /> Jadikan asal default</label>
      </div>
      {editing?.isDefault && <p className="mt-2 text-xs text-slate-600">Untuk memindahkan default, ubah lokasi aktif lain lalu pilih “Jadikan asal default”.</p>}
      <button type="submit" disabled={busy} className="mt-5 inline-flex items-center gap-2 rounded-xl bg-pink-600 px-5 py-2.5 font-bold text-white disabled:opacity-50"><Plus size={17} /> {busy ? "Menyimpan…" : "Simpan lokasi"}</button>
    </form>
    {message && <p role="status" className="rounded-xl bg-pink-50 p-3 text-sm font-semibold text-rose-900">{message}</p>}
    <section className="rounded-2xl border border-pink-100 bg-white p-5" aria-label="Daftar asal pengiriman">
      <h2 className="text-xl font-bold">Lokasi tersimpan</h2>
      {state === "loading" && <p role="status" className="mt-3">Memuat lokasi…</p>}
      {state === "error" && <div role="alert" className="mt-3"><p>Lokasi belum dapat dimuat.</p><button type="button" onClick={reload} className="font-bold text-pink-700 underline">Coba lagi</button></div>}
      {state === "ready" && rows.length === 0 && <p className="mt-3 text-slate-600">Belum ada lokasi. Isi alamat penjemputan yang benar sebelum tarif retail diaktifkan.</p>}
      {state === "ready" && <div className="mt-4 space-y-3">{rows.map(row => <article key={row.id} className="rounded-xl border border-slate-200 p-4">
        <div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="font-bold">{row.name} {row.isDefault && <span className="rounded-full bg-pink-100 px-2 py-1 text-xs text-pink-800">Default</span>} {!row.active && <span className="text-sm text-slate-500">Nonaktif</span>}</h3>
          <p className="mt-1 text-sm">{row.address}, {row.district}, {row.city}, {row.province} {row.postalCode}</p>
          <p className="text-sm text-slate-600">Kontak: {row.contactName} · {row.phone}</p>
          <p className="text-xs text-slate-500">{row.latitude === null ? "Koordinat belum diisi" : "Koordinat tersedia untuk pemeriksaan kurir instan"}</p>
        </div><button type="button" onClick={() => startEdit(row)} className="font-bold text-pink-700 underline">Ubah</button></div>
      </article>)}</div>}
    </section>
  </main>;
}
