import "server-only";
import { z } from "zod";

import { prisma } from "@/server/infra/db";
import { bilanganBulat, idWajib } from "@/lib/validation/form";
import { labelPeriode } from "@/lib/format/periods";
import { catatAudit, lingkupProdi, type Aktor } from "@/server/shared/audit";
import { apakahDuplikat, GalatLayanan } from "@/server/shared/errors";

/*
 * Pembuatan Portofolio Program Studi oleh Kaprodi (KF-PPS-01; SDD 7.7, 10.2). Kombinasi kurikulum, angkatan,
 * dan periode pelaporan unik. Keputusan pemilik produk (6 Desember 2026): angkatan hanya yang memiliki
 * mahasiswa pada kurikulum itu, dan periode pelaporan hanya periode yang belum ditutup (SRS 8).
 */

export const skemaBuatPortofolioProdi = z.object({
  kurikulumId: idWajib("Kurikulum"),
  angkatan: bilanganBulat("Angkatan", 2000, 2100),
  periodeAkademikId: idWajib("Periode pelaporan"),
});
export type MasukanBuatPortofolioProdi = z.output<typeof skemaBuatPortofolioProdi>;

/** Pilihan formulir: kurikulum program studi beserta angkatan yang memiliki mahasiswa, dan periode terbuka. */
export async function opsiBuatPortofolioProdi(prodiId: number) {
  const [kurikulum, angkatan, periode] = await Promise.all([
    prisma.kurikulum.findMany({
      where: { prodiId },
      orderBy: [{ aktif: "desc" }, { tahunPenerapan: "desc" }, { kode: "asc" }],
      select: { id: true, kode: true, nama: true, aktif: true },
    }),
    prisma.mahasiswa.groupBy({ by: ["kurikulumId", "angkatan"], where: { kurikulum: { prodiId } }, orderBy: [{ angkatan: "desc" }] }),
    prisma.periodeAkademik.findMany({
      where: { ditutup: false },
      orderBy: { tanggalMulai: "desc" },
      select: { id: true, tahunAjaran: true, semester: true, aktif: true },
    }),
  ]);
  return {
    kurikulum: kurikulum.map((k) => ({
      ...k,
      angkatan: angkatan.filter((a) => a.kurikulumId === k.id).map((a) => a.angkatan),
    })),
    periode: periode.map((p) => ({ id: p.id, label: labelPeriode(p), aktif: p.aktif })),
  };
}

/** KF-PPS-01: membuat Portofolio Program Studi berstatus Draf pada program studi Kaprodi. */
export async function buatPortofolioProdi(aktor: Aktor, prodiId: number, data: MasukanBuatPortofolioProdi): Promise<{ id: number }> {
  try {
    return await prisma.$transaction(async (tx) => {
      const kurikulum = await tx.kurikulum.findUnique({ where: { id: data.kurikulumId }, select: { prodiId: true, kode: true } });
      if (!kurikulum || kurikulum.prodiId !== prodiId) {
        throw new GalatLayanan("VALIDASI", "Kurikulum tidak ditemukan pada program studi Anda.", {
          kurikulumId: ["Pilih kurikulum program studi Anda."],
        });
      }
      const adaMahasiswa = await tx.mahasiswa.findFirst({ where: { kurikulumId: data.kurikulumId, angkatan: data.angkatan }, select: { id: true } });
      if (!adaMahasiswa) {
        throw new GalatLayanan("VALIDASI", `Belum ada mahasiswa angkatan ${data.angkatan} pada kurikulum ${kurikulum.kode}.`, {
          angkatan: ["Pilih angkatan yang memiliki mahasiswa pada kurikulum ini."],
        });
      }
      const periode = await tx.periodeAkademik.findUnique({
        where: { id: data.periodeAkademikId },
        select: { tahunAjaran: true, semester: true, ditutup: true },
      });
      if (!periode) throw new GalatLayanan("VALIDASI", "Periode pelaporan tidak ditemukan.", { periodeAkademikId: ["Pilih periode pelaporan."] });
      if (periode.ditutup) {
        throw new GalatLayanan(
          "PERIODE_DITUTUP",
          `Periode ${labelPeriode(periode)} sudah ditutup sehingga tidak dapat dipakai sebagai periode pelaporan.`,
          {
            periodeAkademikId: ["Pilih periode yang belum ditutup."],
          },
        );
      }

      const baru = { prodiId, kurikulumId: data.kurikulumId, angkatan: data.angkatan, periodeAkademikId: data.periodeAkademikId };
      const portofolio = await tx.portofolioProdi.create({ data: { ...baru, dibuatOleh: aktor.penggunaId }, select: { id: true } });
      await catatAudit(tx, {
        ...aktor,
        aksi: "TAMBAH",
        namaTabel: "portofolio_prodi",
        idRekaman: portofolio.id,
        lingkup: await lingkupProdi(tx, prodiId),
        dataSesudah: { ...baru, status: "DRAF" },
      });
      return portofolio;
    });
  } catch (galat) {
    // Indeks unik (kurikulum, angkatan, periode) menjadi penjaga bila dua permintaan bersamaan.
    if (apakahDuplikat(galat)) {
      throw new GalatLayanan(
        "KONFLIK",
        "Portofolio Program Studi untuk kurikulum, angkatan, dan periode pelaporan ini sudah ada. Buka dari daftar.",
        {
          angkatan: ["Kombinasi ini sudah memiliki portofolio."],
        },
      );
    }
    throw galat;
  }
}
