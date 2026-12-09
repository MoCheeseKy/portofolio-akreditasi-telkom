import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/server/infra/db";
import type { LingkupPeran } from "@/lib/constants/roles";
import { ambilMatriks, susunMatriks } from "@/server/modules/curriculum/mapping";

/*
 * Baca Portofolio Program Studi (UI-12; KF-PPS-02 s.d. 04). Bagian 1–3 dibaca dari data induk dan kurikulum
 * terkini selama Draf; salinan saat finalisasi menyusul bersama KF-PPS-17.
 */

/** Syarat lingkup daftar (SDD 9.3): Admin dan Penjamin Mutu menurut fakultas, Kaprodi menurut program studi. */
export function syaratLingkupPortofolioProdi(lingkup: LingkupPeran): Prisma.PortofolioProdiWhereInput | null {
  switch (lingkup.jenis) {
    case "ADMIN":
    case "PENJAMIN_MUTU":
      return lingkup.fakultasId === null ? {} : { prodi: { fakultasId: lingkup.fakultasId } };
    case "KAPRODI":
      return { prodiId: lingkup.prodiId };
    default:
      return null;
  }
}

export function daftarPortofolioProdi(syarat: Prisma.PortofolioProdiWhereInput) {
  return prisma.portofolioProdi.findMany({
    where: syarat,
    orderBy: [{ periodeAkademik: { tanggalMulai: "desc" } }, { kurikulum: { kode: "asc" } }, { angkatan: "desc" }],
    select: {
      id: true,
      angkatan: true,
      status: true,
      difinalkanPada: true,
      prodi: { select: { nama: true } },
      kurikulum: { select: { kode: true, nama: true } },
      periodeAkademik: { select: { tahunAjaran: true, semester: true } },
    },
  });
}

/** Isi bagian 1–3 satu Portofolio Program Studi, atau `null` bila tidak ditemukan. */
export async function ambilPortofolioProdi(id: number, db: Prisma.TransactionClient | typeof prisma = prisma) {
  const p = await db.portofolioProdi.findUnique({
    where: { id },
    select: {
      id: true,
      angkatan: true,
      status: true,
      penyebabUtama: true,
      keteranganTambahan: true,
      kesimpulan: true,
      alasanPengecualian: true,
      difinalkanPada: true,
      pemfinal: { select: { name: true } },
      pembuat: { select: { name: true } },
      dibuatPada: true,
      periodeAkademik: { select: { tahunAjaran: true, semester: true, ditutup: true } },
      prodi: {
        select: {
          id: true,
          nama: true,
          fakultas: { select: { nama: true, perguruanTinggi: { select: { nama: true } } } },
        },
      },
      kurikulum: { select: { id: true, kode: true, nama: true, tahunPenerapan: true, aktif: true } },
    },
  });
  if (!p) return null;

  const hariIni = new Date();
  const [kaprodi, jumlahMahasiswa, cpl, matriks] = await Promise.all([
    // Kaprodi yang menjabat saat ini (KF-PPS-02).
    db.penugasanKaprodi.findFirst({
      where: { prodiId: p.prodi.id, tanggalMulai: { lte: hariIni }, OR: [{ tanggalSelesai: null }, { tanggalSelesai: { gte: hariIni } }] },
      orderBy: { tanggalMulai: "desc" },
      select: { dosen: { select: { nama: true } } },
    }),
    db.mahasiswa.count({ where: { kurikulumId: p.kurikulum.id, angkatan: p.angkatan } }),
    // KF-PPS-03: CPL kurikulum beserta sumber turunan Profil Lulusan; CPL nonaktif tidak dilaporkan.
    db.cpl.findMany({
      where: { kurikulumId: p.kurikulum.id, aktif: true },
      orderBy: [{ urutan: { sort: "asc", nulls: "last" } }, { kode: "asc" }],
      select: {
        id: true,
        kode: true,
        rumusan: true,
        aspek: true,
        profilLulusan: { orderBy: { profilLulusan: { kode: "asc" } }, select: { profilLulusan: { select: { kode: true, nama: true } } } },
      },
    }),
    ambilMatriks(p.kurikulum.id, db).then(susunMatriks),
  ]);
  return { ...p, kaprodi: kaprodi?.dosen.nama ?? null, jumlahMahasiswa, cpl, matriks };
}
