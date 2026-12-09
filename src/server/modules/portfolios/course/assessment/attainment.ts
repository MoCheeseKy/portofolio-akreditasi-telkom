import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/server/infra/db";
import { Decimal, hitungRekapCpmk, keDesimal, type RekapCpmk } from "@/lib/calculations";
import { BATAS_NILAI_BAWAAN, STANDAR_BAWAAN } from "@/server/modules/portfolios/grades/calculate";

/*
 * Capaian CPMK Portofolio Mata Kuliah (KF-PMK-09, 10; AB-03 s.d. AB-05). Hasil gabungan seluruh kelas paralel
 * dibaca dari `rekap_cpmk_mk`, yang dihitung ulang setiap kali nilai disimpan (8.2) dan dibekukan saat penguncian
 * (8.3). Tampilan per kelas dihitung langsung dari `nilai_cpmk_mahasiswa` (SDD 7.5) dengan rumus yang sama,
 * M diganti jumlah mahasiswa kelas. T dan S memakai salinan beku portofolio bila sudah dikunci, selain itu
 * parameter kurikulum saat ini.
 */

const KOSONG: RekapCpmk = { jumlahMahasiswa: 0, rataRata: null, persenCapaian: null, tercapai: null };

export interface DataCapaian {
  /** CPMK yang ditampilkan beserta rekap gabungan tersimpan. */
  cpmk: readonly { id: number; kode: string; bobot: Decimal; gabungan: RekapCpmk }[];
  kelas: readonly { id: number; kodeKelas: string }[];
  nilaiCpmk: readonly { cpmkId: number; kelasId: number; nilai: Decimal }[];
  batasNilai: Decimal;
  standar: Decimal;
}

export interface BarisCapaian {
  cpmkId: number;
  kode: string;
  bobot: Decimal;
  /** Rekap per kelas, berurutan sama dengan `kelas`. */
  perKelas: RekapCpmk[];
  gabungan: RekapCpmk;
}

/** Fungsi murni: rekap setiap CPMK per kelas, berdampingan dengan rekap gabungan tersimpan. */
export function susunCapaian(data: DataCapaian): BarisCapaian[] {
  return data.cpmk.map((c) => {
    const milik = data.nilaiCpmk.filter((n) => n.cpmkId === c.id);
    return {
      cpmkId: c.id,
      kode: c.kode,
      bobot: c.bobot,
      perKelas: data.kelas.map((k) =>
        hitungRekapCpmk(
          milik.filter((n) => n.kelasId === k.id).map((n) => n.nilai),
          data.batasNilai,
          data.standar,
        ),
      ),
      gabungan: c.gabungan,
    };
  });
}

type BarisRekap = {
  jumlahMahasiswa: number | null;
  rataRata: Prisma.Decimal | null;
  persenCapaian: Prisma.Decimal | null;
  tercapai: boolean | null;
};

function keRekap(r: BarisRekap | undefined): RekapCpmk {
  if (!r || !r.jumlahMahasiswa) return KOSONG;
  return {
    jumlahMahasiswa: r.jumlahMahasiswa,
    rataRata: r.rataRata === null ? null : keDesimal(r.rataRata),
    persenCapaian: r.persenCapaian === null ? null : keDesimal(r.persenCapaian),
    tercapai: r.tercapai,
  };
}

/** Capaian satu portofolio beserta T dan S yang dipakai. */
export async function ambilCapaianPortofolio(portofolioMkId: number) {
  const portofolio = await prisma.portofolioMk.findUnique({
    where: { id: portofolioMkId },
    select: {
      status: true,
      standarCapaian: true,
      batasNilaiCpmk: true,
      mataKuliahId: true,
      periodeAkademikId: true,
      mataKuliah: { select: { kurikulum: { select: { parameterPenilaian: { select: { batasNilaiCpmk: true, standarCapaian: true } } } } } },
      rekapCpmkMk: {
        orderBy: [{ cpmk: { urutan: { sort: "asc", nulls: "last" } } }, { cpmk: { kode: "asc" } }],
        select: {
          cpmkId: true,
          kodeCpmk: true,
          bobot: true,
          jumlahMahasiswa: true,
          rataRata: true,
          persenCapaian: true,
          tercapai: true,
        },
      },
    },
  });
  if (!portofolio) return null;

  // Setelah dikunci, susunan CPMK diambil dari salinan beku rekap (8.3); selama Draf dari CPMK aktif.
  const beku = portofolio.status === "DIKUNCI";
  const [cpmkAktif, kelas, nilaiCpmk] = await Promise.all([
    beku
      ? Promise.resolve([])
      : prisma.cpmk.findMany({
          where: { mataKuliahId: portofolio.mataKuliahId, aktif: true },
          orderBy: [{ urutan: { sort: "asc", nulls: "last" } }, { kode: "asc" }],
          select: { id: true, kode: true, bobot: true },
        }),
    prisma.kelas.findMany({
      where: { mataKuliahId: portofolio.mataKuliahId, periodeAkademikId: portofolio.periodeAkademikId },
      orderBy: { kodeKelas: "asc" },
      select: { id: true, kodeKelas: true, statusNilai: true },
    }),
    prisma.nilaiCpmkMahasiswa.findMany({
      where: { portofolioMkId, nilai: { not: null } },
      select: { cpmkId: true, nilai: true, kelasMahasiswa: { select: { kelasId: true } } },
    }),
  ]);

  const rekap = new Map(portofolio.rekapCpmkMk.map((r) => [r.cpmkId, r]));
  const cpmk = beku
    ? portofolio.rekapCpmkMk.map((r) => ({ id: r.cpmkId, kode: r.kodeCpmk ?? "", bobot: keDesimal(r.bobot ?? 0), gabungan: keRekap(r) }))
    : cpmkAktif.map((c) => ({ id: c.id, kode: c.kode, bobot: keDesimal(c.bobot), gabungan: keRekap(rekap.get(c.id)) }));

  const parameter = portofolio.mataKuliah.kurikulum.parameterPenilaian;
  const salinan = beku && portofolio.batasNilaiCpmk !== null && portofolio.standarCapaian !== null;
  const batasNilai = salinan ? keDesimal(portofolio.batasNilaiCpmk!) : parameter ? keDesimal(parameter.batasNilaiCpmk) : BATAS_NILAI_BAWAAN;
  const standar = salinan ? keDesimal(portofolio.standarCapaian!) : parameter ? keDesimal(parameter.standarCapaian) : STANDAR_BAWAAN;

  const baris = susunCapaian({
    cpmk,
    kelas,
    nilaiCpmk: nilaiCpmk.map((n) => ({ cpmkId: n.cpmkId, kelasId: n.kelasMahasiswa.kelasId, nilai: keDesimal(n.nilai!) })),
    batasNilai,
    standar,
  });
  return { batasNilai, standar, kelas, baris };
}
