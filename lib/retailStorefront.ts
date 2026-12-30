export type RetailOption = {
  id: number | null;
  name: string;
  photo: string | null;
  price: number;
  available: boolean;
  status: "AVAILABLE" | "PRE_ORDER" | "UNAVAILABLE";
  estimate: { min: number; max: number } | null;
};

export type RetailProduct = {
  id: number;
  slug: string;
  name: string;
  description: string | null;
  category: { name: string; slug: string } | null;
  photo: string | null;
  photos: string[];
  options: RetailOption[];
};

const record = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const nonempty = (v: unknown): v is string => typeof v === "string" && v.trim().length > 0;
const photo = (v: unknown): v is string | null => v === null || nonempty(v);
const positiveId = (v: unknown): v is number => typeof v === "number" && Number.isSafeInteger(v) && v > 0;

export function parseRetailCatalog(value: unknown): RetailProduct[] {
  if (!Array.isArray(value)) throw new Error("Data katalog retail tidak sesuai.");
  const slugs = new Set<string>();
  return value.map((item): RetailProduct => {
    if (!record(item) || !positiveId(item.id) || !nonempty(item.slug) || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(item.slug) ||
      !nonempty(item.name) || !(item.description === null || typeof item.description === "string") || !photo(item.photo) || !Array.isArray(item.photos) ||
      !item.photos.every(nonempty) || !Array.isArray(item.options) || item.options.length === 0 ||
      !(item.category === null || (record(item.category) && nonempty(item.category.name) && nonempty(item.category.slug))) ||
      slugs.has(item.slug)) throw new Error("Data katalog retail tidak sesuai.");
    slugs.add(item.slug);
    const options = item.options.map((option): RetailOption => {
      if (!record(option) || !(option.id === null || positiveId(option.id)) || !nonempty(option.name) || !photo(option.photo) ||
        typeof option.price !== "number" || !Number.isSafeInteger(option.price) || option.price < 0 ||
        typeof option.available !== "boolean" || !["AVAILABLE", "PRE_ORDER", "UNAVAILABLE"].includes(String(option.status)) ||
        !(option.estimate === null || (record(option.estimate) && positiveId(option.estimate.min) && positiveId(option.estimate.max) && option.estimate.min <= option.estimate.max))) {
        throw new Error("Data katalog retail tidak sesuai.");
      }
      return option as RetailOption;
    });
    return { ...item, options } as RetailProduct;
  });
}

export async function fetchRetailCatalog(signal?: AbortSignal): Promise<RetailProduct[]> {
  const response = await fetch("/api/katalog-retail", { cache: "no-store", signal });
  if (!response.ok) throw new Error("Katalog retail belum dapat dimuat.");
  return parseRetailCatalog(await response.json());
}

export function startingPrice(product: RetailProduct) {
  return Math.min(...product.options.map(option => option.price));
}

export type RetailSort = "newest" | "name" | "low" | "high";
export type RetailAvailability = "all" | "available" | "unavailable";

export function retailCriteriaKey(search: string, category: string, availability: RetailAvailability, sort: RetailSort) {
  return JSON.stringify([search, category, availability, sort]);
}

export function preferredOption(product: RetailProduct) {
  return product.options.find(option => option.available) ?? product.options[0];
}

export function retailGallery(product: RetailProduct) {
  return { nama_produk: product.name, gambar: product.photo, gambarTambahan: product.photos };
}

export function filterRetailProducts(products: RetailProduct[], search: string, category: string, availability: RetailAvailability, sort: RetailSort) {
  const term = search.trim().toLocaleLowerCase("id");
  return products.filter(product =>
    (!term || `${product.name} ${product.description ?? ""}`.toLocaleLowerCase("id").includes(term)) &&
    (!category || product.category?.slug === category) &&
    (availability === "all" || product.options.some(option => option.available) === (availability === "available"))
  ).sort((a, b) => {
    const first = sort === "newest" ? b.id - a.id : sort === "name" ? a.name.localeCompare(b.name, "id") : sort === "low" ? startingPrice(a) - startingPrice(b) : startingPrice(b) - startingPrice(a);
    return first || b.id - a.id;
  });
}

export function productionText(option: RetailOption) {
  if (!option.estimate) return null;
  const { min, max } = option.estimate;
  return `Produksi ${min === max ? min : `${min}–${max}`} hari kalender`;
}

export function optionStatus(option: RetailOption) {
  if (!option.available) return "Sementara tidak tersedia";
  return option.status === "PRE_ORDER" ? "Pre-order" : "Dapat dipesan";
}

export const rupiah = (value: number) => new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(value);
