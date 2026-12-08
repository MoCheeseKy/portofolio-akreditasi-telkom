import "server-only";
import { z } from "zod";

import type { StatusPortofolioMk } from "@/generated/prisma/client";
import { prisma } from "@/lib/db";
import { idWajib, teksOpsional } from "@/lib/form";
import { labelPeriode, type PeriodeRingkas } from "@/lib/periods";
import { catatAudit, lingkupKelas, lingkupMataKuliah, type Aktor } from "@/server/audit/record";
import { GalatLayanan } from "@/server/errors";
import { kunciKelas } from "@/server/course-portfolios/class-status";

/*
 * Catatan analisis Portofolio Mata Kuliah (KF-PMK-11, bagian 4 templat; SDD 9.2). Dosen pengampu menulis
 * `kelas.catatan_analisis` untuk kelas yang diampunya; Koordinator Mata Kuliah menulis
 * `portofolio_mk.analisis_singkat`. Keputusan pemilik produk (6 Desember 2026): keduanya dapat diubah selama
 * portofolio Draf dan periode belum ditutup, apa pun status nilai kelasnya; catatan kelas hanya diubah dosen
 * pengampunya. Masukan membawa teks yang terakhir dilihat pengguna agar perubahan pengguna lain tidak
 * tertimpa diam-diam (KONFLIK).
 */

export const MAKS_CATATAN_KELAS = 2000;
export const MAKS_ANALISIS_MK = 5000;

/** Teks yang dilihat pengguna saat halaman dibuka; hanya untuk dibandingkan, tidak disimpan. */
const teksSebelum = z.string().max(20000).nullable();

export const skemaCatatanKelas = z.object({
  kelasId: idWajib("Kelas"),
  catatan: teksOpsional("Catatan analisis kelas", MAKS_CATATAN_KELAS),
  catatanSebelum: teksSebelum,
});
export type MasukanCatatanKelas = z.output<typeof skemaCatatanKelas>;

export const skemaAnalisisMk = z.object({
  portofolioMkId: idWajib("Portofolio Mata Kuliah"),
  analisis: teksOpsional("Analisis singkat", MAKS_ANALISIS_MK),
  analisisSebelum: teksSebelum,
});
export type MasukanAnalisisMk = z.output<typeof skemaAnalisisMk>;

// --- Aturan murni -----------------------------------------------------------------------------

export interface KeadaanAnalisis {
  statusPortofolio: StatusPortofolioMk | null;
  periode: PeriodeRingkas & { ditutup: boolean };
}

/**
 * Alasan catatan analisis (atau isian bagian 4–5 lain, sesuai `objek`) hanya dapat dibaca, atau `null` bila
 * masih dapat diubah.
 */
export function alasanAnalisisTerkunci(keadaan: KeadaanAnalisis, objek = "analisisnya"): GalatLayanan | null {
  if (keadaan.statusPortofolio === null) {
    return new GalatLayanan("TIDAK_DITEMUKAN", "Portofolio Mata Kuliah untuk kelas ini belum ada. Hubungi Admin.");
  }
  if (keadaan.statusPortofolio === "DIKUNCI") {
    return new GalatLayanan("PORTOFOLIO_DIKUNCI", `Portofolio Mata Kuliah ini sudah dikunci sehingga ${objek} hanya dapat dibaca (KF-PMK-20).`);
  }
  if (keadaan.periode.ditutup) {
    return new GalatLayanan(
      "PERIODE_DITUTUP",
      `Periode ${labelPeriode(keadaan.periode)} sudah ditutup sehingga ${objek} hanya dapat dibaca (KF-DI-06).`,
    );
  }
  return null;
}

/**
 * Membandingkan teks tersimpan dengan teks yang dilihat pengguna dan teks barunya. `null` dan teks kosong
 * dianggap sama.
 */
export function rencanakanTeks(tersimpan: string | null, sebelum: string | null, baru: string | null): "SAMA" | "KONFLIK" | "UBAH" {
  const normal = (teks: string | null) => teks ?? "";
  if (normal(tersimpan) === normal(baru)) return "SAMA";
  if (normal(tersimpan) !== normal(sebelum)) return "KONFLIK";
  return "UBAH";
}

const galatKonflik = (apa: string) =>
  new GalatLayanan(
    "KONFLIK",
    `${apa} sudah diubah pengguna lain sejak halaman dibuka, sehingga tidak disimpan. Salin teks Anda, muat ulang halaman, lalu sesuaikan.`,
  );

// --- Penyimpanan ------------------------------------------------------------------------------

/** KF-PMK-11: dosen pengampu menyimpan catatan analisis kelasnya. Mengembalikan apakah ada perubahan. */
export async function simpanCatatanKelas(aktor: Aktor, data: MasukanCatatanKelas) {
  return prisma.$transaction(async (tx) => {
    const { kelas, keadaan } = await kunciKelas(tx, data.kelasId);
    const alasan = alasanAnalisisTerkunci({ statusPortofolio: keadaan.statusPortofolio, periode: keadaan.periode });
    if (alasan) throw alasan;

    const tersimpan = await tx.kelas.findUniqueOrThrow({ where: { id: data.kelasId }, select: { catatanAnalisis: true } });
    const rencana = rencanakanTeks(tersimpan.catatanAnalisis, data.catatanSebelum, data.catatan);
    if (rencana === "SAMA") return { berubah: false };
    if (rencana === "KONFLIK") throw galatKonflik(`Catatan analisis kelas ${kelas.kodeKelas}`);

    await tx.kelas.update({ where: { id: data.kelasId }, data: { catatanAnalisis: data.catatan } });
    await catatAudit(tx, {
      ...aktor,
      aksi: "UBAH",
      namaTabel: "kelas",
      idRekaman: data.kelasId,
      lingkup: await lingkupKelas(tx, data.kelasId),
      dataSebelum: { catatanAnalisis: tersimpan.catatanAnalisis },
      dataSesudah: { catatanAnalisis: data.catatan },
    });
    return { berubah: true };
  });
}

/** KF-PMK-11: Koordinator Mata Kuliah menyimpan analisis singkat tingkat mata kuliah. */
export async function simpanAnalisisMk(aktor: Aktor, data: MasukanAnalisisMk) {
  return prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM portofolio_mk WHERE id = ${data.portofolioMkId} FOR UPDATE`;
    const portofolio = await tx.portofolioMk.findUnique({
      where: { id: data.portofolioMkId },
      select: {
        status: true,
        analisisSingkat: true,
        mataKuliahId: true,
        periodeAkademik: { select: { tahunAjaran: true, semester: true, ditutup: true } },
      },
    });
    if (!portofolio) throw new GalatLayanan("TIDAK_DITEMUKAN", "Portofolio Mata Kuliah tidak ditemukan. Muat ulang halaman, lalu coba lagi.");
    const alasan = alasanAnalisisTerkunci({ statusPortofolio: portofolio.status, periode: portofolio.periodeAkademik });
    if (alasan) throw alasan;

    const rencana = rencanakanTeks(portofolio.analisisSingkat, data.analisisSebelum, data.analisis);
    if (rencana === "SAMA") return { berubah: false };
    if (rencana === "KONFLIK") throw galatKonflik("Analisis singkat");

    await tx.portofolioMk.update({ where: { id: data.portofolioMkId }, data: { analisisSingkat: data.analisis } });
    await catatAudit(tx, {
      ...aktor,
      aksi: "UBAH",
      namaTabel: "portofolio_mk",
      idRekaman: data.portofolioMkId,
      lingkup: await lingkupMataKuliah(tx, portofolio.mataKuliahId),
      dataSebelum: { analisisSingkat: portofolio.analisisSingkat },
      dataSesudah: { analisisSingkat: data.analisis },
    });
    return { berubah: true };
  });
}
