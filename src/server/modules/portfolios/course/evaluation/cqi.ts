import "server-only";
import { z } from "zod";

import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/server/infra/db";
import { idOpsional, idWajib, teksWajib } from "@/lib/validation/form";
import { catatAudit, lingkupMataKuliah, type Aktor } from "@/server/shared/audit";
import { GalatLayanan } from "@/server/shared/errors";
import { alasanAnalisisTerkunci } from "@/server/shared/portfolio-guards";

/*
 * Rencana CQI Portofolio Mata Kuliah (KF-PMK-12, 13; bagian 5 templat; SDD 9.2). Koordinator Mata Kuliah
 * menambah, mengubah, dan menghapus baris `cqi_mk` satu per satu. Keputusan pemilik produk (6 Desember 2026):
 * baris untuk CPMK tidak tercapai disiapkan sebagai draf di layar dan baru tersimpan setelah dilengkapi;
 * CQI dapat diubah selama portofolio Draf dan periode belum ditutup; baris CQI untuk CPMK yang kemudian
 * tercapai tidak dihapus otomatis, melainkan ditandai. Status dan catatan tindak lanjut milik KF-PMK-14.
 */

export const MAKS_TEKS_CQI = 2000;

/** Pilihan CPMK pada formulir: `umum` untuk masalah yang tidak terkait satu CPMK. */
const cpmkCqi = z
  .union([z.literal("umum"), idWajib("CPMK")], "CPMK wajib dipilih, atau pilih Masalah umum.")
  .transform((nilai) => (nilai === "umum" ? null : nilai));

export const skemaCqiMk = z.object({
  portofolioMkId: idWajib("Portofolio Mata Kuliah"),
  id: idOpsional,
  /** `diubah_pada` baris yang dilihat pengguna (ISO 8601), untuk mendeteksi KONFLIK pada mode ubah. */
  versi: z.string().max(40).optional(),
  cpmkId: cpmkCqi,
  masalah: teksWajib("Masalah", MAKS_TEKS_CQI),
  rencanaPerbaikan: teksWajib("Rencana perbaikan", MAKS_TEKS_CQI),
  penanggungJawab: teksWajib("Penanggung jawab", 150),
  jadwalImplementasi: teksWajib("Jadwal implementasi", 100),
});
export type MasukanCqiMk = z.output<typeof skemaCqiMk>;

export const skemaHapusCqiMk = z.object({ portofolioMkId: idWajib("Portofolio Mata Kuliah"), id: idWajib("Baris CQI") });

// --- Aturan murni -----------------------------------------------------------------------------

export interface DraftCqi {
  cpmkId: number;
  kode: string;
  masalah: string;
}

/** KF-PMK-13: draf satu baris CQI untuk setiap CPMK tidak tercapai yang belum memiliki baris CQI. */
export function draftCqiTidakTercapai(
  cpmkTidakTercapai: readonly { id: number; kode: string }[],
  cqi: readonly { cpmkId: number | null }[],
): DraftCqi[] {
  const sudah = new Set(cqi.map((c) => c.cpmkId));
  return cpmkTidakTercapai.filter((c) => !sudah.has(c.id)).map((c) => ({ cpmkId: c.id, kode: c.kode, masalah: `${c.kode} tidak tercapai` }));
}

/**
 * CPMK yang boleh dipilih: CPMK aktif mata kuliah, ditambah CPMK lama baris yang sedang diubah agar baris
 * pada CPMK yang kemudian dinonaktifkan tetap dapat disunting tanpa dipindahkan.
 */
export function cpmkBolehDipilih(cpmkId: number | null, cpmkAktif: ReadonlySet<number>, cpmkLama: number | null): boolean {
  return cpmkId === null || cpmkAktif.has(cpmkId) || cpmkId === cpmkLama;
}

// --- Penyimpanan ------------------------------------------------------------------------------

type Tx = Prisma.TransactionClient;

/** Mengunci baris portofolio, lalu memastikan portofolio masih dapat diubah. */
export async function kunciPortofolio(tx: Tx, portofolioMkId: number, objek = "rencana CQI-nya") {
  await tx.$queryRaw`SELECT id FROM portofolio_mk WHERE id = ${portofolioMkId} FOR UPDATE`;
  const portofolio = await tx.portofolioMk.findUnique({
    where: { id: portofolioMkId },
    select: { status: true, mataKuliahId: true, periodeAkademik: { select: { tahunAjaran: true, semester: true, ditutup: true } } },
  });
  if (!portofolio) throw new GalatLayanan("TIDAK_DITEMUKAN", "Portofolio Mata Kuliah tidak ditemukan. Muat ulang halaman, lalu coba lagi.");
  const alasan = alasanAnalisisTerkunci({ statusPortofolio: portofolio.status, periode: portofolio.periodeAkademik }, objek);
  if (alasan) throw alasan;
  return portofolio;
}

const PILIH_CQI = {
  id: true,
  cpmkId: true,
  masalah: true,
  rencanaPerbaikan: true,
  penanggungJawab: true,
  jadwalImplementasi: true,
  diubahPada: true,
} as const;

async function barisCqi(tx: Tx, portofolioMkId: number, id: number) {
  const baris = await tx.cqiMk.findFirst({ where: { id, portofolioMkId }, select: { ...PILIH_CQI, _count: { select: { tindakLanjut: true } } } });
  if (!baris) throw new GalatLayanan("TIDAK_DITEMUKAN", "Baris CQI tidak ditemukan; mungkin sudah dihapus. Muat ulang halaman.");
  return baris;
}

/** Kolom isian satu baris CQI, untuk penyimpanan, pembandingan, dan log audit. */
const isiCqi = (b: Pick<MasukanCqiMk, "cpmkId" | "masalah" | "rencanaPerbaikan" | "penanggungJawab" | "jadwalImplementasi">) => ({
  cpmkId: b.cpmkId,
  masalah: b.masalah,
  rencanaPerbaikan: b.rencanaPerbaikan,
  penanggungJawab: b.penanggungJawab,
  jadwalImplementasi: b.jadwalImplementasi,
});

/** KF-PMK-12: menambah (tanpa `id`) atau mengubah satu baris CQI. */
export async function simpanCqiMk(aktor: Aktor, data: MasukanCqiMk) {
  return prisma.$transaction(async (tx) => {
    const portofolio = await kunciPortofolio(tx, data.portofolioMkId);
    const lama = data.id === null ? null : await barisCqi(tx, data.portofolioMkId, data.id);
    if (lama && data.versi !== lama.diubahPada.toISOString()) {
      throw new GalatLayanan(
        "KONFLIK",
        "Baris CQI ini sudah diubah pengguna lain sejak halaman dibuka. Muat ulang halaman, lalu ulangi perubahan Anda.",
      );
    }

    const aktif = await tx.cpmk.findMany({ where: { mataKuliahId: portofolio.mataKuliahId, aktif: true }, select: { id: true } });
    if (!cpmkBolehDipilih(data.cpmkId, new Set(aktif.map((c) => c.id)), lama?.cpmkId ?? null)) {
      throw new GalatLayanan("VALIDASI", "Periksa kembali isian yang ditandai.", {
        cpmkId: ["Pilih CPMK aktif mata kuliah ini, atau Masalah umum."],
      });
    }

    const isi = isiCqi(data);
    const lingkup = await lingkupMataKuliah(tx, portofolio.mataKuliahId);
    if (!lama) {
      const baru = await tx.cqiMk.create({ data: { portofolioMkId: data.portofolioMkId, ...isi }, select: { id: true } });
      await catatAudit(tx, {
        ...aktor,
        aksi: "TAMBAH",
        namaTabel: "cqi_mk",
        idRekaman: baru.id,
        lingkup,
        dataSesudah: { portofolioMkId: data.portofolioMkId, ...isi },
      });
      return;
    }
    const sebelum = isiCqi(lama);
    if ((Object.keys(isi) as (keyof typeof isi)[]).every((k) => isi[k] === sebelum[k])) return;
    await tx.cqiMk.update({ where: { id: lama.id }, data: isi });
    await catatAudit(tx, { ...aktor, aksi: "UBAH", namaTabel: "cqi_mk", idRekaman: lama.id, lingkup, dataSebelum: sebelum, dataSesudah: isi });
  });
}

/** KF-PMK-12: menghapus satu baris CQI yang belum ditindaklanjuti periode berikutnya. */
export async function hapusCqiMk(aktor: Aktor, portofolioMkId: number, id: number) {
  return prisma.$transaction(async (tx) => {
    const portofolio = await kunciPortofolio(tx, portofolioMkId);
    const lama = await barisCqi(tx, portofolioMkId, id);
    if (lama._count.tindakLanjut > 0) {
      throw new GalatLayanan("DIRUJUK", "Baris CQI ini sudah ditindaklanjuti pada periode berikutnya sehingga tidak dapat dihapus.");
    }
    await tx.cqiMk.delete({ where: { id } });
    await catatAudit(tx, {
      ...aktor,
      aksi: "HAPUS",
      namaTabel: "cqi_mk",
      idRekaman: id,
      lingkup: await lingkupMataKuliah(tx, portofolio.mataKuliahId),
      dataSebelum: isiCqi(lama),
    });
  });
}

// --- Pembacaan --------------------------------------------------------------------------------

/** Baris CQI satu portofolio, berurutan menurut CPMK lalu waktu dibuat; masalah umum di akhir. */
export async function daftarCqiMk(portofolioMkId: number) {
  return prisma.cqiMk.findMany({
    where: { portofolioMkId },
    orderBy: [{ cpmk: { urutan: { sort: "asc", nulls: "last" } } }, { cpmk: { kode: "asc" } }, { id: "asc" }],
    select: {
      ...PILIH_CQI,
      cpmk: { select: { kode: true, aktif: true } },
      cqiAsal: { select: { portofolioMk: { select: { periodeAkademik: { select: { tahunAjaran: true, semester: true } } } } } },
    },
  });
}
