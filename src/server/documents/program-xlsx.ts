import "server-only";
import ExcelJS from "exceljs";

import type { Decimal } from "@/lib/calculations";
import { angka, bukuBaru, FORMAT_ANGKA, tulisBuku, tulisJudulTabel } from "@/server/documents/course-xlsx";

/*
 * Lampiran bangkitan Sistem Portofolio Program Studi (KF-PPS-14; bagian 8 templat), berformat XLSX (keputusan
 * pemilik produk, 6 Desember 2026): "Rekap nilai CPMK dari seluruh mata kuliah" berisi nilai CPMK setiap
 * mahasiswa angkatan yang dipakai rekapitulasi (AB-08), dan "Matriks hubungan CPL–CPMK–MK" berisi porsi
 * keterkaitan yang disetujui. Selama Draf dibangkitkan dari data terkini; saat difinalkan disimpan sebagai
 * dokumen beku (KF-PPS-17).
 */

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

function tulisKepala(lembar: ExcelJS.Worksheet, judul: string, k: KepalaLampiranProdi, tambahan: string[]): number {
  lembar.addRow([judul]).font = { bold: true, size: 14 };
  lembar.addRow([`${k.prodi} · Kurikulum ${k.kurikulum} · Angkatan ${k.angkatan} · Periode pelaporan ${k.periode}`]);
  for (const t of tambahan) lembar.addRow([t]);
  lembar.addRow([k.keadaan]).font = { italic: true };
  lembar.addRow([]);
  return lembar.rowCount + 1;
}

/** "Rekap nilai CPMK dari seluruh mata kuliah": mahasiswa × CPMK kontributor, ditambah rata-rata angkatan. */
export function tulisRekapNilaiCpmkProdi(buku: ExcelJS.Workbook, data: DataRekapNilaiProdi, namaLembar = "Rekap Nilai CPMK"): void {
  const lembar = buku.addWorksheet(namaLembar);
  const barisJudul = tulisKepala(lembar, "Rekap Nilai CPMK dari Seluruh Mata Kuliah", data.kepala, [
    data.parameter,
    "Nilai dari Portofolio Mata Kuliah berstatus Dikunci hingga periode pelaporan; sel kosong berarti mahasiswa belum memiliki nilai CPMK tersebut.",
  ]);
  tulisJudulTabel(lembar, ["NIM", "Nama", ...data.cpmk.map((c) => `${c.kodeMk} ${c.kode}`)]);
  for (const m of data.mahasiswa) {
    lembar.addRow([m.nim, m.nama, ...data.cpmk.map((c) => angka(data.nilai.get(`${m.id}:${c.id}`) ?? null))]);
  }
  lembar.addRow(["", "Jumlah mahasiswa", ...data.cpmk.map((c) => c.jumlahMahasiswa)]).font = { bold: true };
  const rata = lembar.addRow(["", "Rata-rata angkatan", ...data.cpmk.map((c) => angka(c.rataRata))]);
  rata.font = { bold: true };
  rata.eachCell((sel, kolom) => {
    if (kolom > 2) sel.numFmt = FORMAT_ANGKA;
  });

  lembar.getColumn(1).width = 14;
  lembar.getColumn(1).numFmt = "@";
  lembar.getColumn(2).width = 30;
  data.cpmk.forEach((_, i) => {
    const kolom = lembar.getColumn(i + 3);
    kolom.width = 14;
    kolom.numFmt = FORMAT_ANGKA;
  });
  lembar.views = [{ state: "frozen", xSplit: 2, ySplit: barisJudul }];
}

/** "Matriks hubungan CPL–CPMK–MK": baris CPMK per mata kuliah, kolom CPL, sel berisi porsi (%) yang disetujui. */
export function tulisMatriksProdi(buku: ExcelJS.Workbook, data: DataMatriksProdi, namaLembar = "Matriks CPL-CPMK-MK"): void {
  const lembar = buku.addWorksheet(namaLembar);
  const barisJudul = tulisKepala(lembar, "Matriks Hubungan CPL–CPMK–MK", data.kepala, [
    "Sel berisi porsi (%) keterkaitan CPMK terhadap CPL yang sudah disetujui Kaprodi; sel kosong berarti tidak berkaitan.",
  ]);
  tulisJudulTabel(lembar, [
    "Kode MK",
    "Mata kuliah",
    "SKS",
    "CPMK",
    "Rumusan CPMK",
    "Bobot (%)",
    ...data.cpl.map((c) => (c.aktif ? c.kode : `${c.kode} (nonaktif)`)),
  ]);
  for (const mk of data.baris) {
    for (const c of mk.cpmk) {
      lembar.addRow([
        mk.kodeMk,
        mk.namaMk,
        mk.sks,
        c.kode,
        c.rumusan,
        Number(c.bobot),
        ...data.cpl.map((cpl) => (c.sel[cpl.id] === undefined ? null : Number(c.sel[cpl.id]))),
      ]);
    }
  }
  const lebar = [12, 28, 6, 12, 50, 10];
  lebar.forEach((l, i) => (lembar.getColumn(i + 1).width = l));
  lembar.getColumn(5).alignment = { wrapText: true, vertical: "top" };
  data.cpl.forEach((_, i) => (lembar.getColumn(i + 7).width = 10));
  lembar.views = [{ state: "frozen", xSplit: 4, ySplit: barisJudul }];
}

export async function buatRekapNilaiCpmkProdi(data: DataRekapNilaiProdi): Promise<Uint8Array<ArrayBuffer>> {
  const buku = bukuBaru();
  tulisRekapNilaiCpmkProdi(buku, data);
  return tulisBuku(buku);
}

export async function buatMatriksProdi(data: DataMatriksProdi): Promise<Uint8Array<ArrayBuffer>> {
  const buku = bukuBaru();
  tulisMatriksProdi(buku, data);
  return tulisBuku(buku);
}

const statusCpl = (tercapai: boolean | null) => (tercapai === null ? "Belum diukur" : tercapai ? "Tercapai" : "Tidak tercapai");

/** KF-LAP-04: lembar "Rekap CPL", berisi kontributor setiap CPL (AB-09, AB-10) dan capaiannya (AB-11, AB-12). */
export function tulisRekapCplProdi(buku: ExcelJS.Workbook, data: DataRekapCplProdi, namaLembar = "Rekap CPL"): void {
  const lembar = buku.addWorksheet(namaLembar);
  const barisJudul = tulisKepala(lembar, "Rekapitulasi Capaian CPL", data.kepala, [
    data.parameter,
    "Skor = rata-rata angkatan × bobot efektif / 100. Capaian CPL = total skor / total skor maksimum × 100.",
  ]);
  tulisJudulTabel(lembar, ["CPL", "Kode MK", "Mata kuliah", "CPMK", "M", "Rata-rata", "Bobot efektif (%)", "Skor", "Capaian (%)", "Status"]);
  for (const c of data.cpl) {
    for (const b of c.kontributor) {
      lembar.addRow([c.kode, b.kodeMk, b.namaMk, b.kodeCpmk, b.jumlahMahasiswa, angka(b.rataRata), angka(b.bobotEfektif), angka(b.skor), null, null]);
    }
    const total = lembar.addRow([
      c.kode,
      "",
      "Total",
      "",
      null,
      null,
      angka(c.totalMaks),
      angka(c.totalSkor),
      angka(c.persen),
      statusCpl(c.tercapai),
    ]);
    total.font = { bold: true };
  }
  const lebar = [10, 12, 30, 12, 6, 12, 14, 10, 12, 16];
  lebar.forEach((l, i) => (lembar.getColumn(i + 1).width = l));
  for (const k of [6, 7, 8, 9]) lembar.getColumn(k).numFmt = FORMAT_ANGKA;
  lembar.views = [{ state: "frozen", ySplit: barisJudul }];
}
