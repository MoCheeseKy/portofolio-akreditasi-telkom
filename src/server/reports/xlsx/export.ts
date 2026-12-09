import "server-only";
import { GetObjectCommand } from "@aws-sdk/client-s3";
import ExcelJS from "exceljs";

import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/server/infra/db";
import { labelPeriode } from "@/lib/format/periods";
import { ambilBucket, ambilS3 } from "@/server/infra/s3";
import { muatDataDokumenMk } from "@/server/reports/xlsx/course-portfolio-data";
import { bukuBaru, namaBerkasBangkitan, salinLembar, tulisBuku, tulisDaftarNilai, tulisRekapCpmk } from "@/server/reports/xlsx/course-portfolio";
import { tulisMatriksProdi, tulisRekapCplProdi, tulisRekapNilaiCpmkProdi } from "@/server/reports/xlsx/program-portfolio";
import { JENIS_LAMPIRAN_PRODI, muatMatriksProdi, muatRekapCplProdi, muatRekapNilaiProdi } from "@/server/modules/portfolios/program/attachments";
import { ambilRekapCpl } from "@/server/modules/portfolios/program/recap";

/*
 * Ekspor XLSX laporan (KF-LAP-04; SDD 10.3). Keputusan pemilik produk (7 Desember 2026): satu buku kerja per
 * portofolio.
 * - Portofolio Mata Kuliah: lembar "Nilai CPMK per Mahasiswa" dan "Rekap CPMK".
 * - Portofolio Program Studi: lembar "Rekap CPL", "Nilai CPMK per Mahasiswa", dan "Matriks CPMK–CPL".
 * Portofolio Draf disusun dari data terkini dan nama berkasnya bertanda "(Draf)". Portofolio Dikunci memakai
 * salinan beku (SDD 8.3); portofolio Final memakai rekap CPL beku (8.4) dan menyalin lembar dari lampiran XLSX
 * yang disimpan saat finalisasi, sehingga isinya sama dengan dokumen beku (KNF-10).
 */

export const MIME_XLSX = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

export const LEMBAR_EKSPOR = {
  nilai: "Nilai CPMK per Mahasiswa",
  rekapCpmk: "Rekap CPMK",
  rekapCpl: "Rekap CPL",
  matriks: "Matriks CPMK–CPL",
} as const;

export interface BerkasEkspor {
  nama: string;
  isi: Uint8Array<ArrayBuffer>;
  draf: boolean;
}

type Klien = Prisma.TransactionClient | typeof prisma;

const amankan = (nama: string) => nama.replace(/[/\\:*?"<>|]+/g, "-");

/** KF-LAP-04: buku kerja Portofolio Mata Kuliah, atau `null` bila portofolio tidak ditemukan. */
export async function eksporXlsxMk(portofolioMkId: number, sekarang = new Date(), db: Klien = prisma): Promise<BerkasEkspor | null> {
  const data = await muatDataDokumenMk(db, portofolioMkId, sekarang);
  if (!data) return null;
  const buku = bukuBaru();
  tulisDaftarNilai(buku, data, LEMBAR_EKSPOR.nilai);
  tulisRekapCpmk(buku, data, LEMBAR_EKSPOR.rekapCpmk);
  const draf = data.dikunciPada === null;
  const nama = namaBerkasBangkitan("Portofolio Mata Kuliah", data.mataKuliah.kode, labelPeriode(data.periode));
  return { nama: draf ? nama.replace(/\.xlsx$/, " (Draf).xlsx") : nama, isi: await tulisBuku(buku), draf };
}

/** Lembar pertama lampiran XLSX beku jenis tertentu, atau `null` bila tidak tersimpan. */
async function lembarTersimpan(db: Klien, portofolioProdiId: number, kodeJenis: string): Promise<ExcelJS.Worksheet | null> {
  const dokumen = await db.dokumen.findFirst({
    where: { portofolioProdiId, jenisDokumen: { kode: kodeJenis } },
    orderBy: { id: "desc" },
    select: { kunciPenyimpanan: true },
  });
  if (!dokumen) return null;
  const objek = await ambilS3().send(new GetObjectCommand({ Bucket: ambilBucket().dokumen, Key: dokumen.kunciPenyimpanan }));
  if (!objek.Body) return null;
  const isi = await objek.Body.transformToByteArray();
  const buku = new ExcelJS.Workbook();
  await buku.xlsx.load(isi.buffer.slice(isi.byteOffset, isi.byteOffset + isi.byteLength) as ArrayBuffer);
  return buku.worksheets[0] ?? null;
}

/** KF-LAP-04: buku kerja Portofolio Program Studi, atau `null` bila portofolio tidak ditemukan. */
export async function eksporXlsxProdi(portofolioProdiId: number, sekarang = new Date(), db: Klien = prisma): Promise<BerkasEkspor | null> {
  const p = await db.portofolioProdi.findUnique({ where: { id: portofolioProdiId }, select: { status: true } });
  if (!p) return null;
  const hasil = await ambilRekapCpl(portofolioProdiId, db);
  const rekapCpl = await muatRekapCplProdi(portofolioProdiId, sekarang, db, hasil);
  if (!rekapCpl) return null;

  const buku = bukuBaru();
  tulisRekapCplProdi(buku, rekapCpl, LEMBAR_EKSPOR.rekapCpl);

  const final = p.status === "FINAL";
  const [nilaiBeku, matriksBeku] = final
    ? await Promise.all([
        lembarTersimpan(db, portofolioProdiId, JENIS_LAMPIRAN_PRODI["rekap-nilai-cpmk"]),
        lembarTersimpan(db, portofolioProdiId, JENIS_LAMPIRAN_PRODI.matriks),
      ])
    : [null, null];

  if (nilaiBeku) salinLembar(nilaiBeku, buku, LEMBAR_EKSPOR.nilai);
  else {
    const data = await muatRekapNilaiProdi(portofolioProdiId, sekarang, db, hasil);
    if (!data) return null;
    tulisRekapNilaiCpmkProdi(buku, data, LEMBAR_EKSPOR.nilai);
  }
  if (matriksBeku) salinLembar(matriksBeku, buku, LEMBAR_EKSPOR.matriks);
  else {
    const data = await muatMatriksProdi(portofolioProdiId, sekarang, db);
    if (!data) return null;
    tulisMatriksProdi(buku, data, LEMBAR_EKSPOR.matriks);
  }

  const k = rekapCpl.kepala;
  const nama = amankan(`Portofolio Program Studi ${k.prodi} Angkatan ${k.angkatan} ${k.periode}${rekapCpl.draf ? " (Draf)" : ""}.xlsx`);
  return { nama, isi: await tulisBuku(buku), draf: rekapCpl.draf };
}
