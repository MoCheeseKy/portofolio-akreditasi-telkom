import "server-only";

import { prisma } from "@/server/infra/db";
import { ambilPeranAktif } from "@/server/security/access/roles";
import type { PeranDokumen } from "./course";

/**
 * Peran aktif sebagai pihak yang mengubah dokumen satu Portofolio Mata Kuliah: Koordinator, atau dosen
 * beserta kelas portofolio itu yang diampunya. `null` untuk peran yang hanya membaca. Lingkup tetap
 * diperiksa lebih dulu lewat `wajibLingkup`.
 */
export async function ambilPeranDokumen(portofolioMkId: number): Promise<PeranDokumen | null> {
  const { aktif, dosenId, pengguna } = await ambilPeranAktif();
  if (aktif?.jenis === "KOORDINATOR") return { jenis: "KOORDINATOR" };
  if (aktif?.jenis !== "DOSEN" || dosenId === null) return null;
  const portofolio = await prisma.portofolioMk.findUnique({ where: { id: portofolioMkId }, select: { mataKuliahId: true, periodeAkademikId: true } });
  if (!portofolio) return null;
  const kelas = await prisma.kelasDosen.findMany({
    where: { dosenId, kelas: { mataKuliahId: portofolio.mataKuliahId, periodeAkademikId: portofolio.periodeAkademikId } },
    select: { kelasId: true },
  });
  return { jenis: "DOSEN", kelasDiampu: new Set(kelas.map((k) => k.kelasId)), penggunaId: pengguna.id };
}
