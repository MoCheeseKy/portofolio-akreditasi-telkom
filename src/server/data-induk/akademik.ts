import "server-only";
import { z } from "zod";

import { SifatMk } from "@/generated/prisma/enums";
import { prisma } from "@/lib/db";
import { bilanganBulat, idOpsional, idWajib, kodeWajib, teksWajib } from "@/lib/formulir";
import { catatAudit, lingkupKurikulum, lingkupMataKuliah, lingkupProdi, type Aktor } from "@/server/audit/catat";
import { apakahDuplikat, GalatLayanan, keJson } from "@/server/galat";

/*
 * Data induk akademik (SDD 5.10, 6.1, 6.2; KF-DI-01, 02): kurikulum dan mata kuliah.
 * Data tidak dihapus, melainkan dinonaktifkan. Setiap perubahan dicatat di log audit dalam
 * transaksi yang sama.
 */

export const skemaKurikulum = z.object({
  id: idOpsional,
  prodiId: idWajib("Program studi"),
  kode: kodeWajib("Kode kurikulum"),
  nama: teksWajib("Nama kurikulum", 100),
  tahunPenerapan: bilanganBulat("Tahun penerapan", 2000, 2100),
});

export const skemaMataKuliah = z.object({
  id: idOpsional,
  kurikulumId: idWajib("Kurikulum"),
  kode: kodeWajib("Kode mata kuliah"),
  nama: teksWajib("Nama mata kuliah", 150),
  // Rentang mengikuti CHECK pada tabel mata_kuliah (SDD 5.10).
  sks: bilanganBulat("SKS", 1, 24),
  semesterKe: bilanganBulat("Semester", 1, 14),
  sifat: z.enum(SifatMk, "Sifat mata kuliah wajib dipilih."),
});

export type MasukanKurikulum = z.output<typeof skemaKurikulum>;
export type MasukanMataKuliah = z.output<typeof skemaMataKuliah>;

const galatTidakDitemukan = (label: string) =>
  new GalatLayanan("TIDAK_DITEMUKAN", `${label} tidak ditemukan. Muat ulang halaman, lalu coba lagi.`);

// --- Baca -------------------------------------------------------------------------------------

/** `fakultasId` dari lingkup Admin fakultas; kosong berarti seluruh fakultas. */
export function daftarKurikulum(fakultasId: number | null) {
  return prisma.kurikulum.findMany({
    where: fakultasId === null ? {} : { prodi: { fakultasId } },
    orderBy: [{ aktif: "desc" }, { prodi: { kode: "asc" } }, { tahunPenerapan: "desc" }],
    select: {
      id: true,
      kode: true,
      nama: true,
      tahunPenerapan: true,
      aktif: true,
      prodi: { select: { id: true, nama: true, aktif: true } },
      _count: { select: { mataKuliah: true } },
    },
  });
}

export function daftarMataKuliah(fakultasId: number | null) {
  return prisma.mataKuliah.findMany({
    where: fakultasId === null ? {} : { kurikulum: { prodi: { fakultasId } } },
    orderBy: [{ aktif: "desc" }, { kurikulum: { tahunPenerapan: "desc" } }, { semesterKe: "asc" }, { kode: "asc" }],
    select: {
      id: true,
      kode: true,
      nama: true,
      sks: true,
      semesterKe: true,
      sifat: true,
      aktif: true,
      kurikulum: { select: { id: true, nama: true, aktif: true, prodi: { select: { nama: true } } } },
    },
  });
}

// --- Kurikulum --------------------------------------------------------------------------------

export async function simpanKurikulum(aktor: Aktor, data: MasukanKurikulum) {
  const { id, ...isi } = data;
  try {
    return await simpanKurikulumDalamTransaksi(aktor, id, isi);
  } catch (galat) {
    if (apakahDuplikat(galat)) {
      throw new GalatLayanan("KODE_GANDA", `Kode kurikulum ${isi.kode} sudah dipakai. Gunakan kode lain.`, {
        kode: [`Kode ${isi.kode} sudah dipakai.`],
      });
    }
    throw galat;
  }
}

function simpanKurikulumDalamTransaksi(aktor: Aktor, id: number | null, isi: Omit<MasukanKurikulum, "id">) {
  return prisma.$transaction(async (tx) => {
    const prodi = await tx.prodi.findUnique({ where: { id: isi.prodiId }, select: { aktif: true } });
    if (!prodi) throw galatTidakDitemukan("Program studi");

    if (id === null) {
      if (!prodi.aktif) {
        throw new GalatLayanan(
          "PRODI_NONAKTIF",
          "Kurikulum baru tidak dapat ditambahkan ke program studi nonaktif. Aktifkan program studi itu lebih dulu atau pilih yang lain.",
          { prodiId: ["Program studi ini nonaktif."] },
        );
      }
      const baru = await tx.kurikulum.create({ data: isi });
      await catatAudit(tx, { ...aktor, aksi: "TAMBAH", namaTabel: "kurikulum", lingkup: await lingkupProdi(tx, baru.prodiId), idRekaman: baru.id, dataSesudah: keJson(baru) });
      // Setiap kurikulum memiliki parameter penilaian sendiri dengan nilai bawaan SRS 2.5.
      const parameter = await tx.parameterPenilaian.create({ data: { kurikulumId: baru.id } });
      await catatAudit(tx, {
        ...aktor,
        aksi: "TAMBAH",
        namaTabel: "parameter_penilaian",
        lingkup: await lingkupProdi(tx, baru.prodiId),
        idRekaman: parameter.id,
        dataSesudah: keJson(parameter),
      });
      return baru;
    }

    const lama = await tx.kurikulum.findUnique({
      where: { id },
      include: { _count: { select: { mataKuliah: true, cpl: true, profilLulusan: true, mahasiswa: true } } },
    });
    if (!lama) throw galatTidakDitemukan("Kurikulum");
    const { _count: jumlah, ...dataLama } = lama;
    // Kurikulum yang sudah berisi data tidak boleh pindah program studi: CPL, mata kuliah, dan
    // mahasiswanya terikat pada program studi asal.
    if (isi.prodiId !== lama.prodiId && jumlah.mataKuliah + jumlah.cpl + jumlah.profilLulusan + jumlah.mahasiswa > 0) {
      throw new GalatLayanan(
        "KURIKULUM_SUDAH_DIPAKAI",
        "Program studi kurikulum ini tidak dapat diubah karena kurikulum sudah memiliki mata kuliah, profil lulusan, CPL, atau mahasiswa. Buat kurikulum baru pada program studi tujuan.",
        { prodiId: ["Kurikulum sudah berisi data."] },
      );
    }
    const baru = await tx.kurikulum.update({ where: { id }, data: isi });
    await catatAudit(tx, {
      ...aktor,
      aksi: "UBAH",
      namaTabel: "kurikulum",
      lingkup: await lingkupProdi(tx, baru.prodiId),
      idRekaman: id,
      dataSebelum: keJson(dataLama),
      dataSesudah: keJson(baru),
    });
    return baru;
  });
}

/** KF-DI-02: menonaktifkan atau mengaktifkan kembali; data tidak pernah dihapus. */
export async function aturStatusKurikulum(aktor: Aktor, id: number, aktif: boolean) {
  return prisma.$transaction(async (tx) => {
    const lama = await tx.kurikulum.findUnique({ where: { id }, select: { aktif: true, prodi: { select: { aktif: true } } } });
    if (!lama) throw galatTidakDitemukan("Kurikulum");
    if (lama.aktif === aktif) return;
    if (aktif && !lama.prodi.aktif) {
      throw new GalatLayanan(
        "PRODI_NONAKTIF",
        "Kurikulum tidak dapat diaktifkan karena program studinya nonaktif. Aktifkan program studi itu lebih dulu.",
      );
    }
    await tx.kurikulum.update({ where: { id }, data: { aktif } });
    await catatAudit(tx, {
      ...aktor,
      aksi: "UBAH",
      namaTabel: "kurikulum",
      lingkup: await lingkupKurikulum(tx, id),
      idRekaman: id,
      dataSebelum: { aktif: lama.aktif },
      dataSesudah: { aktif },
    });
  });
}

// --- Mata kuliah ------------------------------------------------------------------------------

export async function simpanMataKuliah(aktor: Aktor, data: MasukanMataKuliah) {
  const { id, ...isi } = data;
  try {
    return await prisma.$transaction(async (tx) => {
      const kurikulum = await tx.kurikulum.findUnique({ where: { id: isi.kurikulumId }, select: { aktif: true } });
      if (!kurikulum) throw galatTidakDitemukan("Kurikulum");

      if (id === null) {
        if (!kurikulum.aktif) {
          throw new GalatLayanan(
            "KURIKULUM_NONAKTIF",
            "Mata kuliah baru tidak dapat ditambahkan ke kurikulum nonaktif. Aktifkan kurikulum itu lebih dulu atau pilih yang lain.",
            { kurikulumId: ["Kurikulum ini nonaktif."] },
          );
        }
        const baru = await tx.mataKuliah.create({ data: isi });
        await catatAudit(tx, { ...aktor, aksi: "TAMBAH", namaTabel: "mata_kuliah", lingkup: await lingkupKurikulum(tx, baru.kurikulumId), idRekaman: baru.id, dataSesudah: keJson(baru) });
        return baru;
      }

      const lama = await tx.mataKuliah.findUnique({
        where: { id },
        include: { _count: { select: { cpmk: true, kelas: true } } },
      });
      if (!lama) throw galatTidakDitemukan("Mata kuliah");
      const { _count: jumlah, ...dataLama } = lama;
      // CPMK hanya boleh dikaitkan dengan CPL kurikulum yang sama (KF-OBE-06, pemicu cpmk_cpl).
      if (isi.kurikulumId !== lama.kurikulumId && jumlah.cpmk + jumlah.kelas > 0) {
        throw new GalatLayanan(
          "MATA_KULIAH_SUDAH_DIPAKAI",
          "Kurikulum mata kuliah ini tidak dapat diubah karena mata kuliah sudah memiliki CPMK atau kelas. Tambahkan mata kuliah baru pada kurikulum tujuan.",
          { kurikulumId: ["Mata kuliah sudah memiliki CPMK atau kelas."] },
        );
      }
      const baru = await tx.mataKuliah.update({ where: { id }, data: isi });
      await catatAudit(tx, {
        ...aktor,
        aksi: "UBAH",
        namaTabel: "mata_kuliah",
        lingkup: await lingkupKurikulum(tx, baru.kurikulumId),
        idRekaman: id,
        dataSebelum: keJson(dataLama),
        dataSesudah: keJson(baru),
      });
      return baru;
    });
  } catch (galat) {
    if (apakahDuplikat(galat)) {
      throw new GalatLayanan("KODE_GANDA", `Kode mata kuliah ${isi.kode} sudah dipakai pada kurikulum ini. Gunakan kode lain.`, {
        kode: [`Kode ${isi.kode} sudah dipakai pada kurikulum ini.`],
      });
    }
    throw galat;
  }
}

export async function aturStatusMataKuliah(aktor: Aktor, id: number, aktif: boolean) {
  return prisma.$transaction(async (tx) => {
    const lama = await tx.mataKuliah.findUnique({
      where: { id },
      select: { aktif: true, kurikulum: { select: { aktif: true } } },
    });
    if (!lama) throw galatTidakDitemukan("Mata kuliah");
    if (lama.aktif === aktif) return;
    if (aktif && !lama.kurikulum.aktif) {
      throw new GalatLayanan(
        "KURIKULUM_NONAKTIF",
        "Mata kuliah tidak dapat diaktifkan karena kurikulumnya nonaktif. Aktifkan kurikulum itu lebih dulu.",
      );
    }
    await tx.mataKuliah.update({ where: { id }, data: { aktif } });
    await catatAudit(tx, {
      ...aktor,
      aksi: "UBAH",
      namaTabel: "mata_kuliah",
      lingkup: await lingkupMataKuliah(tx, id),
      idRekaman: id,
      dataSebelum: { aktif: lama.aktif },
      dataSesudah: { aktif },
    });
  });
}
