import "server-only";
import { z } from "zod";

import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/server/infra/db";
import { STATUS_CQI } from "@/lib/constants/cqi";
import { idOpsional, idWajib, teksOpsional, teksWajib } from "@/lib/validation/form";
import { bulatkan, type Decimal } from "@/lib/calculations";
import { catatAudit, lingkupProdi, type Aktor } from "@/server/shared/audit";
import { GalatLayanan } from "@/server/shared/errors";
import { alasanPortofolioProdiTerkunci } from "@/server/shared/portfolio-guards";

/*
 * Tindak Lanjut dan Rencana Perbaikan Portofolio Program Studi (bagian 6; KF-PPS-11, 12). Kaprodi menambah,
 * mengubah, dan menghapus baris `cqi_prodi` satu per satu selama portofolio Draf dan periode pelaporan belum
 * ditutup. Mengikuti keputusan pemilik produk untuk CQI Portofolio Mata Kuliah (6 Desember 2026): baris untuk
 * CPL belum tercapai disiapkan sebagai draf di layar dengan masalah utama "Capaian CPL kurang dari S%" dan baru
 * tersimpan setelah dilengkapi; baris untuk CPL yang kemudian tercapai tidak dihapus otomatis, melainkan ditandai.
 *
 * Tindak lanjut (keputusan pemilik produk, 7 Desember 2026): Kaprodi memperbarui `status` dan
 * `catatan_tindak_lanjut` satu baris pada portofolio itu sendiri, baik Draf maupun Final dan baik periode
 * pelaporannya terbuka maupun ditutup. Kolom lain tetap mengikuti batas ubah di atas.
 */

export const MAKS_TEKS_CQI_PRODI = 2000;

export const skemaCqiProdi = z.object({
  portofolioProdiId: idWajib("Portofolio Program Studi"),
  id: idOpsional,
  /** `diubah_pada` baris yang dilihat pengguna (ISO 8601), untuk mendeteksi KONFLIK pada mode ubah. */
  versi: z.string().max(40).optional(),
  cplId: idWajib("CPL"),
  masalahUtama: teksWajib("Masalah utama", MAKS_TEKS_CQI_PRODI),
  rencanaTindakan: teksWajib("Rencana tindakan", MAKS_TEKS_CQI_PRODI),
  penanggungJawab: teksWajib("Penanggung jawab", 150),
  waktuPelaksanaan: teksWajib("Waktu pelaksanaan", 100),
});
export type MasukanCqiProdi = z.output<typeof skemaCqiProdi>;

export const skemaTindakLanjutCqiProdi = z.object({
  portofolioProdiId: idWajib("Portofolio Program Studi"),
  id: idWajib("Baris rencana perbaikan"),
  status: z.enum(STATUS_CQI, "Pilih status tindak lanjut."),
  catatan: teksOpsional("Catatan tindak lanjut", MAKS_TEKS_CQI_PRODI),
  /** `diubah_pada` baris yang dilihat pengguna (ISO 8601), untuk mendeteksi KONFLIK. */
  versi: z.string().max(40),
});
export type MasukanTindakLanjutCqiProdi = z.output<typeof skemaTindakLanjutCqiProdi>;

export const skemaHapusCqiProdi = z.object({ portofolioProdiId: idWajib("Portofolio Program Studi"), id: idWajib("Baris rencana perbaikan") });

// --- Aturan murni -----------------------------------------------------------------------------

export interface DrafCqiProdi {
  cplId: number;
  kode: string;
  masalahUtama: string;
}

/** KF-PPS-12: masalah utama bawaan, dengan S ditulis memakai koma desimal. */
export const masalahBawaan = (standar: Decimal) => `Capaian CPL kurang dari ${bulatkan(standar).toString().replace(".", ",")}%`;

/** KF-PPS-12: draf satu baris untuk setiap CPL belum tercapai yang belum memiliki baris rencana perbaikan. */
export function drafCqiBelumTercapai(
  cplBelumTercapai: readonly { id: number; kode: string }[],
  cqi: readonly { cplId: number }[],
  standar: Decimal,
): DrafCqiProdi[] {
  const sudah = new Set(cqi.map((c) => c.cplId));
  return cplBelumTercapai.filter((c) => !sudah.has(c.id)).map((c) => ({ cplId: c.id, kode: c.kode, masalahUtama: masalahBawaan(standar) }));
}

// --- Penyimpanan ------------------------------------------------------------------------------

type Tx = Prisma.TransactionClient;

/** Mengunci baris portofolio, lalu memastikan portofolio masih dapat diubah. */
async function kunciPortofolio(tx: Tx, portofolioProdiId: number) {
  await tx.$queryRaw`SELECT id FROM portofolio_prodi WHERE id = ${portofolioProdiId} FOR UPDATE`;
  const p = await tx.portofolioProdi.findUnique({
    where: { id: portofolioProdiId },
    select: { status: true, prodiId: true, kurikulumId: true, periodeAkademik: { select: { tahunAjaran: true, semester: true, ditutup: true } } },
  });
  if (!p) throw new GalatLayanan("TIDAK_DITEMUKAN", "Portofolio Program Studi tidak ditemukan. Muat ulang halaman, lalu coba lagi.");
  const alasan = alasanPortofolioProdiTerkunci({ status: p.status, periode: p.periodeAkademik }, "rencana perbaikannya");
  if (alasan) throw alasan;
  return p;
}

const PILIH_CQI = {
  id: true,
  cplId: true,
  masalahUtama: true,
  rencanaTindakan: true,
  penanggungJawab: true,
  waktuPelaksanaan: true,
  status: true,
  catatanTindakLanjut: true,
  diubahPada: true,
} as const;

async function barisCqi(tx: Tx, portofolioProdiId: number, id: number) {
  const baris = await tx.cqiProdi.findFirst({ where: { id, portofolioProdiId }, select: PILIH_CQI });
  if (!baris) throw new GalatLayanan("TIDAK_DITEMUKAN", "Baris rencana perbaikan tidak ditemukan; mungkin sudah dihapus. Muat ulang halaman.");
  return baris;
}

const isiCqi = (b: Pick<MasukanCqiProdi, "cplId" | "masalahUtama" | "rencanaTindakan" | "penanggungJawab" | "waktuPelaksanaan">) => ({
  cplId: b.cplId,
  masalahUtama: b.masalahUtama,
  rencanaTindakan: b.rencanaTindakan,
  penanggungJawab: b.penanggungJawab,
  waktuPelaksanaan: b.waktuPelaksanaan,
});

/** KF-PPS-11: menambah (tanpa `id`) atau mengubah satu baris rencana perbaikan. */
export async function simpanCqiProdi(aktor: Aktor, data: MasukanCqiProdi) {
  return prisma.$transaction(async (tx) => {
    const p = await kunciPortofolio(tx, data.portofolioProdiId);
    const lama = data.id === null ? null : await barisCqi(tx, data.portofolioProdiId, data.id);
    if (lama && data.versi !== lama.diubahPada.toISOString()) {
      throw new GalatLayanan(
        "KONFLIK",
        "Baris rencana perbaikan ini sudah diubah pengguna lain sejak halaman dibuka. Muat ulang halaman, lalu ulangi perubahan Anda.",
      );
    }

    // CPL aktif kurikulum portofolio; CPL lama baris yang diubah tetap boleh agar baris tidak harus berpindah.
    const cpl = await tx.cpl.findFirst({ where: { id: data.cplId, kurikulumId: p.kurikulumId }, select: { aktif: true } });
    if (!cpl || (!cpl.aktif && data.cplId !== lama?.cplId)) {
      throw new GalatLayanan("VALIDASI", "Periksa kembali isian yang ditandai.", { cplId: ["Pilih CPL aktif kurikulum portofolio ini."] });
    }

    const isi = isiCqi(data);
    const lingkup = await lingkupProdi(tx, p.prodiId);
    if (!lama) {
      const baru = await tx.cqiProdi.create({ data: { portofolioProdiId: data.portofolioProdiId, ...isi }, select: { id: true } });
      await catatAudit(tx, {
        ...aktor,
        aksi: "TAMBAH",
        namaTabel: "cqi_prodi",
        idRekaman: baru.id,
        lingkup,
        dataSesudah: { portofolioProdiId: data.portofolioProdiId, ...isi },
      });
      return;
    }
    const sebelum = isiCqi(lama);
    if ((Object.keys(isi) as (keyof typeof isi)[]).every((k) => isi[k] === sebelum[k])) return;
    await tx.cqiProdi.update({ where: { id: lama.id }, data: isi });
    await catatAudit(tx, { ...aktor, aksi: "UBAH", namaTabel: "cqi_prodi", idRekaman: lama.id, lingkup, dataSebelum: sebelum, dataSesudah: isi });
  });
}

/** KF-PPS-11: menghapus satu baris rencana perbaikan. */
export async function hapusCqiProdi(aktor: Aktor, portofolioProdiId: number, id: number) {
  return prisma.$transaction(async (tx) => {
    const p = await kunciPortofolio(tx, portofolioProdiId);
    const lama = await barisCqi(tx, portofolioProdiId, id);
    await tx.cqiProdi.delete({ where: { id } });
    await catatAudit(tx, {
      ...aktor,
      aksi: "HAPUS",
      namaTabel: "cqi_prodi",
      idRekaman: id,
      lingkup: await lingkupProdi(tx, p.prodiId),
      dataSebelum: isiCqi(lama),
    });
  });
}

/** Tindak lanjut: Kaprodi memperbarui status dan catatan satu baris pada status portofolio dan periode apa pun. */
export async function perbaruiTindakLanjutCqiProdi(aktor: Aktor, data: MasukanTindakLanjutCqiProdi) {
  return prisma.$transaction(async (tx) => {
    const p = await tx.portofolioProdi.findUnique({ where: { id: data.portofolioProdiId }, select: { prodiId: true } });
    if (!p) throw new GalatLayanan("TIDAK_DITEMUKAN", "Portofolio Program Studi tidak ditemukan. Muat ulang halaman, lalu coba lagi.");
    await tx.$queryRaw`SELECT id FROM cqi_prodi WHERE id = ${data.id} FOR UPDATE`;
    const lama = await barisCqi(tx, data.portofolioProdiId, data.id);
    if (data.versi !== lama.diubahPada.toISOString()) {
      throw new GalatLayanan(
        "KONFLIK",
        "Baris rencana perbaikan ini sudah diubah pengguna lain sejak halaman dibuka. Muat ulang halaman, lalu ulangi perubahan Anda.",
      );
    }
    const sebelum = { status: lama.status, catatanTindakLanjut: lama.catatanTindakLanjut };
    const sesudah = { status: data.status, catatanTindakLanjut: data.catatan };
    if (sebelum.status === sesudah.status && sebelum.catatanTindakLanjut === sesudah.catatanTindakLanjut) return { berubah: false };
    await tx.cqiProdi.update({ where: { id: lama.id }, data: sesudah });
    await catatAudit(tx, {
      ...aktor,
      aksi: "UBAH",
      namaTabel: "cqi_prodi",
      idRekaman: lama.id,
      lingkup: await lingkupProdi(tx, p.prodiId),
      dataSebelum: sebelum,
      dataSesudah: sesudah,
    });
    return { berubah: true };
  });
}

// --- Pembacaan --------------------------------------------------------------------------------

/** Baris rencana perbaikan satu portofolio, berurutan menurut CPL lalu waktu dibuat. */
export async function daftarCqiProdi(portofolioProdiId: number, db: Tx | typeof prisma = prisma) {
  return db.cqiProdi.findMany({
    where: { portofolioProdiId },
    orderBy: [{ cpl: { urutan: { sort: "asc", nulls: "last" } } }, { cpl: { kode: "asc" } }, { id: "asc" }],
    select: { ...PILIH_CQI, cpl: { select: { kode: true, aktif: true } } },
  });
}
