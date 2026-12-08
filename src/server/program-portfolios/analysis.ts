import "server-only";
import { z } from "zod";

import type { StatusPortofolioProdi } from "@/generated/prisma/enums";
import { prisma } from "@/lib/db";
import { idWajib, teksOpsional } from "@/lib/form";
import { labelPeriode, type PeriodeRingkas } from "@/lib/periods";
import { catatAudit, lingkupProdi, type Aktor } from "@/server/audit/record";
import { GalatLayanan } from "@/server/errors";
import { rencanakanTeks } from "@/server/course-portfolios/analysis";

/*
 * Analisis Pemenuhan CPL (bagian 5; KF-PPS-09, 10) dan Kesimpulan Umum (bagian 7; KF-PPS-13). Kaprodi mengisi penyebab utama ketidaktercapaian dan
 * keterangan tambahan selama portofolio Draf dan periode pelaporan belum ditutup (AGENTS.md 7). Kedua isian
 * disimpan terpisah dan membawa teks yang terakhir dilihat pengguna agar perubahan lain tidak tertimpa
 * diam-diam (KONFLIK), sama dengan analisis Portofolio Mata Kuliah. Kewajiban mengisi penyebab utama bila ada
 * CPL belum tercapai diperiksa saat finalisasi (SRS 8), bukan saat menyimpan.
 */

export const MAKS_ANALISIS_PRODI = 5000;

export const BIDANG_ANALISIS_PRODI = ["penyebabUtama", "keteranganTambahan"] as const;
export type BidangAnalisisProdi = (typeof BIDANG_ANALISIS_PRODI)[number];

/** Isian teks bebas Portofolio Program Studi yang disimpan satu per satu (bagian 5 dan 7). */
type BidangTeksProdi = BidangAnalisisProdi | "kesimpulan";

const LABEL_BIDANG: Record<BidangTeksProdi, { label: string; objek: string }> = {
  penyebabUtama: { label: "Penyebab utama ketidaktercapaian", objek: "analisisnya" },
  keteranganTambahan: { label: "Keterangan tambahan", objek: "analisisnya" },
  kesimpulan: { label: "Kesimpulan umum", objek: "kesimpulannya" },
};

export const skemaAnalisisProdi = z.object({
  portofolioProdiId: idWajib("Portofolio Program Studi"),
  bidang: z.enum(BIDANG_ANALISIS_PRODI, "Bidang analisis tidak dikenal."),
  teks: teksOpsional("Isian analisis", MAKS_ANALISIS_PRODI),
  /** Teks yang dilihat pengguna saat halaman dibuka; hanya untuk dibandingkan, tidak disimpan. */
  teksSebelum: z.string().max(20000).nullable(),
});
export type MasukanAnalisisProdi = z.output<typeof skemaAnalisisProdi>;

/** KF-PPS-13: kesimpulan umum; teks kosong menghapus sehingga kalimat bangkitan AB-13 ditawarkan kembali. */
export const skemaKesimpulanProdi = z.object({
  portofolioProdiId: idWajib("Portofolio Program Studi"),
  teks: teksOpsional("Kesimpulan umum", MAKS_ANALISIS_PRODI),
  teksSebelum: z.string().max(20000).nullable(),
});
export type MasukanKesimpulanProdi = z.output<typeof skemaKesimpulanProdi>;

export interface KeadaanPortofolioProdi {
  status: StatusPortofolioProdi;
  periode: PeriodeRingkas & { ditutup: boolean };
}

/** Alasan isian Portofolio Program Studi hanya dapat dibaca, atau `null` bila masih dapat diubah. */
export function alasanPortofolioProdiTerkunci(keadaan: KeadaanPortofolioProdi, objek = "isiannya"): GalatLayanan | null {
  if (keadaan.status === "FINAL") {
    return new GalatLayanan("PORTOFOLIO_FINAL", `Portofolio Program Studi ini sudah difinalkan sehingga ${objek} hanya dapat dibaca.`);
  }
  if (keadaan.periode.ditutup) {
    return new GalatLayanan(
      "PERIODE_DITUTUP",
      `Periode pelaporan ${labelPeriode(keadaan.periode)} sudah ditutup sehingga ${objek} hanya dapat dibaca.`,
    );
  }
  return null;
}

/** KF-PPS-10: Kaprodi menyimpan satu isian analisis. Mengembalikan apakah ada perubahan. */
export function simpanAnalisisProdi(aktor: Aktor, data: MasukanAnalisisProdi) {
  return simpanTeksProdi(aktor, data);
}

/** KF-PPS-13: Kaprodi menyimpan kesimpulan umum hasil sunting kalimat bangkitan AB-13. */
export function simpanKesimpulanProdi(aktor: Aktor, data: MasukanKesimpulanProdi) {
  return simpanTeksProdi(aktor, { ...data, bidang: "kesimpulan" });
}

async function simpanTeksProdi(
  aktor: Aktor,
  data: { portofolioProdiId: number; bidang: BidangTeksProdi; teks: string | null; teksSebelum: string | null },
) {
  return prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM portofolio_prodi WHERE id = ${data.portofolioProdiId} FOR UPDATE`;
    const p = await tx.portofolioProdi.findUnique({
      where: { id: data.portofolioProdiId },
      select: {
        status: true,
        prodiId: true,
        penyebabUtama: true,
        keteranganTambahan: true,
        kesimpulan: true,
        periodeAkademik: { select: { tahunAjaran: true, semester: true, ditutup: true } },
      },
    });
    if (!p) throw new GalatLayanan("TIDAK_DITEMUKAN", "Portofolio Program Studi tidak ditemukan. Muat ulang halaman, lalu coba lagi.");
    const alasan = alasanPortofolioProdiTerkunci({ status: p.status, periode: p.periodeAkademik }, LABEL_BIDANG[data.bidang].objek);
    if (alasan) throw alasan;

    const tersimpan = p[data.bidang];
    const rencana = rencanakanTeks(tersimpan, data.teksSebelum, data.teks);
    if (rencana === "SAMA") return { berubah: false };
    if (rencana === "KONFLIK") {
      throw new GalatLayanan(
        "KONFLIK",
        `${LABEL_BIDANG[data.bidang].label} sudah diubah pengguna lain sejak halaman dibuka, sehingga tidak disimpan. Salin teks Anda, muat ulang halaman, lalu sesuaikan.`,
      );
    }

    await tx.portofolioProdi.update({ where: { id: data.portofolioProdiId }, data: { [data.bidang]: data.teks } });
    await catatAudit(tx, {
      ...aktor,
      aksi: "UBAH",
      namaTabel: "portofolio_prodi",
      idRekaman: data.portofolioProdiId,
      lingkup: await lingkupProdi(tx, p.prodiId),
      dataSebelum: { [data.bidang]: tersimpan },
      dataSesudah: { [data.bidang]: data.teks },
    });
    return { berubah: true };
  });
}
