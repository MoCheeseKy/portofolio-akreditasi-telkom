/** Label tampilan Portofolio Mata Kuliah dan Portofolio Program Studi (UI-09, UI-12, SRS bagian 8). Hanya data sehingga aman dipakai di klien. */
import type { StatusNilaiKelas, StatusPortofolioMk, StatusPortofolioProdi } from "@/generated/prisma/enums";

type VarianLencana = "secondary" | "outline" | "warning" | "success";

export const LENCANA_STATUS_PORTOFOLIO_MK: Record<StatusPortofolioMk, { label: string; varian: VarianLencana }> = {
  DRAF: { label: "Draf", varian: "secondary" },
  DIKUNCI: { label: "Dikunci", varian: "success" },
};

export const LENCANA_STATUS_NILAI_KELAS: Record<StatusNilaiKelas, { label: string; varian: VarianLencana }> = {
  DRAF: { label: "Draf", varian: "secondary" },
  DIAJUKAN: { label: "Diajukan", varian: "outline" },
  DIKEMBALIKAN: { label: "Dikembalikan", varian: "warning" },
  DIVERIFIKASI: { label: "Diverifikasi", varian: "success" },
};

export const LENCANA_STATUS_PORTOFOLIO_PRODI: Record<StatusPortofolioProdi, { label: string; varian: "secondary" | "success" }> = {
  DRAF: { label: "Draf", varian: "secondary" },
  FINAL: { label: "Final", varian: "success" },
};
