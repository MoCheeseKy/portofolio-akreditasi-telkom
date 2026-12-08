/** Label status tindak lanjut CQI (KF-PMK-14). Hanya data sehingga aman dipakai di klien. */
import type { StatusCqi } from "@/generated/prisma/enums";

export const STATUS_CQI = ["DIRENCANAKAN", "BERJALAN", "SELESAI", "DIBATALKAN"] as const satisfies readonly StatusCqi[];

export const LENCANA_STATUS_CQI: Record<StatusCqi, { label: string; varian: "outline" | "warning" | "success" | "secondary" }> = {
  DIRENCANAKAN: { label: "Direncanakan", varian: "outline" },
  BERJALAN: { label: "Berjalan", varian: "warning" },
  SELESAI: { label: "Selesai", varian: "success" },
  DIBATALKAN: { label: "Dibatalkan", varian: "secondary" },
};
