/** Label tampilan CPL (KF-OBE-02). Hanya data sehingga aman dipakai di klien dan server. */
import type { AspekCpl } from "@/generated/prisma/enums";

export const LABEL_ASPEK: Record<AspekCpl, string> = {
  SIKAP: "Sikap",
  PENGETAHUAN: "Pengetahuan",
  KETERAMPILAN_UMUM: "Keterampilan umum",
  KETERAMPILAN_KHUSUS: "Keterampilan khusus",
};
