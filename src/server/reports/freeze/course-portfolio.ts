import "server-only";
import { PutObjectCommand } from "@aws-sdk/client-s3";

import type { Prisma } from "@/generated/prisma/client";
import { FORMAT_DOKUMEN } from "@/lib/validation/documents";
import { ambilBucket, ambilS3 } from "@/server/infra/s3";
import { catatAudit, type Aktor, type LingkupAudit } from "@/server/shared/audit";
import { GalatLayanan } from "@/server/shared/errors";
import { labelPeriode } from "@/lib/format/periods";
import { JENIS_PDF_PORTOFOLIO_MK, muatDataPdfPortofolioMk } from "@/server/reports/pdf/course-portfolio-data";
import { buatPdfPortofolioMk, JUDUL_PDF_PORTOFOLIO_MK } from "@/server/reports/pdf/course-portfolio";
import { muatDataDokumenMk } from "@/server/reports/xlsx/course-portfolio-data";
import { buatDaftarNilai, buatRekapCpmk, namaBerkasBangkitan } from "@/server/reports/xlsx/course-portfolio";

/*
 * Penyimpanan dokumen bangkitan Sistem Portofolio Mata Kuliah (KF-PMK-16; SDD 8.3 langkah 6, 8.5).
 * Keputusan pemilik produk (6 Desember 2026): berkas dibangkitkan dan diunggah di dalam transaksi penguncian,
 * sehingga penguncian gagal bila pembangkitan gagal; saat kunci dibuka, berkas lama dihapus lalu dibangkitkan
 * ulang pada penguncian berikutnya.
 */

type Tx = Prisma.TransactionClient;

/** Jenis bangkitan beserta judul berkas dan pembangkitnya; kode jenis tetap (SDD 9.2, kunci objek 11.2). */
const BANGKITAN = [
  { kode: "MK_DAFTAR_NILAI", judul: "Daftar Nilai", buat: buatDaftarNilai },
  { kode: "MK_REKAP_CPMK", judul: "Rekap Nilai CPMK", buat: buatRekapCpmk },
] as const;

/**
 * KF-PMK-16: membangkitkan dan mengunggah dokumen bangkitan, lalu mencatatnya di `dokumen` (TAMBAH). Kunci objek
 * yang sudah diunggah dimasukkan ke `diunggah` agar pemanggil dapat menghapusnya bila transaksi batal.
 */
export async function bangkitkanDokumenMk(tx: Tx, aktor: Aktor, portofolioMkId: number, lingkup: LingkupAudit, diunggah: string[]) {
  const kodeJenis = [...BANGKITAN.map((b) => b.kode), JENIS_PDF_PORTOFOLIO_MK];
  const jenis = await tx.refJenisDokumen.findMany({
    where: { kode: { in: kodeJenis }, level: "MATA_KULIAH", dibangkitkanSistem: true },
    select: { id: true, kode: true },
  });
  const idJenis = new Map(jenis.map((j) => [j.kode, j.id]));
  const hilang = kodeJenis.filter((k) => !idJenis.has(k));
  if (hilang.length > 0) {
    throw new GalatLayanan(
      "REFERENSI_TIDAK_LENGKAP",
      `Jenis dokumen bangkitan ${hilang.join(", ")} tidak ada di data referensi, sehingga portofolio tidak dapat dikunci. Minta Admin memeriksa jenis dokumen.`,
    );
  }

  const simpan = async (kode: string, namaBerkas: string, ekstensi: "xlsx" | "pdf", isi: Uint8Array<ArrayBuffer>) => {
    const { mime } = FORMAT_DOKUMEN[ekstensi];
    const kunci = `portofolio-mk/${portofolioMkId}/${kode}/${crypto.randomUUID()}.${ekstensi}`;
    await ambilS3().send(new PutObjectCommand({ Bucket: ambilBucket().dokumen, Key: kunci, Body: isi, ContentType: mime }));
    diunggah.push(kunci);
    const baru = {
      jenisDokumenId: idJenis.get(kode)!,
      portofolioMkId,
      kelasId: null,
      namaBerkas,
      kunciPenyimpanan: kunci,
      tipeMime: mime,
      ukuranBita: isi.byteLength,
    };
    const dokumen = await tx.dokumen.create({ data: { ...baru, diunggahOleh: aktor.penggunaId }, select: { id: true } });
    await catatAudit(tx, { ...aktor, aksi: "TAMBAH", namaTabel: "dokumen", idRekaman: dokumen.id, lingkup, dataSesudah: baru });
  };

  const data = await muatDataDokumenMk(tx, portofolioMkId);
  if (!data?.dikunciPada) throw new Error("Dokumen bangkitan hanya disusun dari portofolio yang sudah dibekukan.");
  const dikunciPada = data.dikunciPada;
  const periode = labelPeriode(data.periode);
  for (const b of BANGKITAN) {
    await simpan(b.kode, namaBerkasBangkitan(b.judul, data.mataKuliah.kode, periode), "xlsx", await b.buat(data));
  }
  // PDF terakhir, agar bagian 6-nya mencantumkan kedua berkas XLSX di atas (KF-LAP-01, KNF-10).
  const dataPdf = await muatDataPdfPortofolioMk(tx, portofolioMkId);
  if (!dataPdf) throw new Error("Portofolio yang sedang dikunci tidak ditemukan.");
  const pdf = await buatPdfPortofolioMk(dataPdf, dikunciPada);
  await simpan(JENIS_PDF_PORTOFOLIO_MK, namaBerkasBangkitan(JUDUL_PDF_PORTOFOLIO_MK, data.mataKuliah.kode, periode, "pdf"), "pdf", pdf);
}

/** SDD 8.5: menghapus catatan dokumen bangkitan saat kunci dibuka; mengembalikan kunci objek untuk dihapus setelah commit. */
export async function hapusDokumenBangkitanMk(tx: Tx, aktor: Aktor, portofolioMkId: number, lingkup: LingkupAudit): Promise<string[]> {
  const dokumen = await tx.dokumen.findMany({
    where: { portofolioMkId, jenisDokumen: { dibangkitkanSistem: true } },
    select: { id: true, jenisDokumenId: true, namaBerkas: true, kunciPenyimpanan: true, tipeMime: true, ukuranBita: true, diunggahOleh: true },
  });
  for (const d of dokumen) {
    await tx.dokumen.delete({ where: { id: d.id } });
    const { id, ...sebelum } = d;
    await catatAudit(tx, { ...aktor, aksi: "HAPUS", namaTabel: "dokumen", idRekaman: id, lingkup, dataSebelum: { portofolioMkId, ...sebelum } });
  }
  return dokumen.map((d) => d.kunciPenyimpanan);
}
