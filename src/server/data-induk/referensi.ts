import "server-only";
import { z } from "zod";

import { LevelDokumen } from "@/generated/prisma/enums";
import { prisma } from "@/lib/db";
import { idOpsional, teksWajib } from "@/lib/formulir";
import { catatAudit, LINGKUP_UMUM, type Aktor } from "@/server/audit/catat";
import { apakahDuplikat, GalatLayanan, keJson } from "@/server/galat";

/*
 * Data referensi (SDD 6.8, 6.10, 7.11; KF-DI-07): metode pembelajaran, teknik asesmen, dan jenis
 * dokumen. Data referensi berlaku lintas fakultas. Metode dan teknik dinonaktifkan, bukan dihapus.
 * Jenis dokumen tidak memiliki status aktif, sehingga hanya jenis yang belum dirujuk dokumen dan
 * bukan bangkitan Sistem yang dapat dihapus (KF-DI-02).
 */

export const skemaReferensi = z.object({
  id: idOpsional,
  nama: teksWajib("Nama", 100),
});

export const skemaJenisDokumen = z.object({
  id: idOpsional,
  kode: teksWajib("Kode", 30)
    .transform((nilai) => nilai.toUpperCase())
    .pipe(z.string().regex(/^[A-Z0-9_]+$/, "Kode hanya boleh berisi huruf, angka, dan garis bawah, misalnya MK_RPS.")),
  nama: teksWajib("Nama", 150),
  level: z.enum(LevelDokumen, "Tingkat dokumen wajib dipilih."),
  wajib: z.enum(["WAJIB", "OPSIONAL"], "Status wajib dipilih.").transform((nilai) => nilai === "WAJIB"),
});

export type MasukanReferensi = z.output<typeof skemaReferensi>;
export type MasukanJenisDokumen = z.output<typeof skemaJenisDokumen>;

const galatTidakDitemukan = (label: string) =>
  new GalatLayanan("TIDAK_DITEMUKAN", `${label} tidak ditemukan. Muat ulang halaman, lalu coba lagi.`);

const galatNamaGanda = (label: string, nama: string) =>
  new GalatLayanan("DATA_GANDA", `${label} "${nama}" sudah ada. Gunakan nama lain.`, { nama: [`Nama "${nama}" sudah ada.`] });

// --- Baca -------------------------------------------------------------------------------------

export function daftarMetodePembelajaran() {
  return prisma.refMetodePembelajaran.findMany({
    orderBy: [{ aktif: "desc" }, { nama: "asc" }],
    select: { id: true, nama: true, aktif: true, _count: { select: { cpmk: true } } },
  });
}

export function daftarTeknikAsesmen() {
  return prisma.refTeknikAsesmen.findMany({
    orderBy: [{ aktif: "desc" }, { nama: "asc" }],
    select: { id: true, nama: true, aktif: true, _count: { select: { komponenPenilaian: true } } },
  });
}

export function daftarJenisDokumen() {
  return prisma.refJenisDokumen.findMany({
    orderBy: [{ level: "asc" }, { kode: "asc" }],
    select: {
      id: true,
      kode: true,
      nama: true,
      level: true,
      wajib: true,
      dibangkitkanSistem: true,
      _count: { select: { dokumen: true } },
    },
  });
}

// --- Metode pembelajaran ----------------------------------------------------------------------

export async function simpanMetodePembelajaran(aktor: Aktor, data: MasukanReferensi) {
  const { id, nama } = data;
  try {
    return await prisma.$transaction(async (tx) => {
      // Indeks unik membedakan huruf besar dan kecil; "ceramah" dan "Ceramah" tetap dianggap sama.
      const kembar = await tx.refMetodePembelajaran.findFirst({
        where: { nama: { equals: nama, mode: "insensitive" }, ...(id === null ? {} : { id: { not: id } }) },
        select: { nama: true },
      });
      if (kembar) throw galatNamaGanda("Metode pembelajaran", kembar.nama);
      if (id === null) {
        const baru = await tx.refMetodePembelajaran.create({ data: { nama } });
        await catatAudit(tx, {
          ...aktor,
          aksi: "TAMBAH",
          namaTabel: "ref_metode_pembelajaran",
          lingkup: LINGKUP_UMUM,
          idRekaman: baru.id,
          dataSesudah: keJson(baru),
        });
        return;
      }
      const lama = await tx.refMetodePembelajaran.findUnique({ where: { id } });
      if (!lama) throw galatTidakDitemukan("Metode pembelajaran");
      if (lama.nama === nama) return;
      const baru = await tx.refMetodePembelajaran.update({ where: { id }, data: { nama } });
      await catatAudit(tx, {
        ...aktor,
        aksi: "UBAH",
        namaTabel: "ref_metode_pembelajaran",
        lingkup: LINGKUP_UMUM,
        idRekaman: id,
        dataSebelum: keJson(lama),
        dataSesudah: keJson(baru),
      });
    });
  } catch (galat) {
    if (apakahDuplikat(galat)) throw galatNamaGanda("Metode pembelajaran", nama);
    throw galat;
  }
}

/** Metode nonaktif tetap melekat pada CPMK lama, tetapi tidak dapat dipilih untuk CPMK baru. */
export async function aturStatusMetodePembelajaran(aktor: Aktor, id: number, aktif: boolean) {
  return prisma.$transaction(async (tx) => {
    const lama = await tx.refMetodePembelajaran.findUnique({ where: { id }, select: { aktif: true } });
    if (!lama) throw galatTidakDitemukan("Metode pembelajaran");
    if (lama.aktif === aktif) return;
    await tx.refMetodePembelajaran.update({ where: { id }, data: { aktif } });
    await catatAudit(tx, {
      ...aktor,
      aksi: "UBAH",
      namaTabel: "ref_metode_pembelajaran",
      lingkup: LINGKUP_UMUM,
      idRekaman: id,
      dataSebelum: { aktif: lama.aktif },
      dataSesudah: { aktif },
    });
  });
}

// --- Teknik asesmen ---------------------------------------------------------------------------

export async function simpanTeknikAsesmen(aktor: Aktor, data: MasukanReferensi) {
  const { id, nama } = data;
  try {
    return await prisma.$transaction(async (tx) => {
      // Indeks unik membedakan huruf besar dan kecil; "ceramah" dan "Ceramah" tetap dianggap sama.
      const kembar = await tx.refTeknikAsesmen.findFirst({
        where: { nama: { equals: nama, mode: "insensitive" }, ...(id === null ? {} : { id: { not: id } }) },
        select: { nama: true },
      });
      if (kembar) throw galatNamaGanda("Teknik asesmen", kembar.nama);
      if (id === null) {
        const baru = await tx.refTeknikAsesmen.create({ data: { nama } });
        await catatAudit(tx, {
          ...aktor,
          aksi: "TAMBAH",
          namaTabel: "ref_teknik_asesmen",
          lingkup: LINGKUP_UMUM,
          idRekaman: baru.id,
          dataSesudah: keJson(baru),
        });
        return;
      }
      const lama = await tx.refTeknikAsesmen.findUnique({ where: { id } });
      if (!lama) throw galatTidakDitemukan("Teknik asesmen");
      if (lama.nama === nama) return;
      const baru = await tx.refTeknikAsesmen.update({ where: { id }, data: { nama } });
      await catatAudit(tx, {
        ...aktor,
        aksi: "UBAH",
        namaTabel: "ref_teknik_asesmen",
        lingkup: LINGKUP_UMUM,
        idRekaman: id,
        dataSebelum: keJson(lama),
        dataSesudah: keJson(baru),
      });
    });
  } catch (galat) {
    if (apakahDuplikat(galat)) throw galatNamaGanda("Teknik asesmen", nama);
    throw galat;
  }
}

/** Teknik nonaktif tetap melekat pada komponen penilaian lama, tetapi tidak dapat dipilih lagi. */
export async function aturStatusTeknikAsesmen(aktor: Aktor, id: number, aktif: boolean) {
  return prisma.$transaction(async (tx) => {
    const lama = await tx.refTeknikAsesmen.findUnique({ where: { id }, select: { aktif: true } });
    if (!lama) throw galatTidakDitemukan("Teknik asesmen");
    if (lama.aktif === aktif) return;
    await tx.refTeknikAsesmen.update({ where: { id }, data: { aktif } });
    await catatAudit(tx, {
      ...aktor,
      aksi: "UBAH",
      namaTabel: "ref_teknik_asesmen",
      lingkup: LINGKUP_UMUM,
      idRekaman: id,
      dataSebelum: { aktif: lama.aktif },
      dataSesudah: { aktif },
    });
  });
}

// --- Jenis dokumen ----------------------------------------------------------------------------

/** Dokumen bangkitan Sistem baru tersedia saat penguncian, sehingga tidak dapat menjadi syarat penguncian. */
const galatBangkitanWajib = () =>
  new GalatLayanan(
    "BANGKITAN_SISTEM",
    "Jenis dokumen yang dibangkitkan Sistem tidak dapat dijadikan wajib karena dokumennya baru dibuat saat portofolio dikunci atau difinalkan.",
    { wajib: ["Dokumen bangkitan Sistem selalu opsional."] },
  );

/**
 * Kode jenis dokumen menjadi bagian kunci objek berkas (SDD 11.2) dan dipakai Sistem untuk dokumen
 * bangkitan, sehingga tidak dapat diubah setelah dibuat. Tingkat hanya dapat diubah selama belum ada
 * dokumen dengan jenis itu.
 */
export async function simpanJenisDokumen(aktor: Aktor, data: MasukanJenisDokumen) {
  const { id, ...isi } = data;
  try {
    return await prisma.$transaction(async (tx) => {
      if (id === null) {
        const baru = await tx.refJenisDokumen.create({ data: { ...isi, dibangkitkanSistem: false } });
        await catatAudit(tx, {
          ...aktor,
          aksi: "TAMBAH",
          namaTabel: "ref_jenis_dokumen",
          lingkup: LINGKUP_UMUM,
          idRekaman: baru.id,
          dataSesudah: keJson(baru),
        });
        return;
      }

      const lama = await tx.refJenisDokumen.findUnique({ where: { id }, include: { _count: { select: { dokumen: true } } } });
      if (!lama) throw galatTidakDitemukan("Jenis dokumen");
      const { _count: jumlah, ...dataLama } = lama;
      if (isi.kode !== lama.kode) {
        throw new GalatLayanan("KODE_TETAP", "Kode jenis dokumen tidak dapat diubah setelah dibuat.", {
          kode: ["Kode tidak dapat diubah."],
        });
      }
      if (isi.level !== lama.level && lama.dibangkitkanSistem) {
        throw new GalatLayanan("BANGKITAN_SISTEM", "Tingkat jenis dokumen yang dibangkitkan Sistem tidak dapat diubah.", {
          level: ["Tingkat dokumen bangkitan Sistem tetap."],
        });
      }
      if (isi.level !== lama.level && jumlah.dokumen > 0) {
        throw new GalatLayanan(
          "JENIS_DOKUMEN_SUDAH_DIPAKAI",
          "Tingkat jenis dokumen ini tidak dapat diubah karena sudah ada dokumen yang diunggah dengan jenis ini. Tambahkan jenis dokumen baru untuk tingkat lain.",
          { level: ["Sudah ada dokumen dengan jenis ini."] },
        );
      }
      if (isi.wajib && lama.dibangkitkanSistem) throw galatBangkitanWajib();
      if (isi.nama === lama.nama && isi.level === lama.level && isi.wajib === lama.wajib) return;

      const baru = await tx.refJenisDokumen.update({
        where: { id },
        data: { nama: isi.nama, level: isi.level, wajib: isi.wajib },
      });
      await catatAudit(tx, {
        ...aktor,
        aksi: "UBAH",
        namaTabel: "ref_jenis_dokumen",
        lingkup: LINGKUP_UMUM,
        idRekaman: id,
        dataSebelum: keJson(dataLama),
        dataSesudah: keJson(baru),
      });
    });
  } catch (galat) {
    if (apakahDuplikat(galat)) {
      throw new GalatLayanan("KODE_GANDA", `Kode ${isi.kode} sudah dipakai jenis dokumen lain. Gunakan kode lain.`, {
        kode: [`Kode ${isi.kode} sudah dipakai.`],
      });
    }
    throw galat;
  }
}

/** KF-DI-02: hanya jenis dokumen yang belum dirujuk dokumen dan bukan bangkitan Sistem yang dapat dihapus. */
export async function hapusJenisDokumen(aktor: Aktor, id: number) {
  return prisma.$transaction(async (tx) => {
    const lama = await tx.refJenisDokumen.findUnique({ where: { id }, include: { _count: { select: { dokumen: true } } } });
    if (!lama) throw galatTidakDitemukan("Jenis dokumen");
    const { _count: jumlah, ...dataLama } = lama;
    if (lama.dibangkitkanSistem) {
      throw new GalatLayanan("BANGKITAN_SISTEM", "Jenis dokumen yang dibangkitkan Sistem tidak dapat dihapus.");
    }
    if (jumlah.dokumen > 0) {
      throw new GalatLayanan(
        "JENIS_DOKUMEN_SUDAH_DIPAKAI",
        "Jenis dokumen tidak dapat dihapus karena sudah ada dokumen yang diunggah dengan jenis ini. Ubah statusnya menjadi opsional bila tidak lagi diwajibkan.",
      );
    }
    await tx.refJenisDokumen.delete({ where: { id } });
    await catatAudit(tx, {
      ...aktor,
      aksi: "HAPUS",
      namaTabel: "ref_jenis_dokumen",
      lingkup: LINGKUP_UMUM,
      idRekaman: id,
      dataSebelum: keJson(dataLama),
    });
  });
}
