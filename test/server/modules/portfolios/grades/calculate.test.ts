import { describe, expect, it } from "vitest";

import { Decimal } from "@/lib/calculations";
import { susunHasilPortofolio } from "@/server/modules/portfolios/grades/calculate";

const d = (n: string | number) => new Decimal(n);

// CPMK 1 diukur Tugas 1 (w 15) dan Tugas 2 (w 15); CPMK 2 diukur UAS (w 70). T = 60, S = 75.
const dasar = {
  cpmkId: [1, 2],
  komponen: [
    { id: 11, cpmkId: 1, bobot: d(15) },
    { id: 12, cpmkId: 1, bobot: d(15) },
    { id: 21, cpmkId: 2, bobot: d(70) },
  ],
  batasNilai: d(60),
  standar: d(75),
};

describe("susunHasilPortofolio (SDD 8.2, AB-02 s.d. AB-05, AB-07)", () => {
  it("nilai CPMK mahasiswa sesuai kasus uji SDD 8.1: 80 dan 70 berbobot sama menjadi 75", () => {
    const hasil = susunHasilPortofolio({
      ...dasar,
      peserta: [{ id: 100, mahasiswaId: 1, aktif: true }],
      nilai: [
        { komponenId: 11, kelasMahasiswaId: 100, nilai: d(80) },
        { komponenId: 12, kelasMahasiswaId: 100, nilai: d(70) },
      ],
    });
    expect(hasil.nilaiCpmk).toHaveLength(1);
    expect(hasil.nilaiCpmk[0]).toMatchObject({ cpmkId: 1, kelasMahasiswaId: 100, mahasiswaId: 1, mencapai: true });
    expect(hasil.nilaiCpmk[0]!.nilai.toString()).toBe("75");
    // CPMK 2 belum dinilai: tidak ada baris nilai, rekap kosong tanpa membagi dengan nol.
    expect(hasil.rekap.find((r) => r.cpmkId === 2)).toEqual({ cpmkId: 2, jumlahMahasiswa: 0, rataRata: null, persenCapaian: null, tercapai: null });
  });

  it("rekap gabungan seluruh kelas: M hanya mahasiswa bernilai, nilai tepat batas mencapai", () => {
    const hasil = susunHasilPortofolio({
      ...dasar,
      peserta: [
        { id: 100, mahasiswaId: 1, aktif: true },
        { id: 200, mahasiswaId: 2, aktif: true }, // kelas paralel
        { id: 201, mahasiswaId: 3, aktif: true }, // belum dinilai
      ],
      nilai: [
        { komponenId: 21, kelasMahasiswaId: 100, nilai: d(60) },
        { komponenId: 21, kelasMahasiswaId: 200, nilai: d(50) },
      ],
    });
    const rekap = hasil.rekap.find((r) => r.cpmkId === 2)!;
    expect(rekap.jumlahMahasiswa).toBe(2);
    expect(rekap.rataRata?.toString()).toBe("55");
    expect(rekap.persenCapaian?.toString()).toBe("50");
    expect(rekap.tercapai).toBe(false);
    expect(hasil.nilaiCpmk.map((n) => [n.mahasiswaId, n.mencapai])).toEqual([
      [1, true],
      [2, false],
    ]);
  });

  it("peserta mundur tidak dihitung (AB-07) dan mahasiswa ganda hanya dihitung sekali", () => {
    const hasil = susunHasilPortofolio({
      ...dasar,
      peserta: [
        { id: 100, mahasiswaId: 1, aktif: false },
        { id: 200, mahasiswaId: 2, aktif: true },
        { id: 300, mahasiswaId: 2, aktif: true },
      ],
      nilai: [
        { komponenId: 21, kelasMahasiswaId: 100, nilai: d(90) },
        { komponenId: 21, kelasMahasiswaId: 200, nilai: d(70) },
        { komponenId: 21, kelasMahasiswaId: 300, nilai: d(10) },
      ],
    });
    expect(hasil.nilaiCpmk.map((n) => n.kelasMahasiswaId)).toEqual([200]);
    expect(hasil.rekap.find((r) => r.cpmkId === 2)?.rataRata?.toString()).toBe("70");
  });

  it("nilai CPMK memakai komponen yang sudah dinilai saja dan presisi penuh", () => {
    const hasil = susunHasilPortofolio({
      ...dasar,
      komponen: [...dasar.komponen, { id: 13, cpmkId: 1, bobot: d(10) }],
      peserta: [{ id: 100, mahasiswaId: 1, aktif: true }],
      nilai: [
        { komponenId: 11, kelasMahasiswaId: 100, nilai: d(70) },
        { komponenId: 13, kelasMahasiswaId: 100, nilai: d(60) },
      ],
    });
    // (70·15 + 60·10) / 25 = 66
    expect(hasil.nilaiCpmk[0]!.nilai.toString()).toBe("66");
  });
});
