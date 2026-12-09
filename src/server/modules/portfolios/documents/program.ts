import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/server/infra/db";
import { catatAudit, lingkupProdi, type Aktor } from "@/server/shared/audit";
import { GalatLayanan } from "@/server/shared/errors";
import { alasanPortofolioProdiTerkunci } from "@/server/shared/portfolio-guards";

/*
 * Dokumen pendukung Portofolio Program Studi (bagian 8; KF-PPS-16; SDD 11.2). Kaprodi mengunggah dan menghapus
 * berkas jenis tingkat program studi yang bukan bangkitan Sistem (bukti asesmen, notulen rapat evaluasi CPL)
 * selama portofolio Draf dan periode pelaporan belum ditutup. Jenis wajib diperiksa saat finalisasi.
 */

type Tx = Prisma.TransactionClient;

/** Keadaan portofolio untuk unggah dan hapus; melempar galat bila hanya dapat dibaca. */
async function periksaPortofolio(db: Tx | typeof prisma, portofolioProdiId: number) {
  const p = await db.portofolioProdi.findUnique({
    where: { id: portofolioProdiId },
    select: { status: true, prodiId: true, periodeAkademik: { select: { tahunAjaran: true, semester: true, ditutup: true } } },
  });
  if (!p) throw new GalatLayanan("TIDAK_DITEMUKAN", "Portofolio Program Studi tidak ditemukan. Muat ulang halaman, lalu coba lagi.");
  const alasan = alasanPortofolioProdiTerkunci({ status: p.status, periode: p.periodeAkademik }, "dokumennya");
  if (alasan) throw alasan;
  return p;
}

export interface RencanaUnggahProdi {
  portofolioProdiId: number;
  jenisDokumenId: number;
}

/** Pemeriksaan sebelum berkas dikirim ke penyimpanan. Mengembalikan kode jenis untuk kunci objek. */
export async function periksaUnggahDokumenProdi(db: Tx | typeof prisma, data: RencanaUnggahProdi) {
  const portofolio = await periksaPortofolio(db, data.portofolioProdiId);
  const jenis = await db.refJenisDokumen.findUnique({
    where: { id: data.jenisDokumenId },
    select: { kode: true, level: true, dibangkitkanSistem: true },
  });
  if (!jenis || jenis.level !== "PROGRAM_STUDI") {
    throw new GalatLayanan("VALIDASI", "Periksa kembali isian yang ditandai.", { jenisDokumenId: ["Pilih jenis dokumen program studi."] });
  }
  if (jenis.dibangkitkanSistem) {
    throw new GalatLayanan("VALIDASI", "Periksa kembali isian yang ditandai.", {
      jenisDokumenId: ["Dokumen jenis ini dibangkitkan Sistem saat portofolio difinalkan, sehingga tidak diunggah."],
    });
  }
  return { portofolio, kodeJenis: jenis.kode };
}

export interface DataDokumenProdiBaru extends RencanaUnggahProdi {
  namaBerkas: string;
  kunciPenyimpanan: string;
  tipeMime: string;
  ukuranBita: number;
}

/** Mencatat berkas yang sudah tersimpan di bucket `document`. Pemeriksaan diulang di dalam transaksi. */
export async function catatDokumenProdi(aktor: Aktor, data: DataDokumenProdiBaru) {
  return prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM portofolio_prodi WHERE id = ${data.portofolioProdiId} FOR UPDATE`;
    const { portofolio } = await periksaUnggahDokumenProdi(tx, data);
    const dokumen = await tx.dokumen.create({ data: { ...data, diunggahOleh: aktor.penggunaId }, select: { id: true } });
    await catatAudit(tx, {
      ...aktor,
      aksi: "TAMBAH",
      namaTabel: "dokumen",
      idRekaman: dokumen.id,
      lingkup: await lingkupProdi(tx, portofolio.prodiId),
      dataSesudah: { ...data },
    });
    return dokumen;
  });
}

/** Menghapus catatan dokumen selama portofolio Draf; mengembalikan kunci objek untuk dihapus dari penyimpanan. */
export async function hapusDokumenProdi(aktor: Aktor, id: number) {
  return prisma.$transaction(async (tx) => {
    const awal = await tx.dokumen.findUnique({ where: { id }, select: { portofolioProdiId: true } });
    if (!awal?.portofolioProdiId) throw new GalatLayanan("TIDAK_DITEMUKAN", "Dokumen tidak ditemukan; mungkin sudah dihapus. Muat ulang halaman.");
    await tx.$queryRaw`SELECT id FROM portofolio_prodi WHERE id = ${awal.portofolioProdiId} FOR UPDATE`;
    const portofolio = await periksaPortofolio(tx, awal.portofolioProdiId);
    const dokumen = await tx.dokumen.findUnique({
      where: { id },
      select: {
        jenisDokumenId: true,
        namaBerkas: true,
        kunciPenyimpanan: true,
        tipeMime: true,
        ukuranBita: true,
        diunggahOleh: true,
        jenisDokumen: { select: { dibangkitkanSistem: true } },
      },
    });
    if (!dokumen) throw new GalatLayanan("TIDAK_DITEMUKAN", "Dokumen tidak ditemukan; mungkin sudah dihapus. Muat ulang halaman.");
    if (dokumen.jenisDokumen.dibangkitkanSistem) {
      throw new GalatLayanan("AKSES_DITOLAK", "Lampiran bangkitan Sistem tidak dapat dihapus.");
    }
    await tx.dokumen.delete({ where: { id } });
    const sebelum = {
      jenisDokumenId: dokumen.jenisDokumenId,
      namaBerkas: dokumen.namaBerkas,
      kunciPenyimpanan: dokumen.kunciPenyimpanan,
      tipeMime: dokumen.tipeMime,
      ukuranBita: dokumen.ukuranBita,
      diunggahOleh: dokumen.diunggahOleh,
    };
    await catatAudit(tx, {
      ...aktor,
      aksi: "HAPUS",
      namaTabel: "dokumen",
      idRekaman: id,
      lingkup: await lingkupProdi(tx, portofolio.prodiId),
      dataSebelum: { portofolioProdiId: awal.portofolioProdiId, ...sebelum },
    });
    return dokumen.kunciPenyimpanan;
  });
}

/** Isi bagian 8: jenis dokumen tingkat program studi yang diunggah pengguna dan dokumen portofolio ini. */
export async function daftarDokumenProdi(portofolioProdiId: number) {
  const [jenis, dokumen] = await Promise.all([
    prisma.refJenisDokumen.findMany({
      where: { level: "PROGRAM_STUDI", dibangkitkanSistem: false },
      orderBy: [{ wajib: "desc" }, { nama: "asc" }],
      select: { id: true, kode: true, nama: true, wajib: true, dibangkitkanSistem: true },
    }),
    prisma.dokumen.findMany({
      where: { portofolioProdiId, jenisDokumen: { dibangkitkanSistem: false } },
      orderBy: { id: "asc" },
      select: {
        id: true,
        jenisDokumenId: true,
        namaBerkas: true,
        ukuranBita: true,
        diunggahOleh: true,
        dibuatPada: true,
        pengunggah: { select: { name: true } },
      },
    }),
  ]);
  return { jenis, dokumen };
}
