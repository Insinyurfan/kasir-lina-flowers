export type RetailDestinationDraft = {
  recipientName: string;
  phone: string;
  address: string;
  province: string;
  city: string;
  district: string;
  postalCode: string;
  latitude: string;
  longitude: string;
};

export type RetailDestination = Omit<RetailDestinationDraft, "latitude" | "longitude"> & {
  latitude: number;
  longitude: number;
};

export const emptyRetailDestination: RetailDestinationDraft = {
  recipientName: "", phone: "", address: "", province: "", city: "", district: "",
  postalCode: "", latitude: "", longitude: "",
};

const lengths: Record<keyof Omit<RetailDestinationDraft, "latitude" | "longitude">, [string, number, number]> = {
  recipientName: ["Nama penerima", 2, 120],
  phone: ["Nomor telepon", 8, 20],
  address: ["Alamat lengkap", 5, 500],
  province: ["Provinsi", 2, 120],
  city: ["Kota/kabupaten", 2, 120],
  district: ["Kecamatan", 2, 120],
  postalCode: ["Kode pos", 5, 5],
};
const textKeys = Object.keys(lengths) as (keyof typeof lengths)[];
const allowed = new Set<keyof RetailDestinationDraft>([...textKeys, "latitude", "longitude"]);
const object = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);

export function readRetailShippingDestination(input: unknown):
  | { ok: true; value: RetailDestination }
  | { ok: false; errors: string[] } {
  if (!object(input) || Object.keys(input).some(key => !allowed.has(key as keyof RetailDestinationDraft))) {
    return { ok: false, errors: ["Data tujuan pengiriman tidak sah."] };
  }
  const errors: string[] = [];
  const text = {} as Omit<RetailDestinationDraft, "latitude" | "longitude">;
  for (const key of textKeys) {
    const raw = input[key];
    const [label, min, max] = lengths[key];
    if (typeof raw !== "string") { errors.push(`${label} harus diisi.`); continue; }
    const value = raw.trim();
    if (value.length < min || value.length > max) errors.push(`${label} harus ${min}–${max} karakter.`);
    text[key] = value;
  }
  if (text.phone && !/^\+?[0-9]{8,15}$/.test(text.phone)) errors.push("Nomor telepon harus 8–15 digit, dengan + opsional di awal.");
  if (text.postalCode && !/^\d{5}$/.test(text.postalCode)) errors.push("Kode pos harus tepat 5 digit.");

  const parseCoordinate = (raw: unknown, label: string, min: number, max: number): number | null => {
    if (typeof raw !== "string" || !raw.trim()) return null;
    const value = raw.trim();
    if (!/^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(value)) {
      errors.push(`${label} harus berupa angka desimal.`);
      return null;
    }
    const number = Number(value);
    if (!Number.isFinite(number) || number < min || number > max) {
      errors.push(`${label} di luar rentang bumi.`);
      return null;
    }
    return number;
  };
  const latitude = parseCoordinate(input.latitude, "Latitude", -90, 90);
  const longitude = parseCoordinate(input.longitude, "Longitude", -180, 180);
  if (latitude === null || longitude === null) errors.push("Titik tujuan membutuhkan latitude dan longitude yang sah.");
  if (errors.length) return { ok: false, errors: [...new Set(errors)] };
  return { ok: true, value: { ...text, latitude: latitude!, longitude: longitude! } };
}
