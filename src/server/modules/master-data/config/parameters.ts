import "server-only";
import { z } from "zod";

import { AturanMengulang, MetodeBobotCpl } from "@/generated/prisma/enums";
import { prisma } from "@/server/infra/db";
import { desimalWajib, idWajib } from "@/lib/validation/form";
import { catatAudit, lingkupKurikulum, type Aktor, keJson } from "@/server/shared/audit";
import { GalatLayanan } from "@/server/shared/errors";
import { hitungUlangPortofolioTerbuka } from "@/server/modules/portfolios/grades/calculate";

/*
 * Parameter penilaian per kurikulum (SRS 2.5, SDD 6.2; KF-DI-08, UI-05). Admin dan Kaprodi dapat
 * mengubahnya; portofolio yang sudah dikunci memakai salinan parameter saat penguncian sehingga
 * tidak ikut berubah (SRS 2.6, KNF-10).
 */

export const skemaParameterPenilaian = z.object({
  kurikulumId: idWajib("Kurikulum"),
  // Rentang 0–100 mengikuti SRS 2.5 dan CHECK pada tabel parameter_penilaian; numeric(5,2).
  standarCapaian: desimalWajib("Standar minimal capaian (S)", 0, 100),
  batasNilaiCpmk: desimalWajib("Batas nilai mencapai CPMK (T)", 0, 100),
  metodeBobotCpl: z.enum(MetodeBobotCpl, "Pembobotan kontribusi CPMK ke CPL wajib dipilih."),
  aturanMengulang: z.enum(AturanMengulang, "Aturan nilai mahasiswa yang mengulang wajib dipilih."),
});

export type MasukanParameterPenilaian = z.output<typeof skemaParameterPenilaian>;

/** Penyaring lingkup: fakultas untuk Admin fakultas, program studi untuk Kaprodi; kosong berarti semua. */
export interface PenyaringKurikulum {
  fakultasId: number | null;
  prodiId: number | null;
}

/** Kurikulum dalam lingkup beserta parameternya; `parameter` kosong bila barisnya belum dibuat. */
export function daftarParameterPenilaian({ fakultasId, prodiId }: PenyaringKurikulum) {
  return prisma.kurikulum.findMany({
    where: {
      ...(fakultasId === null ? {} : { prodi: { fakultasId } }),
      ...(prodiId === null ? {} : { prodiId }),
    },
    orderBy: [{ aktif: "desc" }, { prodi: { kode: "asc" } }, { tahunPenerapan: "desc" }],
    select: {
      id: true,
      kode: true,
      nama: true,
      aktif: true,
      prodi: { select: { kode: true, nama: true } },
      parameterPenilaian: {
        select: { standarCapaian: true, batasNilaiCpmk: true, aturanMengulang: true, metodeBobotCpl: true, diubahPada: true },
      },
    },
  });
}

/**
 * Menyimpan parameter satu kurikulum. Baris dibuat bila belum ada (kurikulum lama sebelum aturan
 * pembuatan otomatis); penyimpanan tanpa perubahan tidak dicatat.
 */
export async function simpanParameterPenilaian(aktor: Aktor, data: MasukanParameterPenilaian) {
  return prisma.$transaction(async (tx) => {
    const kurikulum = await tx.kurikulum.findUnique({ where: { id: data.kurikulumId }, select: { id: true } });
    if (!kurikulum) throw new GalatLayanan("TIDAK_DITEMUKAN", "Kurikulum tidak ditemukan. Muat ulang halaman, lalu coba lagi.");

    const { kurikulumId, ...nilai } = data;
    const lama = await tx.parameterPenilaian.findUnique({ where: { kurikulumId } });
    if (
      lama &&
      lama.standarCapaian.equals(nilai.standarCapaian) &&
      lama.batasNilaiCpmk.equals(nilai.batasNilaiCpmk) &&
      lama.aturanMengulang === nilai.aturanMengulang &&
      lama.metodeBobotCpl === nilai.metodeBobotCpl
    ) {
      return;
    }

    const baru = await tx.parameterPenilaian.upsert({ where: { kurikulumId }, create: data, update: nilai });
    await catatAudit(tx, {
      ...aktor,
      aksi: lama ? "UBAH" : "TAMBAH",
      namaTabel: "parameter_penilaian",
      lingkup: await lingkupKurikulum(tx, kurikulumId),
      idRekaman: baru.id,
      dataSebelum: lama ? keJson(lama) : undefined,
      dataSesudah: keJson(baru),
    });
    // S dan T dipakai portofolio yang belum dikunci; yang sudah dikunci memakai salinannya (SRS 2.6).
    if (!lama || !lama.standarCapaian.equals(baru.standarCapaian) || !lama.batasNilaiCpmk.equals(baru.batasNilaiCpmk)) {
      await hitungUlangPortofolioTerbuka(tx, { mataKuliah: { kurikulumId } });
    }
  }, { timeout: 30_000 });
}
