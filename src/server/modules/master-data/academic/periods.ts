import "server-only";
import { cache } from "react";

import { Semester } from "@/generated/prisma/enums";
import { prisma } from "@/server/infra/db";
import { labelPeriode } from "@/lib/format/periods";
import { catatAudit, LINGKUP_UMUM, type Aktor, keJson } from "@/server/shared/audit";
import { apakahDuplikat, GalatLayanan } from "@/server/shared/errors";
import type { MasukanPeriode } from "../schemas";

export { labelPeriode };
export { skemaPeriode, type MasukanPeriode } from "../schemas";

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
