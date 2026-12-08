"use client";

import { useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";

const JEDA_MINIMAL_MS = 60_000;

/**
 * KF-AUT-10: sesi berakhir setelah 120 menit tanpa aktivitas. Komponen server tidak dapat menulis
 * cookie, sehingga perpanjangan sesi dilakukan lewat `/api/auth/get-session` setiap kali pengguna
 * berpindah halaman atau kembali ke tab (paling sering sekali per menit). Bila sesi sudah berakhir,
 * pengguna diarahkan ke halaman masuk.
 */
export function PenjagaSesi() {
  const pathname = usePathname();
  const router = useRouter();
  const terakhir = useRef(0);

  useEffect(() => {
    const perpanjang = async () => {
      const sekarang = Date.now();
      if (sekarang - terakhir.current < JEDA_MINIMAL_MS) return;
      terakhir.current = sekarang;
      try {
        const respons = await fetch("/api/auth/get-session", { credentials: "same-origin", cache: "no-store" });
        const sesi: unknown = respons.ok ? await respons.json() : null;
        if (!sesi) router.replace(`/login?ke=${encodeURIComponent(window.location.pathname)}`);
      } catch {
        // Jaringan putus: biarkan; pemeriksaan di server tetap berlaku pada permintaan berikutnya.
      }
    };

    void perpanjang();
    const saatTerlihat = () => {
      if (document.visibilityState === "visible") void perpanjang();
    };
    document.addEventListener("visibilitychange", saatTerlihat);
    return () => document.removeEventListener("visibilitychange", saatTerlihat);
  }, [pathname, router]);

  return null;
}
