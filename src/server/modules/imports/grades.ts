import "server-only";
import ExcelJS from "exceljs";

import { KOLOM_NAMA, KOLOM_NIM } from "@/lib/imports/grades";
import { labelPeriode } from "@/lib/format/periods";
import type { ambilTabelNilai } from "@/server/modules/portfolios/grades/class-grades";

/*
 * Templat impor nilai satu kelas (KF-PMK-08, SRS 9.2), dibangkitkan dari rencana penilaian: kolom nim, nama,
 * lalu satu kolom per komponen sesuai urutan rencana. Baris berisi peserta aktif beserta nilai tersimpan
 * (keputusan pemilik produk, 6 Desember 2026). Lembar pertama dibaca kembali oleh `bacaBerkas`.
 */

type TabelNilai = NonNullable<Awaited<ReturnType<typeof ambilTabelNilai>>>;

export const namaBerkasTemplatNilai = (data: TabelNilai) =>
  `nilai-${data.mataKuliah.kode}-${data.kelas.kodeKelas}.xlsx`.replace(/[^\w.-]+/g, "_");

export async function buatTemplatNilai(data: TabelNilai): Promise<Uint8Array<ArrayBuffer>> {
  const buku = new ExcelJS.Workbook();
  buku.creator = "Portofolio Capaian Pembelajaran";

  const lembar = buku.addWorksheet("Nilai", { views: [{ state: "frozen", xSplit: 2, ySplit: 1 }] });
  lembar.columns = [
    { header: KOLOM_NIM, key: KOLOM_NIM, width: 16, style: { numFmt: "@" } },
    { header: KOLOM_NAMA, key: KOLOM_NAMA, width: 32 },
    ...data.komponen.map((k) => ({ header: k.nama, key: `k${k.id}`, width: Math.max(12, k.nama.length + 4), style: { numFmt: "0.##" } })),
  ];
  lembar.getRow(1).font = { bold: true };

  const nilai = new Map(data.nilai.map((n) => [`${n.kelasMahasiswaId}:${n.komponenPenilaianId}`, n.nilai]));
  const aktif = data.kelasMahasiswa.filter((p) => p.status === "AKTIF");
  for (const p of aktif) {
    const baris: Record<string, string | number> = { [KOLOM_NIM]: p.mahasiswa.nim, [KOLOM_NAMA]: p.mahasiswa.nama };
    for (const k of data.komponen) {
      // Sel lembar kerja hanya menerima number; numeric(5,2) terwakili tepat oleh double.
      const n = nilai.get(`${p.id}:${k.id}`);
      if (n !== undefined) baris[`k${k.id}`] = n.toNumber();
    }
    lembar.addRow(baris);
  }

  // Validasi data lembar kerja: 0–100 (dua desimal tetap diperiksa Sistem saat impor).
  const kolomAkhir = 2 + data.komponen.length;
  for (let r = 2; r <= Math.max(aktif.length, 1) + 1; r++) {
    for (let c = 3; c <= kolomAkhir; c++) {
      lembar.getCell(r, c).dataValidation = {
        type: "decimal",
        operator: "between",
        allowBlank: true,
        formulae: [0, 100],
        showErrorMessage: true,
        errorTitle: "Nilai tidak valid",
        error: "Nilai harus di antara 0 dan 100.",
      };
    }
  }

  const petunjuk = buku.addWorksheet("Petunjuk");
  petunjuk.columns = [
    { header: "Komponen (judul kolom)", key: "komponen", width: 32 },
    { header: "CPMK", key: "cpmk", width: 12 },
    { header: "Bobot (%)", key: "bobot", width: 10 },
  ];
  petunjuk.getRow(1).font = { bold: true };
  for (const k of data.komponen) {
    petunjuk.addRow({ komponen: k.nama, cpmk: k.cpmk.kode, bobot: k.bobot.toString().replace(".", ",") });
  }
  petunjuk.addRow({});
  const keterangan = [
    `${data.mataKuliah.kode} ${data.mataKuliah.nama} · Kelas ${data.kelas.kodeKelas} · ${labelPeriode(data.keadaan.periode)}.`,
    "Isi nilai 0–100 dengan paling banyak dua angka di belakang koma pada lembar Nilai, tanpa mengubah judul kolom dan NIM.",
    "Sel kosong tidak mengubah nilai yang sudah tersimpan. Untuk menghapus nilai, kosongkan selnya pada tabel nilai di Sistem.",
    "Kolom komponen yang tidak diperlukan boleh dihapus; komponen itu tidak berubah.",
    "Setelah diimpor, nilai tampil sebagai perubahan pada tabel nilai dan baru tersimpan setelah Anda menekan Simpan.",
    "Bila ada baris yang salah, tidak ada nilai yang dimuat; perbaiki baris yang disebutkan lalu impor ulang.",
  ];
  for (const k of keterangan) petunjuk.addRow({ komponen: k });

  const hasil = await buku.xlsx.writeBuffer();
  return new Uint8Array(hasil.slice(0));
}
