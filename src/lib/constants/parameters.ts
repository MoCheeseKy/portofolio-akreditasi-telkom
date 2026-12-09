/** Label parameter penilaian kurikulum (SRS 2.5). Hanya data sehingga aman dipakai di klien. */
import type { AturanMengulang, MetodeBobotCpl } from "@/generated/prisma/enums";

export const LABEL_BOBOT: Record<MetodeBobotCpl, string> = {
  BOBOT: "Bobot CPMK pada mata kuliah",
  BOBOT_SKS: "Bobot CPMK × SKS mata kuliah",
};

export const LABEL_MENGULANG: Record<AturanMengulang, string> = {
  TERAKHIR: "Pengambilan terakhir",
  TERBAIK: "Nilai terbaik",
};
