import type { LingkupPeran } from "@/lib/constants/roles";

/** Fakultas lingkup Admin; kosong berarti Admin seluruh data. */
export function fakultasLingkup(lingkup: LingkupPeran): number | null {
  return lingkup.jenis === "ADMIN" || lingkup.jenis === "PENJAMIN_MUTU" ? lingkup.fakultasId : null;
}
