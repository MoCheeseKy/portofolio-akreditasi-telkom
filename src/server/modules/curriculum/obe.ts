import "server-only";
import { z } from "zod";

import type { Prisma } from "@/generated/prisma/client";
import { AspekCpl } from "@/generated/prisma/enums";
import { prisma } from "@/server/infra/db";
import { bilanganBulat, idOpsional, idWajib, kodeWajib, teksOpsional, teksWajib } from "@/lib/validation/form";
import { catatAudit, lingkupKurikulum, type Aktor, keJson } from "@/server/shared/audit";
import { apakahDuplikat, GalatLayanan } from "@/server/shared/errors";

/*
 * Profil Lulusan, CPL, dan sumber turunan CPL per kurikulum (SDD 6.3–6.5; KF-OBE-01 s.d. 03, UI-06).
 * Dikelola Kaprodi pada kurikulum program studinya. Data yang sudah dirujuk tidak dihapus (KF-DI-02):
 * CPL dinonaktifkan, Profil Lulusan dilepas dulu dari CPL-nya.
 */

export const skemaProfilLulusan = z.object({
  id: idOpsional,
  kurikulumId: idWajib("Kurikulum"),
  kode: kodeWajib("Kode profil lulusan"),
  nama: teksWajib("Nama profil lulusan", 150),
  deskripsi: teksOpsional("Deskripsi", 2000),
});

export const skemaCpl = z.object({
  id: idOpsional,
  kurikulumId: idWajib("Kurikulum"),
  kode: kodeWajib("Kode CPL"),
  rumusan: teksWajib("Rumusan CPL", 2000),
  aspek: z.enum(AspekCpl, "Aspek CPL wajib dipilih."),
  // Kolom smallint; kosong berarti diurutkan setelah CPL bernomor urut.
  urutan: z
    .preprocess((nilai) => (nilai === "" ? undefined : nilai), bilanganBulat("Urutan", 1, 999).optional())
    .transform((nilai) => nilai ?? null),
  // KF-OBE-03: satu atau lebih Profil Lulusan sebagai sumber turunan; boleh dilengkapi kemudian.
  profilLulusanId: z
    .array(z.coerce.number().int().positive("Profil lulusan tidak valid."))
    .default([])
    .transform((daftar) => [...new Set(daftar)].sort((a, b) => a - b)),
});

export type MasukanProfilLulusan = z.output<typeof skemaProfilLulusan>;
export type MasukanCpl = z.output<typeof skemaCpl>;

const galatTidakDitemukan = (label: string) =>
  new GalatLayanan("TIDAK_DITEMUKAN", `${label} tidak ditemukan. Muat ulang halaman, lalu coba lagi.`);

// --- Baca -------------------------------------------------------------------------------------

/** Kurikulum suatu program studi, yang aktif dan terbaru lebih dulu. */
export function daftarKurikulumProdi(prodiId: number) {
  return prisma.kurikulum.findMany({
    where: { prodiId },
    orderBy: [{ aktif: "desc" }, { tahunPenerapan: "desc" }, { kode: "asc" }],
    select: { id: true, kode: true, nama: true, aktif: true },
  });
}

export function daftarProfilLulusan(kurikulumId: number) {
  return prisma.profilLulusan.findMany({
    where: { kurikulumId },
    orderBy: { kode: "asc" },
    select: { id: true, kode: true, nama: true, deskripsi: true, _count: { select: { cpl: true } } },
  });
}

export function daftarCpl(kurikulumId: number) {
  return prisma.cpl.findMany({
    where: { kurikulumId },
    orderBy: [{ aktif: "desc" }, { urutan: { sort: "asc", nulls: "last" } }, { kode: "asc" }],
    select: {
      id: true,
      kode: true,
      rumusan: true,
      aspek: true,
      urutan: true,
      aktif: true,
      profilLulusan: { select: { profilLulusan: { select: { id: true, kode: true } } }, orderBy: { profilLulusan: { kode: "asc" } } },
      _count: { select: { cpmk: true, rekapCpl: true, rekapCplDetail: true, cqiProdi: true } },
    },
  });
}

/** Kurikulum pemilik Profil Lulusan, untuk pemeriksaan lingkup di Server Action. */
export async function kurikulumProfilLulusan(id: number): Promise<number> {
  const profil = await prisma.profilLulusan.findUnique({ where: { id }, select: { kurikulumId: true } });
  if (!profil) throw galatTidakDitemukan("Profil lulusan");
  return profil.kurikulumId;
}

/** Kurikulum pemilik CPL, untuk pemeriksaan lingkup di Server Action. */
export async function kurikulumCpl(id: number): Promise<number> {
  const cpl = await prisma.cpl.findUnique({ where: { id }, select: { kurikulumId: true } });
  if (!cpl) throw galatTidakDitemukan("CPL");
  return cpl.kurikulumId;
}

async function kurikulumUntukData(tx: Prisma.TransactionClient, kurikulumId: number, dataBaru: boolean, label: string) {
  const kurikulum = await tx.kurikulum.findUnique({ where: { id: kurikulumId }, select: { aktif: true } });
  if (!kurikulum) throw galatTidakDitemukan("Kurikulum");
  if (dataBaru && !kurikulum.aktif) {
    throw new GalatLayanan(
      "KURIKULUM_NONAKTIF",
      `${label} baru tidak dapat ditambahkan ke kurikulum nonaktif. Minta Admin mengaktifkan kurikulum itu atau pilih kurikulum lain.`,
    );
  }
}

/** Rekaman yang diubah harus tetap pada kurikulumnya; berpindah kurikulum tidak didukung. */
function galatPindahKurikulum(label: string) {
  return new GalatLayanan("KURIKULUM_BERBEDA", `${label} tidak dapat dipindahkan ke kurikulum lain. Muat ulang halaman, lalu coba lagi.`);
}

// --- Profil Lulusan (KF-OBE-01) ---------------------------------------------------------------

export async function simpanProfilLulusan(aktor: Aktor, data: MasukanProfilLulusan) {
  const { id, ...isi } = data;
  try {
    return await prisma.$transaction(async (tx) => {
      await kurikulumUntukData(tx, isi.kurikulumId, id === null, "Profil lulusan");
      if (id === null) {
        const baru = await tx.profilLulusan.create({ data: isi });
        await catatAudit(tx, { ...aktor, aksi: "TAMBAH", namaTabel: "profil_lulusan", lingkup: await lingkupKurikulum(tx, isi.kurikulumId), idRekaman: baru.id, dataSesudah: keJson(baru) });
        return;
      }
      const lama = await tx.profilLulusan.findUnique({ where: { id } });
      if (!lama) throw galatTidakDitemukan("Profil lulusan");
      if (lama.kurikulumId !== isi.kurikulumId) throw galatPindahKurikulum("Profil lulusan");
      const baru = await tx.profilLulusan.update({ where: { id }, data: isi });
      await catatAudit(tx, {
        ...aktor,
        aksi: "UBAH",
        namaTabel: "profil_lulusan",
        lingkup: await lingkupKurikulum(tx, isi.kurikulumId),
        idRekaman: id,
        dataSebelum: keJson(lama),
        dataSesudah: keJson(baru),
      });
    });
  } catch (galat) {
    if (apakahDuplikat(galat)) {
      throw new GalatLayanan("KODE_GANDA", `Kode profil lulusan ${isi.kode} sudah dipakai pada kurikulum ini. Gunakan kode lain.`, {
        kode: [`Kode ${isi.kode} sudah dipakai pada kurikulum ini.`],
      });
    }
    throw galat;
  }
}

/** Profil Lulusan tidak memiliki status aktif, sehingga hanya dapat dihapus selama belum menjadi sumber turunan CPL. */
export async function hapusProfilLulusan(aktor: Aktor, id: number) {
  return prisma.$transaction(async (tx) => {
    const lama = await tx.profilLulusan.findUnique({ where: { id }, include: { cpl: { select: { cpl: { select: { kode: true } } } } } });
    if (!lama) throw galatTidakDitemukan("Profil lulusan");
    const { cpl, ...dataLama } = lama;
    if (cpl.length > 0) {
      throw new GalatLayanan(
        "PROFIL_LULUSAN_DIPAKAI",
        `${lama.kode} masih menjadi sumber turunan ${cpl.map((c) => c.cpl.kode).join(", ")}. Lepaskan dari CPL tersebut lebih dulu, lalu hapus.`,
      );
    }
    await tx.profilLulusan.delete({ where: { id } });
    await catatAudit(tx, { ...aktor, aksi: "HAPUS", namaTabel: "profil_lulusan", lingkup: await lingkupKurikulum(tx, lama.kurikulumId), idRekaman: id, dataSebelum: keJson(dataLama) });
  });
}

// --- CPL dan sumber turunan (KF-OBE-02, 03) ---------------------------------------------------

/** Menyimpan CPL beserta seluruh sumber turunannya; daftar Profil Lulusan menggantikan yang lama. */
export async function simpanCpl(aktor: Aktor, data: MasukanCpl) {
  const { id, profilLulusanId, ...isi } = data;
  try {
    return await prisma.$transaction(async (tx) => {
      await kurikulumUntukData(tx, isi.kurikulumId, id === null, "CPL");
      const profil = await tx.profilLulusan.findMany({
        where: { id: { in: profilLulusanId }, kurikulumId: isi.kurikulumId },
        select: { id: true },
      });
      if (profil.length !== profilLulusanId.length) {
        throw new GalatLayanan("PROFIL_LULUSAN_TIDAK_VALID", "Sumber turunan harus Profil Lulusan pada kurikulum yang sama. Muat ulang halaman, lalu coba lagi.", {
          profilLulusanId: ["Pilih Profil Lulusan dari kurikulum ini."],
        });
      }

      if (id === null) {
        const baru = await tx.cpl.create({ data: isi });
        await tx.cplProfilLulusan.createMany({ data: profilLulusanId.map((p) => ({ cplId: baru.id, profilLulusanId: p })) });
        await catatAudit(tx, {
          ...aktor,
          aksi: "TAMBAH",
          namaTabel: "cpl",
          lingkup: await lingkupKurikulum(tx, isi.kurikulumId),
          idRekaman: baru.id,
          dataSesudah: keJson({ ...baru, profilLulusanId }),
        });
        return;
      }

      const lama = await tx.cpl.findUnique({ where: { id }, include: { profilLulusan: { select: { profilLulusanId: true } } } });
      if (!lama) throw galatTidakDitemukan("CPL");
      if (lama.kurikulumId !== isi.kurikulumId) throw galatPindahKurikulum("CPL");
      const { profilLulusan, ...dataLama } = lama;
      const profilLama = profilLulusan.map((p) => p.profilLulusanId).sort((a, b) => a - b);

      const baru = await tx.cpl.update({ where: { id }, data: isi });
      await tx.cplProfilLulusan.deleteMany({ where: { cplId: id, profilLulusanId: { notIn: profilLulusanId } } });
      await tx.cplProfilLulusan.createMany({
        data: profilLulusanId.map((p) => ({ cplId: id, profilLulusanId: p })),
        skipDuplicates: true,
      });
      await catatAudit(tx, {
        ...aktor,
        aksi: "UBAH",
        namaTabel: "cpl",
        lingkup: await lingkupKurikulum(tx, isi.kurikulumId),
        idRekaman: id,
        dataSebelum: keJson({ ...dataLama, profilLulusanId: profilLama }),
        dataSesudah: keJson({ ...baru, profilLulusanId }),
      });
    });
  } catch (galat) {
    if (apakahDuplikat(galat)) {
      throw new GalatLayanan("KODE_GANDA", `Kode CPL ${isi.kode} sudah dipakai pada kurikulum ini. Gunakan kode lain.`, {
        kode: [`Kode ${isi.kode} sudah dipakai pada kurikulum ini.`],
      });
    }
    throw galat;
  }
}

/** KF-DI-02: CPL yang sudah dirujuk dinonaktifkan; CPL nonaktif tidak dapat dipilih untuk keterkaitan baru. */
export async function aturStatusCpl(aktor: Aktor, id: number, aktif: boolean) {
  return prisma.$transaction(async (tx) => {
    const lama = await tx.cpl.findUnique({ where: { id }, select: { aktif: true, kurikulumId: true, kurikulum: { select: { aktif: true } } } });
    if (!lama) throw galatTidakDitemukan("CPL");
    if (lama.aktif === aktif) return;
    if (aktif && !lama.kurikulum.aktif) {
      throw new GalatLayanan("KURIKULUM_NONAKTIF", "CPL tidak dapat diaktifkan karena kurikulumnya nonaktif. Minta Admin mengaktifkan kurikulum itu lebih dulu.");
    }
    await tx.cpl.update({ where: { id }, data: { aktif } });
    await catatAudit(tx, { ...aktor, aksi: "UBAH", namaTabel: "cpl", lingkup: await lingkupKurikulum(tx, lama.kurikulumId), idRekaman: id, dataSebelum: { aktif: lama.aktif }, dataSesudah: { aktif } });
  });
}

/** CPL hanya dapat dihapus selama belum dikaitkan dengan CPMK dan belum masuk rekap atau CQI program studi. */
export async function hapusCpl(aktor: Aktor, id: number) {
  return prisma.$transaction(async (tx) => {
    const lama = await tx.cpl.findUnique({
      where: { id },
      include: {
        profilLulusan: { select: { profilLulusanId: true } },
        _count: { select: { cpmk: true, rekapCpl: true, rekapCplDetail: true, cqiProdi: true } },
      },
    });
    if (!lama) throw galatTidakDitemukan("CPL");
    const { _count: jumlah, profilLulusan, ...dataLama } = lama;
    if (jumlah.cpmk + jumlah.rekapCpl + jumlah.rekapCplDetail + jumlah.cqiProdi > 0) {
      throw new GalatLayanan(
        "CPL_SUDAH_DIPAKAI",
        `${lama.kode} sudah dikaitkan dengan CPMK atau dipakai portofolio sehingga tidak dapat dihapus. Nonaktifkan CPL ini sebagai gantinya.`,
      );
    }
    // Sumber turunan ikut terhapus (hapus berantai, SDD 6.5).
    await tx.cpl.delete({ where: { id } });
    await catatAudit(tx, {
      ...aktor,
      aksi: "HAPUS",
      namaTabel: "cpl",
      lingkup: await lingkupKurikulum(tx, lama.kurikulumId),
      idRekaman: id,
      dataSebelum: keJson({ ...dataLama, profilLulusanId: profilLulusan.map((p) => p.profilLulusanId) }),
    });
  });
}
