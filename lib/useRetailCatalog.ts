"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { fetchRetailCatalog, type RetailProduct } from "@/lib/retailStorefront";

export function useRetailCatalog() {
  const [products, setProducts] = useState<RetailProduct[] | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [revision, setRevision] = useState(0);
  const lastAutomaticReload = useRef(0);
  const requestEpoch = useRef(0);

  const reload = useCallback(() => {
    requestEpoch.current += 1;
    setProducts(null);
    setState("loading");
    setRevision(value => value + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const epoch = requestEpoch.current;
    fetchRetailCatalog(controller.signal).then(rows => {
      if (controller.signal.aborted || epoch !== requestEpoch.current) return;
      setProducts(rows);
      setState("ready");
    }).catch(() => {
      if (controller.signal.aborted || epoch !== requestEpoch.current) return;
      setProducts(null);
      setState("error");
    });
    return () => controller.abort();
  }, [revision]);

  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState !== "visible" || Date.now() - lastAutomaticReload.current < 1000) return;
      lastAutomaticReload.current = Date.now();
      reload();
    };
    const onPageShow = (event: PageTransitionEvent) => { if (event.persisted) refresh(); };
    window.addEventListener("pageshow", onPageShow);
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.removeEventListener("pageshow", onPageShow);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [reload]);

  return { products, state, reload };
}
