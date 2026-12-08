import "server-only";
import { z } from "zod";

import { Jenjang } from "@/generated/prisma/enums";
import { prisma } from "@/lib/db";
import { idOpsional, idWajib, kodeWajib, teksOpsional, teksWajib } from "@/lib/formulir";
import { catatAudit, LINGKUP_UMUM, lingkupFakultas, lingkupProdi, type Aktor } from "@/server/audit/catat";
import { apakahDuplikat, GalatLayanan, keJson } from "@/server/galat";

/*
 * Data induk organisasi (SDD 5.1–5.3, KF-DI-01, 02): perguruan tinggi, fakultas, program studi.
 * Data tidak dihapus, melainkan dinonaktifkan. Setiap perubahan dicatat di log
 * audit dalam transaksi yang sama.
 */

export const skemaPerguruanTinggi = z.object({
  id: idOpsional,
  nama: teksWajib("Nama perguruan tinggi", 150),
  alamat: teksOpsional("Alamat", 1000),
});

export const skemaFakultas = z.object({
  id: idOpsional,
  perguruanTinggiId: idWajib("Perguruan tinggi"),
  kode: kodeWajib("Kode fakultas"),
  nama: teksWajib("Nama fakultas", 150),
});

export const skemaProdi = z.object({
  id: idOpsional,
  fakultasId: idWajib("Fakultas"),
  kode: kodeWajib("Kode program studi"),
  nama: teksWajib("Nama program studi", 150),
  jenjang: z.enum(Jenjang, "Jenjang wajib dipilih."),
});

export type MasukanPerguruanTinggi = z.output<typeof skemaPerguruanTinggi>;
export type MasukanFakultas = z.output<typeof skemaFakultas>;
export type MasukanProdi = z.output<typeof skemaProdi>;

const galatKodeGanda = (label: string, nilai: string) =>
  new GalatLayanan("KODE_GANDA", `${label} ${nilai} sudah dipakai. Gunakan kode lain.`, {
    kode: [`${label} ${nilai} sudah dipakai.`],
  });

const galatTidakDitemukan = (label: string) =>
  new GalatLayanan("TIDAK_DITEMUKAN", `${label} tidak ditemukan. Muat ulang halaman, lalu coba lagi.`);

// --- Baca -------------------------------------------------------------------------------------

export function daftarPerguruanTinggi() {
  return prisma.perguruanTinggi.findMany({
    orderBy: [{ aktif: "desc" }, { nama: "asc" }],
    select: { id: true, nama: true, alamat: true, aktif: true, _count: { select: { fakultas: true } } },
  });
}

/** `fakultasId` dari lingkup Admin fakultas; kosong berarti seluruh fakultas. */
export function daftarFakultas(fakultasId: number | null) {
  return prisma.fakultas.findMany({
    where: fakultasId === null ? {} : { id: fakultasId },
    orderBy: [{ aktif: "desc" }, { kode: "asc" }],
    select: {
      id: true,
      kode: true,
      nama: true,
      aktif: true,
      perguruanTinggi: { select: { id: true, nama: true, aktif: true } },
      _count: { select: { prodi: true } },
    },
  });
}

export function daftarProdi(fakultasId: number | null) {
  return prisma.prodi.findMany({
    where: fakultasId === null ? {} : { fakultasId },
    orderBy: [{ aktif: "desc" }, { kode: "asc" }],
    select: {
      id: true,
      kode: true,
      nama: true,
      jenjang: true,
      aktif: true,
      fakultas: { select: { id: true, kode: true, nama: true, aktif: true } },
    },
  });
}

// --- Ubah -------------------------------------------------------------------------------------

export async function simpanPerguruanTinggi(aktor: Aktor, data: MasukanPerguruanTinggi) {
  const { id, ...isi } = data;
  return prisma.$transaction(async (tx) => {
    if (id === null) {
      const baru = await tx.perguruanTinggi.create({ data: isi });
      await catatAudit(tx, { ...aktor, aksi: "TAMBAH", namaTabel: "perguruan_tinggi", lingkup: LINGKUP_UMUM, idRekaman: baru.id, dataSesudah: keJson(baru) });
      return baru;
    }
    const lama = await tx.perguruanTinggi.findUnique({ where: { id } });
    if (!lama) throw galatTidakDitemukan("Perguruan tinggi");
    const baru = await tx.perguruanTinggi.update({ where: { id }, data: isi });
    await catatAudit(tx, {
      ...aktor,
      aksi: "UBAH",
      namaTabel: "perguruan_tinggi",
      lingkup: LINGKUP_UMUM,
      idRekaman: id,
      dataSebelum: keJson(lama),
      dataSesudah: keJson(baru),
    });
    return baru;
  });
}

export async function simpanFakultas(aktor: Aktor, data: MasukanFakultas) {
  const { id, ...isi } = data;
  try {
    return await prisma.$transaction(async (tx) => {
      const pt = await tx.perguruanTinggi.findUnique({ where: { id: isi.perguruanTinggiId }, select: { aktif: true } });
      if (!pt) throw galatTidakDitemukan("Perguruan tinggi");
      if (id === null) {
        if (!pt.aktif) {
          throw new GalatLayanan(
            "PERGURUAN_TINGGI_NONAKTIF",
            "Fakultas baru tidak dapat ditambahkan ke perguruan tinggi nonaktif. Aktifkan perguruan tinggi itu lebih dulu atau pilih yang lain.",
            { perguruanTinggiId: ["Perguruan tinggi ini nonaktif."] },
          );
        }
        const baru = await tx.fakultas.create({ data: isi });
        await catatAudit(tx, { ...aktor, aksi: "TAMBAH", namaTabel: "fakultas", lingkup: lingkupFakultas(baru.id), idRekaman: baru.id, dataSesudah: keJson(baru) });
        return baru;
      }
      const lama = await tx.fakultas.findUnique({ where: { id } });
      if (!lama) throw galatTidakDitemukan("Fakultas");
      const baru = await tx.fakultas.update({ where: { id }, data: isi });
      await catatAudit(tx, {
        ...aktor,
        aksi: "UBAH",
        namaTabel: "fakultas",
        lingkup: lingkupFakultas(id),
        idRekaman: id,
        dataSebelum: keJson(lama),
        dataSesudah: keJson(baru),
      });
      return baru;
    });
  } catch (galat) {
    if (apakahDuplikat(galat)) throw galatKodeGanda("Kode fakultas", isi.kode);
    throw galat;
  }
}

export async function simpanProdi(aktor: Aktor, data: MasukanProdi) {
  const { id, ...isi } = data;
  try {
    return await prisma.$transaction(async (tx) => {
      const fakultas = await tx.fakultas.findUnique({ where: { id: isi.fakultasId }, select: { aktif: true } });
      if (!fakultas) throw galatTidakDitemukan("Fakultas");
      if (id === null) {
        if (!fakultas.aktif) {
          throw new GalatLayanan(
            "FAKULTAS_NONAKTIF",
            "Program studi baru tidak dapat ditambahkan ke fakultas nonaktif. Aktifkan fakultas itu lebih dulu atau pilih fakultas lain.",
            { fakultasId: ["Fakultas ini nonaktif."] },
          );
        }
        const baru = await tx.prodi.create({ data: isi });
        await catatAudit(tx, { ...aktor, aksi: "TAMBAH", namaTabel: "prodi", lingkup: { fakultasId: baru.fakultasId, prodiId: baru.id }, idRekaman: baru.id, dataSesudah: keJson(baru) });
        return baru;
      }
      const lama = await tx.prodi.findUnique({ where: { id } });
      if (!lama) throw galatTidakDitemukan("Program studi");
      const baru = await tx.prodi.update({ where: { id }, data: isi });
      await catatAudit(tx, {
        ...aktor,
        aksi: "UBAH",
        namaTabel: "prodi",
        lingkup: { fakultasId: baru.fakultasId, prodiId: baru.id },
        idRekaman: id,
        dataSebelum: keJson(lama),
        dataSesudah: keJson(baru),
      });
      return baru;
    });
  } catch (galat) {
    if (apakahDuplikat(galat)) throw galatKodeGanda("Kode program studi", isi.kode);
    throw galat;
  }
}

/** KF-DI-02: menonaktifkan atau mengaktifkan kembali; data tidak pernah dihapus. */
export async function aturStatusPerguruanTinggi(aktor: Aktor, id: number, aktif: boolean) {
  return prisma.$transaction(async (tx) => {
    const lama = await tx.perguruanTinggi.findUnique({ where: { id }, select: { aktif: true } });
    if (!lama) throw galatTidakDitemukan("Perguruan tinggi");
    if (lama.aktif === aktif) return;
    await tx.perguruanTinggi.update({ where: { id }, data: { aktif } });
    await catatAudit(tx, {
      ...aktor,
      aksi: "UBAH",
      namaTabel: "perguruan_tinggi",
      lingkup: LINGKUP_UMUM,
      idRekaman: id,
      dataSebelum: { aktif: lama.aktif },
      dataSesudah: { aktif },
    });
  });
}

export async function aturStatusFakultas(aktor: Aktor, id: number, aktif: boolean) {
  return prisma.$transaction(async (tx) => {
    const lama = await tx.fakultas.findUnique({
      where: { id },
      select: { aktif: true, perguruanTinggi: { select: { aktif: true } } },
    });
    if (!lama) throw galatTidakDitemukan("Fakultas");
    if (lama.aktif === aktif) return;
    if (aktif && !lama.perguruanTinggi.aktif) {
      throw new GalatLayanan(
        "PERGURUAN_TINGGI_NONAKTIF",
        "Fakultas tidak dapat diaktifkan karena perguruan tingginya nonaktif. Aktifkan perguruan tinggi itu lebih dulu.",
      );
    }
    await tx.fakultas.update({ where: { id }, data: { aktif } });
    await catatAudit(tx, {
      ...aktor,
      aksi: "UBAH",
      namaTabel: "fakultas",
      lingkup: lingkupFakultas(id),
      idRekaman: id,
      dataSebelum: { aktif: lama.aktif },
      dataSesudah: { aktif },
    });
  });
}

export async function aturStatusProdi(aktor: Aktor, id: number, aktif: boolean) {
  return prisma.$transaction(async (tx) => {
    const lama = await tx.prodi.findUnique({ where: { id }, select: { aktif: true, fakultas: { select: { aktif: true } } } });
    if (!lama) throw galatTidakDitemukan("Program studi");
    if (lama.aktif === aktif) return;
    if (aktif && !lama.fakultas.aktif) {
      throw new GalatLayanan(
        "FAKULTAS_NONAKTIF",
        "Program studi tidak dapat diaktifkan karena fakultasnya nonaktif. Aktifkan fakultas itu lebih dulu.",
      );
    }
    await tx.prodi.update({ where: { id }, data: { aktif } });
    await catatAudit(tx, {
      ...aktor,
      aksi: "UBAH",
      namaTabel: "prodi",
      lingkup: await lingkupProdi(tx, id),
      idRekaman: id,
      dataSebelum: { aktif: lama.aktif },
      dataSesudah: { aktif },
    });
  });
}
