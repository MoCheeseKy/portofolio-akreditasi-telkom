import { describe, expect, it } from "vitest";
import { Decimal, bulatkan } from "@/lib/calculations/decimal";
import {
  hitungNilaiAkhir,
  hitungNilaiCpmk,
  hitungRekapCpmk,
  mencapaiCpmk,
  periksaBobotCpmk,
  periksaBobotKomponen,
} from "@/lib/calculations/course";

const d = (n: Decimal.Value) => new Decimal(n);
const daftar = (...n: Decimal.Value[]) => n.map(d);

describe("AB-01 periksaBobotCpmk (KF-OBE-05)", () => {
  it("valid bila jumlah bobot CPMK tepat 100", () => {
    const hasil = periksaBobotCpmk(daftar(40, 30, 30));
    expect(hasil.valid).toBe(true);
    expect(hasil.jumlah.toNumber()).toBe(100);
  });

  it("valid untuk bobot berdesimal yang berjumlah tepat 100", () => {
    expect(periksaBobotCpmk(daftar("33.33", "33.33", "33.34")).valid).toBe(true);
  });

  it("tidak valid bila jumlah bukan 100 dan melaporkan jumlahnya", () => {
    const hasil = periksaBobotCpmk(daftar(40, 30, 20));
    expect(hasil.valid).toBe(false);
    expect(hasil.jumlah.toNumber()).toBe(90);
  });

  it("tidak valid bila belum ada CPMK", () => {
    expect(periksaBobotCpmk([]).valid).toBe(false);
  });
});

describe("AB-01 periksaBobotKomponen (KF-PMK-05)", () => {
  const cpmk = [
    { id: 1, kode: "CPMK-011", bobot: d(30) },
    { id: 2, kode: "CPMK-013", bobot: d(70) },
  ];

  it("tidak ada masalah bila jumlah bobot komponen setiap CPMK sama dengan bobot CPMK", () => {
    const komponen = [
      { cpmkId: 1, bobot: d(15) },
      { cpmkId: 1, bobot: d(15) },
      { cpmkId: 2, bobot: d(30) },
      { cpmkId: 2, bobot: d(40) },
    ];
    expect(periksaBobotKomponen(cpmk, komponen)).toEqual([]);
  });

  it("melaporkan CPMK tanpa komponen dan CPMK dengan jumlah bobot berbeda", () => {
    const masalah = periksaBobotKomponen(cpmk, [{ cpmkId: 2, bobot: d(60) }]);
    expect(masalah.map((m) => [m.kodeCpmk, m.jenis, m.jumlahBobotKomponen.toNumber()])).toEqual([
      ["CPMK-011", "TANPA_KOMPONEN", 0],
      ["CPMK-013", "JUMLAH_TIDAK_SAMA", 60],
    ]);
  });
});

describe("AB-02 hitungNilaiCpmk", () => {
  it("kasus uji SDD 8.1: Tugas 1 (w 15) = 80, Tugas 2 (w 15) = 70 → 75", () => {
    const nilai = hitungNilaiCpmk([
      { nilai: d(80), bobot: d(15) },
      { nilai: d(70), bobot: d(15) },
    ]);
    expect(nilai?.toNumber()).toBe(75);
  });

  it("menimbang nilai dengan bobot komponen yang berbeda", () => {
    // (90×30 + 60×40) / 70 = 5100 / 70 = 72,857142…
    const nilai = hitungNilaiCpmk([
      { nilai: d(90), bobot: d(30) },
      { nilai: d(60), bobot: d(40) },
    ]);
    expect(nilai?.equals(d(5100).dividedBy(70))).toBe(true);
    expect(bulatkan(nilai!).toFixed(2)).toBe("72.86");
  });

  it("menerima nilai berdesimal dua angka", () => {
    expect(hitungNilaiCpmk([{ nilai: d("87.25"), bobot: d(40) }])?.toFixed(2)).toBe("87.25");
  });

  it("mengembalikan null bila tidak ada komponen", () => {
    expect(hitungNilaiCpmk([])).toBeNull();
  });

  it("mengembalikan null bila jumlah bobot komponen 0", () => {
    expect(hitungNilaiCpmk([{ nilai: d(80), bobot: d(0) }])).toBeNull();
  });
});

describe("AB-03 s.d. AB-05 hitungRekapCpmk", () => {
  const T = d(60);
  const S = d(75);

  it("menghitung rata-rata, persentase mencapai, dan status tercapai", () => {
    // 4 dari 4 mahasiswa ≥ 60 → 100% ≥ 75%
    const rekap = hitungRekapCpmk(daftar(80, 70, 65, 95), T, S);
    expect(rekap.jumlahMahasiswa).toBe(4);
    expect(rekap.rataRata?.toNumber()).toBe(77.5);
    expect(rekap.persenCapaian?.toNumber()).toBe(100);
    expect(rekap.tercapai).toBe(true);
  });

  it("status tidak tercapai bila P < S", () => {
    // 2 dari 3 mahasiswa ≥ 60 → 66,67% < 75%
    const rekap = hitungRekapCpmk(daftar(80, 59.99, 61), T, S);
    expect(bulatkan(rekap.persenCapaian!).toFixed(2)).toBe("66.67");
    expect(rekap.tercapai).toBe(false);
  });

  it("status tercapai bila P tepat sama dengan S", () => {
    // 3 dari 4 → 75% = S
    const rekap = hitungRekapCpmk(daftar(60, 70, 80, 10), T, S);
    expect(rekap.persenCapaian?.toNumber()).toBe(75);
    expect(rekap.tercapai).toBe(true);
  });

  it("kasus uji SDD 8.1: nilai tepat batas (N = T) dihitung mencapai", () => {
    expect(mencapaiCpmk(d(60), T)).toBe(true);
    expect(mencapaiCpmk(d("59.9999"), T)).toBe(false);
    expect(hitungRekapCpmk(daftar(60), T, S).persenCapaian?.toNumber()).toBe(100);
  });

  it("kasus uji SDD 8.1: tanpa mahasiswa (M = 0) tidak membagi dengan nol", () => {
    const rekap = hitungRekapCpmk([], T, S);
    expect(rekap).toEqual({ jumlahMahasiswa: 0, rataRata: null, persenCapaian: null, tercapai: null });
  });

  it("mengabaikan mahasiswa yang belum memiliki nilai CPMK", () => {
    const rekap = hitungRekapCpmk([d(80), null, d(40)], T, S);
    expect(rekap.jumlahMahasiswa).toBe(2);
    expect(rekap.rataRata?.toNumber()).toBe(60);
    expect(rekap.persenCapaian?.toNumber()).toBe(50);
  });

  it("hanya berisi null dianggap M = 0", () => {
    expect(hitungRekapCpmk([null, null], T, S).rataRata).toBeNull();
  });
});

describe("AB-06 hitungNilaiAkhir", () => {
  it("kasus uji SDD 8.1: CPMK-1 bobot 30 nilai 78, CPMK-2 bobot 70 nilai 74 → 75,2", () => {
    const na = hitungNilaiAkhir([
      { nilai: d(78), bobot: d(30) },
      { nilai: d(74), bobot: d(70) },
    ]);
    expect(na.toNumber()).toBe(75.2);
    expect(bulatkan(na).toFixed(2)).toBe("75.20");
  });

  it("presisi penuh tidak terpengaruh galat biner", () => {
    // Dengan number: 0.1 × 30 + 0.2 × 70 menghasilkan galat pembulatan biner.
    const na = hitungNilaiAkhir([
      { nilai: d("0.1"), bobot: d(30) },
      { nilai: d("0.2"), bobot: d(70) },
    ]);
    expect(na.toString()).toBe("0.17");
  });
});
