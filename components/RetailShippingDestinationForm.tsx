"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import LocationPinPicker from "@/components/LocationPinPicker";
import { emptyRetailDestination, readRetailShippingDestination, type RetailDestinationDraft } from "@/lib/retailShippingDestination";
import type { RetailCartRow } from "@/lib/retailCart";
import type { RetailShippingQuoteResult } from "@/lib/retailShippingQuote";
import { rupiah } from "@/lib/retailStorefront";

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

type QuoteResponse = Extract<RetailShippingQuoteResult, { status: "NOT_READY" }> |
  (Extract<RetailShippingQuoteResult, { status: "EVALUATED" }> & { subtotal: number });
type ModeResult = Extract<RetailShippingQuoteResult, { status: "EVALUATED" }>["regular"];
function ModeRates({ title, result }: { title: string; result: ModeResult }) {
  return <div className="rounded-xl border border-slate-200 p-4"><h3 className="font-bold">{title}</h3>
    {result.status === "READY" && <ul className="mt-2 space-y-2">{result.options.map(option =>
      <li key={`${option.courierCode}:${option.serviceCode}`} className="flex flex-wrap justify-between gap-2 text-sm">
        <span>{option.courierName} · {option.serviceName}{option.duration ? ` · ${option.duration}` : ""}</span>
        <strong>{rupiah(option.price)}</strong></li>)}</ul>}
    {result.status === "NO_SERVICE" && <p className="mt-2 text-sm text-slate-600">Layanan tidak tersedia untuk seluruh paket pada rute ini.</p>}
    {result.status === "UNAVAILABLE" && <p className="mt-2 text-sm text-amber-800">Tarif belum dapat diperiksa. Coba lagi nanti.</p>}
    {result.status === "NOT_READY" && <p className="mt-2 text-sm text-slate-600">{result.reasons.join(" ")}</p>}
  </div>;
}

export default function RetailShippingDestinationForm({ rows }: { rows: Pick<RetailCartRow, "productId" | "variantId" | "quantity">[] }) {
  const [draft, setDraft] = useState<RetailDestinationDraft>({ ...emptyRetailDestination });
  const [checked, setChecked] = useState(false);
  const [quote, setQuote] = useState<QuoteResponse | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const controller = useRef<AbortController | null>(null);
  useEffect(() => () => controller.current?.abort(), []);
  const result = checked ? readRetailShippingDestination(draft) : null;
  const invalidate = () => { controller.current?.abort(); setQuote(null); setMessage(""); setChecked(false); setBusy(false); };
  const setField = (key: keyof RetailDestinationDraft, value: string) => {
    setDraft(current => ({ ...current, [key]: value }));
    invalidate();
  };
  const check = async (event: FormEvent) => {
    event.preventDefault();
    controller.current?.abort();
    setQuote(null); setMessage(""); setChecked(true);
    const valid = readRetailShippingDestination(draft);
    if (!valid.ok) return;
    const active = new AbortController();
    controller.current = active;
    setBusy(true);
    try {
      const response = await fetch("/api/ongkir-retail", { method: "POST", cache: "no-store",
        headers: { "Content-Type": "application/json" }, signal: active.signal,
        body: JSON.stringify({ rows, destination: draft }) });
      const payload = await response.json();
      if (!response.ok) throw Error(payload.error ?? "Ongkir belum dapat diperiksa.");
      if (payload.status !== "NOT_READY" && (payload.status !== "EVALUATED" ||
        !Number.isSafeInteger(payload.subtotal) || payload.subtotal <= 0)) throw Error("Respons ongkir tidak sah.");
      if (!active.signal.aborted) setQuote(payload as QuoteResponse);
    } catch (error) {
      if (!active.signal.aborted) setMessage(error instanceof Error ? error.message : "Ongkir belum dapat diperiksa.");
    } finally { if (!active.signal.aborted) setBusy(false); }
  };

  return <section className="mt-6 rounded-2xl border border-pink-100 bg-white p-5" aria-labelledby="retail-destination-title">
    <h2 id="retail-destination-title" className="text-xl font-bold text-rose-950">Siapkan alamat pengiriman</h2>
    <p className="mt-2 text-sm text-slate-600">Isi alamat lengkap dan pin untuk memeriksa ongkir sementara. Alamat belum disimpan dan belum membuat pesanan.</p>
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
          onChange={(latitude, longitude) => { setDraft(current => ({ ...current, latitude: String(latitude), longitude: String(longitude) })); invalidate(); }} />
      </div>
      <button type="submit" disabled={busy} className="rounded-xl bg-pink-600 px-4 py-2 font-bold text-white hover:bg-pink-700 disabled:opacity-50">{busy ? "Memeriksa ongkir…" : "Cek ongkir"}</button>
      {result && !result.ok && <div role="alert" className="rounded-xl bg-amber-50 p-3 text-sm text-amber-950"><p className="font-bold">Perbaiki data tujuan:</p>
        <ul className="mt-1 list-disc pl-5">{result.errors.map(error => <li key={error}>{error}</li>)}</ul></div>}
      {message && <p role="alert" className="rounded-xl bg-amber-50 p-3 text-sm text-amber-950">{message}</p>}
      {quote?.status === "NOT_READY" && <div role="status" className="rounded-xl bg-amber-50 p-3 text-sm text-amber-950"><p className="font-bold">Ongkir belum siap:</p>
        <ul className="mt-1 list-disc pl-5">{quote.reasons.map(reason => <li key={reason}>{reason}</li>)}</ul></div>}
      {quote?.status === "EVALUATED" && <div role="status" className="space-y-3 rounded-xl bg-pink-50 p-4">
        <p className="text-sm">{quote.parcelCount} paket · Subtotal barang {rupiah(quote.subtotal)} · Diperiksa {quote.checkedAt ? new Date(quote.checkedAt).toLocaleString("id-ID") : "belum berhasil"}</p>
        <ModeRates title="SiCepat reguler" result={quote.regular} />
        <ModeRates title="Grab / Gojek instan" result={quote.instant} />
        <p className="text-xs text-slate-600">Tarif ini sementara dan perlu diperiksa ulang sebelum tagihan dibuat. Checkout belum tersedia.</p>
      </div>}
    </form>
  </section>;
}
