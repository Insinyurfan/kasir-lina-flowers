// Sambungan ke printer termal Bluetooth lewat Web Bluetooth.
//
// Konfigurasi disimpan PER PERANGKAT (localStorage), bukan per akun: printer
// menempel pada HP kasir, bukan pada siapa yang login. Menyimpannya di basis
// data akan membuat printer kasir A "bocor" ke perangkat kasir B.
// Lihat design.md keputusan 6.
//
// Tipe Web Bluetooth dideklarasikan di sini, bukan lewat @types/web-bluetooth,
// karena perubahan ini sengaja tidak menambah dependensi npm.

import { susunCetakanGambar, type DataGambar } from "@/lib/escposTermal";

// ===== Tipe minimal Web Bluetooth =====

type SifatKarakteristik = { write?: boolean; writeWithoutResponse?: boolean };

type KarakteristikBT = {
  uuid: string;
  properties: SifatKarakteristik;
  writeValue?: (data: BufferSource) => Promise<void>;
  writeValueWithResponse?: (data: BufferSource) => Promise<void>;
  writeValueWithoutResponse?: (data: BufferSource) => Promise<void>;
};

type LayananBT = { uuid: string; getCharacteristics: () => Promise<KarakteristikBT[]> };

type ServerGATT = {
  connected: boolean;
  connect: () => Promise<ServerGATT>;
  disconnect: () => void;
  getPrimaryServices: () => Promise<LayananBT[]>;
};

type PerangkatBT = {
  id: string;
  name?: string;
  gatt?: ServerGATT;
  addEventListener: (tipe: string, dengar: () => void) => void;
  removeEventListener: (tipe: string, dengar: () => void) => void;
};

type BluetoothAPI = {
  getAvailability?: () => Promise<boolean>;
  getDevices?: () => Promise<PerangkatBT[]>;
  requestDevice: (opsi: { acceptAllDevices?: boolean; optionalServices?: string[] }) => Promise<PerangkatBT>;
};

const ambilBluetooth = (): BluetoothAPI | null => {
  if (typeof navigator === "undefined") return null;
  const bt = (navigator as Navigator & { bluetooth?: BluetoothAPI }).bluetooth;
  return bt ?? null;
};

// ===== Galat yang bisa dibedakan =====
//
// Pemanggil perlu membedakan "kasir membatalkan" dari "printer mati" dari
// "printer tidak dikenali" — masing-masing butuh kalimat berbeda di layar.

export type KodePrinter =
  | "tidak-didukung"
  | "radio-mati"
  | "dibatalkan"
  | "belum-dikonfigurasi"
  | "tidak-dikenali"
  | "tak-terjangkau"
  | "putus"
  | "sibuk";

export class GalatPrinter extends Error {
  kode: KodePrinter;
  constructor(kode: KodePrinter, pesan: string) {
    super(pesan);
    this.name = "GalatPrinter";
    this.kode = kode;
  }
}

// ===== Deteksi dukungan =====

export type Dukungan =
  | { didukung: false; alasan: "tidak-didukung" }
  | { didukung: true; radioHidup: boolean | null };

/**
 * Bedakan "peramban tidak punya Web Bluetooth" dari "radio Bluetooth sedang
 * mati". Dua keadaan ini butuh kalimat berbeda: menyuruh orang berganti
 * peramban padahal Bluetooth laptopnya cuma belum dinyalakan itu menyesatkan.
 *
 * Sengaja TIDAK menebak dari user agent — deteksi fitur selalu benar, termasuk
 * untuk peramban yang belum ada saat kode ini ditulis.
 */
export const periksaDukungan = async (): Promise<Dukungan> => {
  const bt = ambilBluetooth();
  if (!bt || typeof bt.requestDevice !== "function") {
    return { didukung: false, alasan: "tidak-didukung" };
  }
  if (typeof bt.getAvailability !== "function") {
    // Ada Web Bluetooth tapi tidak bisa ditanya soal radionya.
    return { didukung: true, radioHidup: null };
  }
  try {
    return { didukung: true, radioHidup: await bt.getAvailability() };
  } catch {
    return { didukung: true, radioHidup: null };
  }
};

// ===== Penyimpanan pilihan (per perangkat) =====

const KUNCI = "lina.printerTermal";

export type PrinterTersimpan = { id: string; nama: string };

export const bacaPrinterTersimpan = (): PrinterTersimpan | null => {
  if (typeof localStorage === "undefined") return null;
  try {
    const mentah = localStorage.getItem(KUNCI);
    if (!mentah) return null;
    const data = JSON.parse(mentah) as Partial<PrinterTersimpan>;
    if (!data?.id) return null;
    return { id: String(data.id), nama: String(data.nama || "Printer termal") };
  } catch {
    // Penyimpanan bisa diblokir (mode penyamaran, setelan situs). Anggap saja
    // belum ada printer — jangan sampai halaman gagal render karenanya.
    return null;
  }
};

const simpanPrinter = (p: PrinterTersimpan) => {
  if (typeof localStorage === "undefined") return;
  try {
    localStorage.setItem(KUNCI, JSON.stringify(p));
  } catch {
    /* diabaikan: cetak tetap jalan untuk sesi ini */
  }
  beritahuPrinter();
};

export const lupakanPrinter = () => {
  if (typeof localStorage === "undefined") return;
  try {
    localStorage.removeItem(KUNCI);
  } catch {
    /* diabaikan */
  }
  beritahuPrinter();
  putuskan();
};

// ===== Berlangganan keadaan =====
//
// Pilihan printer dan status sambungan hidup DI LUAR React: satu di
// localStorage, satu di tumpukan Bluetooth. Keduanya disajikan sebagai
// external store supaya komponen memakai useSyncExternalStore, bukan menyalin
// keadaan ke useState lewat efek — pola yang justru dilarang lint proyek ini
// dan rawan tidak sinkron.

let cachePrinter: PrinterTersimpan | null | undefined;
const pendengarPrinter = new Set<() => void>();
const pendengarStatus = new Set<() => void>();

function beritahuPrinter() {
  // Buang cache dulu: snapshot HARUS stabil antar panggilan, kalau tidak React
  // menganggapnya selalu berubah dan render tanpa henti.
  cachePrinter = undefined;
  for (const fn of pendengarPrinter) fn();
}

function beritahuStatus() {
  for (const fn of pendengarStatus) fn();
}

export const langgananPrinter = (fn: () => void): (() => void) => {
  pendengarPrinter.add(fn);
  return () => {
    pendengarPrinter.delete(fn);
  };
};

export const snapshotPrinter = (): PrinterTersimpan | null => {
  if (cachePrinter === undefined) cachePrinter = bacaPrinterTersimpan();
  return cachePrinter;
};

/** Saat render di server tidak ada localStorage — selalu "belum ada printer". */
export const snapshotPrinterServer = (): PrinterTersimpan | null => null;

export const langgananStatus = (fn: () => void): (() => void) => {
  pendengarStatus.add(fn);
  let bersihkan = () => {};
  if (typeof window !== "undefined") {
    // Printer bisa dimatikan atau menjauh tanpa memberi tahu siapa pun, jadi
    // status tetap diperiksa berkala — tapi berhenti saat tab tak terlihat.
    const jam = window.setInterval(() => {
      if (document.visibilityState === "visible") fn();
    }, 2000);
    window.addEventListener("focus", fn);
    bersihkan = () => {
      window.clearInterval(jam);
      window.removeEventListener("focus", fn);
    };
  }
  return () => {
    pendengarStatus.delete(fn);
    bersihkan();
  };
};

export const snapshotStatus = (): boolean => sedangTersambung();

export const snapshotStatusServer = (): boolean => false;

// ===== Menyambung =====

// UUID layanan yang lazim dipakai printer termal pasaran. Wajib didaftarkan:
// dengan acceptAllDevices, layanan yang tidak disebut di optionalServices tetap
// tidak bisa diakses meski perangkatnya sudah terpilih.
// Pasangan layanan → karakteristik DATA yang dikenal, berurutan menurut
// keandalan. Urutan ini penting: printer termal lazim mengekspos beberapa
// layanan sekaligus, dan sebagian di antaranya saluran perintah/konfigurasi,
// bukan saluran cetak. Mengambil begitu saja karakteristik pertama yang bisa
// ditulisi berbahaya, karena urutan penelusuran GATT BERBEDA antar platform —
// Chrome di Windows dan di Android tidak menjamin urutan yang sama. Data struk
// yang nyasar ke saluran perintah membuat printer masuk mode diagnostik
// (hex dump) dan memuntahkan byte mentah sepanjang gulungan kertas.
const SALURAN_PRINTER: { layanan: string; tulis: string[] }[] = [
  // Paling umum: Goojprt, Zjiang, Rongta, dan sebagian besar printer saku.
  { layanan: "000018f0-0000-1000-8000-00805f9b34fb", tulis: ["00002af1-0000-1000-8000-00805f9b34fb"] },
  { layanan: "0000ff00-0000-1000-8000-00805f9b34fb", tulis: ["0000ff02-0000-1000-8000-00805f9b34fb"] },
  {
    layanan: "49535343-fe7d-4ae5-8fa9-9fafd205e455", // Microchip/ISSC
    tulis: ["49535343-8841-43f4-a8d4-ecbe34729bb3", "49535343-aca3-481c-91ec-d85e28a60318"],
  },
  { layanan: "0000ffe0-0000-1000-8000-00805f9b34fb", tulis: ["0000ffe1-0000-1000-8000-00805f9b34fb"] }, // HM-10
  { layanan: "0000ff80-0000-1000-8000-00805f9b34fb", tulis: ["0000ff82-0000-1000-8000-00805f9b34fb"] },
  { layanan: "0000fee7-0000-1000-8000-00805f9b34fb", tulis: ["0000fec7-0000-1000-8000-00805f9b34fb"] },
  { layanan: "6e400001-b5a3-f393-e0a9-e50e24dcca9e", tulis: ["6e400002-b5a3-f393-e0a9-e50e24dcca9e"] }, // Nordic UART
];

const LAYANAN_PRINTER = SALURAN_PRINTER.map((x) => x.layanan);

let perangkatAktif: PerangkatBT | null = null;
let tulisAktif: KarakteristikBT | null = null;
let sedangMencetak = false;

const lupakanSambungan = () => {
  perangkatAktif = null;
  tulisAktif = null;
  beritahuStatus();
};

export const putuskan = () => {
  try {
    perangkatAktif?.gatt?.disconnect();
  } catch {
    /* diabaikan */
  }
  lupakanSambungan();
};

export const sedangTersambung = (): boolean => Boolean(perangkatAktif?.gatt?.connected && tulisAktif);

const bisaDitulis = (k: KarakteristikBT) => Boolean(k.properties?.write || k.properties?.writeWithoutResponse);

/**
 * Pilih karakteristik DATA printer.
 *
 * Dua lintasan, sengaja tidak asal ambil yang pertama ketemu:
 *   1. Cari pasangan layanan+karakteristik yang memang dikenal sebagai saluran
 *      cetak, mengikuti urutan SALURAN_PRINTER.
 *   2. Baru sesudah itu, karakteristik apa pun yang bisa ditulisi di dalam
 *      layanan yang dikenal.
 *
 * Lintasan pertama membuat hasilnya sama di Windows maupun Android, terlepas
 * dari urutan penelusuran GATT masing-masing platform.
 */
const cariKarakteristikTulis = async (server: ServerGATT): Promise<KarakteristikBT> => {
  let layanan: LayananBT[] = [];
  try {
    layanan = await server.getPrimaryServices();
  } catch {
    throw new GalatPrinter("tidak-dikenali", "Layanan printer tidak bisa dibaca.");
  }

  const perLayanan = new Map<string, KarakteristikBT[]>();
  for (const l of layanan) {
    try {
      perLayanan.set(l.uuid.toLowerCase(), await l.getCharacteristics());
    } catch {
      /* layanan ini dilewati */
    }
  }

  // Lintasan 1 — pasangan yang dikenal.
  for (const saluran of SALURAN_PRINTER) {
    const daftar = perLayanan.get(saluran.layanan);
    if (!daftar) continue;
    for (const uuidTulis of saluran.tulis) {
      const cocok = daftar.find((k) => k.uuid.toLowerCase() === uuidTulis && bisaDitulis(k));
      if (cocok) return cocok;
    }
  }

  // Lintasan 2 — apa pun yang bisa ditulisi, tetap di dalam layanan yang dikenal.
  for (const saluran of SALURAN_PRINTER) {
    const daftar = perLayanan.get(saluran.layanan);
    const cocok = daftar?.find(bisaDitulis);
    if (cocok) return cocok;
  }

  throw new GalatPrinter(
    "tidak-dikenali",
    "Perangkat ini tersambung tapi tidak punya jalur tulis printer. Pastikan yang dipilih memang printer termalnya, bukan perangkat Bluetooth lain."
  );
};

const pasangPendengarPutus = (perangkat: PerangkatBT) => {
  const saatPutus = () => {
    lupakanSambungan();
  };
  try {
    perangkat.addEventListener("gattserverdisconnected", saatPutus);
  } catch {
    /* diabaikan */
  }
};

const sambungkanPerangkat = async (perangkat: PerangkatBT): Promise<void> => {
  if (!perangkat.gatt) {
    throw new GalatPrinter("tidak-dikenali", "Perangkat ini tidak mendukung GATT.");
  }
  let server: ServerGATT;
  try {
    server = await perangkat.gatt.connect();
  } catch {
    throw new GalatPrinter(
      "tak-terjangkau",
      "Printer tidak bisa dihubungi. Pastikan printer menyala, berada dekat, dan sudah dipasangkan di setelan Bluetooth perangkat."
    );
  }
  tulisAktif = await cariKarakteristikTulis(server);
  perangkatAktif = perangkat;
  pasangPendengarPutus(perangkat);
  beritahuStatus();
};

/**
 * Tampilkan pemilih perangkat, sambungkan, lalu simpan pilihannya.
 * Harus dipanggil dari gestur pengguna (klik tombol).
 */
export const pilihDanSimpanPrinter = async (): Promise<PrinterTersimpan> => {
  const bt = ambilBluetooth();
  if (!bt) throw new GalatPrinter("tidak-didukung", "Peramban ini tidak mendukung Web Bluetooth.");

  let perangkat: PerangkatBT;
  try {
    perangkat = await bt.requestDevice({ acceptAllDevices: true, optionalServices: LAYANAN_PRINTER });
  } catch (e) {
    // Menutup pemilih tanpa memilih apa pun BUKAN galat yang perlu diteriakkan.
    if (e instanceof DOMException && (e.name === "NotFoundError" || e.name === "AbortError")) {
      throw new GalatPrinter("dibatalkan", "Pemilihan printer dibatalkan.");
    }
    throw new GalatPrinter("tak-terjangkau", "Tidak bisa membuka daftar perangkat Bluetooth.");
  }

  await sambungkanPerangkat(perangkat);
  const tersimpan: PrinterTersimpan = { id: perangkat.id, nama: perangkat.name || "Printer termal" };
  simpanPrinter(tersimpan);
  return tersimpan;
};

/**
 * Pastikan ada sambungan siap pakai.
 *
 * Urutannya: sambungan yang masih hidup → perangkat yang izinnya sudah
 * diberikan (`getDevices()`, tanpa dialog) → pemilih perangkat sebagai jalan
 * mundur. `getDevices()` tidak merata dukungannya, jadi jalan mundur itu wajib
 * ada; karena cetak selalu dipicu klik, syarat gestur pengguna tetap terpenuhi.
 */
export const siapkanSambungan = async (opsi?: { bolehMintaIzin?: boolean }): Promise<void> => {
  if (sedangTersambung()) return;

  const bt = ambilBluetooth();
  if (!bt) throw new GalatPrinter("tidak-didukung", "Peramban ini tidak mendukung Web Bluetooth.");

  const tersimpan = bacaPrinterTersimpan();
  if (!tersimpan) {
    throw new GalatPrinter("belum-dikonfigurasi", "Belum ada printer yang dikonfigurasi di perangkat ini.");
  }

  // Perangkat yang sama mungkin masih kita pegang, hanya sambungannya putus.
  if (perangkatAktif && perangkatAktif.id === tersimpan.id) {
    await sambungkanPerangkat(perangkatAktif);
    return;
  }

  if (typeof bt.getDevices === "function") {
    try {
      const daftar = await bt.getDevices();
      const cocok = daftar.find((d) => d.id === tersimpan.id);
      if (cocok) {
        await sambungkanPerangkat(cocok);
        return;
      }
    } catch {
      /* lanjut ke jalan mundur */
    }
  }

  if (opsi?.bolehMintaIzin === false) {
    throw new GalatPrinter("tak-terjangkau", "Printer tersimpan tidak ditemukan tanpa memilih ulang.");
  }

  // Jalan mundur: minta pilih lagi. Nama yang tersimpan membantu kasir tahu
  // mana yang harus dipilih.
  await pilihDanSimpanPrinter();
};

// ===== Pengiriman berpotong =====

const jeda = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Apakah karakteristik ini mendukung tulis BERBALASAN (ada tanda terima). */
const punyaBalasan = (k: KarakteristikBT) =>
  Boolean(k.properties?.write) &&
  (typeof k.writeValueWithResponse === "function" || typeof k.writeValue === "function");

/**
 * Kirim satu potong.
 *
 * Tulis BERBALASAN diutamakan, meski lebih lambat. Tulis tanpa-balasan tidak
 * punya kendali aliran maupun tanda terima: bila penyangga printer penuh atau
 * potongannya melebihi MTU, paketnya HILANG DIAM-DIAM — tidak ada galat yang
 * bisa ditangkap. Satu potong yang hilang menggeser seluruh aliran byte,
 * sehingga sisa data gambar dibaca printer sebagai perintah dan bisa
 * menjerumuskannya ke mode diagnostik. Untuk struk, benar jauh lebih penting
 * daripada cepat.
 */
const tulisSatuPotong = async (k: KarakteristikBT, potong: Uint8Array): Promise<void> => {
  // Salin ke buffer sendiri: sebagian implementasi menahan referensi ke memori
  // yang dikirim, dan subarray() berbagi buffer dengan seluruh cetakan.
  const data = new Uint8Array(potong);
  if (punyaBalasan(k)) {
    if (typeof k.writeValueWithResponse === "function") {
      await k.writeValueWithResponse(data);
      return;
    }
    await k.writeValue!(data);
    return;
  }
  if (typeof k.writeValueWithoutResponse === "function") {
    await k.writeValueWithoutResponse(data);
    return;
  }
  if (typeof k.writeValue === "function") {
    await k.writeValue(data);
    return;
  }
  throw new GalatPrinter("tidak-dikenali", "Karakteristik printer tidak bisa ditulisi.");
};

/**
 * Kirim byte ke printer dalam potongan.
 *
 * Ukuran potong menurun sendiri (512 → 256 → … → 20) bila penulisan ditolak,
 * karena batas MTU berbeda-beda antar perangkat. Lebih baik lambat daripada
 * gagal total.
 */
export const kirimBytes = async (bytes: Uint8Array): Promise<void> => {
  if (!tulisAktif) throw new GalatPrinter("putus", "Sambungan printer tidak siap.");

  // Tanpa balasan, kegagalan tidak terlihat — jadi mulai dari potongan yang
  // aman untuk MTU kecil dan beri jeda lebih panjang. Dengan balasan, potongan
  // besar aman karena penulisan yang gagal melempar galat dan bisa diturunkan.
  const berbalasan = punyaBalasan(tulisAktif);
  const ukuranDicoba = berbalasan ? [512, 256, 128, 64, 20] : [182, 128, 64, 20];
  const jedaPotong = berbalasan ? 0 : 14;
  let mulaiDari = 0;

  for (let i = 0; i < ukuranDicoba.length; i++) {
    const ukuran = ukuranDicoba[i];
    try {
      for (let posisi = mulaiDari; posisi < bytes.length; posisi += ukuran) {
        if (!perangkatAktif?.gatt?.connected) {
          throw new GalatPrinter("putus", "Sambungan ke printer terputus di tengah cetak.");
        }
        await tulisSatuPotong(tulisAktif, bytes.subarray(posisi, Math.min(posisi + ukuran, bytes.length)));
        mulaiDari = posisi + ukuran;
        // Tulis berbalasan sudah menunggu tanda terima, jadi tidak perlu jeda
        // tambahan. Tanpa balasan, jeda inilah satu-satunya rem yang ada.
        if (jedaPotong > 0) await jeda(jedaPotong);
      }
      return;
    } catch (e) {
      if (e instanceof GalatPrinter) throw e;
      // Potongan terlalu besar untuk MTU perangkat ini: coba lagi lebih kecil,
      // mulai dari byte yang belum terkirim.
      if (i === ukuranDicoba.length - 1) {
        throw new GalatPrinter("putus", "Cetakan gagal dikirim ke printer.");
      }
    }
  }
};

// ===== Mencetak =====

/**
 * Cetak satu gambar. Hanya satu cetakan boleh berjalan pada satu waktu: GATT
 * tidak punya antrean, dan dua rentetan tulis yang tumpang tindih menghasilkan
 * kertas berisi cetakan tercampur (design.md keputusan 10).
 */
export const cetakGambar = async (gambar: DataGambar): Promise<void> => {
  if (sedangMencetak) {
    throw new GalatPrinter("sibuk", "Masih ada cetakan yang sedang berjalan.");
  }
  sedangMencetak = true;
  try {
    await siapkanSambungan();
    await kirimBytes(susunCetakanGambar(gambar));
  } finally {
    sedangMencetak = false;
  }
};

export const adaCetakanBerjalan = (): boolean => sedangMencetak;

/** Pesan siap pakai untuk ditampilkan ke kasir. */
export const pesanGalat = (e: unknown): string => {
  if (e instanceof GalatPrinter) return e.message;
  if (e instanceof Error && e.message) return e.message;
  return "Cetakan gagal dikirim ke printer.";
};
