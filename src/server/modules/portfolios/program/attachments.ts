import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/server/infra/db";
import { LABEL_BOBOT, LABEL_MENGULANG } from "@/lib/constants/parameters";
import { bulatkan, keDesimal, type Decimal } from "@/lib/calculations";
import { labelPeriode } from "@/lib/format/periods";
import { ZONA_WAKTU } from "@/lib/format/date";
import { ambilMatriks, susunMatriks } from "@/server/modules/curriculum/mapping";
import { ambilKonteks, ambilNilaiDipakai, ambilRekapCpl, type HasilRekapCpl } from "@/server/modules/portfolios/program/recap";

export interface KepalaLampiranProdi {
  prodi: string;
  kurikulum: string;
  angkatan: number;
  periode: string;
  /** Keterangan waktu dan keadaan, misalnya "Draf, dibangkitkan 6 Desember 2026 22.40 WIB". */
  keadaan: string;
}

export interface DataRekapNilaiProdi {
  kepala: KepalaLampiranProdi;
  /** Keterangan parameter (S, pembobotan, aturan mengulang). */
  parameter: string;
  /** CPMK kontributor berurutan menurut mata kuliah. */
  cpmk: readonly { id: number; kode: string; kodeMk: string; namaMk: string; jumlahMahasiswa: number; rataRata: Decimal | null }[];
  mahasiswa: readonly { id: number; nim: string; nama: string }[];
  /** Nilai dipakai, berkunci `${mahasiswaId}:${cpmkId}`. */
  nilai: ReadonlyMap<string, Decimal>;
}

export interface DataMatriksProdi {
  kepala: KepalaLampiranProdi;
  cpl: readonly { id: number; kode: string; aktif: boolean }[];
  baris: readonly {
    kodeMk: string;
    namaMk: string;
    sks: number;
    cpmk: readonly { kode: string; rumusan: string; bobot: string; sel: Readonly<Record<number, string>> }[];
  }[];
}

export interface DataRekapCplProdi {
  kepala: KepalaLampiranProdi;
  parameter: string;
  cpl: readonly {
    kode: string;
    totalSkor: Decimal | null;
    totalMaks: Decimal | null;
    persen: Decimal | null;
    tercapai: boolean | null;
    kontributor: readonly {
      kodeMk: string;
      namaMk: string;
      kodeCpmk: string;
      jumlahMahasiswa: number;
      rataRata: Decimal | null;
      bobotEfektif: Decimal | null;
      skor: Decimal | null;
    }[];
  }[];
}

/*
 * Lampiran Portofolio Program Studi (bagian 8; KF-PPS-14, 15). Keputusan pemilik produk (6 Desember 2026):
 * kedua lampiran bangkitan berformat XLSX, "Rekap nilai CPMK" berisi nilai per mahasiswa × CPMK yang dipakai
 * rekapitulasi, dan RPS ditautkan dari Portofolio Mata Kuliah Dikunci terbaru setiap mata kuliah kontributor
 * yang periodenya paling lambat periode pelaporan.
 */

/** Kode jenis dokumen lampiran bangkitan Sistem (`ref_jenis_dokumen`). */
export const JENIS_LAMPIRAN_PRODI = { "rekap-nilai-cpmk": "PRODI_REKAP_CPMK", matriks: "PRODI_MATRIKS" } as const;
export type JenisLampiranProdi = keyof typeof JENIS_LAMPIRAN_PRODI;
export const JUDUL_LAMPIRAN_PRODI: Record<JenisLampiranProdi, string> = {
  "rekap-nilai-cpmk": "Rekap Nilai CPMK",
  matriks: "Matriks CPL-CPMK-MK",
};

type Klien = Prisma.TransactionClient | typeof prisma;

const formatWaktu = new Intl.DateTimeFormat("id-ID", { dateStyle: "long", timeStyle: "short", timeZone: ZONA_WAKTU });
const teks = (nilai: Decimal) => bulatkan(nilai).toString().replace(".", ",");

/** Keterangan sumber data: bangkitan finalisasi, susunan sesudah Final, atau Draf dari data terkini. */
export function keadaanKepala(difinalkanPada: Date | null, dicetakPada: Date): string {
  if (difinalkanPada === null) return `Draf, dibangkitkan Sistem dari data terkini, ${formatWaktu.format(dicetakPada)} WIB.`;
  return difinalkanPada.getTime() === dicetakPada.getTime()
    ? `Dibangkitkan Sistem saat portofolio difinalkan, ${formatWaktu.format(dicetakPada)} WIB.`
    : `Disusun Sistem pada ${formatWaktu.format(dicetakPada)} WIB; rekap CPL dari salinan beku saat portofolio difinalkan, ${formatWaktu.format(difinalkanPada)} WIB.`;
}

async function ambilKepala(id: number, dicetakPada: Date, db: Klien) {
  const p = await db.portofolioProdi.findUnique({
    where: { id },
    select: {
      status: true,
      difinalkanPada: true,
      angkatan: true,
      kurikulumId: true,
      prodi: { select: { nama: true } },
      kurikulum: { select: { kode: true } },
      periodeAkademik: { select: { tahunAjaran: true, semester: true } },
    },
  });
  if (!p) return null;
  const kepala: KepalaLampiranProdi = {
    prodi: p.prodi.nama,
    kurikulum: p.kurikulum.kode,
    angkatan: p.angkatan,
    periode: labelPeriode(p.periodeAkademik),
    keadaan: keadaanKepala(p.status === "FINAL" ? p.difinalkanPada : null, dicetakPada),
  };
  return { ...p, kepala };
}

/** Nama berkas lampiran tanpa karakter yang bermasalah di sistem berkas. */
export function namaBerkasLampiran(jenis: JenisLampiranProdi, kepala: KepalaLampiranProdi, draf: boolean): string {
  const nama = `${JUDUL_LAMPIRAN_PRODI[jenis]} ${kepala.kurikulum} Angkatan ${kepala.angkatan} ${kepala.periode}${draf ? " (Draf)" : ""}.xlsx`;
  return nama.replace(/[/\\:*?"<>|]+/g, "-");
}

/** Data lampiran "Rekap nilai CPMK dari seluruh mata kuliah", atau `null` bila portofolio tidak ditemukan. */
export async function muatRekapNilaiProdi(
  id: number,
  dicetakPada: Date,
  db: Klien = prisma,
  rekapCpl?: HasilRekapCpl | null,
): Promise<(DataRekapNilaiProdi & { draf: boolean }) | null> {
  const [awal, konteks, hasil] = await Promise.all([
    ambilKepala(id, dicetakPada, db),
    ambilKonteks(id, db),
    rekapCpl === undefined ? ambilRekapCpl(id, db) : rekapCpl,
  ]);
  if (!awal || !konteks || !hasil) return null;
  const [mahasiswa, nilai] = await Promise.all([
    db.mahasiswa.findMany({
      where: { kurikulumId: konteks.kurikulumId, angkatan: konteks.angkatan },
      orderBy: { nim: "asc" },
      select: { id: true, nim: true, nama: true },
    }),
    ambilNilaiDipakai(konteks.kurikulumId, konteks.angkatan, konteks.batasMulai, hasil.aturan, undefined, db),
  ]);
  // CPMK kontributor unik dari seluruh CPL, berurutan menurut mata kuliah lalu kode CPMK.
  const cpmk = new Map<number, DataRekapNilaiProdi["cpmk"][number]>();
  for (const r of hasil.rekap) {
    for (const b of r.baris) {
      if (!cpmk.has(b.cpmkId)) {
        cpmk.set(b.cpmkId, {
          id: b.cpmkId,
          kode: b.kodeCpmk,
          kodeMk: b.mataKuliah.kode,
          namaMk: b.mataKuliah.nama,
          jumlahMahasiswa: b.jumlahMahasiswa,
          rataRata: b.rataRata,
        });
      }
    }
  }
  return {
    kepala: awal.kepala,
    draf: awal.status !== "FINAL",
    parameter: `Standar minimal capaian (S): ${teks(hasil.standar)}%. Pembobotan: ${LABEL_BOBOT[hasil.metode]}. Mahasiswa mengulang: ${LABEL_MENGULANG[hasil.aturan]}.`,
    cpmk: [...cpmk.values()].sort((a, b) => a.kodeMk.localeCompare(b.kodeMk) || a.kode.localeCompare(b.kode)),
    mahasiswa,
    nilai: new Map(nilai.map((n) => [`${n.mahasiswaId}:${n.cpmkId}`, keDesimal(n.nilai)])),
  };
}

/** KF-LAP-04: data lembar "Rekap CPL" dari hasil rekap (beku bila Final), atau `null` bila tidak ditemukan. */
export async function muatRekapCplProdi(
  id: number,
  dicetakPada: Date,
  db: Klien = prisma,
  rekapCpl?: HasilRekapCpl | null,
): Promise<(DataRekapCplProdi & { draf: boolean }) | null> {
  const [awal, hasil] = await Promise.all([ambilKepala(id, dicetakPada, db), rekapCpl === undefined ? ambilRekapCpl(id, db) : rekapCpl]);
  if (!awal || !hasil) return null;
  return {
    kepala: awal.kepala,
    draf: awal.status !== "FINAL",
    parameter: `Standar minimal capaian (S): ${teks(hasil.standar)}%. Pembobotan: ${LABEL_BOBOT[hasil.metode]}. Mahasiswa mengulang: ${LABEL_MENGULANG[hasil.aturan]}.`,
    cpl: hasil.rekap.map((r) => ({
      kode: r.cpl.kode,
      totalSkor: r.totalSkor,
      totalMaks: r.totalMaks,
      persen: r.persen,
      tercapai: r.tercapai,
      kontributor: r.baris.map((b) => ({
        kodeMk: b.mataKuliah.kode,
        namaMk: b.mataKuliah.nama,
        kodeCpmk: b.kodeCpmk,
        jumlahMahasiswa: b.jumlahMahasiswa,
        rataRata: b.rataRata,
        bobotEfektif: b.bobotEfektif,
        skor: b.skor,
      })),
    })),
  };
}

/** Data lampiran "Matriks hubungan CPL–CPMK–MK" (sama dengan bagian 3), atau `null` bila tidak ditemukan. */
export async function muatMatriksProdi(id: number, dicetakPada: Date, db: Klien = prisma): Promise<(DataMatriksProdi & { draf: boolean }) | null> {
  const awal = await ambilKepala(id, dicetakPada, db);
  if (!awal) return null;
  const { kolom, baris } = susunMatriks(await ambilMatriks(awal.kurikulumId, db));
  return {
    kepala: awal.kepala,
    draf: awal.status !== "FINAL",
    cpl: kolom.map((k) => ({ id: k.id, kode: k.kode, aktif: k.aktif })),
    baris: baris.map((mk) => ({ kodeMk: mk.kode, namaMk: mk.nama, sks: mk.sks, cpmk: mk.cpmk })),
  };
}

/**
 * KF-PPS-15: untuk setiap mata kuliah kontributor, Portofolio Mata Kuliah Dikunci terbaru hingga periode
 * pelaporan beserta berkas RPS-nya. `portofolio` kosong bila belum ada yang dikunci.
 */
export async function daftarRpsKontributor(id: number, db: Klien = prisma) {
  const konteks = await ambilKonteks(id, db);
  if (!konteks) return [];
  const mataKuliah = await db.mataKuliah.findMany({
    where: { kurikulumId: konteks.kurikulumId, cpmk: { some: { cpl: { some: { status: "DISETUJUI", cpl: { aktif: true } } } } } },
    orderBy: { kode: "asc" },
    select: {
      id: true,
      kode: true,
      nama: true,
      portofolioMk: {
        where: { status: "DIKUNCI", periodeAkademik: { tanggalMulai: { lte: konteks.batasMulai } } },
        orderBy: { periodeAkademik: { tanggalMulai: "desc" } },
        take: 1,
        select: {
          id: true,
          periodeAkademik: { select: { tahunAjaran: true, semester: true } },
          dokumen: {
            where: { jenisDokumen: { kode: "MK_RPS" } },
            orderBy: { id: "asc" },
            select: { id: true, namaBerkas: true },
          },
        },
      },
    },
  });
  return mataKuliah.map((mk) => ({ id: mk.id, kode: mk.kode, nama: mk.nama, portofolio: mk.portofolioMk[0] ?? null }));
}
