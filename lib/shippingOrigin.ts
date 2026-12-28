export type ShippingOriginInput = {
  name: string;
  contactName: string;
  phone: string;
  address: string;
  province: string;
  city: string;
  district: string;
  postalCode: string;
  latitude: number | null;
  longitude: number | null;
  pickupNotes: string | null;
  active: boolean;
  isDefault: boolean;
};

export class OriginInputError extends Error {
  constructor(message: string) { super(message); }
}

const object = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const allowed = new Set(["id", "version", "name", "contactName", "phone", "address", "province", "city",
  "district", "postalCode", "latitude", "longitude", "pickupNotes", "active", "isDefault"]);
const textField = (value: unknown, label: string, limit: number) => {
  if (typeof value !== "string") throw new OriginInputError(`${label} wajib diisi.`);
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > limit || /[\u0000-\u001f\u007f]/.test(trimmed)) {
    throw new OriginInputError(`${label} wajib diisi dengan teks sah, maksimal ${limit} karakter.`);
  }
  return trimmed;
};
const coordinate = (value: unknown, label: string, min: number, max: number) => {
  if (value === null) return null;
  if (typeof value !== "number" || !Number.isFinite(value) || value < min || value > max) {
    throw new OriginInputError(`${label} harus angka dalam rentang ${min} sampai ${max}.`);
  }
  return value;
};

export function readShippingOriginInput(value: unknown, mode: "create" | "update"):
  ShippingOriginInput & { id?: number; version?: number } {
  if (!object(value) || Object.keys(value).some(key => !allowed.has(key))) {
    throw new OriginInputError("Kolom asal pengiriman tidak sah.");
  }
  if (mode === "create" && ("id" in value || "version" in value)) {
    throw new OriginInputError("ID atau versi belum boleh diisi saat membuat lokasi.");
  }
  let id: number | undefined;
  let version: number | undefined;
  if (mode === "update") {
    if (typeof value.id !== "number" || !Number.isSafeInteger(value.id) || value.id <= 0 ||
      typeof value.version !== "number" || !Number.isSafeInteger(value.version) || value.version < 0) {
      throw new OriginInputError("ID atau versi lokasi tidak sah.");
    }
    id = value.id;
    version = value.version;
  }
  const phone = textField(value.phone, "Telepon operasional", 20);
  if (!/^\+?[0-9]{8,15}$/.test(phone)) throw new OriginInputError("Telepon operasional harus 8–15 digit.");
  const postalCode = textField(value.postalCode, "Kode pos", 5);
  if (!/^\d{5}$/.test(postalCode)) throw new OriginInputError("Kode pos harus 5 digit.");
  const latitude = coordinate(value.latitude, "Latitude", -90, 90);
  const longitude = coordinate(value.longitude, "Longitude", -180, 180);
  if ((latitude === null) !== (longitude === null)) {
    throw new OriginInputError("Latitude dan longitude harus diisi bersama.");
  }
  if (typeof value.active !== "boolean" || typeof value.isDefault !== "boolean" ||
    (value.isDefault && !value.active)) throw new OriginInputError("Status aktif/default lokasi tidak sah.");
  let pickupNotes: string | null = null;
  if (value.pickupNotes !== null && value.pickupNotes !== "" && value.pickupNotes !== undefined) {
    pickupNotes = textField(value.pickupNotes, "Catatan penjemputan", 500);
  }
  return {
    ...(id !== undefined && { id }), ...(version !== undefined && { version }),
    name: textField(value.name, "Nama lokasi", 120),
    contactName: textField(value.contactName, "Nama kontak", 120),
    phone,
    address: textField(value.address, "Alamat lengkap", 500),
    province: textField(value.province, "Provinsi", 120),
    city: textField(value.city, "Kota/kabupaten", 120),
    district: textField(value.district, "Kecamatan", 120),
    postalCode,
    latitude, longitude, pickupNotes,
    active: value.active, isDefault: value.isDefault,
  };
}
