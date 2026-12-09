import { describe, expect, it } from "vitest";

import { Decimal } from "@/lib/calculations";
import type { DataPdfPortofolioMk } from "@/server/reports/pdf/course-portfolio-data";
import { buatPdfPortofolioMk, keteranganStatus, teksAman } from "@/server/reports/pdf/course-portfolio";

const d = (n: number) => new Decimal(n);

function contoh(ubah: Partial<DataPdfPortofolioMk> = {}): DataPdfPortofolioMk {
  return {
    status: "DRAF",
    dikunciPada: null,
    pengunci: null,
    identitas: {
      kode: "IF2301",
      nama: "Sistem Informasi Manajemen",
      sks: 3,
      semesterKe: 5,
      sifat: "Wajib",
      periode: "2026/2027 Ganjil",
      kurikulum: "K2024 Kurikulum 2024",
      prodi: "S1 Informatika",
      fakultas: "Fakultas Informatika",
      koordinator: "Agus Prasetyo",
      kelas: [{ kodeKelas: "IF-48-01", pengampu: ["Agus Prasetyo"] }],
    },
    batasNilai: d(60),
    standar: d(75),
    cpmk: [
      {
        kode: "CPMK-021",
        rumusan: "Mahasiswa mampu menganalisis kebutuhan sistem ≥ standar.",
        bobot: d(40),
        cpl: ["CPL-02"],
        metodePembelajaran: ["Ceramah"],
        metodeAsesmen: ["Kuis"],
        komponen: [{ nama: "Kuis", teknik: "Kuis", bobot: d(40), indikator: "Ketepatan jawaban" }],
        gabungan: { jumlahMahasiswa: 12, rataRata: d(63.333), persenCapaian: d(58.333), tercapai: false },
      },
      {
        kode: "CPMK-023",
        rumusan: "Mahasiswa mampu mempresentasikan studi kasus.",
        bobot: d(60),
        cpl: [],
        metodePembelajaran: [],
        metodeAsesmen: [],
        komponen: [],
        gabungan: { jumlahMahasiswa: 0, rataRata: null, persenCapaian: null, tercapai: null },
      },
    ],
    analisisSingkat: "Mahasiswa kesulitan mengintegrasikan teori.",
    catatanKelas: [{ kodeKelas: "IF-48-01", catatan: "Kuis pertama terlalu sulit." }],
    cqi: [
      {
        cpmk: "CPMK-021",
        masalah: "CPMK-021 tidak tercapai",
        rencanaPerbaikan: "Tambah latihan",
        penanggungJawab: "Koordinator",
        jadwalImplementasi: "Semester depan",
      },
    ],
    cqiSebelumnya: {
      periode: "2025/2026 Ganjil",
      baris: [{ cpmk: "CPMK-021", masalah: "CPMK-021 tidak tercapai", status: "Selesai", catatan: "Latihan studi kasus ditambahkan." }],
    },
    dokumen: [{ nama: "RPS", wajib: true, dibangkitkanSistem: false, berkas: [{ namaBerkas: "rps.pdf", kelas: null }] }],
    ...ubah,
  };
}

describe("teksAman", () => {
  it("mempertahankan teks Latin dan mengganti karakter di luar WinAnsi", () => {
    expect(teksAman("Nilai ≥ 60 – “baik” · é")).toBe("Nilai >= 60 – “baik” · é");
    expect(teksAman("学生 ✓")).toBe("?? ?");
  });
});

describe("keteranganStatus", () => {
  it("mencantumkan waktu penguncian dan pengunci (KF-LAP-03)", () => {
    const teks = keteranganStatus({ status: "DIKUNCI", dikunciPada: new Date("2026-12-06T10:35:00Z"), pengunci: "Agus Prasetyo" });
    expect(teks).toContain("Dikunci");
    expect(teks).toContain("6 Desember 2026");
    expect(teks).toContain("17.35 WIB");
    expect(teks).toContain("oleh Agus Prasetyo");
  });
  it("menandai portofolio yang belum dikunci sebagai Draf", () => {
    expect(keteranganStatus({ status: "DRAF", dikunciPada: null, pengunci: null })).toContain("Draf");
  });
});

describe("buatPdfPortofolioMk", () => {
  it("membangkitkan berkas PDF untuk portofolio Draf dan Dikunci", async () => {
    for (const data of [
      contoh(),
      contoh({ status: "DIKUNCI", dikunciPada: new Date(), pengunci: "Agus Prasetyo", cqi: [], catatanKelas: [], cqiSebelumnya: null }),
    ]) {
      const isi = await buatPdfPortofolioMk(data, new Date());
      expect(Buffer.from(isi.subarray(0, 5)).toString("latin1")).toBe("%PDF-");
      expect(isi.byteLength).toBeGreaterThan(2000);
    }
  }, 20_000);
});
