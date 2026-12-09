import { describe, expect, it } from "vitest";

import { Decimal } from "@/lib/calculations";
import type { DataPdfPortofolioProdi } from "@/server/reports/pdf/program-portfolio-data";
import { buatPdfPortofolioProdi, keteranganStatusProdi, namaBerkasPdfProdi } from "@/server/reports/pdf/program-portfolio";

const d = (n: number) => new Decimal(n);
const mk = { id: 1, kode: "IF2301", nama: "Sistem Informasi Manajemen", sks: 3 };

function contoh(ubah: Partial<DataPdfPortofolioProdi> = {}): DataPdfPortofolioProdi {
  return {
    status: "DRAF",
    difinalkanPada: null,
    pemfinal: null,
    identitas: {
      prodi: "S1 Informatika",
      fakultas: "Fakultas Informatika",
      perguruanTinggi: "Telkom University",
      kaprodi: "Rina Kartika",
      kurikulum: "K2024 Kurikulum 2024",
      tahunPenerapan: 2024,
      angkatan: 2024,
      jumlahMahasiswa: 12,
      periode: "2026/2027 Ganjil",
    },
    cpl: [
      { kode: "CPL-01", rumusan: "Mampu menerapkan etika profesi.", aspek: "Sikap", profilLulusan: ["PL-01 Pengembang Perangkat Lunak"] },
      { kode: "CPL-02", rumusan: "Mampu menganalisis kebutuhan sistem ≥ standar.", aspek: "Keterampilan Khusus", profilLulusan: [] },
    ],
    matriks: {
      kolom: [
        { id: 1, kode: "CPL-01", aktif: true },
        { id: 2, kode: "CPL-02", aktif: true },
      ],
      baris: [{ kode: mk.kode, nama: mk.nama, sks: mk.sks, cpmk: [{ kode: "CPMK-021", sel: { 2: "100%" } }] }],
    },
    parameter: "Standar capaian 75%; pembobotan bobot CPMK; nilai mengulang: nilai terbaik.",
    rekap: [
      {
        cpl: { id: 1, kode: "CPL-01", rumusan: "Mampu menerapkan etika profesi." },
        baris: [],
        totalSkor: d(0),
        totalMaks: d(0),
        persen: null,
        tercapai: null,
      },
      {
        cpl: { id: 2, kode: "CPL-02", rumusan: "Mampu menganalisis kebutuhan sistem." },
        baris: [
          {
            cpmkId: 5,
            kodeCpmk: "CPMK-021",
            mataKuliah: mk,
            jumlahMahasiswa: 12,
            rataRata: d(74.4),
            bobotEfektif: d(100),
            skor: d(74.4),
            portofolio: [{ id: 3, jumlahMahasiswa: 12 }],
          },
        ],
        totalSkor: d(74.4),
        totalMaks: d(100),
        persen: d(74.4),
        tercapai: false,
      },
    ],
    belumDikunci: ["IF1101 Pengantar Informatika 2026/2027 Ganjil"],
    alasanPengecualian: null,
    penyebabUtama: "Latihan analisis kebutuhan kurang.",
    keteranganTambahan: null,
    cqi: [
      {
        cpl: "CPL-02",
        masalahUtama: "Capaian CPL kurang dari 75%",
        rencanaTindakan: "Tambah studi kasus",
        penanggungJawab: "Koordinator MK",
        waktuPelaksanaan: "Tahun ajaran 2027/2028",
      },
    ],
    kesimpulan: "Secara umum 0 dari 1 CPL terukur tercapai.",
    rps: [{ mataKuliah: `${mk.kode} ${mk.nama}`, portofolio: "2026/2027 Ganjil", berkas: ["rps.pdf"] }],
    dokumen: [{ nama: "Notulensi rapat evaluasi CPL", wajib: true, dibangkitkanSistem: false, berkas: ["notulen.pdf"] }],
    ...ubah,
  };
}

describe("keteranganStatusProdi (KF-LAP-03)", () => {
  it("mencantumkan waktu finalisasi dan pemfinal", () => {
    const teks = keteranganStatusProdi({ status: "FINAL", difinalkanPada: new Date("2026-12-06T10:35:00Z"), pemfinal: "Rina Kartika" });
    expect(teks).toContain("Final");
    expect(teks).toContain("6 Desember 2026");
    expect(teks).toContain("17.35 WIB");
    expect(teks).toContain("oleh Rina Kartika");
  });
  it("menandai portofolio yang belum difinalkan sebagai Draf", () => {
    expect(keteranganStatusProdi({ status: "DRAF", difinalkanPada: null, pemfinal: null })).toContain("Draf");
  });
});

describe("namaBerkasPdfProdi", () => {
  it("menambahkan penanda Draf dan mengganti karakter terlarang", () => {
    expect(namaBerkasPdfProdi(contoh())).toBe("Portofolio Program Studi S1 Informatika Angkatan 2024 2026-2027 Ganjil (Draf).pdf");
    const final = contoh({ status: "FINAL", identitas: { ...contoh().identitas, prodi: "S1 Informatika\\PJJ" } });
    expect(namaBerkasPdfProdi(final)).toBe("Portofolio Program Studi S1 Informatika-PJJ Angkatan 2024 2026-2027 Ganjil.pdf");
  });
});

describe("buatPdfPortofolioProdi (KF-LAP-02)", () => {
  it("membangkitkan berkas PDF untuk portofolio Draf dan Final", async () => {
    const final = contoh({
      status: "FINAL",
      difinalkanPada: new Date(),
      pemfinal: "Rina Kartika",
      belumDikunci: [],
      alasanPengecualian: "IF1101 belum dikunci karena dosen cuti.",
      cqi: [],
      kesimpulan: null,
    });
    for (const data of [contoh(), final]) {
      const isi = await buatPdfPortofolioProdi(data, new Date());
      expect(Buffer.from(isi.subarray(0, 5)).toString("latin1")).toBe("%PDF-");
      expect(isi.byteLength).toBeGreaterThan(2000);
    }
  }, 20_000);
});
