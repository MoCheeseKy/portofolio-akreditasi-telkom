import "server-only";
import { DeleteObjectCommand } from "@aws-sdk/client-s3";
import { z } from "zod";

import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db";
import { idWajib, teksOpsional } from "@/lib/form";
import { labelPeriode } from "@/lib/periods";
import { bucket, s3 } from "@/lib/s3";
import { catatAudit, lingkupProdi, type Aktor } from "@/server/audit/record";
import { bangkitkanLampiranProdi } from "@/server/documents/generated-program";
import { jenisWajibBelumAda } from "@/server/documents/course";
import { GalatLayanan } from "@/server/errors";
import { daftarPortofolioMkBelumDikunci, hitungRekapCpl, labelPortofolioMk, type HasilRekapCpl } from "@/server/program-portfolios/recap";

export { labelPortofolioMk };

/*
 * Finalisasi Portofolio Program Studi (KF-PPS-17, 18, KF-HIT-04; SRS 8; SDD 8.4). Kaprodi memfinalkan
 * portofolio Draf pada periode pelaporan yang belum ditutup bila syarat SRS 8 terpenuhi, ditambah syarat
 * dokumen program studi berstatus wajib sudah diunggah (keputusan pemilik produk, 6 Desember 2026). Portofolio
 * Mata Kuliah kontributor yang belum dikunci boleh dikecualikan dengan alasan tertulis (KF-PPS-18). Di dalam
 * satu transaksi rekap dihitung ulang dari data terkini, ditulis sebagai salinan beku, status menjadi FINAL,
 * lalu kedua lampiran XLSX dibangkitkan dan disimpan.
 */

/** Finalisasi memuat hitung ulang dan unggah dua berkas, sehingga melebihi batas bawaan transaksi interaktif. */
const BATAS_WAKTU_FINALISASI_MS = 60_000;

export const MAKS_ALASAN_PENGECUALIAN = 1000;

export const skemaFinalkanPortofolioProdi = z.object({
  portofolioProdiId: idWajib("Portofolio Program Studi"),
  /** Wajib bila masih ada Portofolio Mata Kuliah kontributor yang belum dikunci (KF-PPS-18); selain itu diabaikan. */
  alasanPengecualian: teksOpsional("Alasan pengecualian", MAKS_ALASAN_PENGECUALIAN),
});
export type MasukanFinalkanPortofolioProdi = z.output<typeof skemaFinalkanPortofolioProdi>;

// --- Aturan murni -----------------------------------------------------------------------------

export interface DataSyaratFinal {
  cplBelumTercapai: readonly { id: number; kode: string }[];
  penyebabUtama: string | null;
  /** `cpl_id` setiap baris rencana perbaikan. */
  cqiCplId: readonly number[];
  kesimpulan: string | null;
  /** Nama jenis dokumen program studi berstatus wajib yang belum memiliki berkas. */
  dokumenWajibBelumAda: readonly string[];
}

/**
 * Syarat finalisasi SRS 8 yang belum terpenuhi selain pengecualian Portofolio Mata Kuliah belum dikunci,
 * berurutan sesuai bagian templat; kosong berarti boleh difinalkan.
 */
export function syaratFinal(data: DataSyaratFinal): string[] {
  const syarat: string[] = [];
  const belum = data.cplBelumTercapai.map((c) => c.kode).join(", ");
  if (belum && !data.penyebabUtama?.trim()) {
    syarat.push(`Penyebab utama ketidaktercapaian belum diisi, padahal ${belum} belum tercapai (bagian 5).`);
  }
  const adaCqi = new Set(data.cqiCplId);
  const tanpaCqi = data.cplBelumTercapai.filter((c) => !adaCqi.has(c.id)).map((c) => c.kode);
  if (tanpaCqi.length > 0) syarat.push(`${tanpaCqi.join(", ")} belum tercapai tetapi belum memiliki rencana perbaikan (bagian 6).`);
  if (!data.kesimpulan?.trim()) syarat.push("Kesimpulan umum belum disimpan (bagian 7).");
  if (data.dokumenWajibBelumAda.length > 0) {
    syarat.push(`Dokumen wajib belum diunggah: ${data.dokumenWajibBelumAda.join(", ")} (bagian 8).`);
  }
  return syarat;
}

// --- Data -------------------------------------------------------------------------------------

type Klien = Prisma.TransactionClient | typeof prisma;

async function muatSyaratFinal(db: Klien, portofolioProdiId: number, hasil: HasilRekapCpl): Promise<DataSyaratFinal | null> {
  const [p, jenis] = await Promise.all([
    db.portofolioProdi.findUnique({
      where: { id: portofolioProdiId },
      select: { penyebabUtama: true, kesimpulan: true, cqiProdi: { select: { cplId: true } }, dokumen: { select: { jenisDokumenId: true } } },
    }),
    db.refJenisDokumen.findMany({
      where: { level: "PROGRAM_STUDI" },
      orderBy: { nama: "asc" },
      select: { id: true, kode: true, nama: true, wajib: true, dibangkitkanSistem: true },
    }),
  ]);
  if (!p) return null;
  return {
    cplBelumTercapai: hasil.rekap.filter((r) => r.tercapai === false).map((r) => ({ id: r.cpl.id, kode: r.cpl.kode })),
    penyebabUtama: p.penyebabUtama,
    cqiCplId: p.cqiProdi.map((c) => c.cplId),
    kesimpulan: p.kesimpulan,
    dokumenWajibBelumAda: jenisWajibBelumAda(jenis, p.dokumen).map((j) => j.nama),
  };
}

/** Data syarat finalisasi dan Portofolio Mata Kuliah kontributor belum dikunci, atau `null` bila portofolio tidak ada. */
export async function dataKesiapanFinal(portofolioProdiId: number) {
  const hasil = await hitungRekapCpl(portofolioProdiId);
  if (!hasil) return null;
  const [data, belumDikunci] = await Promise.all([
    muatSyaratFinal(prisma, portofolioProdiId, hasil),
    daftarPortofolioMkBelumDikunci(portofolioProdiId),
  ]);
  return data ? { data, belumDikunci } : null;
}

/** Syarat finalisasi dan Portofolio Mata Kuliah belum dikunci untuk halaman, atau `null` bila portofolio tidak ada. */
export async function periksaKesiapanFinal(portofolioProdiId: number) {
  const kesiapan = await dataKesiapanFinal(portofolioProdiId);
  if (!kesiapan) return null;
  return { syarat: syaratFinal(kesiapan.data), belumDikunci: kesiapan.belumDikunci.map(labelPortofolioMk) };
}

/** KF-PPS-17, 18, KF-HIT-04: memfinalkan portofolio dan membekukan rekapitulasi (SDD 8.4). */
export async function finalkanPortofolioProdi(aktor: Aktor, data: MasukanFinalkanPortofolioProdi) {
  // Kunci objek lampiran yang sudah diunggah, untuk dibersihkan bila transaksi batal.
  const diunggah: string[] = [];
  try {
    await jalankanFinalisasi(aktor, data, diunggah);
  } catch (galat) {
    await Promise.all(diunggah.map((Key) => s3.send(new DeleteObjectCommand({ Bucket: bucket.dokumen, Key })).catch(() => undefined)));
    throw galat;
  }
}

async function jalankanFinalisasi(aktor: Aktor, data: MasukanFinalkanPortofolioProdi, diunggah: string[]) {
  const id = data.portofolioProdiId;
  return prisma.$transaction(
    async (tx) => {
      // Langkah 1: mencegah finalisasi ganda dan perubahan isi bersamaan, lalu memeriksa syarat.
      await tx.$queryRaw`SELECT id FROM portofolio_prodi WHERE id = ${id} FOR UPDATE`;
      const p = await tx.portofolioProdi.findUnique({
        where: { id },
        select: { status: true, prodiId: true, periodeAkademik: { select: { tahunAjaran: true, semester: true, ditutup: true } } },
      });
      if (!p) throw new GalatLayanan("TIDAK_DITEMUKAN", "Portofolio Program Studi tidak ditemukan. Muat ulang halaman, lalu coba lagi.");
      if (p.status !== "DRAF") throw new GalatLayanan("STATUS_TIDAK_SESUAI", "Portofolio ini sudah difinalkan. Muat ulang halaman.");
      if (p.periodeAkademik.ditutup) {
        throw new GalatLayanan(
          "PERIODE_DITUTUP",
          `Periode pelaporan ${labelPeriode(p.periodeAkademik)} sudah ditutup sehingga portofolio tidak dapat difinalkan (SRS 8). Minta Admin membuka periode bila perlu.`,
        );
      }

      const hasil = await hitungRekapCpl(id, tx);
      const syaratData = hasil && (await muatSyaratFinal(tx, id, hasil));
      if (!hasil || !syaratData)
        throw new GalatLayanan("TIDAK_DITEMUKAN", "Portofolio Program Studi tidak ditemukan. Muat ulang halaman, lalu coba lagi.");
      const syarat = syaratFinal(syaratData);
      if (syarat.length > 0) {
        throw new GalatLayanan("SYARAT_BELUM_TERPENUHI", `Portofolio belum dapat difinalkan: ${syarat.join(" ")}`, { syarat });
      }
      const belumDikunci = (await daftarPortofolioMkBelumDikunci(id, tx)).map(labelPortofolioMk);
      if (belumDikunci.length > 0 && !data.alasanPengecualian) {
        throw new GalatLayanan("VALIDASI", "Periksa kembali isian yang ditandai.", {
          alasanPengecualian: [
            `Masih ada Portofolio Mata Kuliah kontributor yang belum dikunci (${belumDikunci.join("; ")}). Tulis alasan pengecualian, atau tunggu portofolionya dikunci.`,
          ],
        });
      }
      const alasanPengecualian = belumDikunci.length > 0 ? data.alasanPengecualian : null;

      // Langkah 2: salinan beku rekapitulasi per kontributor dan per CPL.
      await tx.rekapCplDetail.deleteMany({ where: { portofolioProdiId: id } });
      await tx.rekapCpl.deleteMany({ where: { portofolioProdiId: id } });
      const teks = (n: { toString(): string } | null) => (n === null ? null : n.toString());
      await tx.rekapCplDetail.createMany({
        data: hasil.rekap.flatMap((r) =>
          r.baris.map((b) => ({
            portofolioProdiId: id,
            cplId: r.cpl.id,
            cpmkId: b.cpmkId,
            mataKuliahId: b.mataKuliah.id,
            jumlahMahasiswa: b.rataRata === null ? null : b.jumlahMahasiswa,
            rataRata: teks(b.rataRata),
            bobotEfektif: teks(b.bobotEfektif),
            skor: teks(b.skor),
          })),
        ),
      });
      await tx.rekapCpl.createMany({
        data: hasil.rekap.map((r) => ({
          portofolioProdiId: id,
          cplId: r.cpl.id,
          totalSkor: r.totalSkor.toString(),
          totalMaks: r.totalMaks.toString(),
          // Kolom numeric(7,2): persen disimpan dua desimal; status tercapai sudah ditentukan dari presisi penuh.
          persen: r.persen === null ? null : r.persen.toDecimalPlaces(2).toString(),
          tercapai: r.tercapai,
        })),
      });

      // Langkah 3: standar disalin, status FINAL, log audit FINALKAN.
      const difinalkanPada = new Date();
      const standarCapaian = hasil.standar.toString();
      await tx.portofolioProdi.update({
        where: { id },
        data: { status: "FINAL", standarCapaian, alasanPengecualian, difinalkanPada, difinalkanOleh: aktor.penggunaId },
      });
      const lingkup = await lingkupProdi(tx, p.prodiId);
      await catatAudit(tx, {
        ...aktor,
        aksi: "FINALKAN",
        namaTabel: "portofolio_prodi",
        idRekaman: id,
        lingkup,
        dataSebelum: { status: "DRAF" },
        dataSesudah: {
          status: "FINAL",
          standarCapaian,
          metodeBobotCpl: hasil.metode,
          aturanMengulang: hasil.aturan,
          alasanPengecualian,
          portofolioMkBelumDikunci: belumDikunci,
          difinalkanPada: difinalkanPada.toISOString(),
          cpl: hasil.rekap.map((r) => ({ kode: r.cpl.kode, persen: teks(r.persen), tercapai: r.tercapai })),
        },
      });

      // Langkah 4 (KF-PPS-14): lampiran bangkitan dari salinan beku, di dalam transaksi yang sama.
      await bangkitkanLampiranProdi(tx, aktor, id, lingkup, difinalkanPada, diunggah);
    },
    { timeout: BATAS_WAKTU_FINALISASI_MS },
  );
}
