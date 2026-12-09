import "server-only";
import { z } from "zod";

import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/server/infra/db";
import { idWajib, teksWajib } from "@/lib/validation/form";
import { JENIS_PERAN, LABEL_PERAN, type JenisPeran } from "@/lib/constants/roles";
import { catatAudit, lingkupMataKuliah, lingkupProdi, type Aktor } from "@/server/shared/audit";
import { GalatLayanan } from "@/server/shared/errors";

/*
 * Catatan tinjauan portofolio (KF-PDK-05, F-23, US-13; SDD 7.13, 9.3). Keputusan pemilik produk (7 Desember 2026):
 * - Koordinator MK (Portofolio Mata Kuliah), Kaprodi, dan Penjamin Mutu menulis catatan dalam lingkup perannya.
 * - Catatan boleh ditulis pada semua status portofolio dan periode, termasuk Dikunci, Final, dan periode ditutup,
 *   karena catatan bukan isi portofolio.
 * - Catatan hanya dapat ditambah; tidak dapat diubah atau dihapus. Ralat ditulis sebagai catatan baru.
 * - Semua pengguna yang dapat membuka portofolio dapat membaca catatannya; catatan tidak masuk PDF, XLSX, atau ZIP.
 * - Tidak ada notifikasi untuk catatan baru.
 */

export const MAKS_CATATAN_TINJAUAN = 5000;

export const skemaCatatanTinjauanMk = z.object({
  portofolioMkId: idWajib("Portofolio Mata Kuliah"),
  isi: teksWajib("Catatan tinjauan", MAKS_CATATAN_TINJAUAN),
});
export type MasukanCatatanTinjauanMk = z.output<typeof skemaCatatanTinjauanMk>;

export const skemaCatatanTinjauanProdi = z.object({
  portofolioProdiId: idWajib("Portofolio Program Studi"),
  isi: teksWajib("Catatan tinjauan", MAKS_CATATAN_TINJAUAN),
});
export type MasukanCatatanTinjauanProdi = z.output<typeof skemaCatatanTinjauanProdi>;

export type PemilikCatatan = { portofolioMkId: number } | { portofolioProdiId: number };

export interface BarisCatatanTinjauan {
  id: number;
  isi: string;
  penulis: string;
  /** Peran penulis saat menulis, dari log audit TAMBAH; `null` bila tidak dapat ditentukan. */
  peran: string | null;
  dibuatPada: Date;
}

type Klien = Prisma.TransactionClient | typeof prisma;

/** Label peran dari kunci peran aktif log audit, misalnya "KAPRODI:prodi=1" menjadi "Kaprodi". */
export function labelPeranAktif(kunci: string | null): string | null {
  const jenis = kunci?.split(":")[0];
  return jenis && (JENIS_PERAN as readonly string[]).includes(jenis) ? LABEL_PERAN[jenis as JenisPeran] : null;
}

/** KF-PDK-05: catatan tinjauan satu portofolio, terbaru lebih dulu. */
export async function daftarCatatanTinjauan(pemilik: PemilikCatatan, db: Klien = prisma): Promise<BarisCatatanTinjauan[]> {
  const catatan = await db.catatanTinjauan.findMany({
    where: pemilik,
    orderBy: [{ dibuatPada: "desc" }, { id: "desc" }],
    select: { id: true, isi: true, dibuatPada: true, pengguna: { select: { name: true } } },
  });
  if (catatan.length === 0) return [];
  const audit = await db.logAudit.findMany({
    where: { namaTabel: "catatan_tinjauan", aksi: "TAMBAH", idRekaman: { in: catatan.map((c) => c.id) } },
    select: { idRekaman: true, peranAktif: true },
  });
  const peran = new Map(audit.map((a) => [a.idRekaman, labelPeranAktif(a.peranAktif)]));
  return catatan.map((c) => ({ id: c.id, isi: c.isi, penulis: c.pengguna.name, peran: peran.get(c.id) ?? null, dibuatPada: c.dibuatPada }));
}

/** KF-PDK-05: menambah catatan tinjauan pada Portofolio Mata Kuliah (status apa pun). */
export async function tulisCatatanTinjauanMk(aktor: Aktor, data: MasukanCatatanTinjauanMk) {
  return prisma.$transaction(async (tx) => {
    const portofolio = await tx.portofolioMk.findUnique({ where: { id: data.portofolioMkId }, select: { mataKuliahId: true } });
    if (!portofolio) throw new GalatLayanan("TIDAK_DITEMUKAN", "Portofolio Mata Kuliah tidak ditemukan. Muat ulang halaman.");
    const baru = await tx.catatanTinjauan.create({
      data: { portofolioMkId: data.portofolioMkId, penggunaId: aktor.penggunaId, isi: data.isi },
      select: { id: true },
    });
    await catatAudit(tx, {
      ...aktor,
      aksi: "TAMBAH",
      namaTabel: "catatan_tinjauan",
      idRekaman: baru.id,
      lingkup: await lingkupMataKuliah(tx, portofolio.mataKuliahId),
      dataSesudah: { portofolioMkId: data.portofolioMkId, isi: data.isi },
    });
    return { id: baru.id };
  });
}

/** KF-PDK-05: menambah catatan tinjauan pada Portofolio Program Studi (status apa pun). */
export async function tulisCatatanTinjauanProdi(aktor: Aktor, data: MasukanCatatanTinjauanProdi) {
  return prisma.$transaction(async (tx) => {
    const portofolio = await tx.portofolioProdi.findUnique({ where: { id: data.portofolioProdiId }, select: { prodiId: true } });
    if (!portofolio) throw new GalatLayanan("TIDAK_DITEMUKAN", "Portofolio Program Studi tidak ditemukan. Muat ulang halaman.");
    const baru = await tx.catatanTinjauan.create({
      data: { portofolioProdiId: data.portofolioProdiId, penggunaId: aktor.penggunaId, isi: data.isi },
      select: { id: true },
    });
    await catatAudit(tx, {
      ...aktor,
      aksi: "TAMBAH",
      namaTabel: "catatan_tinjauan",
      idRekaman: baru.id,
      lingkup: await lingkupProdi(tx, portofolio.prodiId),
      dataSesudah: { portofolioProdiId: data.portofolioProdiId, isi: data.isi },
    });
    return { id: baru.id };
  });
}
