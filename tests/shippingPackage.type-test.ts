import type { PackageEstimate } from "@/lib/shippingPackage";

declare const estimate: PackageEstimate;
if (estimate.status === "READY") {
  const weight: number = estimate.parcels[0].physicalGrams;
  void weight;
} else {
  const reasons: string[] = estimate.reasons;
  void reasons;
  // @ts-expect-error Paket siap kutip tidak boleh dibaca dari hasil belum siap.
  void estimate.parcels;
}
