"use client";
/* eslint-disable @next/next/no-img-element */

import { useState } from "react";
import { Camera, ChevronLeft, ChevronRight, ImagePlus, X } from "lucide-react";
import { compressProductImage } from "@/lib/compressProductImage";
import { urlGambar } from "@/lib/gambar";
import { toast } from "@/lib/toast";

export type FotoDraf = { src: string; file?: File };

// Satu berkas bisa dipakai di galeri dan varian, atau dicoba lagi setelah gagal simpan.
const hasilUnggah = new WeakMap<File, string>();

export async function unggahFoto(foto: FotoDraf, nama: string): Promise<string> {
  if (!foto.file) return foto.src;
  const url = hasilUnggah.get(foto.file);
  if (url) return url;
  const body = new FormData();
  body.append("file", foto.file);
  body.append("nama_produk", nama);
  const res = await fetch("/api/upload/produk", { method: "POST", body });
  const result = await res.json();
  if (!res.ok || !result.url) throw new Error(result.error || "Gagal mengunggah foto produk.");
  hasilUnggah.set(foto.file, result.url);
  return result.url;
}

function InputFoto({ label, multiple, onChange, onBusy }: {
  label: string;
  multiple?: boolean;
  onChange: (foto: FotoDraf[]) => void;
  onBusy: (busy: boolean) => void;
}) {
  return <input type="file" aria-label={label} accept="image/*" multiple={multiple}
    className="absolute inset-0 size-full cursor-pointer opacity-0"
    onChange={async e => {
      const files = Array.from(e.target.files ?? []);
      e.target.value = "";
      if (!files.length) return;
      onBusy(true);
      const hasil: FotoDraf[] = [];
      try {
        // Proses bergiliran agar memori HP tidak dipenuhi beberapa canvas sekaligus.
        for (const raw of files) {
          const file = await compressProductImage(raw);
          const src = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result));
            reader.onerror = () => reject(new Error("Gagal membaca foto."));
            reader.readAsDataURL(file);
          });
          hasil.push({ file, src });
        }
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Gagal mengompres foto.");
      } finally {
        if (hasil.length) onChange(hasil);
        onBusy(false);
      }
    }}
  />;
}

export function FormGaleri({ foto, onChange, onBusy }: {
  foto: FotoDraf[];
  onChange: (foto: FotoDraf[]) => void;
  onBusy: (busy: boolean) => void;
}) {
  function pindah(dari: number, ke: number) {
    const baru = [...foto];
    baru.splice(ke, 0, ...baru.splice(dari, 1));
    onChange(baru);
  }

  return (
    <section>
      <h4 className="mb-2 text-xs font-bold uppercase text-slate-500">Foto produk {foto.length > 0 && `(${foto.length})`}</h4>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
        {foto.map((item, i) => (
          <div key={i} className="min-w-0">
            <div className={`relative aspect-square rounded-xl border-2 ${i ? "border-slate-100" : "border-pink-500"}`}>
              <img src={urlGambar(item.src)} alt={`Foto produk ${i + 1}`} className="size-full rounded-[10px] object-cover" />
              <button type="button" aria-label={`Hapus foto ${i + 1}`} onClick={() => onChange(foto.filter((_, j) => i !== j))}
                className="absolute right-1 top-1 rounded-full bg-black/60 p-1 text-white hover:bg-red-600"><X size={14} /></button>
              <button type="button" disabled={i === 0} onClick={() => pindah(i, 0)}
                className="absolute inset-x-0 bottom-0 rounded-b-[10px] bg-slate-900/65 py-1 text-[10px] font-bold text-white hover:bg-pink-600 disabled:bg-pink-600">
                {i ? "Jadikan utama" : "Utama"}
              </button>
            </div>
            {foto.length > 1 && <div className="mt-1 flex justify-center gap-1">
              {[-1, 1].map(arah => (
                <button key={arah} type="button" disabled={!foto[i + arah]} onClick={() => pindah(i, i + arah)}
                  aria-label={`Geser foto ${i + 1} ke ${arah < 0 ? "kiri" : "kanan"}`}
                  className="rounded-lg bg-pink-50 px-2 py-1 text-pink-600 hover:bg-pink-100 disabled:opacity-25">
                  {arah < 0 ? <ChevronLeft size={15} /> : <ChevronRight size={15} />}
                </button>
              ))}
            </div>}
          </div>
        ))}
        <label className="relative flex aspect-square cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-pink-200 bg-pink-50 text-[11px] font-bold text-pink-600 hover:border-pink-400 focus-within:ring-2">
          <ImagePlus size={22} /> Tambah foto
          <InputFoto label="Tambah foto produk" multiple onChange={baru => onChange([...foto, ...baru])} onBusy={onBusy} />
        </label>
      </div>
      <p className="mt-2 text-[11px] text-slate-500">Bisa pilih beberapa foto sekaligus. Maksimal 20 MB per foto, otomatis dikompres ke WebP.</p>
    </section>
  );
}

export function FormFotoVarian({ foto, nama, galeri, onChange, onBusy }: {
  foto?: FotoDraf;
  nama: string;
  galeri?: FotoDraf[];
  onChange: (foto?: FotoDraf) => void;
  onBusy: (busy: boolean) => void;
}) {
  const [pilih, setPilih] = useState(false);
  return (
    <div className="relative flex shrink-0 flex-col items-center gap-1">
      <label className="relative flex size-16 cursor-pointer flex-col items-center justify-center overflow-hidden rounded-xl border border-dashed border-pink-300 bg-white text-[10px] font-bold text-pink-600 hover:border-pink-500 focus-within:ring-2">
        {foto ? <img src={urlGambar(foto.src)} alt={nama} className="size-full object-cover" /> : <><Camera size={18} />Foto</>}
        <InputFoto label={`Foto variasi ${nama}`} onChange={([baru]) => onChange(baru)} onBusy={onBusy} />
      </label>
      {foto && <button type="button" aria-label={`Hapus foto variasi ${nama}`} onClick={() => onChange()}
        className="absolute -right-1 -top-1 rounded-full bg-slate-700 p-1 text-white hover:bg-red-500"><X size={13} /></button>}
      {Boolean(galeri?.length) && (
        <button type="button" aria-expanded={pilih} onClick={() => setPilih(!pilih)} className="text-[10px] font-bold text-pink-600 hover:underline">
          {pilih ? "Tutup" : "Dari galeri"}
        </button>
      )}
      {pilih && Boolean(galeri?.length) && (
        <div className="absolute left-0 top-full z-10 flex w-52 gap-1 overflow-x-auto rounded-xl border border-pink-100 bg-white p-2 shadow-lg">
          {galeri!.map((item, i) => (
            <button key={i} type="button" onClick={() => { onChange(item); setPilih(false); }} className="size-12 shrink-0 overflow-hidden rounded-lg hover:ring-2 hover:ring-pink-500">
              <img src={urlGambar(item.src)} alt={`Pakai foto ${i + 1} untuk ${nama}`} className="size-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
