import "server-only";

import type { StatusNilaiKelas, StatusPortofolioMk } from "@/generated/prisma/enums";
import { prisma } from "@/server/infra/db";
import type { Decimal, RekapCpmk } from "@/lib/calculations";
import { labelPeriode } from "@/lib/format/periods";
import { ambilCapaianPortofolio } from "@/server/modules/portfolios/course/assessment/attainment";
import { daftarSyaratKunci } from "@/server/workflows/course-portfolio-lock";
import { susunKemajuan, type KemajuanKelas } from "../metrics/progress";

/*
 * Dasbor Dosen dan Koordinator Mata Kuliah (KF-LAP-07, UI-02): kemajuan input nilai per kelas dan status CPMK.
 * Lingkupnya mengikuti peran aktif: Dosen untuk kelas yang diampunya pada periode peran itu, Koordinator untuk
 * Portofolio Mata Kuliah penugasannya. Status CPMK per kelas dan gabungan dibaca lewat `ambilCapaianPortofolio`,
 * sehingga sama dengan bagian 4 halaman portofolio (salinan beku bila sudah dikunci).
 */

export interface CapaianCpmkRingkas {
  kode: string;
  bobot: Decimal;
  rekap: RekapCpmk;
}

export interface KelasDasbor {
  id: number;
  kodeKelas: string;
  statusNilai: StatusNilaiKelas;
  catatanPengembalian: string | null;
  pengampu: string[];
  kemajuan: KemajuanKelas;
  /** Status CPMK kelas ini (P per kelas dibandingkan S). */
  cpmk: CapaianCpmkRingkas[];
}

export interface PortofolioDasbor {
  id: number;
  status: StatusPortofolioMk;
  mataKuliah: { kode: string; nama: string };
  periode: string;
  periodeDitutup: boolean;
  kelas: KelasDasbor[];
  /** Status CPMK gabungan seluruh kelas paralel. */
  cpmkGabungan: CapaianCpmkRingkas[];
}

/** Ringkasan satu portofolio untuk kelas tertentu (atau semua kelas bila `kelasIds` kosong). */
async function ringkasPortofolio(portofolioMkId: number, kelasIds: readonly number[] | null): Promise<PortofolioDasbor | null> {
  const p = await prisma.portofolioMk.findUnique({
    where: { id: portofolioMkId },
    select: {
      id: true,
      status: true,
      mataKuliahId: true,
      periodeAkademikId: true,
      mataKuliah: { select: { kode: true, nama: true } },
      periodeAkademik: { select: { tahunAjaran: true, semester: true, ditutup: true } },
      komponenPenilaian: { select: { id: true } },
    },
  });
  if (!p) return null;

  const [kelas, capaian] = await Promise.all([
    prisma.kelas.findMany({
      where: { mataKuliahId: p.mataKuliahId, periodeAkademikId: p.periodeAkademikId, ...(kelasIds ? { id: { in: [...kelasIds] } } : {}) },
      orderBy: { kodeKelas: "asc" },
      select: {
        id: true,
        kodeKelas: true,
        statusNilai: true,
        catatanPengembalian: true,
        kelasDosen: { orderBy: [{ peran: "asc" }, { dosen: { nama: "asc" } }], select: { dosen: { select: { nama: true } } } },
      },
    }),
    ambilCapaianPortofolio(portofolioMkId),
  ]);
  const idKelas = kelas.map((k) => k.id);
  const komponenIds = p.komponenPenilaian.map((k) => k.id);
  const [peserta, nilai] = await Promise.all([
    prisma.kelasMahasiswa.findMany({ where: { kelasId: { in: idKelas }, status: "AKTIF" }, select: { id: true, kelasId: true } }),
    prisma.nilaiKomponen.findMany({
      where: { komponenPenilaianId: { in: komponenIds }, kelasMahasiswa: { kelasId: { in: idKelas }, status: "AKTIF" } },
      select: { kelasMahasiswaId: true, komponenPenilaianId: true },
    }),
  ]);
  const kemajuan = susunKemajuan(
    idKelas,
    peserta,
    komponenIds,
    nilai.map((n) => ({ kelasMahasiswaId: n.kelasMahasiswaId, komponenId: n.komponenPenilaianId })),
  );

  const urutanKelasCapaian = new Map(capaian?.kelas.map((k, i) => [k.id, i]) ?? []);
  return {
    id: p.id,
    status: p.status,
    mataKuliah: p.mataKuliah,
    periode: labelPeriode(p.periodeAkademik),
    periodeDitutup: p.periodeAkademik.ditutup,
    kelas: kelas.map((k) => {
      const indeks = urutanKelasCapaian.get(k.id);
      return {
        id: k.id,
        kodeKelas: k.kodeKelas,
        statusNilai: k.statusNilai,
        catatanPengembalian: k.catatanPengembalian,
        pengampu: [...new Set(k.kelasDosen.map((d) => d.dosen.nama))],
        kemajuan: kemajuan.get(k.id)!,
        cpmk: indeks === undefined || !capaian ? [] : capaian.baris.map((b) => ({ kode: b.kode, bobot: b.bobot, rekap: b.perKelas[indeks]! })),
      };
    }),
    cpmkGabungan: capaian?.baris.map((b) => ({ kode: b.kode, bobot: b.bobot, rekap: b.gabungan })) ?? [],
  };
}

/** Dasbor Dosen: kelas yang diampu pada periode peran aktif, dikelompokkan per Portofolio Mata Kuliah. */
export async function dasborDosen(dosenId: number, periodeId: number): Promise<PortofolioDasbor[]> {
  const kelas = await prisma.kelas.findMany({
    where: { periodeAkademikId: periodeId, kelasDosen: { some: { dosenId } } },
    select: { id: true, mataKuliahId: true },
  });
  const portofolio = await prisma.portofolioMk.findMany({
    where: { periodeAkademikId: periodeId, mataKuliahId: { in: [...new Set(kelas.map((k) => k.mataKuliahId))] } },
    orderBy: { mataKuliah: { kode: "asc" } },
    select: { id: true, mataKuliahId: true },
  });
  const hasil = await Promise.all(
    portofolio.map((p) =>
      ringkasPortofolio(
        p.id,
        kelas.filter((k) => k.mataKuliahId === p.mataKuliahId).map((k) => k.id),
      ),
    ),
  );
  return hasil.filter((p) => p !== null);
}

/** Dasbor Koordinator: seluruh kelas Portofolio Mata Kuliah penugasannya beserta syarat penguncian. */
export async function dasborKoordinator(mataKuliahId: number, periodeId: number) {
  const p = await prisma.portofolioMk.findUnique({
    where: { mataKuliahId_periodeAkademikId: { mataKuliahId, periodeAkademikId: periodeId } },
    select: { id: true },
  });
  if (!p) return null;
  const portofolio = await ringkasPortofolio(p.id, null);
  if (!portofolio) return null;
  const syarat = portofolio.status === "DRAF" && !portofolio.periodeDitutup ? await daftarSyaratKunci(p.id) : null;
  return { portofolio, syarat };
}
