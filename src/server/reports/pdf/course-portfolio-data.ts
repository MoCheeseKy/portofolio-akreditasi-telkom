import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import type { prisma } from "@/server/infra/db";
import { keDesimal, type Decimal, type RekapCpmk } from "@/lib/calculations";
import { labelPeriode } from "@/lib/format/periods";
import { LENCANA_STATUS_CQI } from "@/lib/constants/cqi";
import { BATAS_NILAI_BAWAAN, STANDAR_BAWAAN } from "@/server/modules/portfolios/grades/calculate";
import { daftarCqiSebelumnya } from "@/server/modules/portfolios/course/evaluation/cqi-follow-up";

/*
 * Data PDF Portofolio Mata Kuliah (KF-LAP-01, 03; SDD 10.3), disusun menurut bagian 1–6 templat. Dibaca dengan
 * klien transaksi agar dapat dipakai di dalam transaksi penguncian (8.3 langkah 6). Bila portofolio sudah
 * dikunci, susunan CPMK, bobot, T, dan S diambil dari salinan beku; selama Draf dari CPMK aktif dan parameter
 * kurikulum terkini, sama dengan halaman portofolio.
 */

type Db = Prisma.TransactionClient | typeof prisma;

/** Kode jenis dokumen bangkitan untuk PDF portofolio; tidak dicantumkan di bagian 6 PDF itu sendiri. */
export const JENIS_PDF_PORTOFOLIO_MK = "MK_PORTOFOLIO";

const KOSONG: RekapCpmk = { jumlahMahasiswa: 0, rataRata: null, persenCapaian: null, tercapai: null };

export interface CpmkPdf {
  kode: string;
  rumusan: string;
  bobot: Decimal;
  /** Keterkaitan CPL yang disetujui Kaprodi, misalnya "CPL-02" atau "CPL-02 (50%)". */
  cpl: string[];
  metodePembelajaran: string[];
  /** Teknik penilaian komponen yang mengukur CPMK ini. */
  metodeAsesmen: string[];
  komponen: { nama: string; teknik: string; bobot: Decimal; indikator: string | null }[];
  gabungan: RekapCpmk;
}

export interface DataPdfPortofolioMk {
  status: "DRAF" | "DIKUNCI";
  dikunciPada: Date | null;
  pengunci: string | null;
  identitas: {
    kode: string;
    nama: string;
    sks: number;
    semesterKe: number | null;
    sifat: string;
    periode: string;
    kurikulum: string;
    prodi: string;
    fakultas: string;
    koordinator: string | null;
    kelas: { kodeKelas: string; pengampu: string[] }[];
  };
  batasNilai: Decimal;
  standar: Decimal;
  cpmk: CpmkPdf[];
  analisisSingkat: string | null;
  catatanKelas: { kodeKelas: string; catatan: string }[];
  cqi: { cpmk: string | null; masalah: string; rencanaPerbaikan: string; penanggungJawab: string; jadwalImplementasi: string }[];
  /** KF-PMK-14: rencana CQI Portofolio Dikunci sebelumnya beserta status tindak lanjutnya, atau `null`. */
  cqiSebelumnya: { periode: string; baris: { cpmk: string | null; masalah: string; status: string; catatan: string | null }[] } | null;
  dokumen: { nama: string; wajib: boolean; dibangkitkanSistem: boolean; berkas: { namaBerkas: string; kelas: string | null }[] }[];
}

type BarisRekap = { jumlahMahasiswa: number | null; rataRata: Prisma.Decimal | null; persenCapaian: Prisma.Decimal | null; tercapai: boolean | null };

function keRekap(r: BarisRekap | undefined): RekapCpmk {
  if (!r || !r.jumlahMahasiswa) return KOSONG;
  return {
    jumlahMahasiswa: r.jumlahMahasiswa,
    rataRata: r.rataRata === null ? null : keDesimal(r.rataRata),
    persenCapaian: r.persenCapaian === null ? null : keDesimal(r.persenCapaian),
    tercapai: r.tercapai,
  };
}

const unik = (daftar: string[]) => [...new Set(daftar)];

/** Memuat seluruh isi PDF satu Portofolio Mata Kuliah, atau `null` bila tidak ditemukan. */
export async function muatDataPdfPortofolioMk(db: Db, portofolioMkId: number): Promise<DataPdfPortofolioMk | null> {
  const p = await db.portofolioMk.findUnique({
    where: { id: portofolioMkId },
    select: {
      status: true,
      dikunciPada: true,
      pengunci: { select: { name: true } },
      batasNilaiCpmk: true,
      standarCapaian: true,
      analisisSingkat: true,
      mataKuliahId: true,
      periodeAkademikId: true,
      periodeAkademik: { select: { tahunAjaran: true, semester: true } },
      mataKuliah: {
        select: {
          kode: true,
          nama: true,
          sks: true,
          semesterKe: true,
          sifat: true,
          kurikulum: {
            select: {
              kode: true,
              nama: true,
              prodi: { select: { nama: true, fakultas: { select: { nama: true } } } },
              parameterPenilaian: { select: { batasNilaiCpmk: true, standarCapaian: true } },
            },
          },
        },
      },
      rekapCpmkMk: {
        select: { cpmkId: true, kodeCpmk: true, bobot: true, jumlahMahasiswa: true, rataRata: true, persenCapaian: true, tercapai: true },
      },
      komponenPenilaian: {
        orderBy: [{ urutan: { sort: "asc", nulls: "last" } }, { id: "asc" }],
        select: { nama: true, bobot: true, indikator: true, cpmkId: true, teknikAsesmen: { select: { nama: true } } },
      },
      cqiMk: {
        orderBy: [{ cpmk: { urutan: { sort: "asc", nulls: "last" } } }, { cpmk: { kode: "asc" } }, { id: "asc" }],
        select: { masalah: true, rencanaPerbaikan: true, penanggungJawab: true, jadwalImplementasi: true, cpmk: { select: { kode: true } } },
      },
    },
  });
  if (!p) return null;

  const beku = p.status === "DIKUNCI";
  const rekap = new Map(p.rekapCpmkMk.map((r) => [r.cpmkId, r]));
  const [cpmkSumber, kelas, koordinator, jenisDokumen, dokumen, sebelumnya] = await Promise.all([
    db.cpmk.findMany({
      where: beku ? { id: { in: p.rekapCpmkMk.map((r) => r.cpmkId) } } : { mataKuliahId: p.mataKuliahId, aktif: true },
      orderBy: [{ urutan: { sort: "asc", nulls: "last" } }, { kode: "asc" }],
      select: {
        id: true,
        kode: true,
        rumusan: true,
        bobot: true,
        metodePembelajaran: { orderBy: { metodePembelajaran: { nama: "asc" } }, select: { metodePembelajaran: { select: { nama: true } } } },
        cpl: { where: { status: "DISETUJUI" }, orderBy: { cpl: { kode: "asc" } }, select: { porsi: true, cpl: { select: { kode: true } } } },
      },
    }),
    db.kelas.findMany({
      where: { mataKuliahId: p.mataKuliahId, periodeAkademikId: p.periodeAkademikId },
      orderBy: { kodeKelas: "asc" },
      select: {
        kodeKelas: true,
        catatanAnalisis: true,
        kelasDosen: { orderBy: [{ peran: "asc" }, { dosen: { nama: "asc" } }], select: { dosen: { select: { nama: true } } } },
      },
    }),
    db.penugasanKoordinator.findUnique({
      where: { mataKuliahId_periodeAkademikId: { mataKuliahId: p.mataKuliahId, periodeAkademikId: p.periodeAkademikId } },
      select: { dosen: { select: { nama: true } } },
    }),
    db.refJenisDokumen.findMany({
      where: { level: "MATA_KULIAH", kode: { not: JENIS_PDF_PORTOFOLIO_MK } },
      orderBy: [{ wajib: "desc" }, { dibangkitkanSistem: "asc" }, { nama: "asc" }],
      select: { id: true, nama: true, wajib: true, dibangkitkanSistem: true },
    }),
    db.dokumen.findMany({
      where: { portofolioMkId },
      orderBy: [{ kelasId: { sort: "asc", nulls: "first" } }, { namaBerkas: "asc" }],
      select: { jenisDokumenId: true, namaBerkas: true, kelas: { select: { kodeKelas: true } } },
    }),
    daftarCqiSebelumnya(portofolioMkId, db),
  ]);

  const parameter = p.mataKuliah.kurikulum.parameterPenilaian;
  const salinan = beku && p.batasNilaiCpmk !== null && p.standarCapaian !== null;
  const batasNilai = salinan ? keDesimal(p.batasNilaiCpmk!) : parameter ? keDesimal(parameter.batasNilaiCpmk) : BATAS_NILAI_BAWAAN;
  const standar = salinan ? keDesimal(p.standarCapaian!) : parameter ? keDesimal(parameter.standarCapaian) : STANDAR_BAWAAN;

  const cpmk = cpmkSumber.map((c): CpmkPdf => {
    const r = rekap.get(c.id);
    const komponen = p.komponenPenilaian.filter((k) => k.cpmkId === c.id);
    return {
      // Setelah dikunci, kode dan bobot memakai salinan beku (8.3), bukan CPMK terkini.
      kode: beku ? (r?.kodeCpmk ?? c.kode) : c.kode,
      rumusan: c.rumusan,
      bobot: keDesimal(beku ? (r?.bobot ?? c.bobot) : c.bobot),
      cpl: c.cpl.map((k) => (keDesimal(k.porsi).eq(100) ? k.cpl.kode : `${k.cpl.kode} (${keDesimal(k.porsi).toString().replace(".", ",")}%)`)),
      metodePembelajaran: c.metodePembelajaran.map((m) => m.metodePembelajaran.nama),
      metodeAsesmen: unik(komponen.map((k) => k.teknikAsesmen.nama)),
      komponen: komponen.map((k) => ({ nama: k.nama, teknik: k.teknikAsesmen.nama, bobot: keDesimal(k.bobot), indikator: k.indikator })),
      gabungan: keRekap(r),
    };
  });

  const mk = p.mataKuliah;
  return {
    status: p.status,
    dikunciPada: p.dikunciPada,
    pengunci: p.pengunci?.name ?? null,
    identitas: {
      kode: mk.kode,
      nama: mk.nama,
      sks: mk.sks,
      semesterKe: mk.semesterKe,
      sifat: mk.sifat === "WAJIB" ? "Wajib" : "Pilihan",
      periode: labelPeriode(p.periodeAkademik),
      kurikulum: `${mk.kurikulum.kode} ${mk.kurikulum.nama}`,
      prodi: mk.kurikulum.prodi.nama,
      fakultas: mk.kurikulum.prodi.fakultas.nama,
      koordinator: koordinator?.dosen.nama ?? null,
      kelas: kelas.map((k) => ({ kodeKelas: k.kodeKelas, pengampu: unik(k.kelasDosen.map((d) => d.dosen.nama)) })),
    },
    batasNilai,
    standar,
    cpmk,
    analisisSingkat: p.analisisSingkat,
    catatanKelas: kelas.flatMap((k) => (k.catatanAnalisis ? [{ kodeKelas: k.kodeKelas, catatan: k.catatanAnalisis }] : [])),
    cqi: p.cqiMk.map((c) => ({
      cpmk: c.cpmk?.kode ?? null,
      masalah: c.masalah,
      rencanaPerbaikan: c.rencanaPerbaikan,
      penanggungJawab: c.penanggungJawab,
      jadwalImplementasi: c.jadwalImplementasi,
    })),
    cqiSebelumnya: sebelumnya && {
      periode: labelPeriode(sebelumnya.sumber.periodeAkademik),
      baris: sebelumnya.baris.map((c) => ({
        cpmk: c.cpmk?.kode ?? null,
        masalah: c.masalah,
        status: LENCANA_STATUS_CQI[c.status].label,
        catatan: c.catatanTindakLanjut,
      })),
    },
    dokumen: jenisDokumen.map((j) => ({
      nama: j.nama,
      wajib: j.wajib,
      dibangkitkanSistem: j.dibangkitkanSistem,
      berkas: dokumen.filter((d) => d.jenisDokumenId === j.id).map((d) => ({ namaBerkas: d.namaBerkas, kelas: d.kelas?.kodeKelas ?? null })),
    })),
  };
}
