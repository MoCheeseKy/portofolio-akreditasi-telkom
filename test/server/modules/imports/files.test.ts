import ExcelJS from "exceljs";
import { describe, expect, it } from "vitest";

import { JENIS_IMPOR } from "@/lib/imports/types";
import { GalatLayanan } from "@/server/shared/errors";
import { bacaBerkas, buatTemplat } from "@/server/modules/imports/files";

/** Mengisi lembar Data templat seperti pengguna di Excel, lalu menyimpannya kembali. */
async function isiTemplat(isi: Uint8Array, baris: ExcelJS.CellValue[][]): Promise<ArrayBuffer> {
  const buku = new ExcelJS.Workbook();
  await buku.xlsx.load(Buffer.from(isi) as unknown as ExcelJS.Buffer);
  const lembar = buku.getWorksheet("Data")!;
  for (const b of baris) lembar.addRow(b);
  const hasil = await buku.xlsx.writeBuffer();
  return new Uint8Array(hasil).buffer;
}

describe("templat dan pembacaan XLSX impor (KF-DI-03)", () => {
  it("templat memuat kolom sesuai SRS 9.2 dan lembar petunjuk", async () => {
    const buku = new ExcelJS.Workbook();
    await buku.xlsx.load(Buffer.from(await buatTemplat("mahasiswa")) as unknown as ExcelJS.Buffer);
    const judul = (buku.getWorksheet("Data")!.getRow(1).values as ExcelJS.CellValue[]).slice(1);
    expect(judul).toEqual(JENIS_IMPOR.mahasiswa.kolom.map((k) => k.nama));
    expect(buku.getWorksheet("Petunjuk")!.rowCount).toBeGreaterThan(JENIS_IMPOR.mahasiswa.kolom.length);
  });

  it("membaca templat yang diisi: angka, teks kaya, hasil rumus, dan baris kosong", async () => {
    const berkas = await isiTemplat(await buatTemplat("mahasiswa"), [
      [1301259001, "Putri", "S1-IF", "IF-2024", 2025],
      [],
      ["1301259002", { richText: [{ text: "Bu" }, { text: "di" }] }, "S1-IF", "IF-2024", { formula: "2020+5", result: 2025 }],
    ]);
    const tabel = await bacaBerkas("Mahasiswa.XLSX", berkas);
    expect(tabel.kolom).toEqual(["nim", "nama", "kode_prodi", "kode_kurikulum", "angkatan"]);
    expect(tabel.baris).toEqual([
      { nomor: 2, isi: { nim: "1301259001", nama: "Putri", kode_prodi: "S1-IF", kode_kurikulum: "IF-2024", angkatan: "2025" } },
      { nomor: 4, isi: { nim: "1301259002", nama: "Budi", kode_prodi: "S1-IF", kode_kurikulum: "IF-2024", angkatan: "2025" } },
    ]);
  });

  it("menolak berkas rusak dan format lain dengan pesan yang dapat ditindaklanjuti", async () => {
    await expect(bacaBerkas("data.xlsx", new TextEncoder().encode("bukan xlsx").buffer)).rejects.toBeInstanceOf(GalatLayanan);
    await expect(bacaBerkas("data.xls", new ArrayBuffer(0))).rejects.toThrow("Format berkas tidak didukung");
  });
});
