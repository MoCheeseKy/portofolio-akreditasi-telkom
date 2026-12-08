/** Label tampilan Portofolio Program Studi (UI-12, SRS bagian 8). Hanya data sehingga aman dipakai di klien. */
import type { StatusPortofolioProdi } from "@/generated/prisma/enums";

export const LENCANA_STATUS_PORTOFOLIO_PRODI: Record<StatusPortofolioProdi, { label: string; varian: "secondary" | "success" }> = {
  DRAF: { label: "Draf", varian: "secondary" },
  FINAL: { label: "Final", varian: "success" },
};
