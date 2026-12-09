import ExcelJS from "exceljs";
import { describe, expect, it } from "vitest";

import { Decimal } from "@/lib/calculations";
import { buatDaftarNilai, buatEksporXlsxMk, buatRekapCpmk, keteranganKeadaan, namaBerkasBangkitan, type DataDokumenMk } from "@/server/reports/xlsx/course-portfolio";

const d = (n: string) => new Decimal(n);
const data: DataDokumenMk = {
  mataKuliah: { kode: "IF2301", nama: "Sistem Informasi Manajemen" },
  periode: { tahunAjaran: "2026/2027", semester: "GANJIL" },
  batasNilai: d("60"),
  standar: d("75"),
  dikunciPada: new Date("2026-12-06T03:00:00Z"),
  dicetakPada: new Date("2026-12-06T03:00:00Z"),
  cpmk: [
    { id: 1, kode: "CPMK-01", bobot: d("60"), gabungan: { jumlahMahasiswa: 2, rataRata: d("70"), persenCapaian: d("50"), tercapai: false } },
    { id: 2, kode: "CPMK-02", bobot: d("40"), gabungan: { jumlahMahasiswa: 2, rataRata: d("88"), persenCapaian: d("100"), tercapai: true } },
  ],
  komponen: [
    { id: 11, nama: "Kuis", cpmkId: 1, bobot: d("60") },
    { id: 12, nama: "UTS", cpmkId: 2, bobot: d("40") },
  ],
  kelas: [
    { id: 1, kodeKelas: "IF-48-01" },
    { id: 2, kodeKelas: "IF-48-02" },
  ],
  peserta: [
    { id: 102, kelasId: 2, nim: "1301240002", nama: "Budi", aktif: true },
    { id: 101, kelasId: 1, nim: "1301240001", nama: "Ani", aktif: true },
    { id: 103, kelasId: 1, nim: "1301240003", nama: "Citra", aktif: false },
  ],
  nilaiKomponen: [
    { kelasMahasiswaId: 101, komponenId: 11, nilai: d("80") },
    { kelasMahasiswaId: 101, komponenId: 12, nilai: d("86") },
    { kelasMahasiswaId: 102, komponenId: 11, nilai: d("59.99") },
    { kelasMahasiswaId: 102, komponenId: 12, nilai: d("90") },
    { kelasMahasiswaId: 103, komponenId: 11, nilai: d("40") },
  ],
  nilaiCpmk: [
    { kelasMahasiswaId: 101, cpmkId: 1, nilai: d("80") },
    { kelasMahasiswaId: 101, cpmkId: 2, nilai: d("86") },
    { kelasMahasiswaId: 102, cpmkId: 1, nilai: d("59.99") },
    { kelasMahasiswaId: 102, cpmkId: 2, nilai: d("90") },
  ],
};

async function baca(isi: Uint8Array) {
  const buku = new ExcelJS.Workbook();
  await buku.xlsx.load(isi.buffer as ArrayBuffer);
  const lembar = buku.worksheets[0]!;
  const baris: unknown[][] = [];
  lembar.eachRow((r) => baris.push((r.values as unknown[]).slice(1)));
  return baris;
}

describe("dokumen bangkitan XLSX (KF-PMK-16)", () => {
  it("daftar nilai: urut kelas lalu NIM, nilai komponen, nilai CPMK, dan nilai akhir AB-06", async () => {
    const baris = await baca(await buatDaftarNilai(data));
    const judul = baris.findIndex((b) => b[0] === "No");
    expect(baris[judul]).toEqual([
      "No",
      "Kelas",
      "NIM",
      "Nama",
      "Status",
      "Kuis (CPMK-01, 60%)",
      "UTS (CPMK-02, 40%)",
      "Nilai CPMK-01",
      "Nilai CPMK-02",
      "Nilai akhir",
    ]);
    // Ani: 80·0,6 + 86·0,4 = 82,4. Citra mundur: nilai komponen tampil, tanpa nilai CPMK dan nilai akhir.
    expect(baris[judul + 1]).toEqual([1, "IF-48-01", "1301240001", "Ani", "Aktif", 80, 86, 80, 86, 82.4]);
    expect(baris[judul + 2]!.slice(0, 6)).toEqual([2, "IF-48-01", "1301240003", "Citra", "Mundur", 40]);
    expect(baris[judul + 2]!.slice(7).filter((v) => v !== null && v !== undefined)).toEqual([]);
    expect(baris[judul + 3]).toEqual([3, "IF-48-02", "1301240002", "Budi", "Aktif", 59.99, 90, 59.99, 90, 71.99]);
  });

  it("rekap CPMK: per kelas dihitung ulang, gabungan dari salinan beku", async () => {
    const baris = await baca(await buatRekapCpmk(data));
    const judul = baris.findIndex((b) => b[0] === "CPMK");
    expect(baris.slice(judul + 1, judul + 4)).toEqual([
      ["CPMK-01", 60, "IF-48-01", 1, 80, 100, "Tercapai"],
      ["CPMK-01", 60, "IF-48-02", 1, 59.99, 0, "Tidak tercapai"],
      ["CPMK-01", 60, "Gabungan", 2, 70, 50, "Tidak tercapai"],
    ]);
    expect(baris[judul + 6]).toEqual(["CPMK-02", 40, "Gabungan", 2, 88, 100, "Tercapai"]);
  });

  it("ekspor XLSX (KF-LAP-04): satu buku berisi lembar nilai CPMK per mahasiswa dan rekap CPMK", async () => {
    const buku = new ExcelJS.Workbook();
    await buku.xlsx.load((await buatEksporXlsxMk(data)).buffer as ArrayBuffer);
    expect(buku.worksheets.map((l) => l.name)).toEqual(["Nilai CPMK per Mahasiswa", "Rekap CPMK"]);
  });

  it("keterangan keadaan membedakan bangkitan penguncian, ekspor dari salinan beku, dan Draf", () => {
    expect(keteranganKeadaan(data)).toMatch(/^Dibangkitkan Sistem saat portofolio dikunci, 6 Desember 2026/);
    expect(keteranganKeadaan({ ...data, dicetakPada: new Date("2026-12-07T03:00:00Z") })).toMatch(
      /^Disusun Sistem pada 7 Desember 2026.*dari salinan beku saat portofolio dikunci, 6 Desember 2026/,
    );
    expect(keteranganKeadaan({ dikunciPada: null, dicetakPada: new Date("2026-12-07T03:00:00Z") })).toMatch(
      /^Draf, disusun Sistem dari data terkini/,
    );
  });

  it("nama berkas aman untuk sistem berkas", () => {
    expect(namaBerkasBangkitan("Daftar Nilai", "IF2301", "2026/2027 Ganjil")).toBe("Daftar Nilai IF2301 2026-2027 Ganjil.xlsx");
    expect(namaBerkasBangkitan("Portofolio Mata Kuliah", "IF2301", "2026/2027 Ganjil", "pdf")).toBe(
      "Portofolio Mata Kuliah IF2301 2026-2027 Ganjil.pdf",
    );
  });
});
