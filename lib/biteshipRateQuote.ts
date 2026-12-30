import type { PackageEstimate } from "./shippingPackage";

export type RateMode = "REGULAR" | "INSTANT";
export type RatePoint = { postalCode: string; latitude: number | null; longitude: number | null };
export type RateInput = {
  origin: RatePoint & { active: boolean };
  destination: RatePoint;
  packages: PackageEstimate;
  declaredValue: number;
};
export type RateOption = {
  courierCode: "sicepat" | "gojek" | "grab";
  courierName: string;
  serviceCode: string;
  serviceName: string;
  duration: string | null;
  price: number;
  currency: "IDR";
};
export type RateResult =
  | { status: "NOT_READY"; reasons: string[] }
  | { status: "UNAVAILABLE"; mode: RateMode }
  | { status: "NO_SERVICE"; mode: RateMode }
  | { status: "READY"; mode: RateMode; options: RateOption[] };

export type RateFetcher = (url: string, init: RequestInit) => Promise<Pick<Response, "ok" | "json">>;
type RequestItem = { name: string; value: number; weight: number; length: number; width: number; height: number; quantity: 1 };
type ProviderBody = {
  couriers: string;
  items: RequestItem[];
  origin_postal_code?: number;
  destination_postal_code?: number;
  origin_latitude?: number;
  origin_longitude?: number;
  destination_latitude?: number;
  destination_longitude?: number;
};
const object = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
const integer = (value: unknown, min: number, max: number): value is number =>
  typeof value === "number" && Number.isSafeInteger(value) && value >= min && value <= max;
const coordinate = (value: unknown, min: number, max: number): value is number =>
  typeof value === "number" && Number.isFinite(value) && value >= min && value <= max;
const postal = (value: unknown): value is string => typeof value === "string" && /^\d{5}$/.test(value);
const postalReady = (value: unknown): value is { postalCode: string } => object(value) && postal(value.postalCode);
const pointReady = (value: unknown): value is RatePoint => object(value) && postal(value.postalCode) &&
  coordinate(value.latitude, -90, 90) && coordinate(value.longitude, -180, 180);
const pointAbsent = (value: unknown): boolean => object(value) && value.latitude === null && value.longitude === null;

export function prepareBiteshipRateRequest(input: RateInput, mode: RateMode):
  | { status: "NOT_READY"; reasons: string[] }
  | { status: "READY"; body: ProviderBody } {
  const reasons: string[] = [];
  if (mode !== "REGULAR" && mode !== "INSTANT") reasons.push("Mode kurir tidak sah.");
  if (!object(input?.origin) || input.origin.active !== true ||
    (mode === "INSTANT" ? !pointReady(input.origin) :
      !postalReady(input.origin) || (!pointReady(input.origin) && !pointAbsent(input.origin)))) reasons.push("Asal pengiriman belum siap.");
  if (mode === "INSTANT" ? !pointReady(input?.destination) :
    !postalReady(input?.destination) || (!pointReady(input.destination) && !pointAbsent(input.destination))) {
    reasons.push(mode === "INSTANT" ? "Titik tujuan diperlukan untuk kurir instan." : "Tujuan pengiriman belum lengkap.");
  }
  if (!integer(input?.declaredValue, 1, 2_147_483_647)) reasons.push("Nilai barang belum sah.");
  const estimate = input?.packages;
  if (!estimate || estimate.status !== "READY" || !Array.isArray(estimate.parcels) || estimate.parcels.length !== 1 ||
    !integer(estimate.totalPieces, 1, 2_147_483_647)) reasons.push("Rencana satu paket terukur belum siap.");
  const parcel = estimate?.status === "READY" && estimate.parcels?.length === 1 ? estimate.parcels[0] : null;
  if (!parcel || !integer(parcel.physicalGrams, 1, 2_147_483_647) ||
    !integer(parcel.lengthMm, 1, 1_000_000) || !integer(parcel.widthMm, 1, 1_000_000) ||
    !integer(parcel.heightMm, 1, 1_000_000) || !Array.isArray(parcel.allocations) || !parcel.allocations.length ||
    typeof parcel.sourceVersion !== "string" || !parcel.sourceVersion) reasons.push("Berat atau ukuran luar paket belum sah.");
  if (reasons.length) return { status: "NOT_READY", reasons };
  const readyParcel = parcel!;
  const origin = input.origin;
  const destination = input.destination;
  const item: RequestItem = { name: "Paket Lina Flowers", value: input.declaredValue,
    weight: readyParcel.physicalGrams, length: readyParcel.lengthMm / 10,
    width: readyParcel.widthMm / 10, height: readyParcel.heightMm / 10, quantity: 1 };
  const body: ProviderBody = mode === "REGULAR"
    ? { couriers: "sicepat", origin_postal_code: Number(origin.postalCode),
      destination_postal_code: Number(destination.postalCode), items: [item] }
    : { couriers: "gojek,grab", origin_latitude: origin.latitude!, origin_longitude: origin.longitude!,
      destination_latitude: destination.latitude!, destination_longitude: destination.longitude!, items: [item] };
  return { status: "READY", body };
}

function parseOptions(value: unknown, mode: RateMode): RateOption[] | null {
  if (!object(value) || value.success !== true || !Array.isArray(value.pricing)) return null;
  const options: RateOption[] = [];
  const seen = new Set<string>();
  for (const raw of value.pricing) {
    if (!object(raw)) continue;
    const courierCode = raw.courier_code;
    if (courierCode !== "sicepat" && courierCode !== "gojek" && courierCode !== "grab") continue;
    if (mode === "REGULAR" ? courierCode !== "sicepat" : courierCode !== "gojek" && courierCode !== "grab") continue;
    if (mode === "REGULAR" ? raw.courier_service_code !== "reg" :
      raw.courier_service_code !== "instant" && !(courierCode === "grab" && raw.courier_service_code === "instant_car")) continue;
    if (!Array.isArray(raw.available_collection_method) || !raw.available_collection_method.includes("pickup") ||
      raw.currency !== "IDR" || !integer(raw.price, 0, 2_147_483_647) ||
      typeof raw.courier_name !== "string" || raw.courier_name.length > 80 || !raw.courier_name.trim() ||
      typeof raw.courier_service_name !== "string" || raw.courier_service_name.length > 80 || !raw.courier_service_name.trim() ||
      typeof raw.courier_service_code !== "string" || !/^[a-z0-9_]{1,40}$/.test(raw.courier_service_code)) continue;
    const key = `${courierCode}:${raw.courier_service_code}`;
    if (seen.has(key)) continue;
    seen.add(key);
    options.push({ courierCode, courierName: raw.courier_name.trim(), serviceCode: raw.courier_service_code,
      serviceName: raw.courier_service_name.trim(), duration: typeof raw.duration === "string" && raw.duration.length <= 80 ? raw.duration : null,
      price: raw.price, currency: "IDR" });
  }
  return options;
}

export async function quoteBiteshipRates(input: RateInput, mode: RateMode, apiKey: string | undefined,
  fetcher: RateFetcher = fetch): Promise<RateResult> {
  const prepared = prepareBiteshipRateRequest(input, mode);
  if (prepared.status === "NOT_READY") return prepared;
  if (!apiKey || !/^biteship_(?:test|live)\.[^\s\r\n]+$/.test(apiKey)) return { status: "UNAVAILABLE", mode };
  try {
    const response = await fetcher("https://api.biteship.com/v1/rates/couriers", {
      method: "POST", headers: { Authorization: apiKey, "Content-Type": "application/json" },
      body: JSON.stringify(prepared.body), cache: "no-store", signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) return { status: "UNAVAILABLE", mode };
    const options = parseOptions(await response.json(), mode);
    if (options === null) return { status: "UNAVAILABLE", mode };
    return options.length ? { status: "READY", mode, options } : { status: "NO_SERVICE", mode };
  } catch { return { status: "UNAVAILABLE", mode }; }
}
