"use client";

import { useEffect, useRef, useState } from "react";
import type { Map, Marker } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";

type Props = {
  latitude: number | null;
  longitude: number | null;
  onChange: (latitude: number, longitude: number) => void;
  purpose?: "pickup" | "destination";
};
const valid = (latitude: number | null, longitude: number | null): latitude is number =>
  latitude !== null && longitude !== null && Number.isFinite(latitude) && Number.isFinite(longitude) &&
  latitude >= -90 && latitude <= 90 && longitude >= -180 && longitude <= 180;

export default function LocationPinPicker({ latitude, longitude, onChange, purpose = "pickup" }: Props) {
  const [open, setOpen] = useState(false);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<Map | null>(null);
  const marker = useRef<Marker | null>(null);
  const maplibre = useRef<typeof import("maplibre-gl") | null>(null);
  const onChangeRef = useRef(onChange);
  const pointRef = useRef({ latitude, longitude });
  useEffect(() => { onChangeRef.current = onChange; }, [onChange]);
  useEffect(() => { pointRef.current = { latitude, longitude }; }, [latitude, longitude]);

  useEffect(() => {
    if (!open || !container.current) return;
    let cancelled = false;
    void import("maplibre-gl").then(maplibreModule => {
      if (cancelled || !container.current) return;
      maplibre.current = maplibreModule;
      const { latitude: initialLatitude, longitude: initialLongitude } = pointRef.current;
      const hasPin = valid(initialLatitude, initialLongitude);
      const instance = new maplibreModule.Map({ container: container.current, style: "https://tiles.openfreemap.org/styles/liberty",
        center: hasPin ? [initialLongitude!, initialLatitude] : [117, -2], zoom: hasPin ? 15 : 4 });
      map.current = instance;
      instance.addControl(new maplibreModule.NavigationControl({ showCompass: false }), "top-right");
      instance.on("load", () => { if (!cancelled) setReady(true); });
      instance.on("error", () => { if (!cancelled) setError("Peta belum dapat dimuat. Koordinat tetap bisa diketik."); });
      instance.on("click", event => {
        onChangeRef.current(Number(event.lngLat.lat.toFixed(6)), Number(event.lngLat.lng.toFixed(6)));
      });
      if (hasPin) {
        marker.current = new maplibreModule.Marker({ draggable: true, color: "#db2777" })
          .setLngLat([initialLongitude!, initialLatitude]).addTo(instance);
        marker.current.on("dragend", () => {
          const point = marker.current?.getLngLat();
          if (point) onChangeRef.current(Number(point.lat.toFixed(6)), Number(point.lng.toFixed(6)));
        });
      }
    }).catch(() => { if (!cancelled) setError("Peta belum dapat dimuat. Koordinat tetap bisa diketik."); });
    return () => {
      cancelled = true;
      marker.current?.remove();
      marker.current = null;
      map.current?.remove();
      map.current = null;
      maplibre.current = null;
    };
    // Saat peta terbuka, perubahan koordinat ditangani efek di bawah agar tile tidak dimuat ulang.
  }, [open]);

  useEffect(() => {
    const instance = map.current;
    const maplibreModule = maplibre.current;
    if (!open || !instance || !maplibreModule) return;
    if (!valid(latitude, longitude)) {
      marker.current?.remove();
      marker.current = null;
      return;
    }
    if (!marker.current) {
      marker.current = new maplibreModule.Marker({ draggable: true, color: "#db2777" }).setLngLat([longitude!, latitude]).addTo(instance);
      marker.current.on("dragend", () => {
        const point = marker.current?.getLngLat();
        if (point) onChangeRef.current(Number(point.lat.toFixed(6)), Number(point.lng.toFixed(6)));
      });
    } else marker.current.setLngLat([longitude!, latitude]);
    instance.easeTo({ center: [longitude!, latitude], zoom: Math.max(instance.getZoom(), 14) });
  }, [latitude, longitude, open]);

  const useDeviceLocation = () => {
    if (!navigator.geolocation) { setError("Perangkat tidak menyediakan lokasi. Pilih pin atau isi koordinat manual."); return; }
    navigator.geolocation.getCurrentPosition(position => {
      setError("");
      onChange(Number(position.coords.latitude.toFixed(6)), Number(position.coords.longitude.toFixed(6)));
    }, () => setError("Lokasi perangkat tidak tersedia atau izinnya ditolak. Pilih pin atau isi koordinat manual."),
    { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 });
  };

  return <div className="sm:col-span-2">
    <div className="flex flex-wrap items-center gap-3">
      <button type="button" className="rounded-xl border border-pink-300 px-3 py-2 text-sm font-semibold text-pink-700" onClick={() => {
        setOpen(value => !value); setError(""); setReady(false);
      }}>{open ? "Tutup peta" : "Pilih pin di peta"}</button>
      {open && <button type="button" className="text-sm font-semibold text-pink-700 underline" onClick={useDeviceLocation}>Gunakan lokasi perangkat</button>}
    </div>
    {open && <><p className="mt-2 text-xs text-slate-600">Geser dan perbesar peta, lalu ketuk titik {purpose === "pickup" ? "penjemputan" : "tujuan pengiriman"} atau seret pinnya. Periksa kembali alamat dan kode pos.</p>
      <div className="relative mt-2 overflow-hidden rounded-xl border border-slate-200">
        {!ready && !error && <p role="status" className="absolute left-3 top-3 z-10 rounded bg-white px-2 py-1 text-xs">Memuat peta…</p>}
        <div ref={container} className="h-72 w-full" aria-label={`Peta pemilih titik ${purpose === "pickup" ? "penjemputan" : "tujuan pengiriman"}`} />
      </div></>}
    {error && <p role="alert" className="mt-2 text-sm text-rose-700">{error}</p>}
    <p className="mt-2 text-xs text-slate-500">Peta: OpenFreeMap, © OpenMapTiles, data © OpenStreetMap. Formulir koordinat manual tetap tersedia.</p>
  </div>;
}
