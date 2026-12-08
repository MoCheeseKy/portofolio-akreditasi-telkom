import "server-only";
import { cache } from "react";
import { z } from "zod";

import { Semester } from "@/generated/prisma/enums";
import { prisma } from "@/lib/db";
import { idOpsional, tanggalOpsional, tanggalWajib } from "@/lib/formulir";
import { labelPeriode } from "@/lib/periode";
import { catatAudit, LINGKUP_UMUM, type Aktor } from "@/server/audit/catat";
import { apakahDuplikat, GalatLayanan, keJson } from "@/server/galat";

export { labelPeriode };

/*
 * Periode akademik (SDD 5.4, KF-DI-01, KF-DI-06). Keputusan pemilik produk (5 Desember 2026):
 * "membuka" periode berarti menjadikannya periode aktif (paling banyak satu); "menutup" bersifat
 * permanen dan periode yang ditutup tidak dapat dibuka kembali.
 */

/** Periode akademik aktif (paling banyak satu, dijamin indeks unik parsial); di-cache per permintaan. */
export const ambilPeriodeAktif = cache(() =>
  prisma.periodeAkademik.findFirst({
    where: { aktif: true },
    select: { id: true, tahunAjaran: true, semester: true, ditutup: true },
  }),
);

export const skemaPeriode = z
  .object({
    id: idOpsional,
    tahunAjaran: z
      .string("Tahun ajaran wajib diisi.")
      .trim()
      .regex(/^\d{4}\/\d{4}$/, "Tahun ajaran ditulis dengan format 2026/2027.")
      .refine((nilai) => {
        if (!/^\d{4}\/\d{4}$/.test(nilai)) return true; // galat format sudah dilaporkan
        const [awal, akhir] = nilai.split("/").map(Number);
        return akhir === awal! + 1;
      }, "Tahun kedua harus satu tahun setelah tahun pertama, misalnya 2026/2027."),
    semester: z.enum(Semester, "Semester wajib dipilih."),
    tanggalMulai: tanggalWajib("Tanggal mulai"),
    tanggalSelesai: tanggalWajib("Tanggal selesai"),
    tenggatNilai: tanggalOpsional("Tenggat nilai"),
  })
  .refine(
    // Zod tetap menjalankan pemeriksaan ini walau tanggal sudah gagal; saat itu nilainya belum berupa Date.
    (p) => !(p.tanggalMulai instanceof Date && p.tanggalSelesai instanceof Date) || p.tanggalSelesai >= p.tanggalMulai,
    {
      path: ["tanggalSelesai"],
      message: "Tanggal selesai tidak boleh sebelum tanggal mulai.",
    },
  );

export type MasukanPeriode = z.output<typeof skemaPeriode>;

export function daftarPeriode() {
  return prisma.periodeAkademik.findMany({
    orderBy: [{ tanggalMulai: "desc" }],
    select: {
      id: true,
      tahunAjaran: true,
      semester: true,
      tanggalMulai: true,
      tanggalSelesai: true,
      tenggatNilai: true,
      aktif: true,
      ditutup: true,
      _count: { select: { kelas: true } },
    },
  });
}

const galatTidakDitemukan = () =>
  new GalatLayanan("TIDAK_DITEMUKAN", "Periode akademik tidak ditemukan. Muat ulang halaman, lalu coba lagi.");

const galatDitutup = (periode: { tahunAjaran: string; semester: Semester }) =>
  new GalatLayanan(
    "PERIODE_DITUTUP",
    `Periode ${labelPeriode(periode)} sudah ditutup sehingga hanya dapat dibaca (KF-DI-06).`,
  );

export async function simpanPeriode(aktor: Aktor, data: MasukanPeriode) {
  const { id, ...isi } = data;
  try {
    return await prisma.$transaction(async (tx) => {
      if (id === null) {
        const baru = await tx.periodeAkademik.create({ data: isi });
        await catatAudit(tx, { ...aktor, aksi: "TAMBAH", namaTabel: "periode_akademik", lingkup: LINGKUP_UMUM, idRekaman: baru.id, dataSesudah: keJson(baru) });
        return baru;
      }
      const lama = await tx.periodeAkademik.findUnique({ where: { id } });
      if (!lama) throw galatTidakDitemukan();
      if (lama.ditutup) throw galatDitutup(lama);
      const baru = await tx.periodeAkademik.update({ where: { id }, data: isi });
      await catatAudit(tx, {
        ...aktor,
        aksi: "UBAH",
        namaTabel: "periode_akademik",
        lingkup: LINGKUP_UMUM,
        idRekaman: id,
        dataSebelum: keJson(lama),
        dataSesudah: keJson(baru),
      });
      return baru;
    });
  } catch (galat) {
    if (apakahDuplikat(galat)) {
      const label = labelPeriode(isi);
      throw new GalatLayanan("PERIODE_GANDA", `Periode ${label} sudah ada. Pilih tahun ajaran atau semester lain.`, {
        semester: [`Periode ${label} sudah ada.`],
      });
    }
    throw galat;
  }
}

/** Membuka periode: menjadikannya satu-satunya periode aktif. */
export async function aktifkanPeriode(aktor: Aktor, id: number) {
  return prisma.$transaction(async (tx) => {
    const periode = await tx.periodeAkademik.findUnique({ where: { id } });
    if (!periode) throw galatTidakDitemukan();
    if (periode.ditutup) throw galatDitutup(periode);
    if (periode.aktif) return;

    const sebelumnya = await tx.periodeAkademik.findFirst({ where: { aktif: true }, select: { id: true } });
    if (sebelumnya) {
      // Dinonaktifkan lebih dulu agar indeks unik "satu periode aktif" tidak dilanggar.
      await tx.periodeAkademik.update({ where: { id: sebelumnya.id }, data: { aktif: false } });
      await catatAudit(tx, {
        ...aktor,
        aksi: "UBAH",
        namaTabel: "periode_akademik",
        lingkup: LINGKUP_UMUM,
        idRekaman: sebelumnya.id,
        dataSebelum: { aktif: true },
        dataSesudah: { aktif: false },
      });
    }
    await tx.periodeAkademik.update({ where: { id }, data: { aktif: true } });
    await catatAudit(tx, {
      ...aktor,
      aksi: "UBAH",
      namaTabel: "periode_akademik",
      lingkup: LINGKUP_UMUM,
      idRekaman: id,
      dataSebelum: { aktif: false },
      dataSesudah: { aktif: true },
    });
  });
}

/** KF-DI-06: menutup periode secara permanen; periode aktif harus diganti lebih dulu. */
export async function tutupPeriode(aktor: Aktor, id: number) {
  return prisma.$transaction(async (tx) => {
    const periode = await tx.periodeAkademik.findUnique({ where: { id } });
    if (!periode) throw galatTidakDitemukan();
    if (periode.ditutup) throw galatDitutup(periode);
    if (periode.aktif) {
      throw new GalatLayanan(
        "PERIODE_MASIH_AKTIF",
        `Periode ${labelPeriode(periode)} masih menjadi periode aktif. Jadikan periode lain aktif lebih dulu, lalu tutup periode ini.`,
      );
    }
    await tx.periodeAkademik.update({ where: { id }, data: { ditutup: true } });
    await catatAudit(tx, {
      ...aktor,
      aksi: "UBAH",
      namaTabel: "periode_akademik",
      lingkup: LINGKUP_UMUM,
      idRekaman: id,
      dataSebelum: { ditutup: false },
      dataSesudah: { ditutup: true },
    });
  });
}
