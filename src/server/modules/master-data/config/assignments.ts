import "server-only";
import { z } from "zod";

import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/server/infra/db";
import { idWajib, tanggalWajib } from "@/lib/validation/form";
import { labelPeriode } from "@/lib/format/periods";
import { keTeksTanggal, tanggalHariIni } from "@/lib/format/date";
import { catatAudit, lingkupMataKuliah, lingkupProdi, type Aktor, keJson } from "@/server/shared/audit";
import { apakahDuplikat, GalatLayanan } from "@/server/shared/errors";

/*
 * Penugasan Kaprodi dan Koordinator Mata Kuliah (SDD 5.9, 5.14, 9.1; KF-AUT-07, 08). Peran Kaprodi
 * dan Koordinator diturunkan dari tabel ini, sehingga perubahan langsung berlaku pada pengalih peran.
 */

export const skemaKaprodi = z.object({
  prodiId: idWajib("Program studi"),
  dosenId: idWajib("Dosen"),
  tanggalMulai: tanggalWajib("Tanggal mulai"),
});

export const skemaKoordinator = z.object({
  mataKuliahId: idWajib("Mata kuliah"),
  periodeAkademikId: idWajib("Periode akademik"),
  dosenId: idWajib("Dosen"),
});

export type MasukanKaprodi = z.output<typeof skemaKaprodi>;
export type MasukanKoordinator = z.output<typeof skemaKoordinator>;

const galatTidakDitemukan = (label: string) =>
  new GalatLayanan("TIDAK_DITEMUKAN", `${label} tidak ditemukan. Muat ulang halaman, lalu coba lagi.`);

async function dosenAktif(tx: Prisma.TransactionClient, dosenId: number) {
  const dosen = await tx.dosen.findUnique({ where: { id: dosenId }, select: { nama: true, aktif: true } });
  if (!dosen) throw galatTidakDitemukan("Dosen");
  if (!dosen.aktif) {
    throw new GalatLayanan("DOSEN_NONAKTIF", `${dosen.nama} nonaktif sehingga tidak dapat ditugaskan. Aktifkan dosennya lebih dulu.`, {
      dosenId: ["Dosen ini nonaktif."],
    });
  }
  return dosen;
}

// --- Baca -------------------------------------------------------------------------------------

/** `fakultasId` dari lingkup Admin fakultas; kosong berarti seluruh fakultas. */
export function daftarPenugasanKaprodi(fakultasId: number | null) {
  return prisma.penugasanKaprodi.findMany({
    where: fakultasId === null ? {} : { prodi: { fakultasId } },
    orderBy: [{ prodi: { kode: "asc" } }, { tanggalMulai: "desc" }],
    select: {
      id: true,
      tanggalMulai: true,
      tanggalSelesai: true,
      prodi: { select: { id: true, kode: true, nama: true } },
      dosen: { select: { id: true, kode: true, nama: true, nip: true, aktif: true } },
    },
  });
}

/** Mata kuliah yang memiliki kelas atau Koordinator pada periode itu, beserta pengampu kelasnya. */
export function daftarKoordinator(fakultasId: number | null, periodeId: number) {
  return prisma.mataKuliah.findMany({
    where: {
      OR: [{ kelas: { some: { periodeAkademikId: periodeId } } }, { penugasanKoordinator: { some: { periodeAkademikId: periodeId } } }],
      ...(fakultasId === null ? {} : { kurikulum: { prodi: { fakultasId } } }),
    },
    orderBy: [{ kode: "asc" }],
    select: {
      id: true,
      kode: true,
      nama: true,
      aktif: true,
      kurikulum: { select: { kode: true } },
      kelas: {
        where: { periodeAkademikId: periodeId },
        orderBy: { kodeKelas: "asc" },
        select: { kodeKelas: true, kelasDosen: { select: { peran: true, dosen: { select: { id: true, kode: true, nama: true } } } } },
      },
      penugasanKoordinator: {
        where: { periodeAkademikId: periodeId },
        select: { dosen: { select: { id: true, kode: true, nama: true, aktif: true } } },
      },
    },
  });
}

/** Program studi suatu penugasan Kaprodi, untuk pemeriksaan lingkup di Server Action. */
export async function prodiPenugasanKaprodi(id: number): Promise<number> {
  const penugasan = await prisma.penugasanKaprodi.findUnique({ where: { id }, select: { prodiId: true } });
  if (!penugasan) throw galatTidakDitemukan("Penugasan Kaprodi");
  return penugasan.prodiId;
}

// --- Kaprodi ----------------------------------------------------------------------------------

/** KF-AUT-08: penugasan kedua ditolak selama Kaprodi program studi itu belum diakhiri. */
export async function tetapkanKaprodi(aktor: Aktor, data: MasukanKaprodi) {
  try {
    return await prisma.$transaction(async (tx) => {
      const prodi = await tx.prodi.findUnique({ where: { id: data.prodiId }, select: { nama: true, aktif: true } });
      if (!prodi) throw galatTidakDitemukan("Program studi");
      if (!prodi.aktif) {
        throw new GalatLayanan("PRODI_NONAKTIF", `${prodi.nama} nonaktif sehingga tidak dapat diberi Kaprodi baru.`, {
          prodiId: ["Program studi ini nonaktif."],
        });
      }
      await dosenAktif(tx, data.dosenId);

      const menjabat = await tx.penugasanKaprodi.findFirst({
        where: { prodiId: data.prodiId, tanggalSelesai: null },
        select: { dosen: { select: { nama: true } } },
      });
      if (menjabat) throw galatKaprodiGanda(prodi.nama, menjabat.dosen.nama);

      const baru = await tx.penugasanKaprodi.create({ data });
      await catatAudit(tx, { ...aktor, aksi: "TAMBAH", namaTabel: "penugasan_kaprodi", lingkup: await lingkupProdi(tx, baru.prodiId), idRekaman: baru.id, dataSesudah: keJson(baru) });
      return baru;
    });
  } catch (galat) {
    // Cadangan bila dua Admin menetapkan Kaprodi bersamaan (indeks unik parsial, SDD 5.9).
    if (apakahDuplikat(galat)) throw galatKaprodiGanda("Program studi ini", null);
    throw galat;
  }
}

function galatKaprodiGanda(prodi: string, dosen: string | null) {
  return new GalatLayanan(
    "KAPRODI_SUDAH_ADA",
    `${prodi} sudah memiliki Kaprodi yang menjabat${dosen ? ` (${dosen})` : ""}. Akhiri penugasan itu lebih dulu, lalu tetapkan Kaprodi baru (KF-AUT-08).`,
    { prodiId: ["Program studi ini sudah memiliki Kaprodi yang menjabat."] },
  );
}

/**
 * Mengakhiri penugasan hari ini (WIB). Peran Kaprodi hilang begitu `tanggal_selesai` terisi (SDD 9.1),
 * sehingga penugasan yang belum dimulai diakhiri pada tanggal mulainya, artinya batal.
 */
export async function akhiriKaprodi(aktor: Aktor, id: number) {
  return prisma.$transaction(async (tx) => {
    const lama = await tx.penugasanKaprodi.findUnique({ where: { id } });
    if (!lama) throw galatTidakDitemukan("Penugasan Kaprodi");
    if (lama.tanggalSelesai) {
      throw new GalatLayanan("SUDAH_BERAKHIR", `Penugasan ini sudah berakhir pada ${keTeksTanggal(lama.tanggalSelesai)}.`);
    }
    const hariIni = tanggalHariIni();
    const tanggalSelesai = hariIni < lama.tanggalMulai ? lama.tanggalMulai : hariIni;
    const baru = await tx.penugasanKaprodi.update({ where: { id }, data: { tanggalSelesai } });
    await catatAudit(tx, {
      ...aktor,
      aksi: "UBAH",
      namaTabel: "penugasan_kaprodi",
      lingkup: await lingkupProdi(tx, baru.prodiId),
      idRekaman: id,
      dataSebelum: keJson(lama),
      dataSesudah: keJson(baru),
    });
  });
}

// --- Koordinator Mata Kuliah ------------------------------------------------------------------

async function periodeTerbuka(tx: Prisma.TransactionClient, periodeId: number) {
  const periode = await tx.periodeAkademik.findUnique({ where: { id: periodeId }, select: { tahunAjaran: true, semester: true, ditutup: true } });
  if (!periode) throw galatTidakDitemukan("Periode akademik");
  if (periode.ditutup) {
    throw new GalatLayanan(
      "PERIODE_DITUTUP",
      `Periode ${labelPeriode(periode)} sudah ditutup sehingga penugasan Koordinatornya hanya dapat dibaca (KF-DI-06).`,
    );
  }
}

/** Menetapkan atau mengganti Koordinator satu mata kuliah pada satu periode (UQ mata kuliah + periode). */
export async function tetapkanKoordinator(aktor: Aktor, data: MasukanKoordinator) {
  return prisma.$transaction(async (tx) => {
    const mataKuliah = await tx.mataKuliah.findUnique({ where: { id: data.mataKuliahId }, select: { kode: true, aktif: true } });
    if (!mataKuliah) throw galatTidakDitemukan("Mata kuliah");
    await periodeTerbuka(tx, data.periodeAkademikId);
    await dosenAktif(tx, data.dosenId);

    const kunci = { mataKuliahId_periodeAkademikId: { mataKuliahId: data.mataKuliahId, periodeAkademikId: data.periodeAkademikId } };
    const lama = await tx.penugasanKoordinator.findUnique({ where: kunci });
    if (lama?.dosenId === data.dosenId) return;
    if (!lama && !mataKuliah.aktif) {
      throw new GalatLayanan("MATA_KULIAH_NONAKTIF", `Mata kuliah ${mataKuliah.kode} nonaktif sehingga tidak dapat diberi Koordinator baru.`);
    }

    const baru = await tx.penugasanKoordinator.upsert({ where: kunci, create: data, update: { dosenId: data.dosenId } });
    await catatAudit(tx, {
      ...aktor,
      aksi: lama ? "UBAH" : "TAMBAH",
      namaTabel: "penugasan_koordinator",
      lingkup: await lingkupMataKuliah(tx, baru.mataKuliahId),
      idRekaman: baru.id,
      dataSebelum: lama ? keJson(lama) : undefined,
      dataSesudah: keJson(baru),
    });
  });
}

/** Mengakhiri penugasan Koordinator: barisnya dihapus dan tercatat di log audit. */
export async function akhiriKoordinator(aktor: Aktor, mataKuliahId: number, periodeId: number) {
  return prisma.$transaction(async (tx) => {
    await periodeTerbuka(tx, periodeId);
    const kunci = { mataKuliahId_periodeAkademikId: { mataKuliahId, periodeAkademikId: periodeId } };
    const lama = await tx.penugasanKoordinator.findUnique({ where: kunci });
    if (!lama) return;
    await tx.penugasanKoordinator.delete({ where: kunci });
    await catatAudit(tx, { ...aktor, aksi: "HAPUS", namaTabel: "penugasan_koordinator", lingkup: await lingkupMataKuliah(tx, mataKuliahId), idRekaman: lama.id, dataSebelum: keJson(lama) });
  });
}
