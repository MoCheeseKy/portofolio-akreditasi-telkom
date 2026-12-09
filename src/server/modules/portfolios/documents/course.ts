import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/server/infra/db";
import { catatAudit, lingkupMataKuliah, type Aktor } from "@/server/shared/audit";
import { GalatLayanan } from "@/server/shared/errors";
import { alasanAnalisisTerkunci } from "@/server/shared/portfolio-guards";

/*
 * Dokumen pendukung Portofolio Mata Kuliah (KF-PMK-15, KF-PDK-06, 07; bagian 6 templat; SDD 9.2, 11.2).
 * Keputusan pemilik produk (6 Desember 2026): dosen pengampu mengunggah jenis dokumen mata kuliah apa pun
 * untuk kelas yang diampunya (`kelas_id` terisi), Koordinator mengunggah untuk tingkat mata kuliah atau
 * kelas mana pun; jenis wajib terpenuhi oleh paling sedikit satu berkas di portofolio; dosen hanya menghapus
 * berkas unggahannya sendiri, Koordinator berkas mana pun. Unggah dan hapus hanya selama portofolio Draf dan
 * periode belum ditutup. Jenis bangkitan Sistem tidak dapat diunggah (dibuat saat penguncian, KF-PMK-16).
 */

// --- Aturan murni -----------------------------------------------------------------------------

export interface JenisDaftarPeriksa {
  id: number;
  kode: string;
  nama: string;
  wajib: boolean;
  dibangkitkanSistem: boolean;
}

/** KF-PMK-15: jenis wajib (yang diunggah pengguna) yang belum memiliki berkas, untuk syarat penguncian. */
export function jenisWajibBelumAda(jenis: readonly JenisDaftarPeriksa[], dokumen: readonly { jenisDokumenId: number }[]): JenisDaftarPeriksa[] {
  const ada = new Set(dokumen.map((d) => d.jenisDokumenId));
  return jenis.filter((j) => j.wajib && !j.dibangkitkanSistem && !ada.has(j.id));
}

export type PeranDokumen = { jenis: "KOORDINATOR" } | { jenis: "DOSEN"; kelasDiampu: ReadonlySet<number>; penggunaId: number };

/** Alasan pengguna tidak dapat mengunggah dokumen untuk `kelasId` (`null` = tingkat mata kuliah). */
export function alasanTidakDapatUnggah(peran: PeranDokumen, kelasId: number | null): string | null {
  if (peran.jenis === "KOORDINATOR") return null;
  if (kelasId === null) return "Dosen pengampu mengunggah dokumen untuk kelas yang diampunya. Pilih kelas.";
  return peran.kelasDiampu.has(kelasId) ? null : "Anda hanya dapat mengunggah dokumen untuk kelas yang Anda ampu.";
}

/** Apakah pengguna boleh menghapus dokumen ini: Koordinator semua, dosen hanya unggahannya sendiri. */
export function bolehHapusDokumen(peran: PeranDokumen, dokumen: { diunggahOleh: number }): boolean {
  return peran.jenis === "KOORDINATOR" || dokumen.diunggahOleh === peran.penggunaId;
}

// --- Data -------------------------------------------------------------------------------------

type Tx = Prisma.TransactionClient;

const PILIH_PORTOFOLIO = {
  id: true,
  status: true,
  mataKuliahId: true,
  periodeAkademikId: true,
  periodeAkademik: { select: { tahunAjaran: true, semester: true, ditutup: true } },
} as const;

/** Keadaan portofolio untuk unggah dan hapus; melempar galat bila hanya dapat dibaca. */
async function periksaPortofolio(db: Tx | typeof prisma, portofolioMkId: number) {
  const portofolio = await db.portofolioMk.findUnique({ where: { id: portofolioMkId }, select: PILIH_PORTOFOLIO });
  if (!portofolio) throw new GalatLayanan("TIDAK_DITEMUKAN", "Portofolio Mata Kuliah tidak ditemukan. Muat ulang halaman, lalu coba lagi.");
  const alasan = alasanAnalisisTerkunci({ statusPortofolio: portofolio.status, periode: portofolio.periodeAkademik }, "dokumennya");
  if (alasan) throw alasan;
  return portofolio;
}

export interface RencanaUnggah {
  portofolioMkId: number;
  jenisDokumenId: number;
  kelasId: number | null;
}

/**
 * Pemeriksaan sebelum berkas dikirim ke penyimpanan: portofolio dapat diubah, jenis dokumen tingkat mata
 * kuliah yang bukan bangkitan Sistem, dan kelas milik portofolio ini. Mengembalikan kode jenis untuk kunci objek.
 */
export async function periksaUnggahDokumen(db: Tx | typeof prisma, data: RencanaUnggah) {
  const portofolio = await periksaPortofolio(db, data.portofolioMkId);
  const jenis = await db.refJenisDokumen.findUnique({
    where: { id: data.jenisDokumenId },
    select: { kode: true, level: true, dibangkitkanSistem: true },
  });
  if (!jenis || jenis.level !== "MATA_KULIAH") {
    throw new GalatLayanan("VALIDASI", "Periksa kembali isian yang ditandai.", { jenisDokumenId: ["Pilih jenis dokumen mata kuliah."] });
  }
  if (jenis.dibangkitkanSistem) {
    throw new GalatLayanan("VALIDASI", "Periksa kembali isian yang ditandai.", {
      jenisDokumenId: ["Dokumen jenis ini dibangkitkan Sistem saat portofolio dikunci, sehingga tidak diunggah."],
    });
  }
  if (data.kelasId !== null) {
    const kelas = await db.kelas.findFirst({
      where: { id: data.kelasId, mataKuliahId: portofolio.mataKuliahId, periodeAkademikId: portofolio.periodeAkademikId },
      select: { id: true },
    });
    if (!kelas) throw new GalatLayanan("VALIDASI", "Periksa kembali isian yang ditandai.", { kelasId: ["Kelas bukan bagian dari portofolio ini."] });
  }
  return { portofolio, kodeJenis: jenis.kode };
}

export interface DataDokumenBaru extends RencanaUnggah {
  namaBerkas: string;
  kunciPenyimpanan: string;
  tipeMime: string;
  ukuranBita: number;
}

/** Mencatat berkas yang sudah tersimpan di bucket `document`. Pemeriksaan diulang di dalam transaksi. */
export async function catatDokumenMk(aktor: Aktor, data: DataDokumenBaru) {
  return prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM portofolio_mk WHERE id = ${data.portofolioMkId} FOR UPDATE`;
    const { portofolio } = await periksaUnggahDokumen(tx, data);
    const dokumen = await tx.dokumen.create({ data: { ...data, diunggahOleh: aktor.penggunaId }, select: { id: true } });
    await catatAudit(tx, {
      ...aktor,
      aksi: "TAMBAH",
      namaTabel: "dokumen",
      idRekaman: dokumen.id,
      lingkup: await lingkupMataKuliah(tx, portofolio.mataKuliahId),
      dataSesudah: { ...data },
    });
    return dokumen;
  });
}

/** Dokumen beserta portofolio pemiliknya, untuk unduh dan hapus. */
export async function ambilDokumen(id: number) {
  return prisma.dokumen.findUnique({
    where: { id },
    select: {
      id: true,
      portofolioMkId: true,
      portofolioProdiId: true,
      kelasId: true,
      namaBerkas: true,
      kunciPenyimpanan: true,
      tipeMime: true,
      diunggahOleh: true,
    },
  });
}

/**
 * KF-PDK-07: menghapus catatan dokumen selama portofolio Draf. Mengembalikan kunci objek agar pemanggil
 * menghapus berkasnya dari penyimpanan setelah transaksi disahkan.
 */
export async function hapusDokumenMk(aktor: Aktor, peran: PeranDokumen, id: number) {
  return prisma.$transaction(async (tx) => {
    const awal = await tx.dokumen.findUnique({ where: { id }, select: { portofolioMkId: true } });
    if (!awal?.portofolioMkId) throw new GalatLayanan("TIDAK_DITEMUKAN", "Dokumen tidak ditemukan; mungkin sudah dihapus. Muat ulang halaman.");
    await tx.$queryRaw`SELECT id FROM portofolio_mk WHERE id = ${awal.portofolioMkId} FOR UPDATE`;
    const portofolio = await periksaPortofolio(tx, awal.portofolioMkId);
    const dokumen = await tx.dokumen.findUnique({
      where: { id },
      select: { jenisDokumenId: true, kelasId: true, namaBerkas: true, kunciPenyimpanan: true, tipeMime: true, ukuranBita: true, diunggahOleh: true },
    });
    if (!dokumen) throw new GalatLayanan("TIDAK_DITEMUKAN", "Dokumen tidak ditemukan; mungkin sudah dihapus. Muat ulang halaman.");
    if (!bolehHapusDokumen(peran, dokumen)) {
      throw new GalatLayanan(
        "AKSES_DITOLAK",
        "Dosen pengampu hanya dapat menghapus dokumen yang diunggahnya sendiri. Minta Koordinator Mata Kuliah.",
      );
    }
    await tx.dokumen.delete({ where: { id } });
    await catatAudit(tx, {
      ...aktor,
      aksi: "HAPUS",
      namaTabel: "dokumen",
      idRekaman: id,
      lingkup: await lingkupMataKuliah(tx, portofolio.mataKuliahId),
      dataSebelum: { portofolioMkId: awal.portofolioMkId, ...dokumen },
    });
    return dokumen.kunciPenyimpanan;
  });
}

/** Isi bagian 6: jenis dokumen tingkat mata kuliah dan dokumen portofolio ini. */
export async function daftarDokumenMk(portofolioMkId: number) {
  const [jenis, dokumen] = await Promise.all([
    prisma.refJenisDokumen.findMany({
      where: { level: "MATA_KULIAH" },
      orderBy: [{ dibangkitkanSistem: "asc" }, { wajib: "desc" }, { nama: "asc" }],
      select: { id: true, kode: true, nama: true, wajib: true, dibangkitkanSistem: true },
    }),
    prisma.dokumen.findMany({
      where: { portofolioMkId },
      orderBy: { id: "asc" },
      select: {
        id: true,
        jenisDokumenId: true,
        kelasId: true,
        namaBerkas: true,
        ukuranBita: true,
        diunggahOleh: true,
        dibuatPada: true,
        kelas: { select: { kodeKelas: true } },
        pengunggah: { select: { name: true } },
      },
    }),
  ]);
  return { jenis, dokumen };
}
