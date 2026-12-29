"use client";
/* eslint-disable @next/next/no-img-element */

import { HargaRetail } from "@/components/HargaRetail";
import Link from "next/link";
import { KatalogProduk } from "@/components/KatalogProduk";
import { ProductionFields, ShopDays } from "@/components/ProduksiMto";
import { mtoText, positive, type Mto, type MtoFields } from "@/lib/mto";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Package, Plus, Edit, Trash2, X, Search, Camera, Flower2, ShoppingCart, Minus, MessageCircle, Archive, RotateCcw, ArrowUp, ArrowDown, ArrowUpDown } from "lucide-react";
import Barcode from "react-barcode";
import { getSavedUserSession } from "@/lib/userSession";
import { FormGaleri, FormFotoVarian, unggahFoto, type FotoDraf } from "@/components/FotoProdukForm";
import { GaleriProduk } from "@/components/GaleriProduk";
import { daftarFoto } from "@/lib/fotoProduk";
import { computeCartRowId } from "@/lib/satuan";
import { toast } from "@/lib/toast";
import { urlGambar } from "@/lib/gambar";
import { useTampilBertahap } from "@/lib/tampilBertahap";

type UserSession = {
  id: number;
  username: string;
  fullName?: string;
  role: string;
};

type Product = MtoFields & {
  fulfillment?: string;
  mto?: Mto;
  id: number;
  nama_produk: string;
  harga: number;
  satuanHarga?: string;
  stok: number;
  tersedia?: boolean;
  barcode?: string | null;
  gambar?: string | null;
  gambarTambahan?: string[];
  gambarPosX?: number;
  gambarPosY?: number;
  isArchived?: boolean;
  variants?: Array<MtoFields & { id: number; name: string; priceModifier: number | null; gambar?: string | null }>;
};

type GuestCartItem = Pick<Product, "nama_produk" | "barcode" | "gambar" | "tersedia" | "mto"> & {
  id: string; // id baris keranjang (berbasis teks, konsisten dengan skema server)
  productId: number;
  quantity: number;
};

const WHATSAPP_ORDER_NUMBER = "6281247000600";

// Tampilkan harga: rentang termurah–termahal jika produk punya variasi
const formatHargaProduk = (p: { harga: number; variants?: Array<{ priceModifier: number | null }> }) => {
  const vs = (p.variants ?? []).map((v) => v.priceModifier).filter((x): x is number => x != null);
  if (vs.length > 0) {
    const min = Math.min(...vs);
    const max = Math.max(...vs);
    return min === max
      ? `Rp ${min.toLocaleString("id-ID")}`
      : `Rp ${min.toLocaleString("id-ID")} - ${max.toLocaleString("id-ID")}`;
  }
  return `Rp ${p.harga.toLocaleString("id-ID")}`;
};

const getSavedUser = () => {
  return getSavedUserSession<UserSession>();
};

export default function ManajemenProdukPage() {
  const [user] = useState<UserSession | null>(() => getSavedUser());
  const [produkList, setProdukList] = useState<Product[]>([]);
  const [arsipList, setArsipList] = useState<Product[]>([]);
  const [showArsip, setShowArsip] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEdit, setIsEdit] = useState(false);

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [sortField, setSortField] = useState<"nama_produk" | "harga" | "id">("nama_produk");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [guestCart, setGuestCart] = useState<GuestCartItem[]>([]);
  const savedCart = useRef<GuestCartItem[]>([]);
  const [isGuestCartOpen, setIsGuestCartOpen] = useState(false);
  const [isGuestCartLoaded, setIsGuestCartLoaded] = useState(false);
  const [galeri, setGaleri] = useState<FotoDraf[]>([]);
  const [memprosesFoto, setMemprosesFoto] = useState(false);
  const sibuk = isSaving || memprosesFoto;
  const [zoomData, setZoomData] = useState<
    { type: "foto"; produk: Product; title: string; awal?: number } | { type: "barcode"; content: string; title: string }
  >();

  const [retail,setRetail] = useState<Product | null>(null);
  const [catalog,setCatalog] = useState<Product | null>(null);
  const [made,setMade] = useState(false);
  const [previousMto,setPreviousMto] = useState(false);
  const [config,setConfig] = useState<MtoFields>({});
  const [formData, setFormData] = useState({
    id: 0,
    nama_produk: "",
    harga: "",
    satuanHarga: "gross",
    stok: "",
    barcode: "",
    gambarPosX: 50,
    gambarPosY: 50,
    hasVariants: false,
    variants: [] as Array<MtoFields & { id?: number; name: string; priceModifier: number | null; foto?: FotoDraf }>,
  });
  const [bulkVariantPrice, setBulkVariantPrice] = useState("");

  const isGuest = user?.role === "Tamu";
  const isAdmin = user?.role !== "Owner";
  const guestCartTotalItems = guestCart.reduce((total, item) => total + item.quantity, 0);
  const actorPayload = {
    actorId: user?.id,
    actorName: user?.fullName || user?.username,
    actorRole: user?.role,
  };

  const fetchProduk = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await fetch(isGuest ? "/api/produk?tamu=1" : "/api/produk", { cache: 'no-store' });
      if (!res.ok) throw new Error("Produk tidak tersedia.");
      const data = (await res.json()) as Product[];
      setProdukList(data);
    } catch (error) {
      console.error("Gagal memuat produk", error);
    } finally {
      setIsLoading(false);
    }
  }, [isGuest]);

  const fetchArsip = useCallback(async () => {
    try {
      const res = await fetch("/api/produk?arsip=1", { cache: 'no-store' });
      const data = (await res.json()) as Product[];
      setArsipList(data);
    } catch (error) {
      console.error("Gagal memuat produk arsip", error);
    }
  }, []);

  useEffect(() => {
    const timeoutId = window.setTimeout(fetchProduk, 0);
    return () => window.clearTimeout(timeoutId);
  }, [fetchProduk]);

  useEffect(() => {
    if (isGuest) return;
    const timeoutId = window.setTimeout(fetchArsip, 0);
    return () => window.clearTimeout(timeoutId);
  }, [fetchArsip, isGuest]);

  useEffect(() => {
    if (!isGuest || !user?.id) return;
    const controller = new AbortController();
    fetch(`/api/cart?userId=${user.id}&scope=produk`, { cache: "no-store", signal: controller.signal })
      .then(async res => {
        const data = await res.json();
        if (!res.ok || !Array.isArray(data.items)) throw new Error();
        if (controller.signal.aborted) return;
        savedCart.current = data.items;
        setGuestCart(data.items);
        setIsGuestCartLoaded(true);
      })
      .catch(() => {
        if (!controller.signal.aborted) toast.error("Keranjang gagal dimuat. Muat ulang halaman.");
      });
    return () => controller.abort();
  }, [isGuest, user?.id]);

  useEffect(() => {
    if (!user?.id || !isGuestCartLoaded || guestCart === savedCart.current) return;
    const controller = new AbortController();
    const timeoutId = window.setTimeout(async () => {
      try {
        const res = await fetch("/api/cart", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({
            userId: user.id, scope: "produk",
            items: guestCart.map(({ productId, quantity }) => ({ productId, quantity })),
          }),
        });
        if (!res.ok) throw new Error();
        savedCart.current = guestCart;
      } catch {
        if (controller.signal.aborted) return;
        setGuestCart(savedCart.current);
        toast.error("Keranjang gagal disimpan. Periksa jumlah dan ketersediaan produk.");
      }
    }, 350);
    return () => {
      controller.abort();
      window.clearTimeout(timeoutId);
    };
  }, [guestCart, isGuestCartLoaded, user?.id]);

  const handleOpenAdd = () => {
    if (isGuest) return;
    setMade(false);
    setPreviousMto(false);
    setConfig({});
    setIsEdit(false);
    setGaleri([]);
    setFormData({
      id: 0,
      nama_produk: "",
      harga: "",
      satuanHarga: "gross",
      stok: "",
      barcode: "",
      gambarPosX: 50,
      gambarPosY: 50,
      hasVariants: false,
      variants: []
    });
    setBulkVariantPrice("");
    setIsModalOpen(true);
  };

  const handleOpenEdit = (produk: Product) => {
    if (isGuest) return;
    setMade(produk.fulfillment==="MTO");
    setPreviousMto(produk.fulfillment==="MTO");
    setConfig({mtoStatus:produk.mtoStatus,mtoMin:produk.mtoMin,mtoMax:produk.mtoMax});
    setIsEdit(true);
    setGaleri(daftarFoto(produk).map(src => ({ src })));
    setBulkVariantPrice("");
    setFormData({
      id: produk.id,
      nama_produk: produk.nama_produk,
      harga: produk.harga.toString(),
      satuanHarga: produk.satuanHarga || "pcs",
      stok: produk.stok.toString(),
      barcode: produk.barcode || "",
      gambarPosX: produk.gambarPosX ?? 50,
      gambarPosY: produk.gambarPosY ?? 50,
      hasVariants: produk.variants ? produk.variants.length > 0 : false,
      variants: (produk.variants ?? []).map(v => ({
        id: v.id, name: v.name, priceModifier: v.priceModifier,
        mtoStatus:v.mtoStatus, mtoMin:v.mtoMin, mtoMax:v.mtoMax,
        foto: v.gambar ? { src: v.gambar } : undefined,
      }))
    });
    setIsModalOpen(true);
  };

  const handleSimpan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isGuest || sibuk) return;
    if (previousMto && !made && !confirm(`Kembali ke mode stok dengan jumlah ${formData.stok}? Pastikan jumlah sudah diperiksa.`)) return;
    const validVariants = formData.hasVariants ? formData.variants.filter(v => v.name.trim()) : [];
    if (formData.variants.some(v => v.foto && !v.name.trim())) {
      toast.error("Isi nama variasi yang sudah diberi foto.");
      return;
    }
    if (new Set(validVariants.map(v => v.name.trim())).size !== validVariants.length) {
      toast.error("Nama variasi tidak boleh sama.");
      return;
    }
    setIsSaving(true);
    try {
      const urls: string[] = [];
      for (const foto of galeri) urls.push(await unggahFoto(foto, formData.nama_produk));
      const variants = [];
      for (const { foto, ...v } of validVariants) {
        variants.push({ ...v, gambar: foto ? await unggahFoto(foto, formData.nama_produk) : null });
      }
      const method = isEdit ? "PATCH" : "POST";
      const res = await fetch("/api/produk", {
        method: method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(isAdmin && isEdit
            ? { id: formData.id, nama_produk: formData.nama_produk, stok: formData.stok }
            : { ...formData, variants }),
          ...(!isAdmin && (made ? {...config,fulfillment:"MTO"} : {fulfillment:"LEGACY",confirmStock:previousMto})),
          gambar: urls[0] ?? null,
          gambarTambahan: urls.slice(1),
          ...actorPayload
        }),
      });

      const result = await res.json();

      if (res.ok) {
        setGaleri([]);
        setIsModalOpen(false);
        fetchProduk();
        toast.success(
          isEdit
            ? `Produk "${formData.nama_produk}" berhasil diperbarui.`
            : `Produk "${formData.nama_produk}" berhasil ditambahkan.`
        );
      } else {
        toast.error("Gagal menyimpan produk: " + (result.error || "Terjadi kesalahan server"));
      }
    } catch (error) {
      // Teruskan penyebab kegagalan dari penyimpanan foto.
      toast.error(
        error instanceof Error
          ? `Gagal menyimpan produk: ${error.message}`
          : "Gagal menyimpan produk: koneksi jaringan bermasalah."
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleHapus = async (id: number) => {
    if (isAdmin) return;
    if (!confirm("Hapus produk ini secara permanen? Hanya produk yang tidak memiliki riwayat atau rujukan lain yang bisa dihapus. Tindakan ini tidak dapat dibatalkan.")) return;
    setIsLoading(true);
    try {
      const res = await fetch("/api/produk", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, ...actorPayload }),
      });
      if (res.ok) {
        fetchProduk();
        fetchArsip();
        toast.success("Produk berhasil dihapus permanen.");
      } else {
        const result = await res.json();
        if (res.status === 409 && result.code === "PRODUCT_IN_USE" && result.isArchived === false) {
          await handleArsipkan(id, result.error);
        } else {
          toast.error(result.error || "Gagal menghapus produk.");
        }
      }
    } catch {
      toast.error("Gagal menghapus produk: koneksi jaringan bermasalah.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleArsipkan = async (id: number, reason?: string) => {
    // Admin BOLEH mengarsipkan (aman/bisa dipulihkan); hapus permanen tetap Owner.
    if (!confirm((reason ? reason + "\n\n" : "") + "Arsipkan produk ini? Produk akan disembunyikan dari katalog aktif dan tidak bisa dipilih di kasir.")) return;
    setIsLoading(true);
    try {
      const res = await fetch("/api/produk", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, action: "arsipkan", ...actorPayload }),
      });
      if (res.ok) {
        await fetchProduk();
        await fetchArsip();
        toast.success("Produk berhasil diarsipkan.");
      } else {
        const result = await res.json();
        toast.error(result.error || "Gagal mengarsipkan produk.");
      }
    } catch {
      toast.error("Gagal mengarsipkan produk: koneksi jaringan bermasalah.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleBatalkanArsip = async (id: number) => {
    // Admin boleh memulihkan dari arsip (kebalikan arsipkan, sama-sama aman).
    setIsLoading(true);
    try {
      const res = await fetch("/api/produk", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, action: "batalkanArsip", ...actorPayload }),
      });
      if (res.ok) {
        await fetchArsip();
        await fetchProduk();
        toast.success("Produk berhasil dipulihkan dari arsip.");
      } else {
        const result = await res.json();
        toast.error(result.error || "Gagal memulihkan produk.");
      }
    } catch {
      toast.error("Gagal memulihkan produk: koneksi jaringan bermasalah.");
    } finally {
      setIsLoading(false);
    }
  };

  const addToGuestCart = (produk: Product) => {
    if (!produk.tersedia) {
      toast.info("Stok produk ini sedang habis.");
      return;
    }

    setGuestCart((current) => {
      // Id baris keranjang kini dikodekan (produk+varian+satuan) agar konsisten
      // dengan skema id dari server (/api/cart). Keranjang tamu selalu satuan pcs.
      const rowId = computeCartRowId(produk.id, null, "pcs");
      const existingItem = current.find((item) => item.id === rowId);
      if (existingItem) {
        if (!positive(existingItem.quantity + 1)) return current;
        return current.map((item) =>
          item.id === rowId ? { ...item, quantity: item.quantity + 1 } : item
        );
      }

      return [...current, { ...produk, mto:produk.variants?.length ? undefined : produk.mto, id: rowId, productId: produk.id, quantity: 1 }];
    });
    setIsGuestCartOpen(true);
  };

  const updateGuestCartQuantity = (id: string, quantity: number) => {
    if (quantity !== 0 && !positive(quantity)) {
      toast.error("Gunakan jumlah bulat positif dalam batas penyimpanan.");
      return;
    }
    setGuestCart((current) =>
      current.flatMap((item) => {
        if (item.id !== id) return [item];
        if (quantity <= 0) return [];
        return [{ ...item, quantity }];
      })
    );
  };

  const removeFromGuestCart = (id: string) => {
    setGuestCart((current) => current.filter((item) => item.id !== id));
  };

  const handleGuestWhatsappCheckout = () => {
    if (guestCart.length === 0) {
      toast.info("Keranjang masih kosong.");
      return;
    }

    if (guestCart.some(i=>i.tersedia===false)) {
      toast.error("Hapus pilihan yang sudah tidak tersedia.");
      return;
    }
    const productLines = guestCart
      .map((item, index) => {
        const codeLine = item.barcode ? `\n   Kode: ${item.barcode}` : "";
        return `${index + 1}. ${item.nama_produk}\n   Jumlah: ${item.quantity} pcs${codeLine}`;
      })
      .join("\n\n");

    const message = [
      "Halo Lina Beauty Accessories, saya ingin bertanya dan memesan produk berikut:",
      "",
      productLines,
      "",
      "Mohon info harga dan ketersediaannya ya. Terima kasih."
    ].join("\n");

    window.open(`https://wa.me/${WHATSAPP_ORDER_NUMBER}?text=${encodeURIComponent(message)}`, "_blank", "noopener,noreferrer");
  };

  const toggleSort = (field: "nama_produk" | "harga" | "id") => {
    if (sortField === field) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      // "id" (baru/lama): default tampilkan TERBARU dulu (id desc → panah naik).
      setSortDir(field === "id" ? "desc" : "asc");
    }
  };

  const naturalCompare = (a: string, b: string): number => {
    const re = /(\d+)/g;
    const ax = a.split(re);
    const bx = b.split(re);
    for (let i = 0; i < Math.max(ax.length, bx.length); i++) {
      const ac = ax[i] ?? "";
      const bc = bx[i] ?? "";
      if (ac === bc) continue;
      const an = parseInt(ac, 10);
      const bn = parseInt(bc, 10);
      if (!isNaN(an) && !isNaN(bn)) return an - bn;
      return ac.localeCompare(bc, "id");
    }
    return 0;
  };

  const sortList = <T extends { nama_produk: string; harga: number; id: number }>(list: T[]): T[] => {
    return [...list].sort((a, b) => {
      // Baru/lama pakai id (autoincrement): id besar = baru ditambahkan.
      if (sortField === "id") return sortDir === "asc" ? a.id - b.id : b.id - a.id;
      return sortField === "harga"
        ? sortDir === "asc" ? a.harga - b.harga : b.harga - a.harga
        : sortDir === "asc"
          ? naturalCompare(a.nama_produk, b.nama_produk)
          : naturalCompare(b.nama_produk, a.nama_produk);
    });
  };

  const filteredProduk = useMemo(() =>
    sortList(produkList.filter(p =>
      p.nama_produk.toLowerCase().includes(search.toLowerCase()) ||
      (p.barcode && p.barcode.toLowerCase().includes(search.toLowerCase()))
    )),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [produkList, search, sortField, sortDir]
  );

  const filteredArsip = useMemo(() =>
    sortList(arsipList.filter(p =>
      p.nama_produk.toLowerCase().includes(search.toLowerCase()) ||
      (p.barcode && p.barcode.toLowerCase().includes(search.toLowerCase()))
    )),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [arsipList, search, sortField, sortDir]
  );

  // Daftar produk dirender bertahap mengikuti gulungan, bukan sekaligus. Baris
  // tabel memang lebih ringan daripada kartu, tapi tiap baris tetap membawa
  // satu foto — dan itulah yang menumpuk saat produk bertambah banyak.
  const { tampil: produkTampil, adaLagi: adaProdukLagi, penandaRef: penandaProdukRef } =
    useTampilBertahap(filteredProduk, 24);
  const { tampil: arsipTampil, adaLagi: adaArsipLagi, penandaRef: penandaArsipRef } =
    useTampilBertahap(filteredArsip, 24);

  return (
    <div className="lina-panel rounded-2xl p-6 min-h-[80vh] border text-slate-800 relative">

      {isLoading && (
        <div className="absolute inset-0 bg-white/70 backdrop-blur-sm z-40 flex flex-col items-center justify-center rounded-2xl">
          <Flower2 size={50} className="text-pink-500 animate-spin mb-4" />
          <p className="font-bold text-pink-600 animate-pulse">Memuat Data...</p>
        </div>
      )}

      {!isAdmin && retail && <HargaRetail key={retail.id} product={retail} close={()=>setRetail(null)}/>}
      {!isAdmin && catalog && <KatalogProduk key={catalog.id} product={catalog} close={()=>{setCatalog(null);fetchProduk();}}
        editPhotos={()=>{setCatalog(null);handleOpenEdit(catalog);}}/>}
      {!isAdmin && <ShopDays onSave={fetchProduk}/>}
      {/* HEADER & PENCARIAN */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2"><Package className="text-pink-500" /> Katalog Produk</h2>
          <p className="text-slate-500 text-sm mt-1">
            {isGuest ? `Halo ${user?.fullName || "Tamu"}, silakan lihat produk Lina Flowers.` : "Kelola barang, stok, foto, dan barcode."}
          </p>
          {!isAdmin && <p className="mt-2 flex flex-wrap gap-3 text-sm font-semibold">
            <Link href="/asal-pengiriman-retail" className="text-pink-700 underline">Asal pengiriman retail</Link>
            <Link href="/aturan-kemasan-retail" className="text-pink-700 underline">Aturan kemasan retail</Link>
          </p>}
        </div>
        <div className="flex items-center gap-3 w-full md:w-auto">
          <div className="relative min-w-0 flex-1 md:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input type="text" placeholder="Cari nama atau barcode..." value={search} onChange={(e) => setSearch(e.target.value)} className="w-full pl-10 pr-4 py-2 bg-pink-50 border border-pink-100 rounded-xl outline-none focus:border-pink-500 text-sm transition-all" />
          </div>

          {/* Filter urutan: baru ditambahkan (panah naik) ↔ produk lama (panah turun). */}
          <button
            type="button"
            onClick={() => toggleSort("id")}
            title="Urutkan: baru ditambahkan (panah naik) / produk lama (panah turun)"
            className={`flex h-10 shrink-0 items-center gap-1.5 rounded-xl border px-3 text-sm font-bold transition-all ${
              sortField === "id"
                ? "border-pink-300 bg-pink-600 text-white shadow-sm shadow-pink-200"
                : "border-pink-100 bg-pink-50 text-slate-500 hover:border-pink-300"
            }`}
          >
            <span className="hidden sm:inline">{sortField === "id" && sortDir === "asc" ? "Terlama" : "Terbaru"}</span>
            {sortField === "id" ? (
              sortDir === "desc" ? <ArrowUp size={15} /> : <ArrowDown size={15} />
            ) : (
              <ArrowUpDown size={15} className="opacity-50" />
            )}
          </button>

          {!isGuest && !showArsip && (
            <button
              onClick={handleOpenAdd}
              className="group flex h-10 w-11 shrink-0 items-center overflow-hidden rounded-xl bg-pink-600 px-3 text-white shadow-md shadow-pink-200 transition-[width,background-color,transform] duration-300 ease-out hover:w-40 hover:bg-pink-700 focus-visible:w-40 focus-visible:bg-pink-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-300 active:scale-95"
              title="Tambah Produk"
            >
              <Plus size={18} className="shrink-0" />
              <span className="ml-2 max-w-0 whitespace-nowrap text-sm font-bold opacity-0 transition-all duration-300 group-hover:max-w-28 group-hover:opacity-100 group-focus-visible:max-w-28 group-focus-visible:opacity-100">
                Tambah Produk
              </span>
            </button>
          )}
        </div>
      </div>

      {isGuest ? (
        <div className="pb-28">
          {filteredProduk.length === 0 && !isLoading ? (
            <div className="rounded-2xl border border-pink-100 bg-pink-50/40 py-12 text-center text-slate-400">
              Produk tidak ditemukan.
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
              {produkTampil.map((p) => (
                <div
                  key={p.id}
                  className="overflow-hidden rounded-2xl border border-pink-100 bg-white text-left shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md"
                >
                  <div className="group relative aspect-square w-full overflow-hidden bg-pink-50">
                    <GaleriProduk produk={p} mode="kartu" onOpen={awal => setZoomData({ type: "foto", produk: p, title: p.nama_produk, awal })} />
                  </div>
                  <div className="p-4 space-y-2">
                    <h3 className="font-bold text-slate-800 leading-snug line-clamp-2">{p.nama_produk}</h3>
                    <span className={`inline-flex px-3 py-1 rounded-full text-xs font-bold ${p.tersedia ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                      {p.mto ? (p.tersedia ? (p.variants?.length ? "Bisa dipesan sesuai variasi" : mtoText(p.mto)) : "Sementara tidak tersedia") : p.tersedia ? "Tersedia" : "Stok Habis"}
                    </span>
                    <button
                      type="button"
                      onClick={() => addToGuestCart(p)}
                      disabled={!p.tersedia || !isGuestCartLoaded}
                      className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-pink-600 px-3 py-3 text-sm font-black text-white shadow-md shadow-pink-100 transition-all hover:bg-pink-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none"
                    >
                      <Plus size={16} /> Masukkan Keranjang
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Aman memakai penanda yang sama dengan tampilan admin: keduanya ada
              di cabang `isGuest ? … : …` yang saling meniadakan, jadi hanya satu
              yang pernah terpasang di DOM. */}
          {adaProdukLagi && (
            <div ref={penandaProdukRef} className="py-6 text-center" aria-hidden="true">
              <span className="text-xs font-bold text-slate-400">Memuat produk lainnya...</span>
            </div>
          )}

          <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end">
            {isGuestCartOpen && (
              <div className="mb-4 flex h-[68vh] max-h-[36rem] w-[calc(100vw-2rem)] max-w-md flex-col overflow-hidden rounded-3xl border border-pink-100 bg-white shadow-2xl">
                <div className="flex items-center justify-between bg-pink-600 px-5 py-4 text-white">
                  <div>
                    <h3 className="text-sm font-black">Keranjang Pemesanan</h3>
                    <p className="text-xs font-semibold text-pink-100">Harga akan dikonfirmasi lewat WhatsApp.</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsGuestCartOpen(false)}
                    className="rounded-full bg-pink-700/50 p-2 text-pink-100 transition-colors hover:bg-pink-700 hover:text-white"
                    title="Tutup keranjang"
                  >
                    <X size={18} />
                  </button>
                </div>

                <div className="flex-1 space-y-3 overflow-y-auto bg-pink-50/30 p-4">
                  {guestCart.length > 0 ? (
                    guestCart.map((item) => (
                      <div key={item.id} className="rounded-2xl border border-pink-50 bg-white p-3 shadow-sm">
                        <div className="flex gap-3">
                          <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-pink-50">
                            {item.gambar ? (
                              <img src={urlGambar(item.gambar)} alt={item.nama_produk} className="h-full w-full object-cover" />
                            ) : (
                              <Camera size={22} className="text-pink-200" />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <h4 className="line-clamp-2 text-sm font-black text-slate-800">{item.nama_produk}</h4>
                            {item.mto && <p className="mt-1 text-xs text-pink-700">{mtoText(item.mto)}</p>}
                            <p className="mt-1 text-xs font-semibold text-slate-400">Jumlah pesanan: {item.quantity}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeFromGuestCart(item.id)}
                            className="h-9 w-9 shrink-0 rounded-xl bg-red-50 text-red-500 transition-colors hover:bg-red-100"
                            title="Hapus dari keranjang"
                          >
                            <Trash2 size={16} className="mx-auto" />
                          </button>
                        </div>

                        <div className="mt-3 flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => updateGuestCartQuantity(item.id, item.quantity - 1)}
                            className="rounded-xl border border-slate-100 bg-slate-50 p-2 text-slate-500 transition-colors hover:bg-slate-100"
                            title="Kurangi jumlah"
                          >
                            <Minus size={14} />
                          </button>
                          {item.mto ? <input type="number" aria-label="Jumlah pesanan" min={1} step={1}
                            className="w-20 text-center text-sm font-bold" key={item.quantity} defaultValue={item.quantity}
                            onBlur={e=>{
                              const n=e.target.valueAsNumber;
                              if (!positive(n)) {
                                e.target.value=String(item.quantity);
                                toast.error("Gunakan jumlah bulat positif dalam batas penyimpanan.");
                              } else updateGuestCartQuantity(item.id,n);
                            }}/> : <span className="w-10 text-center text-sm font-black text-slate-700">{item.quantity}</span>}
                          <button
                            type="button"
                            onClick={() => updateGuestCartQuantity(item.id, item.quantity + 1)}
                            disabled={!isGuestCartLoaded}
                            className="rounded-xl border border-pink-100 bg-pink-50 p-2 text-pink-600 transition-colors hover:bg-pink-100 disabled:cursor-not-allowed disabled:opacity-40"
                            title="Tambah jumlah"
                          >
                            <Plus size={14} />
                          </button>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="flex h-full flex-col items-center justify-center gap-3 text-center text-slate-400">
                      <ShoppingCart size={48} className="text-pink-200" />
                      <p className="text-xs font-black uppercase tracking-widest">Keranjang Kosong</p>
                    </div>
                  )}
                </div>

                <div className="border-t border-pink-100 bg-white p-5">
                  <button
                    type="button"
                    onClick={handleGuestWhatsappCheckout}
                    disabled={guestCart.length === 0}
                    className="flex w-full items-center justify-center gap-2 rounded-2xl bg-green-600 py-4 text-sm font-black uppercase text-white shadow-lg shadow-green-100 transition-all hover:bg-green-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none"
                  >
                    <MessageCircle size={18} /> Tanya & Pesan Lewat WhatsApp
                  </button>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => setIsGuestCartOpen((current) => !current)}
              className="relative flex h-16 w-16 items-center justify-center rounded-full border-4 border-white bg-pink-600 text-white shadow-2xl shadow-pink-300/70 transition-all hover:scale-105 hover:bg-pink-700 active:scale-95"
              title="Buka keranjang"
            >
              {isGuestCartOpen ? <X size={27} /> : <ShoppingCart size={27} />}
              {!isGuestCartOpen && guestCartTotalItems > 0 && (
                <span className="absolute -right-2 -top-2 flex h-7 w-7 items-center justify-center rounded-full border-2 border-pink-600 bg-white text-xs font-black text-pink-600 shadow-md">
                  {guestCartTotalItems}
                </span>
              )}
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* TAB TOGGLE AKTIF / ARSIP */}
          <div className="mb-6 flex items-center gap-1 rounded-xl border border-pink-100 bg-pink-50/50 p-1">
            <button
              onClick={() => setShowArsip(false)}
              className={`flex flex-1 items-center justify-center gap-2 rounded-lg py-2 text-sm font-bold transition-all ${!showArsip ? 'bg-white text-pink-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
            >
              <Package size={15} />
              Katalog Aktif
              <span className={`rounded-full px-2 py-0.5 text-xs font-black ${!showArsip ? 'bg-pink-100 text-pink-600' : 'bg-slate-200 text-slate-500'}`}>
                {produkList.length}
              </span>
            </button>
            <button
              onClick={() => setShowArsip(true)}
              className={`flex flex-1 items-center justify-center gap-2 rounded-lg py-2 text-sm font-bold transition-all ${showArsip ? 'bg-white text-amber-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
            >
              <Archive size={15} />
              Diarsipkan
              <span className={`rounded-full px-2 py-0.5 text-xs font-black ${showArsip ? 'bg-amber-100 text-amber-600' : 'bg-slate-200 text-slate-500'}`}>
                {arsipList.length}
              </span>
            </button>
          </div>

          {!showArsip ? (
            <>
              {/* SORT BAR MOBILE */}
              <div className="md:hidden flex items-center gap-2 mb-4 flex-wrap">
                <span className="text-xs text-slate-400 font-semibold shrink-0">Urutkan:</span>
                {(
                  [
                    { field: "nama_produk" as const, label: "Nama" },
                    { field: "harga" as const, label: "Harga" },
                  ]
                ).map(({ field, label }) => (
                  <button
                    key={field}
                    type="button"
                    onClick={() => toggleSort(field)}
                    className={`flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-bold transition-all ${
                      sortField === field
                        ? "bg-pink-600 text-white shadow-sm"
                        : "bg-white border border-pink-100 text-slate-500 hover:border-pink-300"
                    }`}
                  >
                    {label}
                    {sortField === field ? (
                      sortDir === "asc" ? <ArrowUp size={11} /> : <ArrowDown size={11} />
                    ) : (
                      <ArrowUpDown size={11} className="opacity-40" />
                    )}
                  </button>
                ))}
              </div>

              {/* CARD PRODUK MOBILE */}
              <div className="md:hidden space-y-3">
                {filteredProduk.length === 0 && !isLoading ? (
                  <div className="rounded-2xl border border-pink-100 bg-pink-50/40 py-12 text-center text-slate-400">
                    Pencarian tidak ditemukan...
                  </div>
                ) : (
                  produkTampil.map((p) => (
                    <div key={p.id} className="rounded-2xl border border-pink-100 bg-white p-3 shadow-sm">
                      <div className="flex gap-3">
                        <button
                          type="button"
                          onClick={() => p.gambar && setZoomData({ type: 'foto', produk: p, title: p.nama_produk })}
                          className="h-24 w-24 shrink-0 overflow-hidden rounded-2xl border border-slate-100 bg-pink-50 flex items-center justify-center"
                          title={p.gambar ? "Lihat foto produk" : p.nama_produk}
                        >
                          {p.gambar ? (
                            <img src={urlGambar(p.gambar)} alt={p.nama_produk} className="h-full w-full object-cover" />
                          ) : (
                            <Camera size={28} className="text-pink-200" />
                          )}
                        </button>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <h3 className="font-bold text-slate-800 leading-snug line-clamp-2">{p.nama_produk}</h3>
                              <p className="mt-1 font-bold text-pink-600">{formatHargaProduk(p)}</p>
                            </div>
                            <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${(p.mto ? p.mto.status==="AVAILABLE" : p.stok > 5) ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                              {p.mto ? mtoText(p.mto) : `${p.stok} Pcs`}
                            </span>
                          </div>

                          <button
                            type="button"
                            onClick={() => p.barcode && setZoomData({ type: 'barcode', content: p.barcode, title: p.nama_produk })}
                            disabled={!p.barcode}
                            className={`mt-3 w-full rounded-xl border px-3 py-2 text-left text-xs font-bold transition-colors ${p.barcode ? 'border-slate-200 bg-slate-50 text-slate-600 active:scale-[0.99]' : 'border-slate-100 bg-slate-50/60 text-slate-400'}`}
                            title={p.barcode ? "Lihat barcode" : "Tidak ada barcode"}
                          >
                            <span className="block text-[10px] uppercase tracking-wide text-slate-400">Barcode</span>
                            <span className="block truncate font-mono">{p.barcode || "Tidak ada barcode"}</span>
                          </button>
                        </div>
                      </div>

                      <div className="mt-3 grid grid-cols-2 gap-2">
                        {!isAdmin && <button onClick={()=>setRetail(p)} className="rounded-xl bg-pink-50 px-3 py-2.5 text-sm font-bold text-pink-700">Harga retail</button>}
                        {!isAdmin && <button onClick={()=>setCatalog(p)} className="rounded-xl bg-rose-50 px-3 py-2.5 text-sm font-bold text-rose-700">Katalog retail</button>}
                        <button onClick={() => handleOpenEdit(p)} className="flex items-center justify-center gap-2 rounded-xl bg-blue-50 px-3 py-2.5 text-sm font-bold text-blue-600 transition-colors active:scale-[0.98]" title="Edit Data">
                          <Edit size={16} /> Edit
                        </button>
                        <button onClick={() => handleArsipkan(p.id)} className="flex items-center justify-center gap-2 rounded-xl bg-amber-50 px-3 py-2.5 text-sm font-bold text-amber-600 transition-colors active:scale-[0.98]" title="Arsipkan Produk">
                          <Archive size={16} /> Arsip
                        </button>
                        {!isAdmin && (
                          <button onClick={() => handleHapus(p.id)} className="flex items-center justify-center gap-2 rounded-xl bg-red-50 px-3 py-2.5 text-sm font-bold text-red-600 transition-colors active:scale-[0.98]" title="Hapus Produk">
                            <Trash2 size={16} /> Hapus
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* TABEL PRODUK DESKTOP */}
              <div className="hidden overflow-x-auto rounded-xl border border-pink-100 md:block">
                <table className="w-full text-left">
                  <thead className="bg-pink-50 text-pink-900 text-sm border-b border-pink-100">
                    <tr>
                      <th className="p-4 font-semibold w-20 text-center">Foto</th>
                      <th
                        className="p-4 font-semibold cursor-pointer select-none hover:bg-pink-100 transition-colors"
                        onClick={() => toggleSort("nama_produk")}
                      >
                        <span className="flex items-center gap-1.5">
                          Nama Produk
                          {sortField === "nama_produk" ? (
                            sortDir === "asc" ? <ArrowUp size={13} className="text-pink-500" /> : <ArrowDown size={13} className="text-pink-500" />
                          ) : (
                            <ArrowUpDown size={13} className="text-slate-300" />
                          )}
                        </span>
                      </th>
                      <th
                        className="p-4 font-semibold cursor-pointer select-none hover:bg-pink-100 transition-colors"
                        onClick={() => toggleSort("harga")}
                      >
                        <span className="flex items-center gap-1.5">
                          Harga
                          {sortField === "harga" ? (
                            sortDir === "asc" ? <ArrowUp size={13} className="text-pink-500" /> : <ArrowDown size={13} className="text-pink-500" />
                          ) : (
                            <ArrowUpDown size={13} className="text-slate-300" />
                          )}
                        </span>
                      </th>
                      <th className="p-4 font-semibold">Stok</th>
                      <th className="p-4 font-semibold text-center">Barcode</th>
                      <th className="p-4 font-semibold text-center">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="text-sm">
                    {filteredProduk.length === 0 && !isLoading ? (
                      <tr><td colSpan={6} className="text-center py-10 text-slate-400">Pencarian tidak ditemukan...</td></tr>
                    ) : (
                      produkTampil.map((p) => (
                        <tr key={p.id} className="border-b border-pink-50 hover:bg-pink-50/40 transition-colors">
                          <td className="p-4 text-center">
                            {p.gambar ? (
                              <img
                                src={urlGambar(p.gambar)}
                                alt={p.nama_produk}
                                onClick={() => setZoomData({ type: 'foto', produk: p, title: p.nama_produk })}
                                className="w-12 h-12 rounded-xl object-cover border border-slate-200 mx-auto bg-white cursor-zoom-in hover:scale-105 transition-transform"
                              />
                            ) : (
                              <div className="w-12 h-12 bg-slate-100 rounded-xl flex items-center justify-center text-slate-300 mx-auto"><Camera size={20} /></div>
                            )}
                          </td>
                          <td className="p-4 font-bold text-slate-700">{p.nama_produk}</td>
                          <td className="p-4 font-bold text-pink-600">{formatHargaProduk(p)}</td>
                          <td className="p-4 whitespace-nowrap">
                            <span className={`px-3 py-1 rounded-full text-xs font-bold ${(p.mto ? p.mto.status==="AVAILABLE" : p.stok > 5) ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>{p.mto ? mtoText(p.mto) : `${p.stok} Pcs`}</span>
                          </td>
                          <td className="p-4 text-center">
                            {p.barcode ? (
                              <div
                                onClick={() => setZoomData({ type: 'barcode', content: p.barcode || "", title: p.nama_produk })}
                                className="inline-block bg-white p-1 rounded-lg border border-slate-200 cursor-zoom-in hover:border-pink-400 transition-colors"
                              >
                                <Barcode value={p.barcode} width={1.2} height={30} fontSize={10} background="transparent" />
                              </div>
                            ) : (
                              <span className="text-xs text-slate-400 italic">Tidak ada barcode</span>
                            )}
                          </td>
                          <td className="p-4 text-center">
                            <div className="flex items-center justify-center gap-2">
                              {!isAdmin && <button onClick={()=>setRetail(p)} className="whitespace-nowrap rounded-lg bg-pink-50 px-2 py-2 text-xs font-bold text-pink-700 hover:bg-pink-100">Harga retail</button>}
                              {!isAdmin && <button onClick={()=>setCatalog(p)} className="whitespace-nowrap rounded-lg bg-rose-50 px-2 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100">Katalog retail</button>}
                              <button onClick={() => handleOpenEdit(p)} className="p-2 text-blue-500 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors" title="Edit Data"><Edit size={16} /></button>
                              <button onClick={() => handleArsipkan(p.id)} className="p-2 text-amber-500 bg-amber-50 hover:bg-amber-100 rounded-lg transition-colors" title="Arsipkan Produk"><Archive size={16} /></button>
                              {!isAdmin && (
                                <button onClick={() => handleHapus(p.id)} className="p-2 text-red-500 bg-red-50 hover:bg-red-100 rounded-lg transition-colors" title="Hapus Produk"><Trash2 size={16} /></button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {/* Satu penanda untuk KEDUA tata letak di atas (daftar HP dan
                  tabel desktop). Cukup satu karena hanya satu yang terlihat
                  pada satu waktu — penanda di dalam tata letak yang sedang
                  `display:none` tidak akan pernah dianggap terlihat oleh
                  IntersectionObserver, jadi pemuatannya akan macet. */}
              {adaProdukLagi && (
                <div ref={penandaProdukRef} className="py-6 text-center" aria-hidden="true">
                  <span className="text-xs font-bold text-slate-400">Memuat produk lainnya...</span>
                </div>
              )}
            </>
          ) : (
            <>
              {/* INFO BANNER ARSIP */}
              <div className="mb-4 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3">
                <Archive size={18} className="mt-0.5 shrink-0 text-amber-500" />
                <p className="text-sm text-amber-700">
                  Produk yang diarsipkan tidak muncul di kasir dan katalog aktif.
                  {" Klik Pulihkan untuk mengaktifkan kembali"}{!isAdmin ? ". Hapus Permanen hanya tersedia untuk produk tanpa riwayat atau rujukan lain." : "."}
                </p>
              </div>

              {/* CARD ARSIP MOBILE */}
              <div className="md:hidden space-y-3">
                {filteredArsip.length === 0 && !isLoading ? (
                  <div className="rounded-2xl border border-amber-100 bg-amber-50/40 py-12 text-center text-slate-400">
                    Tidak ada produk yang diarsipkan.
                  </div>
                ) : (
                  arsipTampil.map((p) => (
                    <div key={p.id} className="rounded-2xl border border-amber-100 bg-white p-3 shadow-sm opacity-80">
                      <div className="flex gap-3">
                        <div className="h-24 w-24 shrink-0 overflow-hidden rounded-2xl border border-slate-100 bg-pink-50 flex items-center justify-center grayscale">
                          {p.gambar ? (
                            <img src={urlGambar(p.gambar)} alt={p.nama_produk} className="h-full w-full object-cover" />
                          ) : (
                            <Camera size={28} className="text-pink-200" />
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <h3 className="font-bold text-slate-500 leading-snug line-clamp-2">{p.nama_produk}</h3>
                              <p className="mt-1 font-bold text-slate-400">{formatHargaProduk(p)}</p>
                            </div>
                            <span className="shrink-0 rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-700">
                              Diarsipkan
                            </span>
                          </div>
                          <div className="mt-2 rounded-xl border border-slate-100 bg-slate-50/60 px-3 py-2 text-xs">
                            <span className="block text-[10px] uppercase tracking-wide text-slate-400">Barcode</span>
                            <span className="block truncate font-mono text-slate-400">{p.barcode || "Tidak ada barcode"}</span>
                          </div>
                        </div>
                      </div>

                      <div className={`mt-3 grid gap-2 ${isAdmin ? "grid-cols-1" : "grid-cols-2"}`}>
                        <button onClick={() => handleBatalkanArsip(p.id)} className="flex items-center justify-center gap-2 rounded-xl bg-green-50 px-3 py-2.5 text-sm font-bold text-green-600 transition-colors active:scale-[0.98]" title="Pulihkan Produk">
                          <RotateCcw size={15} /> Pulihkan
                        </button>
                        {!isAdmin && (
                          <button onClick={() => handleHapus(p.id)} className="flex items-center justify-center gap-2 rounded-xl bg-red-50 px-3 py-2.5 text-sm font-bold text-red-600 transition-colors active:scale-[0.98]" title="Hapus Permanen">
                            <Trash2 size={15} /> Hapus Permanen
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* TABEL ARSIP DESKTOP */}
              <div className="hidden overflow-x-auto rounded-xl border border-amber-100 md:block">
                <table className="w-full text-left">
                  <thead className="bg-amber-50 text-amber-900 text-sm border-b border-amber-100">
                    <tr>
                      <th className="p-4 font-semibold w-20 text-center">Foto</th>
                      <th className="p-4 font-semibold">Nama Produk</th>
                      <th className="p-4 font-semibold">Harga</th>
                      <th className="p-4 font-semibold">Stok Terakhir</th>
                      <th className="p-4 font-semibold text-center">Barcode</th>
                      <th className="p-4 font-semibold text-center">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="text-sm">
                    {filteredArsip.length === 0 && !isLoading ? (
                      <tr><td colSpan={6} className="text-center py-10 text-slate-400">Tidak ada produk yang diarsipkan.</td></tr>
                    ) : (
                      arsipTampil.map((p) => (
                        <tr key={p.id} className="border-b border-amber-50 bg-amber-50/20 opacity-80">
                          <td className="p-4 text-center">
                            {p.gambar ? (
                              <img
                                src={urlGambar(p.gambar)}
                                alt={p.nama_produk}
                                className="w-12 h-12 rounded-xl object-cover border border-slate-200 mx-auto bg-white grayscale"
                              />
                            ) : (
                              <div className="w-12 h-12 bg-slate-100 rounded-xl flex items-center justify-center text-slate-300 mx-auto"><Camera size={20} /></div>
                            )}
                          </td>
                          <td className="p-4 font-bold text-slate-500">{p.nama_produk}</td>
                          <td className="p-4 font-bold text-slate-400">{formatHargaProduk(p)}</td>
                          <td className="p-4 whitespace-nowrap">
                            <span className="px-3 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-500">{p.mto ? mtoText(p.mto) : `${p.stok} Pcs`}</span>
                          </td>
                          <td className="p-4 text-center">
                            {p.barcode ? (
                              <span className="font-mono text-xs text-slate-400">{p.barcode}</span>
                            ) : (
                              <span className="text-xs text-slate-400 italic">Tidak ada barcode</span>
                            )}
                          </td>
                          <td className="p-4 text-center">
                            <div className="flex items-center justify-center gap-2">
                              <button onClick={() => handleBatalkanArsip(p.id)} className="flex items-center gap-1.5 rounded-lg bg-green-50 px-3 py-2 text-xs font-bold text-green-600 hover:bg-green-100 transition-colors" title="Pulihkan Produk">
                                <RotateCcw size={14} /> Pulihkan
                              </button>
                              {!isAdmin && (
                                <button onClick={() => handleHapus(p.id)} className="flex items-center gap-1.5 rounded-lg bg-red-50 px-3 py-2 text-xs font-bold text-red-600 hover:bg-red-100 transition-colors" title="Hapus Permanen">
                                  <Trash2 size={14} /> Hapus Permanen
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {adaArsipLagi && (
                <div ref={penandaArsipRef} className="py-6 text-center" aria-hidden="true">
                  <span className="text-xs font-bold text-slate-400">Memuat arsip lainnya...</span>
                </div>
              )}
            </>
          )}
        </>
      )}

      {/* MODAL TAMBAH/EDIT */}
      {!isGuest && isModalOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden flex flex-col max-h-[92dvh]">
            <div className="lina-panel-header p-5 border-b flex justify-between items-center flex-shrink-0">
              <h3 className="font-bold text-lg text-slate-800">{isEdit ? "Edit Produk" : "Tambah Produk Baru"}</h3>
              <button disabled={sibuk} aria-label="Tutup form produk" onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-red-500"><X size={20} /></button>
            </div>

            <form id="produk-form" onSubmit={handleSimpan} className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6">
              <fieldset disabled={sibuk} className="min-w-0 space-y-5">
              <FormGaleri foto={galeri} onBusy={setMemprosesFoto} onChange={baru => {
                if (baru[0] !== galeri[0]) setFormData(prev => ({ ...prev, gambarPosX: 50, gambarPosY: 50 }));
                setGaleri(baru);
              }} />

              {/* FOCAL POINT PICKER — muncul jika ada foto */}
              {galeri[0] && (
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1 uppercase">Posisi Fokus Foto Utama</label>
                  <p className="text-[11px] text-slate-400 mb-2">Klik pada bagian foto yang ingin ditonjolkan di tampilan kasir.</p>
                  <div
                    className="relative mx-auto rounded-2xl overflow-hidden cursor-crosshair border-2 border-pink-100 select-none"
                    style={{ width: 160, height: 160 }}
                    onClick={(e) => {
                      const rect = e.currentTarget.getBoundingClientRect();
                      const x = Math.round(((e.clientX - rect.left) / rect.width) * 100);
                      const y = Math.round(((e.clientY - rect.top) / rect.height) * 100);
                      setFormData((prev) => ({ ...prev, gambarPosX: x, gambarPosY: y }));
                    }}
                  >
                    <img
                      src={urlGambar(galeri[0].src)}
                      alt="Focal preview"
                      className="w-full h-full object-cover pointer-events-none"
                      style={{ objectPosition: `${formData.gambarPosX}% ${formData.gambarPosY}%` }}
                      draggable={false}
                    />
                    {/* Crosshair indicator */}
                    <div
                      className="absolute pointer-events-none"
                      style={{
                        left: `${formData.gambarPosX}%`,
                        top: `${formData.gambarPosY}%`,
                        transform: "translate(-50%, -50%)",
                      }}
                    >
                      <div className="w-6 h-6 rounded-full border-2 border-white shadow-[0_0_0_1.5px_rgba(0,0,0,0.4)] flex items-center justify-center">
                        <div className="w-2 h-2 bg-white rounded-full opacity-90" />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* NAMA PRODUK */}
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1 uppercase">Nama Produk</label>
                <input
                  type="text"
                  required
                  value={formData.nama_produk}
                  // Nama produk dipaksa huruf besar saat diketik — tidak perlu Caps Lock.
                  onChange={(e) => setFormData({ ...formData, nama_produk: e.target.value.toUpperCase() })}
                  className="w-full border border-slate-200 rounded-xl px-4 py-3 outline-none text-sm font-bold text-slate-700 uppercase focus:border-pink-500"
                  placeholder="CONTOH: BUKET MAWAR"
                />
              </div>

              {!formData.hasVariants && (
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1 uppercase">
                  Harga (Rp)
                  {isEdit && isAdmin && <span className="ml-2 normal-case font-semibold text-red-400">(hanya Owner yang dapat mengubah harga)</span>}
                </label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    required={!formData.hasVariants}
                    value={formData.harga}
                    onChange={(e) => setFormData({ ...formData, harga: e.target.value })}
                    disabled={isEdit && isAdmin}
                    className={`min-w-0 flex-1 border rounded-xl px-4 py-3 outline-none text-sm font-bold ${isEdit && isAdmin ? "bg-slate-100 border-slate-200 text-slate-500 cursor-not-allowed" : "border-slate-200 focus:border-pink-500 text-slate-700"}`}
                    placeholder="0"
                  />
                  <select
                    value={formData.satuanHarga}
                    onChange={(e) => setFormData({ ...formData, satuanHarga: e.target.value })}
                    disabled={isEdit && isAdmin}
                    className={`border rounded-xl px-3 py-3 outline-none text-sm font-bold bg-white min-w-[96px] ${isEdit && isAdmin ? "bg-slate-100 border-slate-200 text-slate-500 cursor-not-allowed" : "border-slate-200 focus:border-pink-500 text-slate-700"}`}
                  >
                    <option value="pcs">/ Pcs</option>
                    <option value="lusin">/ Lusin</option>
                    <option value="gross">/ Gross</option>
                  </select>
                </div>
                {formData.satuanHarga !== "pcs" && formData.harga && (
                  <p className="text-[11px] text-pink-600 mt-1.5 font-semibold">
                    {formData.satuanHarga === "gross" && (
                      <>= Rp {Math.round(Number(formData.harga) / 12).toLocaleString("id-ID")} / lusin &nbsp;·&nbsp; Rp {Math.round(Number(formData.harga) / 144).toLocaleString("id-ID")} / pcs</>
                    )}
                    {formData.satuanHarga === "lusin" && (
                      <>= Rp {Math.round(Number(formData.harga) / 12).toLocaleString("id-ID")} / pcs &nbsp;·&nbsp; Rp {(Number(formData.harga) * 12).toLocaleString("id-ID")} / gross</>
                    )}
                  </p>
                )}
              </div>
              )}

              {formData.hasVariants && (
                <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3">
                  <p className="text-[11px] font-semibold text-amber-700">💡 Produk ini memakai variasi — harga ditentukan per variasi di bawah, jadi tidak perlu mengisi harga produk utama.</p>
                </div>
              )}
              {!isAdmin && <label className="flex items-center gap-2 text-sm font-bold text-pink-700">
                <input type="checkbox" checked={made} onChange={e=>setMade(e.target.checked)}/>
                Dibuat sesuai pesanan (MTO)
              </label>}
              {made ? isAdmin ? <p>Produk MTO · Waktu produksi diatur Owner</p> :
                <ProductionFields scope="Produk" value={config} onChange={v=>setConfig({...config,...v})}/>
                : (<div className="w-full">
                <label className="block text-xs font-bold text-slate-500 mb-1 uppercase">Stok (dalam satuan {formData.satuanHarga})</label>
                <input type="number" required value={formData.stok} onChange={(e) => setFormData({ ...formData, stok: e.target.value })} className="w-full border border-slate-200 rounded-xl px-4 py-3 outline-none focus:border-pink-500 text-sm font-bold text-slate-700" placeholder="0" />
              </div>)}

              {/* BARCODE */}
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1 uppercase">Barcode (Opsional)</label>
                <input
                  type="text"
                  value={formData.barcode}
                  onChange={(e) => setFormData({ ...formData, barcode: e.target.value })}
                  placeholder="Kosongkan untuk auto-generate"
                  disabled={isEdit && isAdmin}
                  className={`w-full border rounded-xl px-4 py-3 outline-none text-sm font-bold font-mono text-slate-700 ${isEdit && isAdmin ? 'bg-slate-100 border-slate-200 text-slate-500 cursor-not-allowed' : 'border-slate-200 focus:border-pink-500'}`}
                />
                {!(isEdit && isAdmin) && <p className="text-[10px] text-slate-400 mt-1 italic">Jika dikosongkan, sistem otomatis membuat kode acak unik.</p>}
              </div>

              {/* VARIASI SECTION — terkunci untuk Admin saat edit (variasi memuat harga) */}
              <div className="pt-4 mt-6 border-t border-slate-100">
                <label className={`flex items-center gap-3 mb-4 ${isEdit && isAdmin ? "cursor-not-allowed opacity-60" : "cursor-pointer"}`}>
                  <input
                    type="checkbox"
                    checked={formData.hasVariants}
                    disabled={isEdit && isAdmin}
                    onChange={(e) => setFormData({
                      ...formData,
                      hasVariants: e.target.checked,
                      variants: e.target.checked ? formData.variants : []
                    })}
                    className="w-5 h-5 rounded border-2 border-slate-300 cursor-pointer accent-pink-500"
                  />
                  <span className="text-sm font-bold text-slate-700">Tambahkan Variasi (Ukuran/Warna)</span>
                  {isEdit && isAdmin && <span className="text-[11px] font-semibold text-red-400">(hanya Owner yang dapat mengubah variasi)</span>}
                </label>

                {formData.hasVariants && (
                  <fieldset disabled={isEdit && isAdmin} className="min-w-0 space-y-3 rounded-2xl border border-pink-100 bg-pink-50/50 p-3 disabled:opacity-60">
                    {/* HARGA UNTUK SEMUA VARIASI (jika harga sama, beda warna saja) */}
                    <div className="rounded-xl bg-white border border-amber-200 p-3">
                      <label className="block text-[11px] font-bold text-amber-700 mb-1.5">⚡ Harga sama untuk semua variasi?</label>
                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          type="number"
                          value={bulkVariantPrice}
                          onChange={(e) => setBulkVariantPrice(e.target.value)}
                          placeholder="Masukkan harga sekali..."
                          className="min-w-0 w-full sm:flex-1 border border-slate-200 rounded-lg px-3 py-2 outline-none focus:border-amber-400 text-sm font-semibold text-slate-700"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (!bulkVariantPrice) return;
                            const harga = Number(bulkVariantPrice);
                            setFormData({
                              ...formData,
                              variants: formData.variants.map((v) => ({ ...v, priceModifier: harga })),
                            });
                          }}
                          className="w-full sm:w-auto px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white rounded-lg font-bold text-xs whitespace-nowrap transition-colors shrink-0"
                        >
                          Terapkan ke Semua
                        </button>
                      </div>
                      <p className="text-[10px] text-slate-400 mt-1">Isi nama variasi dulu di bawah, lalu klik &quot;Terapkan ke Semua&quot;.</p>
                    </div>

                    <p className="text-[11px] font-medium text-slate-500">Pilih satu foto tiap variasi. Jika kosong, foto utama akan digunakan.</p>
                    {formData.variants.map((variant, idx) => (
                      <div key={variant.id ?? `baru-${idx}`}>
                      <div className="flex items-center gap-2 rounded-xl border border-pink-100 bg-white p-2">
                        <FormFotoVarian foto={variant.foto} nama={variant.name || String(idx + 1)} galeri={galeri}
                          onBusy={setMemprosesFoto}
                          onChange={foto => setFormData(prev => ({
                            ...prev, variants: prev.variants.map((v, i) => i === idx ? { ...v, foto } : v),
                          }))}
                        />
                        <div className="grid min-w-0 flex-1 gap-1.5">
                          <input
                            type="text"
                            value={variant.name}
                            aria-label={`Nama variasi ${idx + 1}`}
                            onChange={e => setFormData({ ...formData, variants: formData.variants.map((v, i) => i === idx ? { ...v, name: e.target.value } : v) })}
                            placeholder="Nama variasi"
                            className="min-w-0 w-full rounded-lg border border-slate-200 px-2 py-2 text-sm font-semibold text-slate-700 outline-none focus:border-pink-500"
                          />
                          <input
                            type="number"
                            value={variant.priceModifier ?? ""}
                            aria-label={`Harga variasi ${idx + 1}`}
                            onChange={e => setFormData({ ...formData, variants: formData.variants.map((v, i) => i === idx ? { ...v, priceModifier: e.target.value ? Number(e.target.value) : null } : v) })}
                            placeholder="Harga (Rp)"
                            className="min-w-0 w-full rounded-lg border border-slate-200 px-2 py-2 text-sm font-semibold text-slate-700 outline-none focus:border-pink-500"
                          />
                        </div>
                        <button
                          type="button"
                          aria-label={`Hapus variasi ${idx + 1}`}
                          onClick={() => setFormData({ ...formData, variants: formData.variants.filter((_, i) => i !== idx) })}
                          className="rounded-lg p-1.5 text-red-500 hover:bg-red-50"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                      {made && !isAdmin && <ProductionFields scope="Variasi" value={variant}
                        onChange={v=>setFormData(prev=>({...prev,variants:prev.variants.map((item,i)=>i===idx ? {...item,...v} : item)}))}/>}
                      </div>
                    ))}

                    <button
                      type="button"
                      onClick={() => {
                        setFormData({
                          ...formData,
                          variants: [...formData.variants, { name: "", priceModifier: null }]
                        });
                      }}
                      className="w-full py-2.5 bg-white border-2 border-dashed border-pink-300 rounded-lg font-bold text-pink-600 hover:bg-pink-50 transition-colors flex items-center justify-center gap-2 text-sm"
                    >
                      <Plus size={16} /> Tambah Variasi
                    </button>
                  </fieldset>
                )}
              </div>
              </fieldset>
            </form>

            <div className="border-t border-slate-100 p-6 flex gap-3 flex-shrink-0 bg-white">
              <button type="button" disabled={sibuk} onClick={() => setIsModalOpen(false)} className="flex-1 py-3.5 bg-slate-100 hover:bg-slate-200 rounded-xl font-bold text-sm text-slate-600 transition-colors">Batal</button>
              <button type="submit" form="produk-form" disabled={sibuk} className="flex-1 py-3.5 bg-pink-600 hover:bg-pink-700 text-white rounded-xl font-bold text-sm flex justify-center items-center gap-2 shadow-lg shadow-pink-200 transition-all disabled:opacity-50">
                {isSaving && <Flower2 size={18} className="animate-spin" />}
                {memprosesFoto ? "Memproses foto…" : isSaving ? "Menyimpan..." : "Simpan Data"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* POP-UP ZOOM LIGHTBOX */}
      {zoomData && (
        <div
          className="fixed inset-0 bg-black/90 z-[100] flex items-center justify-center p-6 backdrop-blur-sm"
          onClick={() => setZoomData(undefined)}
        >
          <div
            className="relative bg-white p-6 md:p-8 rounded-3xl max-w-sm md:max-w-md w-full flex flex-col items-center shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-full flex justify-between items-center mb-6">
              <h3 className="font-bold text-slate-800 text-xl truncate pr-4">{zoomData.title}</h3>
              <button onClick={() => setZoomData(undefined)} className="text-slate-400 hover:text-red-500 bg-slate-100 hover:bg-red-50 p-2 rounded-full transition-colors">
                <X size={24} />
              </button>
            </div>

            {zoomData.type === 'foto' ? (
              <div className="relative h-[min(55dvh,380px)] w-full overflow-hidden rounded-2xl bg-slate-50">
                <GaleriProduk produk={zoomData.produk} awal={zoomData.awal} mode="kasir" />
              </div>
            ) : (
              <div className="bg-white p-6 md:p-10 rounded-2xl w-full flex flex-col items-center justify-center border border-slate-200">
                <Barcode value={zoomData.content} width={2.5} height={120} displayValue={false} background="transparent" />
                <p className="mt-6 font-bold text-2xl tracking-[8px] text-slate-800 font-mono">{zoomData.content}</p>
                <p className="text-xs text-slate-400 mt-3 uppercase font-bold tracking-widest text-center">Scan kode ini di halaman Kasir</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
