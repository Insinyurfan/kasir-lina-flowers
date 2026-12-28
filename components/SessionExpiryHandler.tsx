"use client";

import { useEffect } from "react";
import { clearSavedUserSession, SESSION_CHANGE } from "@/lib/userSession";

// Penanganan 401 global. Setelah pengetatan otorisasi (identitas dari sesi ber-HMAC),
// endpoint terproteksi membalas 401 saat sesi tidak ada/kedaluwarsa. Komponen ini
// menyisipkan pembungkus di sekitar window.fetch: bila sebuah request same-origin ke
// /api/* membalas 401, sesi lokal dibersihkan dan pengguna diarahkan ke /login.
//
// Semua fetch di aplikasi ini sudah same-origin (URL relatif) sehingga cookie sesi
// otomatis ikut — tidak perlu lagi mengirim actorId untuk otorisasi.
export default function SessionExpiryHandler() {
  useEffect(() => {
    if (typeof window === "undefined") return;

    const originalFetch = window.fetch.bind(window);

    const isProtected = (input: RequestInfo | URL, method: string): boolean => {
      try {
        const url =
          typeof input === "string"
            ? input
            : input instanceof URL
              ? input.href
              : input.url;
        const resolved = new URL(url, window.location.origin);
        // Hanya same-origin /api/* — abaikan host lain (mis. Supabase Storage).
        if (resolved.pathname === "/api/login") return false;
        if (method === "GET" && resolved.pathname === "/api/katalog-retail") return false;
        if (resolved.pathname === "/api/request-pesanan" &&
          (["POST", "PUT"].includes(method) || (method === "GET" && resolved.searchParams.has("orderan")))) return false;
        if (method === "GET" && (
          (resolved.pathname === "/api/produk" && resolved.searchParams.has("public")) ||
          (resolved.pathname === "/api/pengaturan" && (resolved.searchParams.has("tampilan") || resolved.searchParams.has("ringkas")))
        )) return false;
        return resolved.origin === window.location.origin && resolved.pathname.startsWith("/api/");
      } catch {
        return false;
      }
    };

    const patched: typeof window.fetch = async (input, init) => {
      const response = await originalFetch(input as RequestInfo | URL, init);

      if (
        response.status === 401 &&
        isProtected(input, (init?.method || (input instanceof Request ? input.method : "GET")).toUpperCase()) &&
        window.location.pathname !== "/login"
      ) {
        clearSavedUserSession();
        // Simpan tujuan agar bisa kembali setelah login ulang (opsional dipakai halaman login).
        try {
          sessionStorage.setItem("lina_post_login_redirect", window.location.pathname + window.location.search);
        } catch {
          /* abaikan bila storage tidak tersedia */
        }
        window.location.assign("/login");
      }

      return response;
    };

    const sessionChanged = (event: StorageEvent) => {
      if (event.key !== SESSION_CHANGE) return;
      sessionStorage.removeItem("user_lina");
      window.location.reload();
    };
    const restored = (event: PageTransitionEvent) => {
      if (event.persisted) window.location.reload();
    };
    window.addEventListener("pageshow", restored);
    window.addEventListener("storage", sessionChanged);
    window.fetch = patched;
    return () => {
      window.removeEventListener("storage", sessionChanged);
      window.removeEventListener("pageshow", restored);
      window.fetch = originalFetch;
    };
  }, []);

  return null;
}
