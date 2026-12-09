import ExcelJS from "exceljs";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { Decimal } from "@/lib/calculations";
import { bukuBaru, salinLembar, tulisBuku } from "@/server/reports/xlsx/course-portfolio";
import { buatMatriksProdi, buatRekapNilaiCpmkProdi, tulisRekapCplProdi, type KepalaLampiranProdi } from "@/server/reports/xlsx/program-portfolio";

const kepala: KepalaLampiranProdi = {
  prodi: "S1 Sistem Informasi",
  kurikulum: "KUR-2024",
  angkatan: 2024,
  periode: "2026/2027 Ganjil",
  keadaan: "Draf, dibangkitkan Sistem dari data terkini.",
};

async function baca(isi: Uint8Array<ArrayBuffer>) {
  const buku = new ExcelJS.Workbook();
  await buku.xlsx.load(isi.buffer);
  return buku.worksheets[0]!;
}

/** Baris pertama tabel, ditandai sel "NIM" atau "Kode MK" di kolom A. */
function barisKepalaTabel(lembar: ExcelJS.Worksheet, teks: string) {
  for (let i = 1; i <= lembar.rowCount; i++) if (lembar.getCell(i, 1).value === teks) return i;
  throw new Error(`Kepala tabel ${teks} tidak ditemukan`);
}

describe("buatRekapNilaiCpmkProdi (KF-PPS-14)", () => {
  it("menulis nilai mahasiswa × CPMK, sel kosong untuk nilai yang belum ada, dan rata-rata angkatan", async () => {
    const lembar = await baca(
      await buatRekapNilaiCpmkProdi({
        kepala,
        parameter: "Standar minimal capaian (S): 75%.",
        cpmk: [
          { id: 5, kode: "CPMK-01", kodeMk: "IF2301", namaMk: "SIM", jumlahMahasiswa: 2, rataRata: new Decimal("72.5") },
          { id: 6, kode: "CPMK-02", kodeMk: "IF2301", namaMk: "SIM", jumlahMahasiswa: 1, rataRata: new Decimal("90") },
        ],
        mahasiswa: [
          { id: 1, nim: "1301240001", nama: "Ani" },
          { id: 2, nim: "1301240002", nama: "Budi" },
        ],
        nilai: new Map([
          ["1:5", new Decimal("70")],
          ["1:6", new Decimal("90")],
          ["2:5", new Decimal("75")],
        ]),
      }),
    );
    const k = barisKepalaTabel(lembar, "NIM");
    expect(lembar.getRow(k).values).toEqual([undefined, "NIM", "Nama", "IF2301 CPMK-01", "IF2301 CPMK-02"]);
    expect(lembar.getRow(k + 1).values).toEqual([undefined, "1301240001", "Ani", 70, 90]);
    expect(lembar.getCell(k + 2, 3).value).toBe(75);
    expect(lembar.getCell(k + 2, 4).value).toBeNull();
    expect(lembar.getCell(k + 3, 3).value).toBe(2);
    expect(lembar.getCell(k + 4, 2).value).toBe("Rata-rata angkatan");
    expect(lembar.getCell(k + 4, 3).value).toBe(72.5);
  });
});

describe("buatMatriksProdi (KF-PPS-14)", () => {
  it("menulis satu baris per CPMK dengan porsi per CPL dan menandai CPL nonaktif", async () => {
    const lembar = await baca(
      await buatMatriksProdi({
        kepala,
        cpl: [
          { id: 1, kode: "CPL-01", aktif: true },
          { id: 2, kode: "CPL-02", aktif: false },
        ],
        baris: [{ kodeMk: "IF2301", namaMk: "SIM", sks: 3, cpmk: [{ kode: "CPMK-01", rumusan: "Mampu ...", bobot: "40", sel: { 2: "33.33" } }] }],
      }),
    );
    const k = barisKepalaTabel(lembar, "Kode MK");
    expect(lembar.getCell(k, 8).value).toBe("CPL-02 (nonaktif)");
    expect(lembar.getRow(k + 1).values).toEqual([undefined, "IF2301", "SIM", 3, "CPMK-01", "Mampu ...", 40, undefined, 33.33]);
  });
});

describe("tulisRekapCplProdi (KF-LAP-04)", () => {
  it("menulis kontributor setiap CPL lalu baris total dengan capaian dan status", async () => {
    const buku = bukuBaru();
    tulisRekapCplProdi(buku, {
      kepala,
      parameter: "Standar minimal capaian (S): 75%.",
      cpl: [
        {
          kode: "CPL-02",
          totalSkor: new Decimal("49"),
          totalMaks: new Decimal("70"),
          persen: new Decimal("70"),
          tercapai: false,
          kontributor: [
            {
              kodeMk: "IF2301",
              namaMk: "SIM",
              kodeCpmk: "CPMK-01",
              jumlahMahasiswa: 2,
              rataRata: new Decimal("70"),
              bobotEfektif: new Decimal("70"),
              skor: new Decimal("49"),
            },
          ],
        },
        { kode: "CPL-03", totalSkor: null, totalMaks: null, persen: null, tercapai: null, kontributor: [] },
      ],
    });
    const lembar = await baca(await tulisBuku(buku));
    expect(lembar.name).toBe("Rekap CPL");
    const j = barisKepalaTabel(lembar, "CPL");
    const nilai = (r: number) => (lembar.getRow(r).values as unknown[]).slice(1);
    expect(nilai(j + 1)).toEqual(["CPL-02", "IF2301", "SIM", "CPMK-01", 2, 70, 70, 49]);
    expect(nilai(j + 2)).toEqual(["CPL-02", "", "Total", "", undefined, undefined, 70, 49, 70, "Tidak tercapai"]);
    expect(nilai(j + 3)).toEqual(["CPL-03", "", "Total", "", undefined, undefined, undefined, undefined, undefined, "Belum diukur"]);
  });
});

describe("salinLembar", () => {
  it("menyalin nilai, gaya, dan lebar kolom ke buku lain dengan nama baru", async () => {
    const asal = bukuBaru();
    const lembar = asal.addWorksheet("Asal");
    lembar.addRow(["Judul"]).font = { bold: true };
    lembar.addRow([1.5, "teks"]);
    lembar.getColumn(1).width = 20;
    const tujuan = bukuBaru();
    salinLembar(lembar, tujuan, "Salinan");
    const hasil = await baca(await tulisBuku(tujuan));
    expect(hasil.name).toBe("Salinan");
    expect(hasil.getCell("A1").value).toBe("Judul");
    expect(hasil.getCell("A1").font?.bold).toBe(true);
    expect(hasil.getCell("B2").value).toBe("teks");
    expect(hasil.getColumn(1).width).toBe(20);
  });
});
