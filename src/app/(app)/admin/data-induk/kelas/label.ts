import type { PeranPengampu, StatusNilaiKelas, StatusPeserta } from "@/generated/prisma/enums";

type Varian = "success" | "warning" | "secondary" | "outline" | "destructive";

export const STATUS_NILAI: Record<StatusNilaiKelas, { label: string; varian: Varian }> = {
  DRAF: { label: "Draf", varian: "secondary" },
  DIAJUKAN: { label: "Diajukan", varian: "warning" },
  DIKEMBALIKAN: { label: "Dikembalikan", varian: "destructive" },
  DIVERIFIKASI: { label: "Diverifikasi", varian: "success" },
};

export const LABEL_PERAN_PENGAMPU: Record<PeranPengampu, string> = { UTAMA: "Utama", ANGGOTA: "Anggota" };

export const STATUS_PESERTA: Record<StatusPeserta, { label: string; varian: Varian }> = {
  AKTIF: { label: "Aktif", varian: "success" },
  MUNDUR: { label: "Mundur", varian: "outline" },
};
