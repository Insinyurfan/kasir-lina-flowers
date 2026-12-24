"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, X, ZoomIn, ZoomOut, RotateCcw } from "lucide-react";
import { urlGambar } from "@/lib/gambar";

// Penampil foto layar penuh dengan perbesaran.
//
// Kartu katalog memang kecil, padahal yang dijual adalah barang yang perlu
// dilihat detailnya. Di sini foto ditampilkan sebesar layar, bisa diperbesar
// sampai 5x, lalu digeser untuk melihat bagiannya.
//
// Memakai <img> polos, BUKAN next/image: fotonya ditampilkan pada ukuran yang
// berubah-ubah mengikuti perbesaran, jadi tidak ada satu ukuran yang bisa
// diminta ke pengoptimal.
//
// Alamatnya WAJIB lewat urlGambar(). Kartu katalog aman memakai URL R2 mentah
// karena next/image membuat SERVER yang mengambilnya, tapi <img> di sini
// membuat PERAMBAN yang menembak langsung ke r2.dev — dan host itu diblokir
// sebagian ISP (termasuk jaringan tempat proyek ini dikembangkan). Tanpa
// penyaluran, tombol "Perbesar" hanya menampilkan foto rusak bagi pemakai itu.
const SKALA_MIN = 1;
const SKALA_MAKS = 5;

export function PenampilFoto({ foto, index, judul, onChange, onClose }: {
  foto: string[];
  index: number;
  judul: string;
  onChange: (index: number) => void;
  onClose: () => void;
}) {
  const src = foto[index];
  const cubit = useRef(false);
  const [skala, setSkala] = useState(1);
  const [geser, setGeser] = useState({ x: 0, y: 0 });
  // Dipakai untuk mematikan animasi selama jari masih menempel — kalau tidak,
  // gerakan menggeser terasa tertinggal dari jarinya. Disimpan sebagai state,
  // bukan dibaca dari ref saat render: nilai ref tidak memicu render ulang,
  // jadi animasinya tidak akan pernah menyala kembali setelah dilepas.
  const [sedangSentuh, setSedangSentuh] = useState(false);

  // Jejak jari/kursor yang sedang menyentuh layar. Satu titik = menggeser,
  // dua titik = mencubit untuk memperbesar.
  const titikAktif = useRef(new Map<number, { x: number; y: number }>());
  const jarakAwal = useRef(0);
  const skalaAwal = useRef(1);
  const geserAwal = useRef({ x: 0, y: 0 });
  const titikSeretAwal = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = overflow; };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose();
      }
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        e.preventDefault();
        e.stopPropagation();
        pindah(index + (e.key === "ArrowLeft" ? -1 : 1));
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  });

  // Saat kembali ke ukuran asli, geserannya ikut dinolkan — kalau tidak, foto
  // bisa tertinggal di luar layar dan tampak hilang.
  const terapkanSkala = (berikutnya: number) => {
    const bersih = Math.min(SKALA_MAKS, Math.max(SKALA_MIN, berikutnya));
    setSkala(bersih);
    if (bersih === SKALA_MIN) setGeser({ x: 0, y: 0 });
    return bersih;
  };

  function pindah(i: number) {
    if (!foto[i]) return;
    terapkanSkala(1);
    onChange(i);
  }

  const jarakDuaTitik = () => {
    const [a, b] = [...titikAktif.current.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  };

  const onPointerDown = (e: React.PointerEvent) => {
    (e.target as Element).setPointerCapture?.(e.pointerId);
    titikAktif.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    setSedangSentuh(true);

    if (titikAktif.current.size === 2) {
      cubit.current = true;
      jarakAwal.current = jarakDuaTitik();
      skalaAwal.current = skala;
    } else if (titikAktif.current.size === 1) {
      cubit.current = false;
      titikSeretAwal.current = { x: e.clientX, y: e.clientY };
      geserAwal.current = geser;
    }
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!titikAktif.current.has(e.pointerId)) return;
    titikAktif.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (titikAktif.current.size === 2 && jarakAwal.current > 0) {
      terapkanSkala((skalaAwal.current * jarakDuaTitik()) / jarakAwal.current);
      return;
    }
    // Menggeser hanya masuk akal saat fotonya lebih besar dari layar.
    if (titikAktif.current.size === 1 && skala > 1) {
      setGeser({
        x: geserAwal.current.x + (e.clientX - titikSeretAwal.current.x),
        y: geserAwal.current.y + (e.clientY - titikSeretAwal.current.y),
      });
    }
  };

  const onPointerUp = (e: React.PointerEvent) => {
    if (skala === 1 && !cubit.current && e.type === "pointerup" && titikAktif.current.has(e.pointerId)) {
      const dx = e.clientX - titikSeretAwal.current.x;
      const dy = e.clientY - titikSeretAwal.current.y;
      if (Math.abs(dx) > Math.max(42, Math.abs(dy))) pindah(index + (dx < 0 ? 1 : -1));
    }
    titikAktif.current.delete(e.pointerId);
    jarakAwal.current = 0;
    if (titikAktif.current.size === 0) setSedangSentuh(false);
  };

  return createPortal(
    <div onClick={e => e.stopPropagation()} className="fixed inset-0 z-[200] flex flex-col bg-black/95" role="dialog" aria-label={`Foto ${judul}`}>
      <div className="flex items-start justify-between gap-3 px-4 py-3">
        <p className="min-w-0 flex-1 truncate text-sm font-bold text-white/90">{judul}</p>
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup foto"
          className="rounded-full bg-white/15 p-2 text-white transition-colors hover:bg-white/25"
        >
          <X size={20} />
        </button>
      </div>

      <div
        className="relative flex-1 touch-none overflow-hidden"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onDoubleClick={() => terapkanSkala(skala > 1 ? 1 : 2.5)}
        onWheel={(e) => terapkanSkala(skala + (e.deltaY < 0 ? 0.3 : -0.3))}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={urlGambar(src)}
          alt={judul}
          draggable={false}
          className="absolute inset-0 m-auto max-h-full max-w-full select-none object-contain"
          style={{
            transform: `translate(${geser.x}px, ${geser.y}px) scale(${skala})`,
            cursor: skala > 1 ? "grab" : "zoom-in",
            transition: sedangSentuh ? "none" : "transform 120ms ease-out",
          }}
        />
      </div>

      {foto.length > 1 && (
        <div className="flex items-center justify-center gap-4 text-sm font-bold text-white">
          <button type="button" aria-label="Foto sebelumnya" disabled={index === 0} onClick={() => pindah(index - 1)} className="rounded-full bg-white/15 p-2 disabled:opacity-35"><ChevronLeft size={20} /></button>
          {index + 1} / {foto.length}
          <button type="button" aria-label="Foto berikutnya" disabled={index === foto.length - 1} onClick={() => pindah(index + 1)} className="rounded-full bg-white/15 p-2 disabled:opacity-35"><ChevronRight size={20} /></button>
        </div>
      )}
      <div className="flex items-center justify-center gap-2 px-4 py-4">
        <button
          type="button"
          onClick={() => terapkanSkala(skala - 0.5)}
          disabled={skala <= SKALA_MIN}
          aria-label="Perkecil"
          className="rounded-full bg-white/15 p-3 text-white transition-colors hover:bg-white/25 disabled:opacity-35"
        >
          <ZoomOut size={18} />
        </button>
        <span className="w-16 text-center text-sm font-black text-white/90">{Math.round(skala * 100)}%</span>
        <button
          type="button"
          onClick={() => terapkanSkala(skala + 0.5)}
          disabled={skala >= SKALA_MAKS}
          aria-label="Perbesar"
          className="rounded-full bg-white/15 p-3 text-white transition-colors hover:bg-white/25 disabled:opacity-35"
        >
          <ZoomIn size={18} />
        </button>
        <button
          type="button"
          onClick={() => terapkanSkala(1)}
          disabled={skala === SKALA_MIN}
          aria-label="Kembalikan ukuran"
          className="ml-2 rounded-full bg-white/15 p-3 text-white transition-colors hover:bg-white/25 disabled:opacity-35"
        >
          <RotateCcw size={18} />
        </button>
      </div>

      <p className="pb-4 text-center text-[11px] font-medium text-white/45">
        Cubit atau putar roda tetikus untuk memperbesar · seret untuk menggeser · ketuk dua kali untuk cepat
      </p>
    </div>,
    document.body
  );
}
