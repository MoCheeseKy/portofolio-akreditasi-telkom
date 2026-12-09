import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/server/infra/db";
import { labelPeriode } from "@/lib/format/periods";
import type { KonteksKelas } from "./messages";

/** Penerima notifikasi KF-PDK-04 sebagai `pengguna.id`. */

type Klien = Prisma.TransactionClient | typeof prisma;

/** Koordinator Mata Kuliah untuk mata kuliah dan periode tertentu. */
export async function koordinatorMk(db: Klien, mataKuliahId: number, periodeAkademikId: number): Promise<number[]> {
  const p = await db.penugasanKoordinator.findUnique({
    where: { mataKuliahId_periodeAkademikId: { mataKuliahId, periodeAkademikId } },
    select: { dosen: { select: { penggunaId: true } } },
  });
  return p ? [p.dosen.penggunaId] : [];
}

/** Dosen pengampu kelas-kelas tertentu. */
export async function pengampuKelas(db: Klien, kelasId: readonly number[]): Promise<number[]> {
  if (kelasId.length === 0) return [];
  const baris = await db.kelasDosen.findMany({ where: { kelasId: { in: [...kelasId] } }, select: { dosen: { select: { penggunaId: true } } } });
  return [...new Set(baris.map((b) => b.dosen.penggunaId))];
}

/** Kaprodi aktif program studi (paling banyak satu, KF-AUT-08). */
export async function kaprodiAktif(db: Klien, prodiId: number): Promise<number[]> {
  const p = await db.penugasanKaprodi.findFirst({ where: { prodiId, tanggalSelesai: null }, select: { dosen: { select: { penggunaId: true } } } });
  return p ? [p.dosen.penggunaId] : [];
}

/** Identitas kelas untuk isi notifikasi beserta portofolionya. */
export async function konteksKelas(db: Klien, kelasId: number): Promise<KonteksKelas & { mataKuliahId: number; periodeAkademikId: number }> {
  const k = await db.kelas.findUniqueOrThrow({
    where: { id: kelasId },
    select: {
      kodeKelas: true,
      mataKuliahId: true,
      periodeAkademikId: true,
      mataKuliah: { select: { kode: true, nama: true } },
      periodeAkademik: { select: { tahunAjaran: true, semester: true } },
    },
  });
  const portofolio = await db.portofolioMk.findFirst({
    where: { mataKuliahId: k.mataKuliahId, periodeAkademikId: k.periodeAkademikId },
    select: { id: true },
  });
  return {
    kelasId,
    kodeKelas: k.kodeKelas,
    kodeMk: k.mataKuliah.kode,
    namaMk: k.mataKuliah.nama,
    periode: labelPeriode(k.periodeAkademik),
    portofolioMkId: portofolio?.id ?? null,
    mataKuliahId: k.mataKuliahId,
    periodeAkademikId: k.periodeAkademikId,
  };
}

/** Nama pengguna pelaku aksi, untuk isi notifikasi. */
export async function namaPengguna(db: Klien, penggunaId: number): Promise<string> {
  const p = await db.pengguna.findUnique({ where: { id: penggunaId }, select: { name: true } });
  return p?.name ?? "Pengguna";
}
