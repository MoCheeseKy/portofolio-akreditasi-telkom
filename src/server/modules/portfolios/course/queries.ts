import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/server/infra/db";
import type { LingkupPeran } from "@/lib/constants/roles";

/*
 * Pembacaan Portofolio Mata Kuliah (UI-09; KF-PMK-02, 03; SDD 9.2, 9.3). Semua peran membaca
 * portofolio di dalam lingkupnya; perubahan diperiksa lagi di Server Action.
 */

/**
 * Syarat daftar portofolio menurut lingkup peran aktif (fungsi murni, SDD 9.2). `dosenId` adalah data
 * dosen milik pengguna; `null` berarti peran itu tidak dapat melihat portofolio mana pun.
 */
export function syaratLingkupPortofolio(lingkup: LingkupPeran, dosenId: number | null): Prisma.PortofolioMkWhereInput | null {
  switch (lingkup.jenis) {
    case "ADMIN":
    case "PENJAMIN_MUTU":
      return lingkup.fakultasId === null ? {} : { mataKuliah: { kurikulum: { prodi: { fakultasId: lingkup.fakultasId } } } };
    case "KAPRODI":
      return { mataKuliah: { kurikulum: { prodiId: lingkup.prodiId } } };
    case "KOORDINATOR":
      return { mataKuliahId: lingkup.mataKuliahId, periodeAkademikId: lingkup.periodeId };
    case "DOSEN":
      if (dosenId === null) return null;
      // Portofolio mata kuliah yang salah satu kelasnya diampu dosen ini pada periode peran.
      return {
        periodeAkademikId: lingkup.periodeId,
        mataKuliah: { kelas: { some: { periodeAkademikId: lingkup.periodeId, kelasDosen: { some: { dosenId } } } } },
      };
  }
}

export async function daftarPortofolioMk(syarat: Prisma.PortofolioMkWhereInput, periodeId: number | null) {
  const portofolio = await prisma.portofolioMk.findMany({
    where: { AND: [syarat, periodeId === null ? {} : { periodeAkademikId: periodeId }] },
    orderBy: [{ mataKuliah: { kode: "asc" } }, { id: "asc" }],
    select: {
      id: true,
      status: true,
      mataKuliahId: true,
      periodeAkademikId: true,
      mataKuliah: { select: { kode: true, nama: true, kurikulum: { select: { prodi: { select: { nama: true } } } } } },
      _count: { select: { komponenPenilaian: true } },
    },
  });
  // Jumlah kelas per pasangan mata kuliah–periode (kelas tidak berelasi langsung dengan portofolio).
  const kelas = await prisma.kelas.groupBy({
    by: ["mataKuliahId", "periodeAkademikId"],
    where: { OR: portofolio.map((p) => ({ mataKuliahId: p.mataKuliahId, periodeAkademikId: p.periodeAkademikId })) },
    _count: { _all: true },
  });
  const jumlahKelas = new Map(kelas.map((k) => [`${k.mataKuliahId}:${k.periodeAkademikId}`, k._count._all]));
  return portofolio.map((p) => ({ ...p, jumlahKelas: jumlahKelas.get(`${p.mataKuliahId}:${p.periodeAkademikId}`) ?? 0 }));
}

/** Isi portofolio: identitas, CPMK, rencana penilaian, dan catatan analisis. */
export async function ambilPortofolioMk(id: number) {
  const portofolio = await prisma.portofolioMk.findUnique({
    where: { id },
    select: {
      id: true,
      status: true,
      dikunciPada: true,
      pengunci: { select: { name: true } },
      analisisSingkat: true,
      periodeAkademik: { select: { id: true, tahunAjaran: true, semester: true, ditutup: true } },
      mataKuliah: {
        select: {
          id: true,
          kode: true,
          nama: true,
          sks: true,
          semesterKe: true,
          sifat: true,
          kurikulum: { select: { kode: true, nama: true, prodi: { select: { nama: true, fakultas: { select: { nama: true } } } } } },
          cpmk: {
            where: { aktif: true },
            orderBy: [{ urutan: { sort: "asc", nulls: "last" } }, { kode: "asc" }],
            select: {
              id: true,
              kode: true,
              rumusan: true,
              bobot: true,
              metodePembelajaran: { select: { metodePembelajaran: { select: { nama: true } } } },
              cpl: { orderBy: { cpl: { kode: "asc" } }, select: { status: true, porsi: true, cpl: { select: { kode: true } } } },
            },
          },
        },
      },
      komponenPenilaian: {
        orderBy: [{ urutan: { sort: "asc", nulls: "last" } }, { id: "asc" }],
        select: {
          id: true,
          nama: true,
          indikator: true,
          bobot: true,
          cpmkId: true,
          teknikAsesmen: { select: { id: true, nama: true, aktif: true } },
          cpmk: { select: { kode: true, aktif: true } },
          _count: { select: { nilaiKomponen: true } },
        },
      },
    },
  });
  if (!portofolio) return null;

  const [kelas, koordinator] = await Promise.all([
    prisma.kelas.findMany({
      where: { mataKuliahId: portofolio.mataKuliah.id, periodeAkademikId: portofolio.periodeAkademik.id },
      orderBy: { kodeKelas: "asc" },
      select: {
        id: true,
        kodeKelas: true,
        statusNilai: true,
        catatanPengembalian: true,
        catatanAnalisis: true,
        kelasDosen: { orderBy: [{ peran: "asc" }, { dosen: { nama: "asc" } }], select: { peran: true, dosen: { select: { id: true, nama: true, kode: true } } } },
        _count: { select: { kelasMahasiswa: { where: { status: "AKTIF" } } } },
      },
    }),
    prisma.penugasanKoordinator.findUnique({
      where: { mataKuliahId_periodeAkademikId: { mataKuliahId: portofolio.mataKuliah.id, periodeAkademikId: portofolio.periodeAkademik.id } },
      select: { dosen: { select: { nama: true, kode: true } } },
    }),
  ]);
  return { ...portofolio, kelas, koordinator: koordinator?.dosen ?? null };
}
