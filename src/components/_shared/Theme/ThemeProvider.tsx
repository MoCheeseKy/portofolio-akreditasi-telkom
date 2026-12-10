"use client";

import { createContext, useCallback, useContext, useEffect, useSyncExternalStore, type ReactNode } from "react";

import {
  KUNCI_PENYIMPANAN_TEMA,
  PILIHAN_TEMA,
  type PilihanTema,
  type TemaAktif,
} from "./theme.interface";

const EVENT_PERUBAHAN_TEMA = "perubahan-tema";
const MEDIA_DARK = "(prefers-color-scheme: dark)";

interface NilaiKonteksTema {
  tema: PilihanTema;
  temaAktif: TemaAktif;
  aturTema: (pilihan: PilihanTema) => void;
}

const KonteksTema = createContext<NilaiKonteksTema>({
  tema: "light",
  temaAktif: "light",
  aturTema: () => undefined,
});

function bacaTemaTersimpan(): PilihanTema {
  if (typeof window === "undefined") return "light";
  try {
    const tersimpan = window.localStorage.getItem(KUNCI_PENYIMPANAN_TEMA);
    if (tersimpan && (PILIHAN_TEMA as readonly string[]).includes(tersimpan)) {
      return tersimpan as PilihanTema;
    }
  } catch {
    // Abaikan bila akses storage dibatasi peramban.
  }
  return "light";
}

function hitungTemaAktif(tema: PilihanTema): TemaAktif {
  if (tema === "dark") return "dark";
  if (tema === "light") return "light";
  if (typeof window === "undefined") return "light";
  return window.matchMedia(MEDIA_DARK).matches ? "dark" : "light";
}

function terapkanKeDokumen(aktif: TemaAktif) {
  if (typeof document === "undefined") return;
  const akar = document.documentElement;
  if (aktif === "dark") {
    akar.classList.add("dark");
    akar.style.colorScheme = "dark";
  } else {
    akar.classList.remove("dark");
    akar.style.colorScheme = "light";
  }
}

function berlanggananTema(onChange: () => void) {
  if (typeof window === "undefined") return () => undefined;
  const media = window.matchMedia(MEDIA_DARK);
  const tanganiPerubahan = () => onChange();
  window.addEventListener(EVENT_PERUBAHAN_TEMA, tanganiPerubahan);
  window.addEventListener("storage", tanganiPerubahan);
  media.addEventListener("change", tanganiPerubahan);
  return () => {
    window.removeEventListener(EVENT_PERUBAHAN_TEMA, tanganiPerubahan);
    window.removeEventListener("storage", tanganiPerubahan);
    media.removeEventListener("change", tanganiPerubahan);
  };
}

function ambilSnapshotTema(): PilihanTema {
  return bacaTemaTersimpan();
}

function ambilSnapshotTemaAktif(): TemaAktif {
  return hitungTemaAktif(bacaTemaTersimpan());
}

const snapshotServer = (): PilihanTema => "light";
const snapshotAktifServer = (): TemaAktif => "light";

/**
 * Penyedia tema Terang / Gelap / Sistem tanpa ketergantungan pihak ketiga.
 * Memakai `useSyncExternalStore` agar sinkron lintas tab & perubahan tema OS.
 */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const tema = useSyncExternalStore(berlanggananTema, ambilSnapshotTema, snapshotServer);
  const temaAktif = useSyncExternalStore(berlanggananTema, ambilSnapshotTemaAktif, snapshotAktifServer);

  const aturTema = useCallback((pilihan: PilihanTema) => {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(KUNCI_PENYIMPANAN_TEMA, pilihan);
    } catch {
      // Abaikan bila storage tidak tersedia.
    }
    terapkanKeDokumen(hitungTemaAktif(pilihan));
    window.dispatchEvent(new Event(EVENT_PERUBAHAN_TEMA));
  }, []);

  useEffect(() => {
    terapkanKeDokumen(temaAktif);
  }, [temaAktif]);

  return (
    <KonteksTema.Provider value={{ tema, temaAktif, aturTema }}>
      {children}
    </KonteksTema.Provider>
  );
}

/** Mengakses status tema saat ini dan fungsi pengubahnya. */
export function useTema(): NilaiKonteksTema {
  return useContext(KonteksTema);
}
