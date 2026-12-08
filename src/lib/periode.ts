import type { Semester } from "@/generated/prisma/enums";

const LABEL_SEMESTER: Record<Semester, string> = {
  GANJIL: "Ganjil",
  GENAP: "Genap",
  PENDEK: "Pendek",
};

/** Urutan semester dalam satu tahun ajaran, untuk mengurutkan periode. */
const URUTAN_SEMESTER: Record<Semester, number> = { GANJIL: 1, GENAP: 2, PENDEK: 3 };

export interface PeriodeRingkas {
  tahunAjaran: string;
  semester: Semester;
}

/** Label periode untuk tampilan, misalnya "2026/2027 Ganjil". */
export function labelPeriode(periode: PeriodeRingkas): string {
  return `${periode.tahunAjaran} ${LABEL_SEMESTER[periode.semester]}`;
}

/** Pembanding untuk mengurutkan periode dari yang terbaru. */
export function bandingkanPeriodeTerbaru(a: PeriodeRingkas, b: PeriodeRingkas): number {
  if (a.tahunAjaran !== b.tahunAjaran) return a.tahunAjaran < b.tahunAjaran ? 1 : -1;
  return URUTAN_SEMESTER[b.semester] - URUTAN_SEMESTER[a.semester];
}
