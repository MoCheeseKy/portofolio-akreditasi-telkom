import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import type { StatusPortofolioMk } from "@/generated/prisma/enums";
import { prisma } from "@/server/infra/db";
import { keDesimal, type RekapCpmk } from "@/lib/calculations";
import { BATAS_NILAI_BAWAAN, STANDAR_BAWAAN } from "@/server/modules/portfolios/grades/calculate";
import type { DataDokumenMk } from "./course-portfolio";

/*
 * Data lembar XLSX Portofolio Mata Kuliah (KF-PMK-16, KF-LAP-04). Portofolio yang sudah dibekukan (SDD 8.3)
 * memakai salinan beku: CPMK, bobot, dan rekap gabungan dari `rekap_cpmk_mk`, T dan S dari portofolio. Selama
 * Draf disusun dari data terkini: CPMK aktif, rekap gabungan yang dihitung ulang setiap nilai disimpan (8.2),
 * serta T dan S dari parameter kurikulum.
 */

type Klien = Prisma.TransactionClient | typeof prisma;

const KOSONG: RekapCpmk = { jumlahMahasiswa: 0, rataRata: null, persenCapaian: null, tercapai: null };

type BarisRekap = {
  jumlahMahasiswa: number | null;
  rataRata: Prisma.Decimal | null;
  persenCapaian: Prisma.Decimal | null;
  tercapai: boolean | null;
};

const keRekap = (r: BarisRekap | undefined): RekapCpmk =>
  r?.jumlahMahasiswa
    ? {
        jumlahMahasiswa: r.jumlahMahasiswa,
        rataRata: r.rataRata === null ? null : keDesimal(r.rataRata),
        persenCapaian: r.persenCapaian === null ? null : keDesimal(r.persenCapaian),
        tercapai: r.tercapai,
      }
    : KOSONG;

/** Data lembar XLSX satu Portofolio Mata Kuliah beserta statusnya, atau `null` bila tidak ditemukan. */
export async function muatDataDokumenMk(
  db: Klien,
  portofolioMkId: number,
  dicetakPada?: Date,
): Promise<(DataDokumenMk & { status: StatusPortofolioMk }) | null> {
  const p = await db.portofolioMk.findUnique({
    where: { id: portofolioMkId },
    select: {
      status: true,
      batasNilaiCpmk: true,
      standarCapaian: true,
      dikunciPada: true,
      mataKuliahId: true,
      periodeAkademikId: true,
      mataKuliah: {
        select: {
          kode: true,
          nama: true,
          kurikulum: { select: { parameterPenilaian: { select: { batasNilaiCpmk: true, standarCapaian: true } } } },
        },
      },
      periodeAkademik: { select: { tahunAjaran: true, semester: true } },
      rekapCpmkMk: {
        orderBy: [{ cpmk: { urutan: { sort: "asc", nulls: "last" } } }, { kodeCpmk: "asc" }],
        select: { cpmkId: true, kodeCpmk: true, bobot: true, jumlahMahasiswa: true, rataRata: true, persenCapaian: true, tercapai: true },
      },
      komponenPenilaian: {
        orderBy: [{ urutan: { sort: "asc", nulls: "last" } }, { id: "asc" }],
        select: { id: true, nama: true, cpmkId: true, bobot: true },
      },
      nilaiCpmkMahasiswa: { where: { nilai: { not: null } }, select: { kelasMahasiswaId: true, cpmkId: true, nilai: true } },
    },
  });
  if (!p) return null;

  // Salinan beku diisi saat penguncian dan dikosongkan saat kunci dibuka (SDD 8.3, 8.5).
  const beku = p.batasNilaiCpmk !== null && p.standarCapaian !== null && p.dikunciPada !== null;
  const parameter = p.mataKuliah.kurikulum.parameterPenilaian;
  const [cpmkAktif, kelas] = await Promise.all([
    beku
      ? Promise.resolve([])
      : db.cpmk.findMany({
          where: { mataKuliahId: p.mataKuliahId, aktif: true },
          orderBy: [{ urutan: { sort: "asc", nulls: "last" } }, { kode: "asc" }],
          select: { id: true, kode: true, bobot: true },
        }),
    db.kelas.findMany({
      where: { mataKuliahId: p.mataKuliahId, periodeAkademikId: p.periodeAkademikId },
      orderBy: { kodeKelas: "asc" },
      select: { id: true, kodeKelas: true },
    }),
  ]);
  const peserta = await db.kelasMahasiswa.findMany({
    where: { kelasId: { in: kelas.map((k) => k.id) } },
    select: { id: true, kelasId: true, status: true, mahasiswa: { select: { nim: true, nama: true } } },
  });
  const nilaiKomponen = await db.nilaiKomponen.findMany({
    where: { komponenPenilaian: { portofolioMkId }, kelasMahasiswaId: { in: peserta.map((x) => x.id) } },
    select: { kelasMahasiswaId: true, komponenPenilaianId: true, nilai: true },
  });

  const rekap = new Map(p.rekapCpmkMk.map((r) => [r.cpmkId, r]));
  const cpmk = beku
    ? p.rekapCpmkMk.map((r) => ({ id: r.cpmkId, kode: r.kodeCpmk ?? "", bobot: keDesimal(r.bobot ?? 0), gabungan: keRekap(r) }))
    : cpmkAktif.map((c) => ({ id: c.id, kode: c.kode, bobot: keDesimal(c.bobot), gabungan: keRekap(rekap.get(c.id)) }));
  const dipakai = new Set(cpmk.map((c) => c.id));

  return {
    status: p.status,
    mataKuliah: { kode: p.mataKuliah.kode, nama: p.mataKuliah.nama },
    periode: p.periodeAkademik,
    batasNilai: beku ? keDesimal(p.batasNilaiCpmk!) : parameter ? keDesimal(parameter.batasNilaiCpmk) : BATAS_NILAI_BAWAAN,
    standar: beku ? keDesimal(p.standarCapaian!) : parameter ? keDesimal(parameter.standarCapaian) : STANDAR_BAWAAN,
    dikunciPada: beku ? p.dikunciPada : null,
    dicetakPada: dicetakPada ?? p.dikunciPada ?? new Date(),
    cpmk,
    komponen: p.komponenPenilaian.map((k) => ({ ...k, bobot: keDesimal(k.bobot) })),
    kelas,
    peserta: peserta.map((x) => ({ id: x.id, kelasId: x.kelasId, nim: x.mahasiswa.nim, nama: x.mahasiswa.nama, aktif: x.status === "AKTIF" })),
    nilaiKomponen: nilaiKomponen.map((n) => ({ kelasMahasiswaId: n.kelasMahasiswaId, komponenId: n.komponenPenilaianId, nilai: keDesimal(n.nilai) })),
    nilaiCpmk: p.nilaiCpmkMahasiswa.flatMap((n) =>
      n.nilai === null || !dipakai.has(n.cpmkId) ? [] : [{ kelasMahasiswaId: n.kelasMahasiswaId, cpmkId: n.cpmkId, nilai: keDesimal(n.nilai) }],
    ),
  };
}
