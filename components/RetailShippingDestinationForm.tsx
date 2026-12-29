"use client";

import { useState, type FormEvent } from "react";
import LocationPinPicker from "@/components/LocationPinPicker";
import { emptyRetailDestination, readRetailShippingDestination, type RetailDestinationDraft } from "@/lib/retailShippingDestination";

const fieldClass = "mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-pink-500 focus:outline-none focus:ring-2 focus:ring-pink-100";
const fields: { key: keyof RetailDestinationDraft; label: string; maxLength: number; autoComplete?: string; inputMode?: "tel" | "numeric" }[] = [
  { key: "recipientName", label: "Nama penerima", maxLength: 120, autoComplete: "name" },
  { key: "phone", label: "Nomor telepon/WhatsApp", maxLength: 20, autoComplete: "tel", inputMode: "tel" },
  { key: "province", label: "Provinsi", maxLength: 120, autoComplete: "address-level1" },
  { key: "city", label: "Kota/kabupaten", maxLength: 120, autoComplete: "address-level2" },
  { key: "district", label: "Kecamatan", maxLength: 120, autoComplete: "address-level3" },
  { key: "postalCode", label: "Kode pos", maxLength: 5, autoComplete: "postal-code", inputMode: "numeric" },
];
const coordinateForMap = (value: string) => value.trim() && Number.isFinite(Number(value)) ? Number(value) : null;

export default function RetailShippingDestinationForm() {
  const [draft, setDraft] = useState<RetailDestinationDraft>({ ...emptyRetailDestination });
  const [checked, setChecked] = useState(false);
  const result = checked ? readRetailShippingDestination(draft) : null;
  const setField = (key: keyof RetailDestinationDraft, value: string) => {
    setDraft(current => ({ ...current, [key]: value }));
    setChecked(false);
  };
  const check = (event: FormEvent) => { event.preventDefault(); setChecked(true); };

  return <section className="mt-6 rounded-2xl border border-pink-100 bg-white p-5" aria-labelledby="retail-destination-title">
    <h2 id="retail-destination-title" className="text-xl font-bold text-rose-950">Siapkan alamat pengiriman</h2>
    <p className="mt-2 text-sm text-slate-600">Isi alamat dan titik tujuan untuk memeriksa kelengkapannya. Isian ini belum disimpan; ongkir dan checkout belum tersedia.</p>
    <form onSubmit={check} noValidate className="mt-5 space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        {fields.map(({ key, label, maxLength, autoComplete, inputMode }) => <label key={key} className="text-sm font-semibold text-slate-700">{label}
          <input className={fieldClass} value={draft[key]} onChange={event => setField(key, event.target.value)} maxLength={maxLength}
            autoComplete={autoComplete} inputMode={inputMode} required />
        </label>)}
        <label className="text-sm font-semibold text-slate-700 sm:col-span-2">Alamat lengkap
          <textarea className={`${fieldClass} min-h-24`} value={draft.address} onChange={event => setField("address", event.target.value)}
            maxLength={500} autoComplete="street-address" required />
        </label>
        <label className="text-sm font-semibold text-slate-700">Latitude
          <input className={fieldClass} value={draft.latitude} onChange={event => setField("latitude", event.target.value)} inputMode="decimal" placeholder="Contoh: -6.200000" />
        </label>
        <label className="text-sm font-semibold text-slate-700">Longitude
          <input className={fieldClass} value={draft.longitude} onChange={event => setField("longitude", event.target.value)} inputMode="decimal" placeholder="Contoh: 106.816666" />
        </label>
        <LocationPinPicker purpose="destination" latitude={coordinateForMap(draft.latitude)} longitude={coordinateForMap(draft.longitude)}
          onChange={(latitude, longitude) => { setDraft(current => ({ ...current, latitude: String(latitude), longitude: String(longitude) })); setChecked(false); }} />
      </div>
      <button type="submit" className="rounded-xl bg-pink-600 px-4 py-2 font-bold text-white hover:bg-pink-700">Periksa kelengkapan alamat</button>
      {result?.ok && <p role="status" className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-900">Alamat dan titik tujuan lengkap untuk tahap penawaran ongkir berikutnya. Belum ada tarif atau pesanan dibuat.</p>}
      {result && !result.ok && <div role="alert" className="rounded-xl bg-amber-50 p-3 text-sm text-amber-950"><p className="font-bold">Perbaiki data tujuan:</p>
        <ul className="mt-1 list-disc pl-5">{result.errors.map(error => <li key={error}>{error}</li>)}</ul></div>}
    </form>
  </section>;
}
