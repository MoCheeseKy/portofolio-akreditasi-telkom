import "server-only";
import { PutObjectCommand } from "@aws-sdk/client-s3";

import type { Prisma } from "@/generated/prisma/client";
import { FORMAT_DOKUMEN } from "@/lib/validation/documents";
import { ambilBucket, ambilS3 } from "@/server/infra/s3";
import { catatAudit, type Aktor, type LingkupAudit } from "@/server/shared/audit";
import { buatMatriksProdi, buatRekapNilaiCpmkProdi } from "@/server/reports/xlsx/program-portfolio";
import { GalatLayanan } from "@/server/shared/errors";
import { JENIS_PDF_PORTOFOLIO_PRODI, muatDataPdfPortofolioProdi } from "@/server/reports/pdf/program-portfolio-data";
import { buatPdfPortofolioProdi, namaBerkasPdfProdi } from "@/server/reports/pdf/program-portfolio";
import {
  JENIS_LAMPIRAN_PRODI,
  muatMatriksProdi,
  muatRekapNilaiProdi,
  namaBerkasLampiran,
  type JenisLampiranProdi,
} from "@/server/modules/portfolios/program/attachments";

/*
 * Lampiran bangkitan Portofolio Program Studi yang dibekukan saat finalisasi (KF-PPS-14, 17; SDD 8.4) beserta PDF
 * portofolionya (KF-LAP-02, KNF-10). Dipanggil di dalam transaksi finalisasi setelah salinan beku rekap ditulis dan
 * status menjadi FINAL, sehingga isinya sama dengan rekap beku dan finalisasi batal bila pembangkitan gagal. PDF
 * dibangkitkan terakhir agar daftar dokumen di bagian 8 memuat kedua lampiran XLSX.
 */

type Tx = Prisma.TransactionClient;

/**
 * Membangkitkan, mengunggah, dan mencatat kedua lampiran XLSX lalu PDF portofolio (TAMBAH pada `dokumen`). Kunci objek yang sudah
 * diunggah dimasukkan ke `diunggah` agar pemanggil dapat menghapusnya bila transaksi batal.
 */
export async function bangkitkanLampiranProdi(
  tx: Tx,
  aktor: Aktor,
  portofolioProdiId: number,
  lingkup: LingkupAudit,
  difinalkanPada: Date,
  diunggah: string[],
) {
  const kodeJenis: string[] = [...Object.values(JENIS_LAMPIRAN_PRODI), JENIS_PDF_PORTOFOLIO_PRODI];
  const jenis = await tx.refJenisDokumen.findMany({
    where: { kode: { in: kodeJenis }, level: "PROGRAM_STUDI", dibangkitkanSistem: true },
    select: { id: true, kode: true },
  });
  const idJenis = new Map(jenis.map((j) => [j.kode, j.id]));
  const hilang = kodeJenis.filter((k) => !idJenis.has(k));
  if (hilang.length > 0) {
    throw new GalatLayanan(
      "REFERENSI_TIDAK_LENGKAP",
      `Jenis dokumen bangkitan ${hilang.join(", ")} tidak ada di data referensi, sehingga portofolio tidak dapat difinalkan. Minta Admin memeriksa jenis dokumen.`,
    );
  }

  const simpan = async (kode: string, format: "xlsx" | "pdf", namaBerkas: string, isi: Uint8Array<ArrayBuffer>) => {
    const { mime } = FORMAT_DOKUMEN[format];
    const kunci = `portofolio-prodi/${portofolioProdiId}/${kode}/${crypto.randomUUID()}.${format}`;
    await ambilS3().send(new PutObjectCommand({ Bucket: ambilBucket().dokumen, Key: kunci, Body: isi, ContentType: mime }));
    diunggah.push(kunci);
    const baru = {
      jenisDokumenId: idJenis.get(kode)!,
      portofolioProdiId,
      namaBerkas,
      kunciPenyimpanan: kunci,
      tipeMime: mime,
      ukuranBita: isi.byteLength,
    };
    const dokumen = await tx.dokumen.create({ data: { ...baru, diunggahOleh: aktor.penggunaId }, select: { id: true } });
    await catatAudit(tx, { ...aktor, aksi: "TAMBAH", namaTabel: "dokumen", idRekaman: dokumen.id, lingkup, dataSesudah: baru });
  };

  const rekap = await muatRekapNilaiProdi(portofolioProdiId, difinalkanPada, tx);
  const matriks = await muatMatriksProdi(portofolioProdiId, difinalkanPada, tx);
  if (!rekap || !matriks) throw new Error("Portofolio yang sedang difinalkan tidak ditemukan.");
  const xlsx = (j: JenisLampiranProdi) => [JENIS_LAMPIRAN_PRODI[j], "xlsx"] as const;
  await simpan(...xlsx("rekap-nilai-cpmk"), namaBerkasLampiran("rekap-nilai-cpmk", rekap.kepala, false), await buatRekapNilaiCpmkProdi(rekap));
  await simpan(...xlsx("matriks"), namaBerkasLampiran("matriks", matriks.kepala, false), await buatMatriksProdi(matriks));

  const pdf = await muatDataPdfPortofolioProdi(tx, portofolioProdiId);
  if (!pdf) throw new Error("Portofolio yang sedang difinalkan tidak ditemukan.");
  await simpan(JENIS_PDF_PORTOFOLIO_PRODI, "pdf", namaBerkasPdfProdi(pdf), await buatPdfPortofolioProdi(pdf, difinalkanPada));
}

/** SDD 8.5: menghapus catatan lampiran bangkitan saat finalisasi dibuka; mengembalikan kunci objek untuk dihapus setelah commit. */
export async function hapusLampiranBangkitanProdi(tx: Tx, aktor: Aktor, portofolioProdiId: number, lingkup: LingkupAudit): Promise<string[]> {
  const dokumen = await tx.dokumen.findMany({
    where: { portofolioProdiId, jenisDokumen: { dibangkitkanSistem: true } },
    select: { id: true, jenisDokumenId: true, namaBerkas: true, kunciPenyimpanan: true, tipeMime: true, ukuranBita: true, diunggahOleh: true },
  });
  for (const d of dokumen) {
    await tx.dokumen.delete({ where: { id: d.id } });
    const { id, ...sebelum } = d;
    await catatAudit(tx, { ...aktor, aksi: "HAPUS", namaTabel: "dokumen", idRekaman: id, lingkup, dataSebelum: { portofolioProdiId, ...sebelum } });
  }
  return dokumen.map((d) => d.kunciPenyimpanan);
}
