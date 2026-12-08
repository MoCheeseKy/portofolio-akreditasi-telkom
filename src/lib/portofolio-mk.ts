/** Label tampilan Portofolio Mata Kuliah (UI-09, SRS bagian 8). Hanya data sehingga aman dipakai di klien. */
import type { StatusNilaiKelas, StatusPortofolioMk } from "@/generated/prisma/enums";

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
