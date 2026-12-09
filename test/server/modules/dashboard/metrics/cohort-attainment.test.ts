import { describe, expect, it } from "vitest";

import { daftarAngkatan, kolomCpl, kunciAngkatan, pilihPortofolioTerbaru } from "@/server/modules/dashboard/metrics/cohort-attainment";

const ganjil = new Date("2026-08-01");
const genap = new Date("2027-02-01");

describe("pilihPortofolioTerbaru (KF-LAP-06)", () => {
  it("memilih periode terbaru per kurikulum dan angkatan, lalu id terbesar bila periodenya sama", () => {
    const hasil = pilihPortofolioTerbaru([
      { id: 1, kurikulumId: 1, angkatan: 2024, mulai: ganjil },
      { id: 2, kurikulumId: 1, angkatan: 2024, mulai: genap },
      { id: 3, kurikulumId: 1, angkatan: 2023, mulai: ganjil },
      { id: 5, kurikulumId: 2, angkatan: 2024, mulai: ganjil },
      { id: 4, kurikulumId: 2, angkatan: 2024, mulai: ganjil },
    ]);
    expect(hasil.get(kunciAngkatan(1, 2024))?.id).toBe(2);
    expect(hasil.get(kunciAngkatan(1, 2023))?.id).toBe(3);
    expect(hasil.get(kunciAngkatan(2, 2024))?.id).toBe(5);
    expect(hasil.size).toBe(3);
  });
});

describe("kolomCpl", () => {
  it("memuat CPL aktif dan CPL nonaktif yang masih ada di rekap beku", () => {
    const semua = [
      { id: 1, kode: "CPL-01", aktif: true },
      { id: 2, kode: "CPL-02", aktif: false },
      { id: 3, kode: "CPL-03", aktif: false },
    ];
    expect(kolomCpl(semua, new Set([2])).map((c) => c.kode)).toEqual(["CPL-01", "CPL-02"]);
  });
});

describe("daftarAngkatan", () => {
  it("menggabungkan angkatan tanpa duplikat, terbaru lebih dulu", () => {
    expect(daftarAngkatan([2023, 2024], [2024, 2022])).toEqual([2024, 2023, 2022]);
  });
});
