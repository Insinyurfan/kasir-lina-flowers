"use client";

import Link from "next/link";
import Image from "next/image";
import { Flower2 } from "lucide-react";
import { useEffect, useState } from "react";
import { defaultStoreIdentity, fetchStoreIdentity } from "@/lib/storeIdentity";

export function StoreLogo({ logo, size = 40 }: { logo: string | null; size?: number }) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  return logo && logo !== failedSrc
    ? <Image src={logo} unoptimized width={size} height={size} alt="" onError={() => setFailedSrc(logo)} className="size-full object-contain p-0.5" />
    : <Flower2 size={Math.round(size * 0.55)} aria-hidden="true" className="text-pink-500" />;
}

export function StoreBrand({ subtitle, href = "/toko" }: { subtitle?: string; href?: string }) {
  const [identity, setIdentity] = useState(defaultStoreIdentity);
  useEffect(() => {
    const controller = new AbortController();
    fetchStoreIdentity(controller.signal).then(value => {
      if (!controller.signal.aborted) setIdentity(value);
    }).catch(() => {});
    return () => controller.abort();
  }, []);
  return <Link href={href} className="flex min-w-0 items-center gap-3 rounded-xl focus-visible:outline-2 focus-visible:outline-pink-700" aria-label={identity.brand}>
    <span className="flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border-2 border-pink-200 bg-white shadow-sm"><StoreLogo logo={identity.logo} /></span>
    <span className="min-w-0"><strong className="block truncate text-base font-black leading-tight text-rose-950">{identity.brand}</strong>{subtitle && <small className="block text-[11px] font-semibold text-pink-600">{subtitle}</small>}</span>
  </Link>;
}
