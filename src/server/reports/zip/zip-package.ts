import "server-only";
import { Readable } from "node:stream";
import { GetObjectCommand } from "@aws-sdk/client-s3";
import archiver from "archiver";

import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/server/infra/db";
import { ambilBucket, ambilS3 } from "@/server/infra/s3";
import { namaBerkasBangkitan } from "@/server/reports/xlsx/course-portfolio";
import { JENIS_PDF_PORTOFOLIO_MK, muatDataPdfPortofolioMk } from "@/server/reports/pdf/course-portfolio-data";
import { JENIS_PDF_PORTOFOLIO_PRODI, muatDataPdfPortofolioProdi } from "@/server/reports/pdf/program-portfolio-data";
import { buatPdfPortofolioMk, JUDUL_PDF_PORTOFOLIO_MK } from "@/server/reports/pdf/course-portfolio";
import { buatPdfPortofolioProdi, namaBerkasPdfProdi } from "@/server/reports/pdf/program-portfolio";
import { amankanBagian, susunJalurPaket } from "./package-paths";

/*
 * Paket bukti ZIP (KF-LAP-05; SDD 10.3). Keputusan pemilik produk (7 Desember 2026):
 * - isi: PDF portofolio di akar arsip, ditambah seluruh dokumen milik portofolio itu (unggahan dan bangkitan
 *   Sistem) dalam satu folder per jenis dokumen; paket Portofolio Program Studi tidak memuat berkas milik
 *   Portofolio Mata Kuliah;
 * - tersedia juga selama Draf, dengan PDF Draf dan nama arsip bertanda "(Draf)";
 * - PDF portofolio Dikunci/Final diambil dari berkas yang disimpan saat penguncian/finalisasi (KNF-10), selain itu
 *   dibangkitkan saat diminta.
 * Arsip dialirkan langsung ke respons (tanpa kompresi ulang yang berat), satu objek penyimpanan diambil pada satu
 * waktu agar memori tetap kecil.
 */

type Klien = Prisma.TransactionClient | typeof prisma;

export const MIME_ZIP = "application/zip";

interface IsiPaket {
  namaArsip: string;
  pdf: { nama: string; isi: Uint8Array } | { nama: string; kunci: string };
  dokumen: { namaBerkas: string; jenis: string; kelas: string | null; kunci: string }[];
}

type DokumenTersimpan = {
  namaBerkas: string;
  kunciPenyimpanan: string;
  jenisDokumen: { kode: string; nama: string };
  kelas: { kodeKelas: string } | null;
};

const PILIH_DOKUMEN = {
  namaBerkas: true,
  kunciPenyimpanan: true,
  jenisDokumen: { select: { kode: true, nama: true } },
  kelas: { select: { kodeKelas: true } },
} as const;

/** Memisahkan PDF portofolio tersimpan (bila ada dan masih berlaku) dari dokumen lain. */
function pisahkan(dokumen: DokumenTersimpan[], kodePdf: string, beku: boolean) {
  const pdf = beku ? dokumen.filter((d) => d.jenisDokumen.kode === kodePdf).at(-1) : undefined;
  return {
    pdf,
    lain: dokumen
      .filter((d) => d.jenisDokumen.kode !== kodePdf)
      .map((d) => ({ namaBerkas: d.namaBerkas, jenis: d.jenisDokumen.nama, kelas: d.kelas?.kodeKelas ?? null, kunci: d.kunciPenyimpanan })),
  };
}

const namaZip = (namaPdf: string) => amankanBagian(`Paket Bukti ${namaPdf.replace(/\.pdf$/i, "")}`) + ".zip";

/** Isi paket Portofolio Mata Kuliah, atau `null` bila tidak ditemukan. PDF Draf dibangkitkan di sini. */
export async function isiPaketMk(portofolioMkId: number, db: Klien = prisma): Promise<IsiPaket | null> {
  const p = await db.portofolioMk.findUnique({
    where: { id: portofolioMkId },
    select: {
      status: true,
      dokumen: { orderBy: [{ jenisDokumen: { nama: "asc" } }, { kelas: { kodeKelas: "asc" } }, { id: "asc" }], select: PILIH_DOKUMEN },
    },
  });
  if (!p) return null;
  const { pdf, lain } = pisahkan(p.dokumen, JENIS_PDF_PORTOFOLIO_MK, p.status === "DIKUNCI");
  if (pdf) return { namaArsip: namaZip(pdf.namaBerkas), pdf: { nama: pdf.namaBerkas, kunci: pdf.kunciPenyimpanan }, dokumen: lain };

  const data = await muatDataPdfPortofolioMk(db, portofolioMkId);
  if (!data) return null;
  const nama = namaBerkasBangkitan(JUDUL_PDF_PORTOFOLIO_MK, data.identitas.kode, data.identitas.periode, "pdf");
  const namaPdf = data.status === "DRAF" ? nama.replace(/\.pdf$/, " (Draf).pdf") : nama;
  return { namaArsip: namaZip(namaPdf), pdf: { nama: namaPdf, isi: await buatPdfPortofolioMk(data, new Date()) }, dokumen: lain };
}

/** Isi paket Portofolio Program Studi, atau `null` bila tidak ditemukan. */
export async function isiPaketProdi(portofolioProdiId: number, db: Klien = prisma): Promise<IsiPaket | null> {
  const p = await db.portofolioProdi.findUnique({
    where: { id: portofolioProdiId },
    select: { status: true, dokumen: { orderBy: [{ jenisDokumen: { nama: "asc" } }, { id: "asc" }], select: PILIH_DOKUMEN } },
  });
  if (!p) return null;
  const { pdf, lain } = pisahkan(p.dokumen, JENIS_PDF_PORTOFOLIO_PRODI, p.status === "FINAL");
  if (pdf) return { namaArsip: namaZip(pdf.namaBerkas), pdf: { nama: pdf.namaBerkas, kunci: pdf.kunciPenyimpanan }, dokumen: lain };

  const data = await muatDataPdfPortofolioProdi(db, portofolioProdiId);
  if (!data) return null;
  const namaPdf = namaBerkasPdfProdi(data);
  return { namaArsip: namaZip(namaPdf), pdf: { nama: namaPdf, isi: await buatPdfPortofolioProdi(data, new Date()) }, dokumen: lain };
}

async function ambilObjek(kunci: string): Promise<Buffer> {
  const objek = await ambilS3().send(new GetObjectCommand({ Bucket: ambilBucket().dokumen, Key: kunci }));
  if (!objek.Body) throw new Error("Objek penyimpanan kosong.");
  return Buffer.from(await objek.Body.transformToByteArray());
}

/** Mengalirkan arsip ZIP. Bila satu objek gagal diambil, arsip dihentikan sehingga unduhan gagal, bukan tidak lengkap. */
export function alirkanPaket(isi: IsiPaket): ReadableStream<Uint8Array> {
  const arsip = archiver("zip", { zlib: { level: 6 } });
  const jalur = susunJalurPaket(isi.pdf.nama, isi.dokumen);

  const tunggu = () => new Promise<void>((selesai) => arsip.once("entry", () => selesai()));
  void (async () => {
    try {
      const pdf = "isi" in isi.pdf ? Buffer.from(isi.pdf.isi) : await ambilObjek(isi.pdf.kunci);
      const masuk = tunggu();
      arsip.append(pdf, { name: jalur.pdf, store: true });
      await masuk;
      for (const [i, d] of isi.dokumen.entries()) {
        const berkas = await ambilObjek(d.kunci);
        const ditulis = tunggu();
        arsip.append(berkas, { name: jalur.dokumen[i]! });
        await ditulis;
      }
      await arsip.finalize();
    } catch (galat) {
      console.error("Gagal menyusun paket bukti ZIP.", galat);
      arsip.destroy(galat instanceof Error ? galat : new Error("Gagal menyusun paket bukti ZIP."));
    }
  })();
  return Readable.toWeb(arsip) as ReadableStream<Uint8Array>;
}
