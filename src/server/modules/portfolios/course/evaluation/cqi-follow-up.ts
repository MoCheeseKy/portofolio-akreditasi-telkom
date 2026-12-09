import "server-only";
import { z } from "zod";

import type { Prisma } from "@/generated/prisma/client";
import { STATUS_CQI } from "@/lib/constants/cqi";
import { prisma } from "@/server/infra/db";
import { idWajib, teksOpsional } from "@/lib/validation/form";
import { catatAudit, lingkupMataKuliah, type Aktor } from "@/server/shared/audit";
import { GalatLayanan } from "@/server/shared/errors";
import { kunciPortofolio, MAKS_TEKS_CQI } from "@/server/modules/portfolios/course/evaluation/cqi";

/*
 * Tindak lanjut rencana CQI periode sebelumnya (KF-PMK-14, US-14; SDD 7.6, 9.2). Keputusan pemilik produk
 * (7 Desember 2026):
 * - "Periode sebelumnya" adalah Portofolio Mata Kuliah Dikunci terbaru untuk mata kuliah yang sama yang periodenya
 *   dimulai sebelum periode portofolio ini.
 * - Dari portofolio baru (Draf, periode terbuka), Koordinator memperbarui `status` dan `catatan_tindak_lanjut`
 *   langsung pada baris `cqi_mk` lama; kolom lain dan isi lain portofolio lama tetap terkunci.
 * - Rencana yang belum tuntas dapat dilanjutkan sebagai baris CQI baru di portofolio ini dengan `cqi_asal_id`
 *   menunjuk baris lama.
 * - Pembaruan tindak lanjut tidak menjadi syarat penguncian.
 */

export const skemaTindakLanjutCqi = z.object({
  /** Portofolio yang sedang dibuka (periode berikutnya), bukan pemilik baris CQI. */
  portofolioMkId: idWajib("Portofolio Mata Kuliah"),
  id: idWajib("Baris CQI periode sebelumnya"),
  status: z.enum(STATUS_CQI, "Pilih status tindak lanjut."),
  catatan: teksOpsional("Catatan tindak lanjut", MAKS_TEKS_CQI),
  /** `diubah_pada` baris yang dilihat pengguna (ISO 8601), untuk mendeteksi KONFLIK. */
  versi: z.string().max(40),
});
export type MasukanTindakLanjutCqi = z.output<typeof skemaTindakLanjutCqi>;

export const skemaLanjutkanCqi = z.object({ portofolioMkId: idWajib("Portofolio Mata Kuliah"), id: idWajib("Baris CQI periode sebelumnya") });

type Klien = Prisma.TransactionClient | typeof prisma;

/** Portofolio Dikunci terbaru mata kuliah yang sama sebelum portofolio ini, atau `null`. */
export async function portofolioSebelumnya(portofolioMkId: number, db: Klien = prisma) {
  const ini = await db.portofolioMk.findUnique({
    where: { id: portofolioMkId },
    select: { mataKuliahId: true, periodeAkademik: { select: { tanggalMulai: true } } },
  });
  if (!ini) return null;
  return db.portofolioMk.findFirst({
    where: { mataKuliahId: ini.mataKuliahId, status: "DIKUNCI", periodeAkademik: { tanggalMulai: { lt: ini.periodeAkademik.tanggalMulai } } },
    orderBy: [{ periodeAkademik: { tanggalMulai: "desc" } }, { id: "desc" }],
    select: { id: true, periodeAkademik: { select: { tahunAjaran: true, semester: true } } },
  });
}

/** KF-PMK-14: rencana CQI periode sebelumnya beserta status, catatan, dan baris lanjutannya di portofolio ini. */
export async function daftarCqiSebelumnya(portofolioMkId: number, db: Klien = prisma) {
  const sumber = await portofolioSebelumnya(portofolioMkId, db);
  if (!sumber) return null;
  const baris = await db.cqiMk.findMany({
    where: { portofolioMkId: sumber.id },
    orderBy: [{ cpmk: { urutan: { sort: "asc", nulls: "last" } } }, { cpmk: { kode: "asc" } }, { id: "asc" }],
    select: {
      id: true,
      masalah: true,
      rencanaPerbaikan: true,
      penanggungJawab: true,
      jadwalImplementasi: true,
      status: true,
      catatanTindakLanjut: true,
      diubahPada: true,
      cpmk: { select: { kode: true } },
      tindakLanjut: { where: { portofolioMkId }, select: { id: true } },
    },
  });
  return { sumber, baris };
}

/** Mengunci baris CQI lama dan memastikan baris itu milik portofolio periode sebelumnya. */
async function barisSebelumnya(tx: Prisma.TransactionClient, portofolioMkId: number, id: number) {
  const sumber = await portofolioSebelumnya(portofolioMkId, tx);
  await tx.$queryRaw`SELECT id FROM cqi_mk WHERE id = ${id} FOR UPDATE`;
  const baris = sumber
    ? await tx.cqiMk.findFirst({
        where: { id, portofolioMkId: sumber.id },
        select: {
          id: true,
          cpmkId: true,
          masalah: true,
          rencanaPerbaikan: true,
          penanggungJawab: true,
          jadwalImplementasi: true,
          status: true,
          catatanTindakLanjut: true,
          diubahPada: true,
        },
      })
    : null;
  if (!baris) {
    throw new GalatLayanan(
      "TIDAK_DITEMUKAN",
      "Baris CQI ini bukan rencana periode sebelumnya untuk portofolio ini; mungkin portofolio lamanya baru dibuka kuncinya. Muat ulang halaman.",
    );
  }
  return baris;
}

/** KF-PMK-14: Koordinator memperbarui status dan catatan tindak lanjut satu baris CQI periode sebelumnya. */
export async function perbaruiTindakLanjutCqi(aktor: Aktor, data: MasukanTindakLanjutCqi) {
  return prisma.$transaction(async (tx) => {
    const portofolio = await kunciPortofolio(tx, data.portofolioMkId, "tindak lanjut CQI-nya");
    const lama = await barisSebelumnya(tx, data.portofolioMkId, data.id);
    if (data.versi !== lama.diubahPada.toISOString()) {
      throw new GalatLayanan(
        "KONFLIK",
        "Tindak lanjut baris CQI ini sudah diubah pengguna lain sejak halaman dibuka. Muat ulang halaman, lalu ulangi perubahan Anda.",
      );
    }
    const sebelum = { status: lama.status, catatanTindakLanjut: lama.catatanTindakLanjut };
    const sesudah = { status: data.status, catatanTindakLanjut: data.catatan };
    if (sebelum.status === sesudah.status && sebelum.catatanTindakLanjut === sesudah.catatanTindakLanjut) return { berubah: false };
    await tx.cqiMk.update({ where: { id: lama.id }, data: sesudah });
    await catatAudit(tx, {
      ...aktor,
      aksi: "UBAH",
      namaTabel: "cqi_mk",
      idRekaman: lama.id,
      lingkup: await lingkupMataKuliah(tx, portofolio.mataKuliahId),
      dataSebelum: sebelum,
      dataSesudah: { ...sesudah, dariPortofolioMkId: data.portofolioMkId },
    });
    return { berubah: true };
  });
}

/**
 * KF-PMK-14: melanjutkan satu rencana periode sebelumnya sebagai baris CQI baru di portofolio ini (`cqi_asal_id`).
 * Isian disalin apa adanya dan dapat diubah sesudahnya; CPMK yang sudah nonaktif menjadi masalah umum.
 */
export async function lanjutkanCqi(aktor: Aktor, portofolioMkId: number, id: number) {
  return prisma.$transaction(async (tx) => {
    const portofolio = await kunciPortofolio(tx, portofolioMkId, "rencana CQI-nya");
    const lama = await barisSebelumnya(tx, portofolioMkId, id);
    const sudah = await tx.cqiMk.findFirst({ where: { portofolioMkId, cqiAsalId: lama.id }, select: { id: true } });
    if (sudah) throw new GalatLayanan("SUDAH_DILANJUTKAN", "Rencana ini sudah dilanjutkan ke periode ini. Ubah baris lanjutannya di Rencana CQI.");

    const cpmkAktif =
      lama.cpmkId === null ? null : await tx.cpmk.findFirst({ where: { id: lama.cpmkId, mataKuliahId: portofolio.mataKuliahId, aktif: true } });
    const isi = {
      cpmkId: cpmkAktif ? lama.cpmkId : null,
      masalah: lama.masalah,
      rencanaPerbaikan: lama.rencanaPerbaikan,
      penanggungJawab: lama.penanggungJawab,
      jadwalImplementasi: lama.jadwalImplementasi,
      cqiAsalId: lama.id,
    };
    const baru = await tx.cqiMk.create({ data: { portofolioMkId, ...isi }, select: { id: true } });
    await catatAudit(tx, {
      ...aktor,
      aksi: "TAMBAH",
      namaTabel: "cqi_mk",
      idRekaman: baru.id,
      lingkup: await lingkupMataKuliah(tx, portofolio.mataKuliahId),
      dataSesudah: { portofolioMkId, ...isi },
    });
  });
}
