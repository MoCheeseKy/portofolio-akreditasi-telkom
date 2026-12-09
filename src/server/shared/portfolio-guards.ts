import "server-only";

import type { StatusPortofolioMk, StatusPortofolioProdi } from "@/generated/prisma/enums";
import { labelPeriode, type PeriodeRingkas } from "@/lib/format/periods";
import { GalatLayanan } from "./errors";

export const MAKS_ALASAN_BUKA_KUNCI = 1000;

export interface KeadaanAnalisis {
  statusPortofolio: StatusPortofolioMk | null;
  periode: PeriodeRingkas & { ditutup: boolean };
}

/**
 * Alasan catatan analisis (atau isian bagian 4–5 lain Portofolio MK, sesuai `objek`) hanya dapat dibaca,
 * atau `null` bila masih dapat diubah.
 */
export function alasanAnalisisTerkunci(keadaan: KeadaanAnalisis, objek = "analisisnya"): GalatLayanan | null {
  if (keadaan.statusPortofolio === null) {
    return new GalatLayanan("TIDAK_DITEMUKAN", "Portofolio Mata Kuliah untuk kelas ini belum ada. Hubungi Admin.");
  }
  if (keadaan.statusPortofolio === "DIKUNCI") {
    return new GalatLayanan("PORTOFOLIO_DIKUNCI", `Portofolio Mata Kuliah ini sudah dikunci sehingga ${objek} hanya dapat dibaca (KF-PMK-20).`);
  }
  if (keadaan.periode.ditutup) {
    return new GalatLayanan(
      "PERIODE_DITUTUP",
      `Periode ${labelPeriode(keadaan.periode)} sudah ditutup sehingga ${objek} hanya dapat dibaca (KF-DI-06).`,
    );
  }
  return null;
}

export interface KeadaanPortofolioProdi {
  status: StatusPortofolioProdi;
  periode: PeriodeRingkas & { ditutup: boolean };
}

/** Alasan isian Portofolio Program Studi hanya dapat dibaca, atau `null` bila masih dapat diubah. */
export function alasanPortofolioProdiTerkunci(keadaan: KeadaanPortofolioProdi, objek = "isiannya"): GalatLayanan | null {
  if (keadaan.status === "FINAL") {
    return new GalatLayanan("PORTOFOLIO_FINAL", `Portofolio Program Studi ini sudah difinalkan sehingga ${objek} hanya dapat dibaca.`);
  }
  if (keadaan.periode.ditutup) {
    return new GalatLayanan(
      "PERIODE_DITUTUP",
      `Periode pelaporan ${labelPeriode(keadaan.periode)} sudah ditutup sehingga ${objek} hanya dapat dibaca.`,
    );
  }
  return null;
}
