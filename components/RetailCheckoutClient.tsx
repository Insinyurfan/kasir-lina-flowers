"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { RetailHeader } from "@/components/RetailHeader";
import LocationPinPicker from "@/components/LocationPinPicker";
import { useRetailCart } from "@/lib/RetailCartProvider";
import { findCartOption, optionChanged, retailCartTotal, type RetailCartRow } from "@/lib/retailCart";
import { useRetailCatalog } from "@/lib/useRetailCatalog";
import { rupiah } from "@/lib/retailStorefront";
import { calculateCheckoutComponents, type CheckoutComponents, type CheckoutSelection } from "@/lib/retailCheckout";
import { emptyRetailDestination, readRetailShippingDestination, type RetailDestinationDraft } from "@/lib/retailShippingDestination";
import type { RetailShippingQuoteResult } from "@/lib/retailShippingQuote";

type ReadyMode = Extract<RetailShippingQuoteResult, { status: "EVALUATED" }>["regular"];
type Preview = { status: "READY"; itemSubtotal: number; packingFee: number; parcelCount: number;
  checkedAt: string | null; regular: ReadyMode; instant: ReadyMode; requiresRecheckBeforeBilling: true;
  voucher: { code: string; kind: "GOODS" | "SHIPPING"; amount: number } | null };
const fieldClass = "mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm";
const fields: { key: keyof RetailDestinationDraft; label: string; max: number }[] = [
  { key: "recipientName", label: "Nama penerima", max: 120 }, { key: "phone", label: "Nomor telepon/WhatsApp", max: 20 },
  { key: "province", label: "Provinsi", max: 120 }, { key: "city", label: "Kota/kabupaten", max: 120 },
  { key: "district", label: "Kecamatan", max: 120 }, { key: "postalCode", label: "Kode pos", max: 5 },
];
const coordinateForMap = (value: string) => value.trim() && Number.isFinite(Number(value)) ? Number(value) : null;

function CheckoutForm({ rows }: { rows: RetailCartRow[] }) {
  const [destination, setDestination] = useState<RetailDestinationDraft>({ ...emptyRetailDestination });
  const [email, setEmail] = useState("");
  const [voucherCode, setVoucherCode] = useState("");
  const [preview, setPreview] = useState<Preview | null>(null);
  const [selection, setSelection] = useState<CheckoutSelection | null>(null);
  const [agreed, setAgreed] = useState(false);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [created, setCreated] = useState<{ code: string; status: string; guestToken: string | null } | null>(null);
  const idempotencyKey = useRef<string | null>(null);
  const quoteController = useRef<AbortController | null>(null);
  useEffect(() => () => quoteController.current?.abort(), []);
  const options = preview ? [
    ...(preview.regular.status === "READY" ? preview.regular.options.map(option => ({ mode: "REGULAR" as const, option })) : []),
    ...(preview.instant.status === "READY" ? preview.instant.options.map(option => ({ mode: "INSTANT" as const, option })) : []),
  ] : [];
  const selected = options.find(item => item.mode === selection?.mode &&
    item.option.courierCode === selection.courierCode && item.option.serviceCode === selection.serviceCode);
  let components: CheckoutComponents | null = null;
  try { if (preview && selected) {
    const discountGoods = preview.voucher?.kind === "GOODS" ? Math.min(preview.voucher.amount, preview.itemSubtotal) : 0;
    const discountShipping = preview.voucher?.kind === "SHIPPING" ? Math.min(preview.voucher.amount, selected.option.price) : 0;
    components = calculateCheckoutComponents(preview.itemSubtotal, preview.packingFee, selected.option.price,
      discountGoods, discountShipping);
  } } catch { /* Nominal dari pratinjau tidak sah. */ }
  const invalidate = () => { quoteController.current?.abort(); setPreview(null); setSelection(null);
    setAgreed(false); setMessage(""); setBusy(false); idempotencyKey.current = null; };
  const setField = (key: keyof RetailDestinationDraft, value: string) => {
    setDestination(current => ({ ...current, [key]: value })); invalidate();
  };
  const quote = async (event: FormEvent) => {
    event.preventDefault();
    const valid = readRetailShippingDestination(destination);
    if (!valid.ok) { setMessage(valid.errors.join(" ")); return; }
    invalidate();
    const active = new AbortController();
    quoteController.current = active;
    setBusy(true);
    try {
      const response = await fetch("/api/checkout-retail/pratinjau", { method: "POST", cache: "no-store",
        headers: { "Content-Type": "application/json" }, signal: active.signal, body: JSON.stringify({
          rows: rows.map(row => ({ productId: row.productId, variantId: row.variantId, quantity: row.quantity })),
          destination, voucherCode: voucherCode.trim() || null }) });
      const data = await response.json();
      if (active.signal.aborted) return;
      if (!response.ok) throw Error(data.error ?? "Checkout belum dapat diperiksa.");
      if (data.status === "NOT_READY") { setMessage(data.reasons?.join(" ") ?? "Checkout belum siap."); return; }
      if (data.status !== "READY" || !Number.isSafeInteger(data.itemSubtotal) ||
        !Number.isSafeInteger(data.packingFee)) throw Error("Pratinjau checkout tidak sah.");
      setPreview(data);
    } catch (error) { if (!active.signal.aborted) setMessage(error instanceof Error ? error.message : "Checkout belum dapat diperiksa."); }
    finally { if (!active.signal.aborted) setBusy(false); }
  };
  const create = async () => {
    if (!preview || !selection || !components || !agreed || busy) return;
    setBusy(true); setMessage("");
    idempotencyKey.current ??= crypto.randomUUID();
    try {
      const response = await fetch("/api/checkout-retail/pesanan", { method: "POST", cache: "no-store",
        headers: { "Content-Type": "application/json" }, body: JSON.stringify({
          rows: rows.map(row => ({ productId: row.productId, variantId: row.variantId, quantity: row.quantity })),
          destination, buyerEmail: email, selection, accepted: components,
          voucherCode: preview.voucher?.code ?? null,
          idempotencyKey: idempotencyKey.current }) });
      const data = await response.json();
      if (!response.ok) {
        if (response.status === 409) invalidate();
        throw Error(data.error ?? data.reasons?.join(" ") ?? "Pesanan belum dapat dibuat.");
      }
      if (!/^LF-[0-9A-F]{12}$/.test(data.code)) throw Error("Respons pesanan tidak sah.");
      setCreated({ code: data.code, status: data.status,
        guestToken: typeof data.guestToken === "string" && /^[0-9a-f]{64}$/.test(data.guestToken) ? data.guestToken : null });
    } catch (error) { setMessage(error instanceof Error ? error.message : "Pesanan belum dapat dibuat."); }
    finally { setBusy(false); }
  };
  if (created) return <section className="mt-6 rounded-2xl border border-pink-100 bg-white p-6">
    <h2 className="text-2xl font-bold text-rose-950">Pesanan tersimpan</h2>
    <p className="mt-2">Kode pesanan: <strong>{created.code}</strong></p>
    <p className="mt-2 text-sm text-slate-600">Status: menunggu pembayaran. Pesanan belum masuk produksi dan belum dikirim.</p>
    {created.guestToken ? <><label className="mt-4 block text-sm font-semibold">Kunci akses pribadi
      <textarea className={`${fieldClass} break-all font-mono`} rows={3} readOnly value={created.guestToken} onFocus={event => event.target.select()} />
    </label><p className="mt-2 text-sm text-slate-600">Simpan kode dan kunci ini secara pribadi. Kunci tidak dikirim lewat email saat ini dan berlaku 180 hari.</p>
      <Link href="/toko/lacak" className="mt-3 inline-block font-bold text-pink-700 underline">Lacak pesanan retail</Link></> :
      <p className="mt-2 text-sm text-slate-600">Kunci akses sudah diganti atau kedaluwarsa. Hubungi toko untuk memperoleh akses baru.</p>}
    <p className="mt-2 text-sm text-slate-600">Buka pelacakan pesanan dengan kode dan kunci di atas untuk melanjutkan pembayaran saat layanan resmi dibuka. Kembali dari halaman pembayaran belum berarti pesanan lunas.</p>
  </section>;
  return <form onSubmit={quote} className="mt-6 space-y-5 rounded-2xl border border-pink-100 bg-white p-5">
    <div><h2 className="text-xl font-bold">Kontak dan alamat pengiriman</h2>
      <p className="mt-1 text-sm text-slate-600">Alamat disimpan hanya setelah Anda menyetujui tagihan dan pesanan berhasil dibuat.</p></div>
    <label className="block text-sm font-semibold">Email pembeli
      <input className={fieldClass} type="email" maxLength={254} required value={email} onChange={event => { setEmail(event.target.value); invalidate(); }} />
    </label>
    <label className="block text-sm font-semibold">Kode voucher (opsional)
      <input className={`${fieldClass} uppercase`} value={voucherCode} maxLength={24} autoComplete="off"
        onChange={event => { setVoucherCode(event.target.value.toUpperCase()); invalidate(); }} />
      <span className="mt-1 block text-xs font-normal text-slate-600">Masukkan satu kode. Potongan dihitung setelah layanan pengiriman dipilih.</span>
    </label>
    <div className="grid gap-4 sm:grid-cols-2">{fields.map(field => <label key={field.key} className="text-sm font-semibold">{field.label}
      <input className={fieldClass} required maxLength={field.max} value={destination[field.key]}
        onChange={event => setField(field.key, event.target.value)} />
    </label>)}
      <label className="text-sm font-semibold sm:col-span-2">Alamat lengkap
        <textarea className={`${fieldClass} min-h-24`} maxLength={500} required value={destination.address}
          onChange={event => setField("address", event.target.value)} /></label>
      <label className="text-sm font-semibold">Latitude
        <input className={fieldClass} required value={destination.latitude} onChange={event => setField("latitude", event.target.value)} /></label>
      <label className="text-sm font-semibold">Longitude
        <input className={fieldClass} required value={destination.longitude} onChange={event => setField("longitude", event.target.value)} /></label>
      <LocationPinPicker purpose="destination" latitude={coordinateForMap(destination.latitude)} longitude={coordinateForMap(destination.longitude)}
        onChange={(latitude, longitude) => { setDestination(current => ({ ...current, latitude: String(latitude), longitude: String(longitude) })); invalidate(); }} />
    </div>
    <button type="submit" disabled={busy} className="rounded-xl bg-pink-600 px-5 py-2.5 font-bold text-white disabled:opacity-50">{busy ? "Memeriksa…" : "Periksa rincian checkout"}</button>
    {message && <p role="alert" className="rounded-xl bg-amber-50 p-3 text-sm text-amber-950">{message}</p>}
    {preview && <section className="rounded-xl bg-pink-50 p-4"><h2 className="text-lg font-bold">Pilih layanan dan tinjau tagihan</h2>
      {preview.voucher && <p className="mt-1 text-sm font-semibold text-pink-800">Voucher {preview.voucher.code}: potongan {preview.voucher.kind === "GOODS" ? "barang" : "ongkir"} sampai {rupiah(preview.voucher.amount)}</p>}
      <p className="mt-1 text-sm">{preview.parcelCount} paket · Tarif diperiksa {preview.checkedAt ? new Date(preview.checkedAt).toLocaleString("id-ID") : "belum berhasil"}</p>
      {options.length === 0 && <p className="mt-2 text-sm text-amber-800">Tidak ada layanan yang siap.</p>}
      <div className="mt-3 space-y-2">{options.map(item => <label key={`${item.mode}:${item.option.courierCode}:${item.option.serviceCode}`}
        className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-pink-200 bg-white p-3 text-sm">
        <span><input type="radio" name="service" checked={selected?.option === item.option}
          onChange={() => { setSelection({ mode: item.mode, courierCode: item.option.courierCode,
            serviceCode: item.option.serviceCode }); setAgreed(false); idempotencyKey.current = null; }} /> {item.option.courierName} · {item.option.serviceName}</span>
        <strong>{rupiah(item.option.price)}</strong></label>)}</div>
      {components && <div className="mt-4 space-y-1 border-t border-pink-200 pt-3 text-sm">
        <p className="flex justify-between"><span>Barang</span><strong>{rupiah(components.itemSubtotal)}</strong></p>
        <p className="flex justify-between"><span>Diskon barang</span><strong>{rupiah(components.discountGoods)}</strong></p>
        <p className="flex justify-between"><span>Biaya packing</span><strong>{rupiah(components.packingFee)}</strong></p>
        <p className="flex justify-between"><span>Ongkir</span><strong>{rupiah(components.shippingFee)}</strong></p>
        <p className="flex justify-between"><span>Diskon ongkir</span><strong>{rupiah(components.discountShipping)}</strong></p>
        <p className="flex justify-between border-t border-pink-200 pt-2 text-lg"><span>Total</span><strong>{rupiah(components.total)}</strong></p>
        <p className="pt-2 text-xs text-slate-600">Tarif dan harga akan diperiksa ulang saat pesanan dibuat. Jika berubah, Anda diminta meninjau lagi.</p>
        <label className="flex items-start gap-2 pt-2"><input type="checkbox" checked={agreed} onChange={event => setAgreed(event.target.checked)} /> Saya menyetujui rincian ini</label>
        <button type="button" disabled={!agreed || busy} onClick={() => void create()}
          className="mt-3 rounded-xl bg-rose-800 px-5 py-2.5 font-bold text-white disabled:opacity-50">{busy ? "Menyimpan…" : "Buat pesanan"}</button>
      </div>}
    </section>}
  </form>;
}

export default function RetailCheckoutClient() {
  const { rows, loaded } = useRetailCart();
  const { products, state } = useRetailCatalog();
  const subtotal = products ? retailCartTotal(rows, products) : null;
  const ready = loaded && state === "ready" && products && rows.length > 0 && subtotal !== null &&
    rows.every(row => { const option = findCartOption(products, row)?.option;
      return option?.available && !optionChanged(row.seen, option); });
  const key = JSON.stringify(rows.map(row => {
    const option = products ? findCartOption(products, row)?.option : null;
    return [row.productId, row.variantId, row.quantity, option?.price, option?.status, option?.estimate];
  }));
  return <div className="min-h-screen bg-pink-50 text-slate-800"><RetailHeader />
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6"><Link href="/toko/keranjang" className="font-bold text-pink-700 underline">Kembali ke keranjang</Link>
      <h1 className="mt-4 text-3xl font-black text-rose-950">Checkout retail</h1>
      {!ready && <p role="alert" className="mt-5 rounded-xl bg-white p-5">Keranjang belum siap. Tinjau kembali harga, jumlah, dan ketersediaan di keranjang.</p>}
      {ready && <><p className="mt-2 text-sm">{rows.reduce((sum, row) => sum + row.quantity, 0)} pcs · Subtotal barang sementara {rupiah(subtotal)}</p>
        <CheckoutForm key={key} rows={rows} /></>}
    </main></div>;
}
