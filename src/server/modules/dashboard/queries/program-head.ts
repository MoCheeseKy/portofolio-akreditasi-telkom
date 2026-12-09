import "server-only";

import type { StatusCqi, StatusPortofolioMk, StatusPortofolioProdi } from "@/generated/prisma/enums";
import { prisma } from "@/server/infra/db";
import { labelPeriode } from "@/lib/format/periods";
import { bulatkan } from "@/lib/calculations";
import { ambilRekapCpl } from "@/server/modules/portfolios/program/recap";
import { dasborKelengkapan } from "./admin-quality";
import { daftarAngkatan, kolomCpl, kunciAngkatan, pilihPortofolioTerbaru, type CplKolom } from "../metrics/cohort-attainment";

/*
 * Dasbor Kaprodi (KF-LAP-06, UI-02) untuk program studi peran aktif:
 * 1. capaian setiap CPL per angkatan dari Portofolio Program Studi terbaru (`capaian-angkatan.ts`);
 * 2. jumlah Portofolio Mata Kuliah per status pada periode yang dipilih, dengan tahapan Draf yang sama dengan
 *    dasbor Admin dan Penjamin Mutu (KF-LAP-08);
 * 3. rencana CQI yang belum selesai (status Direncanakan atau Berjalan), baik CQI mata kuliah dari Portofolio
 *    Mata Kuliah program studi ini maupun rencana perbaikan Portofolio Program Studi (keputusan pemilik produk,
 *    7 Desember 2026), dari seluruh periode.
 */

export const STATUS_CQI_BELUM_SELESAI: readonly StatusCqi[] = ["DIRENCANAKAN", "BERJALAN"];
/** Batas baris CQI yang ditampilkan; jumlah seluruhnya tetap disebutkan. */
export const MAKS_BARIS_CQI = 50;

export interface CapaianSel {
  /** Persentase capaian dibulatkan dua desimal dengan koma, atau `null` bila belum diukur. */
  persen: string | null;
  tercapai: boolean | null;
}

export interface BarisAngkatan {
  angkatan: number;
  jumlahMahasiswa: number;
  portofolio: { id: number; status: StatusPortofolioProdi; periode: string; standar: string } | null;
  /** Kunci: id CPL. CPL yang tidak ada di rekap portofolio tidak memiliki sel. */
  capaian: Record<number, CapaianSel>;
}

export interface CapaianKurikulum {
  kurikulum: { id: number; kode: string; nama: string };
  cpl: CplKolom[];
  baris: BarisAngkatan[];
}

interface BarisCqiDasar {
  kunci: string;
  tautan: string;
  /** Mata kuliah, atau kurikulum dan angkatan untuk rencana perbaikan program studi. */
  pemilik: string;
  periode: string;
  /** Kode CPMK atau CPL, bila ada. */
  kode: string | null;
  masalah: string;
  penanggungJawab: string;
  waktu: string;
  status: StatusCqi;
}

export type BarisCqi = BarisCqiDasar &
  ({ sumber: "MK"; statusPortofolio: StatusPortofolioMk } | { sumber: "PRODI"; statusPortofolio: StatusPortofolioProdi });

const tampil = (nilai: Parameters<typeof bulatkan>[0]) => bulatkan(nilai).toString().replace(".", ",");

/** Bagian 1: capaian setiap CPL per angkatan dan kurikulum program studi hingga periode yang dipilih. */
export async function capaianCplPerAngkatan(prodiId: number, mulaiPeriode: Date): Promise<CapaianKurikulum[]> {
  const [kurikulum, mahasiswa, portofolio] = await Promise.all([
    prisma.kurikulum.findMany({
      where: { prodiId },
      orderBy: [{ tahunPenerapan: "desc" }, { kode: "asc" }],
      select: {
        id: true,
        kode: true,
        nama: true,
        aktif: true,
        cpl: { orderBy: [{ urutan: { sort: "asc", nulls: "last" } }, { kode: "asc" }], select: { id: true, kode: true, aktif: true } },
      },
    }),
    prisma.mahasiswa.groupBy({ by: ["kurikulumId", "angkatan"], where: { kurikulum: { prodiId } }, _count: { _all: true } }),
    prisma.portofolioProdi.findMany({
      where: { prodiId, periodeAkademik: { tanggalMulai: { lte: mulaiPeriode } } },
      select: {
        id: true,
        kurikulumId: true,
        angkatan: true,
        status: true,
        periodeAkademik: { select: { tahunAjaran: true, semester: true, tanggalMulai: true } },
      },
    }),
  ]);

  const terbaru = pilihPortofolioTerbaru(portofolio.map((p) => ({ ...p, mulai: p.periodeAkademik.tanggalMulai })));
  const rekap = new Map(await Promise.all([...terbaru.values()].map(async (p) => [p.id, await ambilRekapCpl(p.id)] as const)));
  const jumlah = new Map(mahasiswa.map((m) => [kunciAngkatan(m.kurikulumId, m.angkatan), m._count._all]));

  return kurikulum.flatMap((k) => {
    const angkatan = daftarAngkatan(
      mahasiswa.filter((m) => m.kurikulumId === k.id).map((m) => m.angkatan),
      [...terbaru.values()].filter((p) => p.kurikulumId === k.id).map((p) => p.angkatan),
    );
    // Kurikulum nonaktif tanpa mahasiswa dan tanpa portofolio tidak perlu ditampilkan.
    if (angkatan.length === 0 && !k.aktif) return [];
    const muncul = new Set<number>();
    const baris: BarisAngkatan[] = angkatan.map((a) => {
      const p = terbaru.get(kunciAngkatan(k.id, a));
      const hasil = p ? rekap.get(p.id) : null;
      const capaian: Record<number, CapaianSel> = {};
      for (const r of hasil?.rekap ?? []) {
        muncul.add(r.cpl.id);
        capaian[r.cpl.id] = { persen: r.persen ? tampil(r.persen) : null, tercapai: r.tercapai };
      }
      return {
        angkatan: a,
        jumlahMahasiswa: jumlah.get(kunciAngkatan(k.id, a)) ?? 0,
        portofolio: p && hasil ? { id: p.id, status: p.status, periode: labelPeriode(p.periodeAkademik), standar: tampil(hasil.standar) } : null,
        capaian,
      };
    });
    return [{ kurikulum: { id: k.id, kode: k.kode, nama: k.nama }, cpl: kolomCpl(k.cpl, muncul), baris }];
  });
}

/** Bagian 3: rencana CQI yang belum selesai, terbaru lebih dulu. */
export async function cqiBelumSelesai(prodiId: number): Promise<{ jumlah: number; baris: BarisCqi[] }> {
  const status = { in: [...STATUS_CQI_BELUM_SELESAI] };
  const periode = { select: { tahunAjaran: true, semester: true, tanggalMulai: true } } as const;
  const [mk, prodi] = await Promise.all([
    prisma.cqiMk.findMany({
      where: { status, portofolioMk: { mataKuliah: { kurikulum: { prodiId } } } },
      select: {
        id: true,
        masalah: true,
        penanggungJawab: true,
        jadwalImplementasi: true,
        status: true,
        cpmk: { select: { kode: true } },
        portofolioMk: { select: { id: true, status: true, mataKuliah: { select: { kode: true, nama: true } }, periodeAkademik: periode } },
      },
    }),
    prisma.cqiProdi.findMany({
      where: { status, portofolioProdi: { prodiId } },
      select: {
        id: true,
        masalahUtama: true,
        penanggungJawab: true,
        waktuPelaksanaan: true,
        status: true,
        cpl: { select: { kode: true } },
        portofolioProdi: { select: { id: true, status: true, angkatan: true, kurikulum: { select: { kode: true } }, periodeAkademik: periode } },
      },
    }),
  ]);

  const semua = [
    ...mk.map((c) => ({
      mulai: c.portofolioMk.periodeAkademik.tanggalMulai,
      baris: {
        kunci: `mk-${c.id}`,
        sumber: "MK" as const,
        tautan: `/course-portfolios/${c.portofolioMk.id}?bagian=cqi`,
        pemilik: `${c.portofolioMk.mataKuliah.kode} ${c.portofolioMk.mataKuliah.nama}`,
        statusPortofolio: c.portofolioMk.status,
        periode: labelPeriode(c.portofolioMk.periodeAkademik),
        kode: c.cpmk?.kode ?? null,
        masalah: c.masalah,
        penanggungJawab: c.penanggungJawab,
        waktu: c.jadwalImplementasi,
        status: c.status,
      } satisfies BarisCqi,
    })),
    ...prodi.map((c) => ({
      mulai: c.portofolioProdi.periodeAkademik.tanggalMulai,
      baris: {
        kunci: `prodi-${c.id}`,
        sumber: "PRODI" as const,
        tautan: `/program-portfolios/${c.portofolioProdi.id}?bagian=perbaikan`,
        pemilik: `Portofolio Program Studi ${c.portofolioProdi.kurikulum.kode} Angkatan ${c.portofolioProdi.angkatan}`,
        statusPortofolio: c.portofolioProdi.status,
        periode: labelPeriode(c.portofolioProdi.periodeAkademik),
        kode: c.cpl.kode,
        masalah: c.masalahUtama,
        penanggungJawab: c.penanggungJawab,
        waktu: c.waktuPelaksanaan,
        status: c.status,
      } satisfies BarisCqi,
    })),
  ].sort((a, b) => b.mulai.getTime() - a.mulai.getTime() || a.baris.pemilik.localeCompare(b.baris.pemilik, "id"));

  return { jumlah: semua.length, baris: semua.slice(0, MAKS_BARIS_CQI).map((s) => s.baris) };
}

/** KF-LAP-06: seluruh isi dasbor Kaprodi untuk satu periode. */
export async function dasborKaprodi(prodiId: number, periode: { id: number; tanggalMulai: Date }) {
  const [capaian, kelengkapan, cqi] = await Promise.all([
    capaianCplPerAngkatan(prodiId, periode.tanggalMulai),
    dasborKelengkapan(null, periode.id, prodiId),
    cqiBelumSelesai(prodiId),
  ]);
  return { capaian, kelengkapan: kelengkapan.baris[0] ?? null, tertahan: kelengkapan.tertahan, cqi };
}
