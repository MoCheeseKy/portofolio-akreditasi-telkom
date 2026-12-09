import Decimal from "decimal.js";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/server/infra/db", () => ({ prisma: {} }));

const { susunCapaian } = await import("@/server/modules/portfolios/course/assessment/attainment");

const d = (n: string) => new Decimal(n);
const kelas = [
  { id: 1, kodeKelas: "IF-48-01" },
  { id: 2, kodeKelas: "IF-48-02" },
  { id: 3, kodeKelas: "IF-48-03" },
];
const nilai = (cpmkId: number, kelasId: number, n: string) => ({ cpmkId, kelasId, nilai: d(n) });
const kosong = { jumlahMahasiswa: 0, rataRata: null, persenCapaian: null, tercapai: null };
const gabungan01 = { jumlahMahasiswa: 4, rataRata: d("72.5"), persenCapaian: d("75"), tercapai: true };

describe("susunCapaian per kelas (KF-PMK-09, 10; AB-03 s.d. AB-05)", () => {
  const baris = susunCapaian({
    cpmk: [
      { id: 10, kode: "CPMK-01", bobot: d("60"), gabungan: gabungan01 },
      { id: 11, kode: "CPMK-02", bobot: d("40"), gabungan: kosong },
    ],
    kelas,
    nilaiCpmk: [nilai(10, 1, "80"), nilai(10, 1, "50"), nilai(10, 2, "70"), nilai(10, 2, "90"), nilai(11, 1, "59.99"), nilai(11, 2, "60")],
    batasNilai: d("60"),
    standar: d("75"),
  });

  it("menghitung rata-rata dan persentase capaian per kelas dengan M kelas itu", () => {
    const [k1, k2, k3] = baris[0]!.perKelas;
    expect(k1).toMatchObject({ jumlahMahasiswa: 2, tercapai: false });
    expect(k1!.rataRata!.toString()).toBe("65");
    expect(k1!.persenCapaian!.toString()).toBe("50");
    expect(k2!.rataRata!.toString()).toBe("80");
    expect(k2!.persenCapaian!.toString()).toBe("100");
    expect(k2!.tercapai).toBe(true);
    // Kelas tanpa nilai CPMK: M = 0, belum dapat dinilai.
    expect(k3).toEqual({ jumlahMahasiswa: 0, rataRata: null, persenCapaian: null, tercapai: null });
  });

  it("memakai rekap gabungan tersimpan apa adanya (SDD 7.5)", () => {
    expect(baris[0]!.gabungan).toBe(gabungan01);
    expect(baris[1]!.gabungan).toBe(kosong);
    expect(baris.map((b) => b.kode)).toEqual(["CPMK-01", "CPMK-02"]);
  });

  it("N tepat sama dengan T dihitung mencapai (AB-04)", () => {
    const [k1, k2] = baris[1]!.perKelas;
    expect(k1!.persenCapaian!.toString()).toBe("0");
    expect(k1!.tercapai).toBe(false);
    expect(k2!.persenCapaian!.toString()).toBe("100");
  });
});
