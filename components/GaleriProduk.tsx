"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Flower2, Maximize2 } from "lucide-react";
import { daftarFoto, type FotoProduk } from "@/lib/fotoProduk";
import { PenampilFoto } from "@/components/PenampilFoto";

type Props = {
  produk: FotoProduk & { nama_produk: string };
  varian?: { name: string; gambar?: string | null };
  awal?: number;
  mode?: "kartu" | "detail" | "kasir";
  onOpen?: (index: number) => void;
};

export function GaleriProduk({ produk, varian, awal = 0, mode = "detail", onOpen }: Props) {
  const foto = daftarFoto(produk, varian);
  const [aktif, setAktif] = useState(awal);
  const [penuh, setPenuh] = useState(false);
  const [pernahDigeser, setPernahDigeser] = useState(false);
  const [geser, setGeser] = useState(0);
  const sentuh = useRef<{ x: number; id: number } | null>(null);
  const abaikanKlik = useRef(false);
  const deret = useRef<HTMLDivElement>(null);
  const index = Math.min(aktif, foto.length - 1);
  const kartu = mode === "kartu";
  const judul = varian?.gambar ? produk.nama_produk + " · " + varian.name : produk.nama_produk;

  function pilih(i: number) {
    const tujuan = Math.max(0, Math.min(i, foto.length - 1));
    setPernahDigeser(true);
    setAktif(tujuan);
    const bar = deret.current;
    const thumb = bar?.children[tujuan] as HTMLElement | undefined;
    if (bar && thumb) bar.scrollTo({ left: thumb.offsetLeft - (bar.clientWidth - thumb.clientWidth) / 2, behavior: "smooth" });
  }

  if (!foto.length) return (
    <div className="flex size-full items-center justify-center text-pink-200">
      <Flower2 size={kartu ? 42 : 60} />
    </div>
  );

  const banyak = foto.length > 1;
  return (
    <div className="relative size-full" onClick={e => e.stopPropagation()}>
      <div className={`absolute inset-0 overflow-hidden select-none ${banyak ? "touch-pan-y" : ""}`}
        onClickCapture={e => {
          if (e.detail && abaikanKlik.current) e.stopPropagation();
        }}
        onPointerDown={e => {
          abaikanKlik.current = false;
          if (!banyak || !e.isPrimary || e.button !== 0) return;
          sentuh.current = { x: e.clientX, id: e.pointerId };
          // Tangkap di tombol asal agar ketukan tombol panah tetap berfungsi.
          (e.target as Element).closest("button")?.setPointerCapture(e.pointerId);
        }}
        onPointerMove={e => {
          if (sentuh.current?.id !== e.pointerId) return;
          const delta = e.clientX - sentuh.current.x;
          if (Math.abs(delta) > 6) abaikanKlik.current = true;
          const batas = (index === 0 && delta > 0) || (index === foto.length - 1 && delta < 0);
          setGeser(batas ? delta / 5 : delta);
        }}
        onPointerUp={e => {
          if (sentuh.current?.id !== e.pointerId) return;
          const delta = e.clientX - sentuh.current.x;
          if (Math.abs(delta) >= Math.min(42, e.currentTarget.clientWidth * 0.18)) {
            abaikanKlik.current = true;
            pilih(index + (delta < 0 ? 1 : -1));
          }
          sentuh.current = null;
          setGeser(0);
        }}
        onPointerCancel={() => { sentuh.current = null; setGeser(0); }}
        onKeyDown={e => {
          if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
            e.preventDefault();
            pilih(index + (e.key === "ArrowLeft" ? -1 : 1));
          }
        }}
      >
        <button type="button"
          aria-label={onOpen ? "Lihat " + produk.nama_produk : "Perbesar foto"}
          className={`absolute inset-0 ${onOpen ? "cursor-pointer" : "cursor-zoom-in"}`}
          onClick={() => {
            if (onOpen) onOpen(index);
            else setPenuh(true);
          }}
        >
          {foto.map((src, i) => (
            <span key={src}
              className={`absolute inset-0 ${geser ? "" : "motion-safe:transition-transform motion-safe:duration-300"}`}
              style={{ transform: `translateX(calc(${(i - index) * 100}% + ${geser}px))` }}
            >
              {/* Kartu yang belum disentuh cukup memuat satu foto. */}
              {(i === index || ((!kartu || pernahDigeser || geser !== 0) && Math.abs(i - index) === 1)) && (
                <Image
                  src={src} alt={i === index ? judul : ""} fill draggable={false}
                  sizes={kartu ? "(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 300px" : "(max-width: 640px) 100vw, 448px"}
                  className={mode === "kasir" ? "object-contain" : kartu ? "object-cover transition-transform duration-300 group-hover:scale-105" : "object-cover"}
                  style={{ objectPosition: mode !== "kasir" && src === produk.gambar ? `${produk.gambarPosX ?? 50}% ${produk.gambarPosY ?? 50}%` : "center" }}
                />
              )}
            </span>
          ))}
          {!onOpen && (
            <span className="absolute bottom-3 right-3 flex items-center gap-1.5 rounded-full bg-black/55 p-2 text-[11px] font-bold text-white">
              <Maximize2 size={14} />{mode === "detail" && "Perbesar"}
            </span>
          )}
        </button>
        {banyak && (
          <>
            <span aria-live="polite" className={`pointer-events-none absolute left-2.5 rounded-full bg-black/55 px-2 py-1 text-[10px] font-bold tabular-nums text-white ${mode === "detail" ? "top-3" : "bottom-2.5"}`}>
              {index + 1} / {foto.length}
            </span>
            {[-1, 1].map(arah => (
              <button key={arah} type="button" aria-label={arah < 0 ? "Foto sebelumnya" : "Foto berikutnya"}
                disabled={!foto[index + arah]}
                onClick={() => pilih(index + arah)}
                className={`absolute top-1/2 flex -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-slate-700 shadow-md hover:bg-white hover:text-pink-600 disabled:hidden ${arah < 0 ? "left-2" : "right-2"} ${kartu ? "size-7 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100" : "size-9"}`}
              >
                {arah < 0 ? <ChevronLeft size={18} /> : <ChevronRight size={18} />}
              </button>
            ))}
          </>
        )}
      </div>
      {mode === "detail" && banyak && (
        <div ref={deret} className="absolute bottom-3 left-3 flex max-w-[calc(100%-7.5rem)] gap-1.5 overflow-x-auto overscroll-x-contain rounded-xl bg-black/35 p-1 backdrop-blur-sm [scrollbar-width:none]">
          {foto.map((src, i) => (
            <button key={src} type="button" aria-label={`Lihat foto ${i + 1}`} aria-pressed={i === index}
              onClick={() => pilih(i)}
              className={`relative size-10 shrink-0 overflow-hidden rounded-lg border-2 ${i === index ? "border-white" : "border-transparent opacity-75 hover:opacity-100"}`}
            >
              <Image src={src} alt="" fill sizes="48px" className="object-cover" />
            </button>
          ))}
        </div>
      )}
      {penuh && <PenampilFoto foto={foto} index={index} judul={judul} onChange={pilih} onClose={() => setPenuh(false)} />}
    </div>
  );
}
