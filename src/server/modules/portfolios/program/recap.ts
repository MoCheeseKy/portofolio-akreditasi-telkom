import "server-only";

import { Prisma } from "@/generated/prisma/client";
import type { AturanMengulang } from "@/generated/prisma/enums";
import { prisma } from "@/server/infra/db";
import { labelPeriode, type PeriodeRingkas } from "@/lib/format/periods";
import {
  Decimal,
  gabungRataRata,
  hitungBobotEfektif,
  hitungCapaianCpl,
  hitungSkorKontributor,
  jumlahkan,
  keDesimal,
  type MetodeBobotCpl,
} from "@/lib/calculations";
import { NOL } from "@/lib/calculations/decimal";
import { STANDAR_BAWAAN } from "@/server/modules/portfolios/grades/calculate";

/*
 * Rekapitulasi Capaian CPL Portofolio Program Studi (bagian 4; KF-PPS-05 s.d. 08, AB-08 s.d. AB-12, SDD 8.4).
 * Selama Draf rekap dihitung setiap kali dibaca. Keputusan pemilik produk (6 Desember 2026): hanya Portofolio
 * Mata Kuliah Dikunci yang periodenya dimulai paling lambat pada periode pelaporan yang dihitung, dan daftar
 * portofolio belum dikunci (KF-PPS-07) memuat portofolio Draf mata kuliah kontributor dalam rentang yang sama
 * yang memiliki peserta aktif angkatan dan kurikulum ini. Setelah difinalkan, rekap dibaca dari salinan beku
 * `rekap_cpl` dan `rekap_cpl_detail` (KF-HIT-04, 05).
 */

type Klien = Prisma.TransactionClient | typeof prisma;

/** Satu nilai CPMK mahasiswa yang dipakai setelah aturan mengulang (AB-08). */
export interface NilaiDipakai {
  mahasiswaId: number;
  cpmkId: number;
  portofolioMkId: number;
  /** Tanggal mulai periode portofolio; menentukan bobot beku terbaru (SDD 8.4). */
  mulai: Date;
  /** Kode dan bobot CPMK salinan beku saat portofolio dikunci (SDD 8.3). */
  kodeBeku: string | null;
  bobotBeku: Decimal;
  nilai: Decimal;
}

export interface CpmkKontributor {
  id: number;
  kode: string;
  aktif: boolean;
  mataKuliah: { id: number; kode: string; nama: string; sks: number };
}

export interface MasukanRekap {
  cpl: readonly { id: number; kode: string; rumusan: string }[];
  /** Keterkaitan CPMK–CPL berstatus Disetujui. */
  tautan: readonly { cplId: number; cpmkId: number; porsi: Decimal }[];
  cpmk: readonly CpmkKontributor[];
  nilai: readonly NilaiDipakai[];
  metode: MetodeBobotCpl;
  standar: Decimal;
}

export interface BarisKontributor {
  cpmkId: number;
  kodeCpmk: string;
  mataKuliah: CpmkKontributor["mataKuliah"];
  jumlahMahasiswa: number;
  /** AB-09; `null` bila belum ada nilai dari portofolio Dikunci. */
  rataRata: Decimal | null;
  /** AB-10, sama dengan skor maksimum; `null` bila belum ada data. */
  bobotEfektif: Decimal | null;
  skor: Decimal | null;
  /** Portofolio Mata Kuliah sumber nilai beserta jumlah mahasiswanya (KF-PPS-08). */
  portofolio: { id: number; jumlahMahasiswa: number }[];
}

export interface RekapSatuCpl {
  cpl: { id: number; kode: string; rumusan: string };
  baris: BarisKontributor[];
  totalSkor: Decimal;
  totalMaks: Decimal;
  /** AB-11; `null` bila belum diukur. */
  persen: Decimal | null;
  /** AB-12; `null` berarti belum diukur. */
  tercapai: boolean | null;
}

/**
 * Fungsi murni: rata-rata angkatan per CPMK digabung tertimbang jumlah mahasiswa dari setiap portofolio,
 * bobot beku diambil dari portofolio terbaru, lalu capaian setiap CPL dihitung (AB-09 s.d. AB-12).
 * CPMK nonaktif tanpa data tidak ditampilkan; CPMK aktif tanpa data tampil sebagai baris belum ada data.
 */
export function susunRekapCpl(masukan: MasukanRekap): RekapSatuCpl[] {
  const perCpmk = new Map<number, NilaiDipakai[]>();
  for (const n of masukan.nilai) {
    const daftar = perCpmk.get(n.cpmkId);
    if (daftar) daftar.push(n);
    else perCpmk.set(n.cpmkId, [n]);
  }

  const dataCpmk = new Map<
    number,
    { jumlahMahasiswa: number; rataRata: Decimal | null; bobot: Decimal; kode: string | null; portofolio: BarisKontributor["portofolio"] }
  >();
  for (const [cpmkId, daftar] of perCpmk) {
    const perPortofolio = new Map<number, NilaiDipakai[]>();
    for (const n of daftar) {
      const isi = perPortofolio.get(n.portofolioMkId);
      if (isi) isi.push(n);
      else perPortofolio.set(n.portofolioMkId, [n]);
    }
    const bagian = [...perPortofolio.entries()].map(([id, isi]) => ({
      id,
      mulai: isi[0].mulai,
      kodeBeku: isi[0].kodeBeku,
      bobotBeku: isi[0].bobotBeku,
      jumlahMahasiswa: isi.length,
      rataRata: jumlahkan(isi.map((n) => n.nilai)).dividedBy(isi.length),
    }));
    bagian.sort((a, b) => b.mulai.getTime() - a.mulai.getTime());
    const gabung = gabungRataRata(bagian);
    dataCpmk.set(cpmkId, {
      ...gabung,
      bobot: bagian[0].bobotBeku,
      kode: bagian[0].kodeBeku,
      portofolio: bagian.map((b) => ({ id: b.id, jumlahMahasiswa: b.jumlahMahasiswa })),
    });
  }

  const cpmk = new Map(masukan.cpmk.map((c) => [c.id, c]));
  return masukan.cpl.map((cpl) => {
    const baris: BarisKontributor[] = [];
    for (const t of masukan.tautan) {
      if (t.cplId !== cpl.id) continue;
      const c = cpmk.get(t.cpmkId);
      const data = dataCpmk.get(t.cpmkId);
      if (!c || (!c.aktif && !data)) continue;
      const bobotEfektif = data?.rataRata ? hitungBobotEfektif(data.bobot, c.mataKuliah.sks, masukan.metode, t.porsi) : null;
      baris.push({
        cpmkId: c.id,
        kodeCpmk: data?.kode ?? c.kode,
        mataKuliah: c.mataKuliah,
        jumlahMahasiswa: data?.jumlahMahasiswa ?? 0,
        rataRata: data?.rataRata ?? null,
        bobotEfektif,
        skor: data?.rataRata && bobotEfektif ? hitungSkorKontributor(data.rataRata, bobotEfektif) : null,
        portofolio: data?.portofolio ?? [],
      });
    }
    baris.sort((a, b) => a.mataKuliah.kode.localeCompare(b.mataKuliah.kode) || a.kodeCpmk.localeCompare(b.kodeCpmk));
    const capaian = hitungCapaianCpl(
      baris.map((b) => ({ rataRata: b.rataRata, bobotEfektif: b.bobotEfektif ?? NOL })),
      masukan.standar,
    );
    return { cpl, baris, totalSkor: capaian.totalSkor, totalMaks: capaian.totalMaks, persen: capaian.persen, tercapai: capaian.tercapai };
  });
}

/** Jumlah desimal kolom `rekap_cpl_detail` dan `rekap_cpl.total_*` (numeric(10,4), SDD 6). */
export const DIGIT_SIMPAN_REKAP = 4;

/**
 * Fungsi murni: membulatkan rata-rata, bobot efektif, skor, dan total ke presisi kolom salinan beku
 * (`DIGIT_SIMPAN_REKAP`, setengah ke atas seperti pembulatan numeric PostgreSQL untuk bilangan positif), agar
 * rekap Draf tampil sama persis dengan rekap setelah difinalkan (keputusan pemilik produk, 7 Desember 2026).
 * Persen dan status tercapai tidak diubah: keduanya tetap dihitung dari presisi penuh, sama dengan saat finalisasi.
 */
export function bulatkanPresisiSimpan(rekap: readonly RekapSatuCpl[]): RekapSatuCpl[] {
  const b = (n: Decimal) => n.toDecimalPlaces(DIGIT_SIMPAN_REKAP, Decimal.ROUND_HALF_UP);
  const bn = (n: Decimal | null) => (n === null ? null : b(n));
  return rekap.map((r) => ({
    ...r,
    baris: r.baris.map((x) => ({ ...x, rataRata: bn(x.rataRata), bobotEfektif: bn(x.bobotEfektif), skor: bn(x.skor) })),
    totalSkor: b(r.totalSkor),
    totalMaks: b(r.totalMaks),
  }));
}

interface BarisNilaiMentah {
  mahasiswaId: number;
  nim: string;
  nama: string;
  cpmkId: number;
  portofolioMkId: number;
  mulai: Date;
  kodeBeku: string | null;
  bobotBeku: Prisma.Decimal;
  nilai: Prisma.Decimal;
}

/**
 * AB-08 (kueri SDD 8.4): satu nilai per mahasiswa dan CPMK dari Portofolio Mata Kuliah Dikunci, peserta
 * berstatus aktif, mahasiswa angkatan dan kurikulum ini, periode paling lambat periode pelaporan. Aturan
 * TERAKHIR memilih periode terbaru; TERBAIK memilih nilai tertinggi (bila sama, periode terbaru).
 */
export async function ambilNilaiDipakai(
  kurikulumId: number,
  angkatan: number,
  batasMulai: Date,
  aturan: AturanMengulang,
  cpmkId?: number,
  db: Klien = prisma,
) {
  const urutan = aturan === "TERBAIK" ? Prisma.sql`n.nilai DESC, pa.tanggal_mulai DESC` : Prisma.sql`pa.tanggal_mulai DESC`;
  const saringCpmk = cpmkId === undefined ? Prisma.empty : Prisma.sql`AND n.cpmk_id = ${cpmkId}`;
  return db.$queryRaw<BarisNilaiMentah[]>`
    SELECT DISTINCT ON (n.mahasiswa_id, n.cpmk_id)
           n.mahasiswa_id AS "mahasiswaId", m.nim, m.nama, n.cpmk_id AS "cpmkId", n.portofolio_mk_id AS "portofolioMkId",
           pa.tanggal_mulai AS "mulai", rk.kode_cpmk AS "kodeBeku", rk.bobot AS "bobotBeku", n.nilai
    FROM nilai_cpmk_mahasiswa n
    JOIN portofolio_mk p     ON p.id = n.portofolio_mk_id AND p.status = 'DIKUNCI'
    JOIN periode_akademik pa ON pa.id = p.periode_akademik_id
    JOIN kelas_mahasiswa km  ON km.id = n.kelas_mahasiswa_id AND km.status = 'AKTIF'
    JOIN mahasiswa m         ON m.id = n.mahasiswa_id
    JOIN rekap_cpmk_mk rk    ON rk.portofolio_mk_id = n.portofolio_mk_id AND rk.cpmk_id = n.cpmk_id AND rk.bobot IS NOT NULL
    WHERE m.kurikulum_id = ${kurikulumId}
      AND m.angkatan = ${angkatan}
      AND pa.tanggal_mulai <= ${batasMulai}
      AND n.nilai IS NOT NULL
      ${saringCpmk}
    ORDER BY n.mahasiswa_id, n.cpmk_id, ${urutan}`;
}

/** Konteks perhitungan satu Portofolio Program Studi: kurikulum, angkatan, batas periode, dan parameter. */
export async function ambilKonteks(portofolioProdiId: number, db: Klien = prisma) {
  const p = await db.portofolioProdi.findUnique({
    where: { id: portofolioProdiId },
    select: {
      kurikulumId: true,
      angkatan: true,
      periodeAkademik: { select: { tanggalMulai: true } },
      kurikulum: { select: { parameterPenilaian: { select: { standarCapaian: true, aturanMengulang: true, metodeBobotCpl: true } } } },
    },
  });
  if (!p) return null;
  const parameter = p.kurikulum.parameterPenilaian;
  return {
    kurikulumId: p.kurikulumId,
    angkatan: p.angkatan,
    batasMulai: p.periodeAkademik.tanggalMulai,
    // Nilai bawaan SRS 2.5 bila kurikulum belum memiliki baris parameter.
    standar: parameter ? keDesimal(parameter.standarCapaian) : STANDAR_BAWAAN,
    aturan: parameter?.aturanMengulang ?? ("TERAKHIR" as AturanMengulang),
    metode: parameter?.metodeBobotCpl ?? ("BOBOT" as MetodeBobotCpl),
  };
}

/** Hasil rekap satu portofolio; `beku` bila dibaca dari salinan saat finalisasi. */
export interface HasilRekapCpl {
  rekap: RekapSatuCpl[];
  standar: Decimal;
  aturan: AturanMengulang;
  metode: MetodeBobotCpl;
  beku: boolean;
}

/** KF-PPS-05, 06: rekap capaian setiap CPL aktif dari data terkini (portofolio Draf, dan saat finalisasi). */
export async function hitungRekapCpl(portofolioProdiId: number, db: Klien = prisma): Promise<HasilRekapCpl | null> {
  const k = await ambilKonteks(portofolioProdiId, db);
  if (!k) return null;
  const [cpl, tautan, nilai] = await Promise.all([
    db.cpl.findMany({
      where: { kurikulumId: k.kurikulumId, aktif: true },
      orderBy: [{ urutan: { sort: "asc", nulls: "last" } }, { kode: "asc" }],
      select: { id: true, kode: true, rumusan: true },
    }),
    db.cpmkCpl.findMany({
      where: { status: "DISETUJUI", cpl: { kurikulumId: k.kurikulumId, aktif: true } },
      select: {
        cplId: true,
        porsi: true,
        cpmk: { select: { id: true, kode: true, aktif: true, mataKuliah: { select: { id: true, kode: true, nama: true, sks: true } } } },
      },
    }),
    ambilNilaiDipakai(k.kurikulumId, k.angkatan, k.batasMulai, k.aturan, undefined, db),
  ]);
  const rekap = bulatkanPresisiSimpan(
    susunRekapCpl({
      cpl,
      tautan: tautan.map((t) => ({ cplId: t.cplId, cpmkId: t.cpmk.id, porsi: keDesimal(t.porsi) })),
      cpmk: [...new Map(tautan.map((t) => [t.cpmk.id, t.cpmk])).values()],
      nilai: nilai.map((n) => ({ ...n, bobotBeku: keDesimal(n.bobotBeku), nilai: keDesimal(n.nilai) })),
      metode: k.metode,
      standar: k.standar,
    }),
  );
  return { rekap, standar: k.standar, aturan: k.aturan, metode: k.metode, beku: false };
}

/** Baris `rekap_cpl` beserta CPL-nya, bahan `susunRekapBeku`. */
export interface RekapCplBeku {
  cpl: { id: number; kode: string; rumusan: string };
  totalSkor: Decimal | null;
  totalMaks: Decimal | null;
  persen: Decimal | null;
  tercapai: boolean | null;
}

/** Baris `rekap_cpl_detail` beserta kode CPMK dan mata kuliahnya. */
export interface RekapCplDetailBeku {
  cplId: number;
  cpmkId: number;
  kodeCpmk: string;
  mataKuliah: CpmkKontributor["mataKuliah"];
  jumlahMahasiswa: number | null;
  rataRata: Decimal | null;
  bobotEfektif: Decimal | null;
  skor: Decimal | null;
}

/** Fungsi murni: menyusun rekap dari salinan beku dengan urutan yang sama dengan `susunRekapCpl`. */
export function susunRekapBeku(cpl: readonly RekapCplBeku[], detail: readonly RekapCplDetailBeku[]): RekapSatuCpl[] {
  return cpl.map((r) => ({
    cpl: r.cpl,
    baris: detail
      .filter((d) => d.cplId === r.cpl.id)
      .map((d) => ({
        cpmkId: d.cpmkId,
        kodeCpmk: d.kodeCpmk,
        mataKuliah: d.mataKuliah,
        jumlahMahasiswa: d.jumlahMahasiswa ?? 0,
        rataRata: d.rataRata,
        bobotEfektif: d.bobotEfektif,
        skor: d.skor,
        portofolio: [],
      }))
      .sort((a, b) => a.mataKuliah.kode.localeCompare(b.mataKuliah.kode) || a.kodeCpmk.localeCompare(b.kodeCpmk)),
    totalSkor: r.totalSkor ?? NOL,
    totalMaks: r.totalMaks ?? NOL,
    persen: r.persen,
    tercapai: r.tercapai,
  }));
}

const desimalAtauNull = (n: Prisma.Decimal | null) => (n === null ? null : keDesimal(n));

/**
 * KF-HIT-05: rekap portofolio FINAL dari salinan beku. S dari `portofolio_prodi.standar_capaian`; metode
 * pembobotan dan aturan mengulang dari entri log audit FINALKAN, karena keduanya tidak memiliki kolom beku.
 */
async function bacaRekapBeku(portofolioProdiId: number, standar: Prisma.Decimal | null, db: Klien): Promise<HasilRekapCpl | null> {
  const [cpl, detail, audit, k] = await Promise.all([
    db.rekapCpl.findMany({
      where: { portofolioProdiId },
      orderBy: [{ cpl: { urutan: { sort: "asc", nulls: "last" } } }, { cpl: { kode: "asc" } }],
      select: { totalSkor: true, totalMaks: true, persen: true, tercapai: true, cpl: { select: { id: true, kode: true, rumusan: true } } },
    }),
    db.rekapCplDetail.findMany({
      where: { portofolioProdiId },
      select: {
        cplId: true,
        cpmkId: true,
        jumlahMahasiswa: true,
        rataRata: true,
        bobotEfektif: true,
        skor: true,
        cpmk: { select: { kode: true } },
        mataKuliah: { select: { id: true, kode: true, nama: true, sks: true } },
      },
    }),
    db.logAudit.findFirst({
      where: { namaTabel: "portofolio_prodi", idRekaman: portofolioProdiId, aksi: "FINALKAN" },
      orderBy: { id: "desc" },
      select: { dataSesudah: true },
    }),
    ambilKonteks(portofolioProdiId, db),
  ]);
  if (cpl.length === 0 || !k) return null;
  const parameter = bacaParameterFinal(audit?.dataSesudah);
  return {
    rekap: susunRekapBeku(
      cpl.map((r) => ({ ...r, totalSkor: desimalAtauNull(r.totalSkor), totalMaks: desimalAtauNull(r.totalMaks), persen: desimalAtauNull(r.persen) })),
      detail.map((d) => ({
        cplId: d.cplId,
        cpmkId: d.cpmkId,
        kodeCpmk: d.cpmk.kode,
        mataKuliah: d.mataKuliah,
        jumlahMahasiswa: d.jumlahMahasiswa,
        rataRata: desimalAtauNull(d.rataRata),
        bobotEfektif: desimalAtauNull(d.bobotEfektif),
        skor: desimalAtauNull(d.skor),
      })),
    ),
    standar: standar === null ? k.standar : keDesimal(standar),
    aturan: parameter.aturan ?? k.aturan,
    metode: parameter.metode ?? k.metode,
    beku: true,
  };
}

const ATURAN: readonly AturanMengulang[] = ["TERAKHIR", "TERBAIK"];
const METODE: readonly MetodeBobotCpl[] = ["BOBOT", "BOBOT_SKS"];

/** Metode pembobotan dan aturan mengulang yang tercatat pada `data_sesudah` log audit FINALKAN. */
export function bacaParameterFinal(dataSesudah: unknown): { aturan: AturanMengulang | null; metode: MetodeBobotCpl | null } {
  const isi = dataSesudah && typeof dataSesudah === "object" ? (dataSesudah as Record<string, unknown>) : {};
  const aturan = ATURAN.find((a) => a === isi.aturanMengulang) ?? null;
  const metode = METODE.find((m) => m === isi.metodeBobotCpl) ?? null;
  return { aturan, metode };
}

/** Rekap untuk tampilan dan lampiran: salinan beku bila portofolio FINAL, selain itu dihitung dari data terkini. */
export async function ambilRekapCpl(portofolioProdiId: number, db: Klien = prisma): Promise<HasilRekapCpl | null> {
  const p = await db.portofolioProdi.findUnique({ where: { id: portofolioProdiId }, select: { status: true, standarCapaian: true } });
  if (!p) return null;
  if (p.status === "FINAL") {
    const beku = await bacaRekapBeku(portofolioProdiId, p.standarCapaian, db);
    if (beku) return beku;
  }
  return hitungRekapCpl(portofolioProdiId, db);
}

/** Label Portofolio Mata Kuliah belum dikunci untuk pesan dan log audit, misalnya "IF2301 Sistem Informasi Manajemen (2026/2027 Ganjil)". */
export const labelPortofolioMk = (p: { mataKuliah: { kode: string; nama: string }; periodeAkademik: PeriodeRingkas }) =>
  `${p.mataKuliah.kode} ${p.mataKuliah.nama} (${labelPeriode(p.periodeAkademik)})`;

/**
 * KF-PPS-07: Portofolio Mata Kuliah Draf dari mata kuliah kontributor (memiliki CPMK dengan keterkaitan
 * Disetujui ke CPL kurikulum ini) pada periode paling lambat periode pelaporan, yang kelasnya memiliki
 * peserta aktif dari angkatan dan kurikulum ini, beserta Koordinator Mata Kuliahnya.
 */
export async function daftarPortofolioMkBelumDikunci(portofolioProdiId: number, db: Klien = prisma) {
  const k = await ambilKonteks(portofolioProdiId, db);
  if (!k) return [];
  const kelas = await db.kelas.findMany({
    where: {
      periodeAkademik: { tanggalMulai: { lte: k.batasMulai } },
      mataKuliah: { cpmk: { some: { cpl: { some: { status: "DISETUJUI", cpl: { kurikulumId: k.kurikulumId } } } } } },
      kelasMahasiswa: { some: { status: "AKTIF", mahasiswa: { kurikulumId: k.kurikulumId, angkatan: k.angkatan } } },
    },
    distinct: ["mataKuliahId", "periodeAkademikId"],
    select: { mataKuliahId: true, periodeAkademikId: true },
  });
  if (kelas.length === 0) return [];
  const pasangan = kelas.map((x) => ({ mataKuliahId: x.mataKuliahId, periodeAkademikId: x.periodeAkademikId }));
  const [portofolio, koordinator] = await Promise.all([
    db.portofolioMk.findMany({
      where: { status: "DRAF", OR: pasangan },
      orderBy: [{ periodeAkademik: { tanggalMulai: "desc" } }, { mataKuliah: { kode: "asc" } }],
      select: {
        id: true,
        mataKuliahId: true,
        periodeAkademikId: true,
        mataKuliah: { select: { kode: true, nama: true } },
        periodeAkademik: { select: { tahunAjaran: true, semester: true } },
      },
    }),
    db.penugasanKoordinator.findMany({
      where: { OR: pasangan },
      select: { mataKuliahId: true, periodeAkademikId: true, dosen: { select: { nama: true } } },
    }),
  ]);
  const namaKoordinator = new Map(koordinator.map((x) => [`${x.mataKuliahId}:${x.periodeAkademikId}`, x.dosen.nama]));
  return portofolio.map((p) => ({ ...p, koordinator: namaKoordinator.get(`${p.mataKuliahId}:${p.periodeAkademikId}`) ?? null }));
}

/** KF-PPS-08: nilai mahasiswa angkatan ini yang menjadi dasar rata-rata satu CPMK kontributor. */
export async function telusuriNilaiCpmk(portofolioProdiId: number, cpmkId: number) {
  const k = await ambilKonteks(portofolioProdiId);
  if (!k) return null;
  const [cpmk, nilai] = await Promise.all([
    prisma.cpmk.findFirst({
      where: { id: cpmkId, cpl: { some: { status: "DISETUJUI", cpl: { kurikulumId: k.kurikulumId } } } },
      select: { id: true, kode: true, rumusan: true, mataKuliah: { select: { kode: true, nama: true } } },
    }),
    ambilNilaiDipakai(k.kurikulumId, k.angkatan, k.batasMulai, k.aturan, cpmkId),
  ]);
  if (!cpmk) return null;
  const idPortofolio = [...new Set(nilai.map((n) => n.portofolioMkId))];
  const portofolio = await prisma.portofolioMk.findMany({
    where: { id: { in: idPortofolio } },
    select: { id: true, periodeAkademik: { select: { tahunAjaran: true, semester: true } } },
  });
  const periode = new Map(portofolio.map((p) => [p.id, p.periodeAkademik]));
  return {
    cpmk,
    aturan: k.aturan,
    mahasiswa: nilai
      .map((n) => ({
        nim: n.nim,
        nama: n.nama,
        nilai: keDesimal(n.nilai),
        portofolioMkId: n.portofolioMkId,
        periode: periode.get(n.portofolioMkId)!,
      }))
      .sort((a, b) => a.nim.localeCompare(b.nim)),
  };
}
