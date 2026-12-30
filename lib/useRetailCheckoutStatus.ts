"use client";

import { useEffect, useState } from "react";

export function useRetailCheckoutStatus() {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/checkout-retail/status", { cache: "no-store", signal: controller.signal })
      .then(response => {
        if (!response.ok) throw new Error("Status checkout tidak tersedia");
        return response.json();
      })
      .then((data: unknown) => {
        if (!controller.signal.aborted) setEnabled(
          typeof data === "object" && data !== null && "enabled" in data && data.enabled === true,
        );
      })
      .catch(() => { if (!controller.signal.aborted) setEnabled(false); });
    return () => controller.abort();
  }, []);

  return enabled;
}
