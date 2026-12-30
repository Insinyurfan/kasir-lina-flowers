// Namespace khusus produk sementara untuk peninjauan. Jangan gunakan untuk katalog resmi.
export const RETAIL_REVIEW_PREFIX = "uji-retail-";

export function isRetailReviewProduct(slug: string | null | undefined) {
  return slug?.startsWith(RETAIL_REVIEW_PREFIX) === true;
}
