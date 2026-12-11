"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

const ACARA_MULAI_NAVIGASI = "navigasi:mulai";
const BATAS_WAKTU_MS = 12_000;

/** Memicu indikator progres atas untuk navigasi programatik (`router.replace` / `router.push`). */
export function mulaiProgresNavigasi(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(ACARA_MULAI_NAVIGASI));
  }
}

function IsiBilahProgres() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const query = searchParams.toString();
  const kunciSaatIni = query ? `${pathname}?${query}` : pathname;

  const [kunciMulai, setKunciMulai] = useState<string | null>(null);
  const kunciRef = useRef(kunciSaatIni);
  const pengaturWaktuRef = useRef<number | null>(null);

  useEffect(() => {
    kunciRef.current = kunciSaatIni;
  }, [kunciSaatIni]);

  useEffect(() => {
    const tandaiMulai = () => {
      setKunciMulai(kunciRef.current);
      if (pengaturWaktuRef.current !== null) {
        window.clearTimeout(pengaturWaktuRef.current);
      }
      pengaturWaktuRef.current = window.setTimeout(() => {
        setKunciMulai(null);
        pengaturWaktuRef.current = null;
      }, BATAS_WAKTU_MS);
    };

    const saatKlik = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const target = e.target instanceof Element ? e.target.closest("a[href]") : null;
      if (!(target instanceof HTMLAnchorElement)) return;
      if (target.target && target.target !== "_self") return;
      if (target.hasAttribute("download")) return;

      const hrefMentah = target.getAttribute("href");
      if (!hrefMentah || hrefMentah.startsWith("#") || hrefMentah.startsWith("/api/")) return;

      let tujuan: URL;
      try {
        tujuan = new URL(target.href, window.location.href);
      } catch {
        return;
      }

      if (tujuan.origin !== window.location.origin) return;
      if (tujuan.pathname === window.location.pathname && tujuan.search === window.location.search) return;

      tandaiMulai();
    };

    document.addEventListener("click", saatKlik, true);
    window.addEventListener(ACARA_MULAI_NAVIGASI, tandaiMulai);

    return () => {
      document.removeEventListener("click", saatKlik, true);
      window.removeEventListener(ACARA_MULAI_NAVIGASI, tandaiMulai);
      if (pengaturWaktuRef.current !== null) {
        window.clearTimeout(pengaturWaktuRef.current);
      }
    };
  }, []);

  const aktif = kunciMulai !== null && kunciMulai === kunciSaatIni;
  if (!aktif) return null;

  return (
    <div
      role="progressbar"
      aria-label="Memuat halaman"
      aria-busy="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-50 h-0.5 overflow-hidden bg-primary/15"
    >
      <div className="animate-progres-navigasi h-full w-full origin-left bg-primary" />
    </div>
  );
}

/** Bilah progres tipis di tepi atas layar untuk umpan balik instan saat berpindah halaman. */
export function BilahProgresNavigasi() {
  return (
    <Suspense fallback={null}>
      <IsiBilahProgres />
    </Suspense>
  );
}
