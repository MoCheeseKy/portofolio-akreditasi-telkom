import "server-only";
import ExcelJS from "exceljs";

import { JENIS_IMPOR, type JenisImpor } from "@/lib/imports/types";
import { susunTabel, uraiCsv, type TabelImpor } from "@/lib/imports/table";
import { GalatLayanan } from "@/server/shared/errors";

/*
 * Membaca berkas impor XLSX/CSV dan membangkitkan templatnya (SRS 9.2, KF-DI-03).
 */

type NilaiSel = ExcelJS.CellValue | ExcelJS.CellFormulaValue["result"];

/** Teks dari satu sel XLSX. Tanggal ditulis YYYY-MM-DD; galat rumus dianggap kosong. */
function teksSel(nilai: NilaiSel): string {
  if (nilai === null || nilai === undefined) return "";
  if (typeof nilai === "string") return nilai;
  if (typeof nilai === "number" || typeof nilai === "boolean") return String(nilai);
  if (nilai instanceof Date) return nilai.toISOString().slice(0, 10);
  if ("richText" in nilai) return nilai.richText.map((r) => r.text).join("");
  if ("hyperlink" in nilai) return nilai.text;
  if ("result" in nilai) return teksSel(nilai.result);
  return "";
}

const PESAN_BERKAS_RUSAK =
  "Berkas tidak dapat dibaca. Pastikan berkas berformat XLSX atau CSV dan dibuat dari templat Sistem, lalu unggah ulang.";

/** Lembar kerja pertama berkas XLSX, atau isi CSV (UTF-8), menjadi tabel berjudul kolom. */
export async function bacaBerkas(namaBerkas: string, isi: ArrayBuffer): Promise<TabelImpor> {
  const ekstensi = namaBerkas.toLowerCase().split(".").pop();
  if (ekstensi === "csv") {
    return susunTabel(uraiCsv(new TextDecoder("utf-8").decode(isi)));
  }
  if (ekstensi !== "xlsx") {
    throw new GalatLayanan("FORMAT_BERKAS", "Format berkas tidak didukung. Unggah berkas .xlsx atau .csv sesuai templat.");
  }

  const buku = new ExcelJS.Workbook();
  try {
    await buku.xlsx.load(Buffer.from(isi) as unknown as ExcelJS.Buffer);
  } catch {
    throw new GalatLayanan("FORMAT_BERKAS", PESAN_BERKAS_RUSAK);
  }
  const lembar = buku.worksheets[0];
  if (!lembar) throw new GalatLayanan("FORMAT_BERKAS", PESAN_BERKAS_RUSAK);

  const sel: string[][] = [];
  lembar.eachRow({ includeEmpty: true }, (baris, nomor) => {
    const nilai: string[] = [];
    baris.eachCell({ includeEmpty: true }, (s, kolom) => {
      nilai[kolom - 1] = teksSel(s.value);
    });
    sel[nomor - 1] = Array.from(nilai, (n) => n ?? "");
  });
  return susunTabel(Array.from(sel, (b) => b ?? []));
}

/**
 * Templat XLSX: lembar "Data" berisi judul kolom (sel berformat teks agar NIM dan kode tidak
 * kehilangan angka nol di depan) dan lembar "Petunjuk" berisi arti setiap kolom.
 */
export async function buatTemplat(jenis: JenisImpor): Promise<Uint8Array<ArrayBuffer>> {
  const definisi = JENIS_IMPOR[jenis];
  const buku = new ExcelJS.Workbook();
  buku.creator = "Portofolio Capaian Pembelajaran";

  const data = buku.addWorksheet("Data", { views: [{ state: "frozen", ySplit: 1 }] });
  data.columns = definisi.kolom.map((k) => ({ header: k.nama, key: k.nama, width: Math.max(14, k.nama.length + 4), style: { numFmt: "@" } }));
  data.getRow(1).font = { bold: true };

  const petunjuk = buku.addWorksheet("Petunjuk");
  petunjuk.columns = [
    { header: "Kolom", key: "kolom", width: 18 },
    { header: "Status", key: "status", width: 10 },
    { header: "Keterangan", key: "keterangan", width: 100 },
  ];
  petunjuk.getRow(1).font = { bold: true };
  for (const k of definisi.kolom) {
    petunjuk.addRow({ kolom: k.nama, status: k.wajib ? "Wajib" : "Opsional", keterangan: k.keterangan });
  }
  petunjuk.addRow({});
  petunjuk.addRow({
    keterangan:
      "Isi data mulai baris 2 pada lembar Data tanpa mengubah judul kolom. Baris yang valid disimpan; baris yang gagal ditampilkan beserta alasannya.",
  });

  const hasil = await buku.xlsx.writeBuffer();
  return new Uint8Array(hasil.slice(0));
}
