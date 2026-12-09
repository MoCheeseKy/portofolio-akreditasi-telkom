import "server-only";
import ExcelJS from "exceljs";

import { bulatkan, Decimal, hitungNilaiAkhir, hitungRekapCpmk, type RekapCpmk } from "@/lib/calculations";
import { labelPeriode, type PeriodeRingkas } from "@/lib/format/periods";

/*
 * Dokumen bangkitan Sistem Portofolio Mata Kuliah (KF-PMK-16): "Daftar nilai mahasiswa" dan "Rekapitulasi
 * nilai per CPMK", berformat XLSX (keputusan pemilik produk, 6 Desember 2026). Keduanya disusun dari salinan
 * beku saat penguncian (SDD 8.3): nilai CPMK dan rekap gabungan dari `nilai_cpmk_mahasiswa` dan
 * `rekap_cpmk_mk`, rekap per kelas dihitung dengan rumus yang sama (7.5). Angka dibulatkan dua desimal.
 */

export interface DataDokumenMk {
  mataKuliah: { kode: string; nama: string };
  periode: PeriodeRingkas;
  batasNilai: Decimal;
  standar: Decimal;
  /** `null` selama Draf: data disusun dari data terkini, bukan salinan beku. */
  dikunciPada: Date | null;
  /** Waktu berkas disusun; sama dengan `dikunciPada` untuk dokumen bangkitan penguncian. */
  dicetakPada: Date;
  /** CPMK salinan beku beserta rekap gabungan, berurutan. */
  cpmk: readonly { id: number; kode: string; bobot: Decimal; gabungan: RekapCpmk }[];
  komponen: readonly { id: number; nama: string; cpmkId: number; bobot: Decimal }[];
  kelas: readonly { id: number; kodeKelas: string }[];
  /** Peserta seluruh kelas; `id` = `kelas_mahasiswa.id`. Peserta mundur tidak dihitung (AB-07). */
  peserta: readonly { id: number; kelasId: number; nim: string; nama: string; aktif: boolean }[];
  nilaiKomponen: readonly { kelasMahasiswaId: number; komponenId: number; nilai: Decimal }[];
  nilaiCpmk: readonly { kelasMahasiswaId: number; cpmkId: number; nilai: Decimal }[];
}

export const FORMAT_ANGKA = "0.00";
export const angka = (nilai: Decimal | null) => (nilai === null ? null : bulatkan(nilai).toNumber());
const teks = (nilai: Decimal) => nilai.toString().replace(".", ",");
const ZONA = "Asia/Jakarta";
const waktu = (tanggal: Date) => new Intl.DateTimeFormat("id-ID", { dateStyle: "long", timeStyle: "short", timeZone: ZONA }).format(tanggal);

/** Nama berkas tanpa karakter yang bermasalah di sistem berkas, misalnya "Daftar Nilai IF2301 2026-2027 Ganjil.xlsx". */
export function namaBerkasBangkitan(judul: string, kodeMk: string, periode: string, ekstensi: "xlsx" | "pdf" = "xlsx"): string {
  return `${judul} ${kodeMk} ${periode}.${ekstensi}`.replace(/[/\\:*?"<>|]+/g, "-");
}

export function bukuBaru(): ExcelJS.Workbook {
  const buku = new ExcelJS.Workbook();
  buku.creator = "Portofolio Capaian Pembelajaran";
  return buku;
}

/** Keterangan sumber data di kepala lembar: salinan beku penguncian, atau data terkini selama Draf. */
export function keteranganKeadaan(data: Pick<DataDokumenMk, "dikunciPada" | "dicetakPada">): string {
  if (data.dikunciPada === null) {
    return `Draf, disusun Sistem dari data terkini pada ${waktu(data.dicetakPada)} WIB. Angka dapat berubah sampai portofolio dikunci.`;
  }
  return data.dicetakPada.getTime() === data.dikunciPada.getTime()
    ? `Dibangkitkan Sistem saat portofolio dikunci, ${waktu(data.dikunciPada)} WIB.`
    : `Disusun Sistem pada ${waktu(data.dicetakPada)} WIB dari salinan beku saat portofolio dikunci, ${waktu(data.dikunciPada)} WIB.`;
}

/** Kepala lembar: judul dan identitas; mengembalikan nomor baris judul tabel. */
function tulisKepala(lembar: ExcelJS.Worksheet, judul: string, data: DataDokumenMk, tambahan: string[]): number {
  lembar.addRow([judul]).font = { bold: true, size: 14 };
  lembar.addRow([`${data.mataKuliah.kode} ${data.mataKuliah.nama} · ${labelPeriode(data.periode)}`]);
  for (const t of tambahan) lembar.addRow([t]);
  lembar.addRow([keteranganKeadaan(data)]).font = { italic: true };
  lembar.addRow([]);
  return lembar.rowCount + 1;
}

export function tulisJudulTabel(lembar: ExcelJS.Worksheet, judul: string[]): void {
  const baris = lembar.addRow(judul);
  baris.font = { bold: true };
  baris.alignment = { vertical: "middle", wrapText: true };
  baris.eachCell((sel) => {
    sel.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE8EDF3" } };
    sel.border = { bottom: { style: "thin" } };
  });
}

/** "Daftar nilai mahasiswa": nilai komponen, nilai CPMK, dan nilai akhir (AB-06) setiap peserta. */
export function tulisDaftarNilai(buku: ExcelJS.Workbook, data: DataDokumenMk, namaLembar = "Daftar Nilai"): void {
  const lembar = buku.addWorksheet(namaLembar);
  const barisJudul = tulisKepala(lembar, "Daftar Nilai Mahasiswa", data, [
    `Batas nilai CPMK (T): ${teks(data.batasNilai)}. Peserta mundur tidak dihitung dalam nilai CPMK.`,
  ]);
  const kodeCpmk = new Map(data.cpmk.map((c) => [c.id, c.kode]));
  tulisJudulTabel(lembar, [
    "No",
    "Kelas",
    "NIM",
    "Nama",
    "Status",
    ...data.komponen.map((k) => `${k.nama} (${kodeCpmk.get(k.cpmkId) ?? "CPMK"}, ${teks(k.bobot)}%)`),
    ...data.cpmk.map((c) => `Nilai ${c.kode}`),
    "Nilai akhir",
  ]);

  const kodeKelas = new Map(data.kelas.map((k) => [k.id, k.kodeKelas]));
  const urutanKelas = new Map(data.kelas.map((k, i) => [k.id, i]));
  const peserta = [...data.peserta].sort(
    (a, b) => (urutanKelas.get(a.kelasId) ?? 0) - (urutanKelas.get(b.kelasId) ?? 0) || a.nim.localeCompare(b.nim),
  );
  const nilaiKomponen = new Map(data.nilaiKomponen.map((n) => [`${n.kelasMahasiswaId}:${n.komponenId}`, n.nilai]));
  const nilaiCpmk = new Map(data.nilaiCpmk.map((n) => [`${n.kelasMahasiswaId}:${n.cpmkId}`, n.nilai]));

  peserta.forEach((p, i) => {
    const cpmk = data.cpmk.map((c) => nilaiCpmk.get(`${p.id}:${c.id}`) ?? null);
    const lengkap = p.aktif && cpmk.every((n) => n !== null);
    const nilaiAkhir = lengkap ? hitungNilaiAkhir(data.cpmk.map((c, j) => ({ nilai: cpmk[j]!, bobot: c.bobot }))) : null;
    lembar.addRow([
      i + 1,
      kodeKelas.get(p.kelasId) ?? "",
      p.nim,
      p.nama,
      p.aktif ? "Aktif" : "Mundur",
      ...data.komponen.map((k) => angka(nilaiKomponen.get(`${p.id}:${k.id}`) ?? null)),
      ...cpmk.map(angka),
      angka(nilaiAkhir),
    ]);
  });

  const jumlahKolom = 6 + data.komponen.length + data.cpmk.length;
  lembar.getColumn(1).width = 5;
  lembar.getColumn(2).width = 12;
  lembar.getColumn(3).width = 14;
  lembar.getColumn(4).width = 32;
  lembar.getColumn(5).width = 9;
  for (let c = 6; c <= jumlahKolom; c++) {
    lembar.getColumn(c).width = 14;
    lembar.getColumn(c).numFmt = FORMAT_ANGKA;
  }
  lembar.getColumn(3).numFmt = "@";
  lembar.views = [{ state: "frozen", xSplit: 4, ySplit: barisJudul }];
}

/** "Rekapitulasi nilai per CPMK": M, rata-rata, persentase capaian, dan status per kelas dan gabungan (AB-03 s.d. AB-05). */
export function tulisRekapCpmk(buku: ExcelJS.Workbook, data: DataDokumenMk, namaLembar = "Rekap CPMK"): void {
  const lembar = buku.addWorksheet(namaLembar);
  const barisJudul = tulisKepala(lembar, "Rekapitulasi Nilai per CPMK", data, [
    `Batas nilai CPMK (T): ${teks(data.batasNilai)}. Standar minimal capaian (S): ${teks(data.standar)}%.`,
    "M: jumlah mahasiswa aktif yang memiliki nilai CPMK. Persentase capaian: persentase mahasiswa dengan nilai CPMK ≥ T.",
  ]);
  tulisJudulTabel(lembar, ["CPMK", "Bobot (%)", "Kelas", "M", "Rata-rata", "Capaian (%)", "Status"]);

  const kelasPeserta = new Map(data.peserta.map((p) => [p.id, p.kelasId]));
  for (const c of data.cpmk) {
    const milik = data.nilaiCpmk.filter((n) => n.cpmkId === c.id);
    const perKelas = data.kelas.map((k) => ({
      label: k.kodeKelas,
      rekap: hitungRekapCpmk(
        milik.filter((n) => kelasPeserta.get(n.kelasMahasiswaId) === k.id).map((n) => n.nilai),
        data.batasNilai,
        data.standar,
      ),
    }));
    for (const { label, rekap } of [...perKelas, { label: "Gabungan", rekap: c.gabungan }]) {
      const baris = lembar.addRow([
        c.kode,
        angka(c.bobot),
        label,
        rekap.jumlahMahasiswa,
        angka(rekap.rataRata),
        angka(rekap.persenCapaian),
        rekap.tercapai === null ? "Belum ada nilai" : rekap.tercapai ? "Tercapai" : "Tidak tercapai",
      ]);
      if (label === "Gabungan") baris.font = { bold: true };
    }
  }

  const lebar = [12, 10, 12, 6, 12, 12, 16];
  lebar.forEach((l, i) => (lembar.getColumn(i + 1).width = l));
  for (const c of [2, 5, 6]) lembar.getColumn(c).numFmt = FORMAT_ANGKA;
  lembar.views = [{ state: "frozen", ySplit: barisJudul }];
}

/** Dokumen bangkitan "Daftar nilai mahasiswa" (KF-PMK-16). */
export async function buatDaftarNilai(data: DataDokumenMk): Promise<Uint8Array<ArrayBuffer>> {
  const buku = bukuBaru();
  tulisDaftarNilai(buku, data);
  return tulisBuku(buku);
}

/** Dokumen bangkitan "Rekapitulasi nilai per CPMK" (KF-PMK-16). */
export async function buatRekapCpmk(data: DataDokumenMk): Promise<Uint8Array<ArrayBuffer>> {
  const buku = bukuBaru();
  tulisRekapCpmk(buku, data);
  return tulisBuku(buku);
}

/** KF-LAP-04: satu buku kerja Portofolio Mata Kuliah berisi nilai CPMK per mahasiswa dan rekap CPMK. */
export async function buatEksporXlsxMk(data: DataDokumenMk): Promise<Uint8Array<ArrayBuffer>> {
  const buku = bukuBaru();
  tulisDaftarNilai(buku, data, "Nilai CPMK per Mahasiswa");
  tulisRekapCpmk(buku, data, "Rekap CPMK");
  return tulisBuku(buku);
}

/** Menyalin isi, gaya, lebar kolom, dan tampilan satu lembar ke buku lain. */
export function salinLembar(sumber: ExcelJS.Worksheet, buku: ExcelJS.Workbook, nama: string): void {
  const tujuan = buku.addWorksheet(nama, { views: sumber.views });
  (sumber.columns ?? []).forEach((kolom, i) => {
    const k = tujuan.getColumn(i + 1);
    if (kolom.width !== undefined) k.width = kolom.width;
  });
  sumber.eachRow({ includeEmpty: true }, (baris, n) => {
    const t = tujuan.getRow(n);
    if (baris.height) t.height = baris.height;
    baris.eachCell({ includeEmpty: true }, (sel, k) => {
      const ts = t.getCell(k);
      ts.value = sel.value;
      ts.style = structuredClone(sel.style);
    });
  });
}

export async function tulisBuku(buku: ExcelJS.Workbook): Promise<Uint8Array<ArrayBuffer>> {
  const hasil = await buku.xlsx.writeBuffer();
  return new Uint8Array(hasil.slice(0));
}
