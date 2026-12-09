import { describe, expect, it } from "vitest";
import { Decimal, bulatkan } from "@/lib/calculations/decimal";
import { gabungRataRata, hitungBobotEfektif, hitungCapaianCpl, hitungSkorKontributor } from "@/lib/calculations/program";

const d = (n: Decimal.Value) => new Decimal(n);
const S = d(75);

describe("AB-09 gabungRataRata", () => {
  it("menggabungkan rata-rata tertimbang jumlah mahasiswa", () => {
    // (80×10 + 60×30) / 40 = 65
    const hasil = gabungRataRata([
      { jumlahMahasiswa: 10, rataRata: d(80) },
      { jumlahMahasiswa: 30, rataRata: d(60) },
    ]);
    expect(hasil.jumlahMahasiswa).toBe(40);
    expect(hasil.rataRata?.toNumber()).toBe(65);
  });

  it("satu bagian menghasilkan rata-rata yang sama", () => {
    expect(gabungRataRata([{ jumlahMahasiswa: 4, rataRata: d("87.5") }]).rataRata?.toNumber()).toBe(87.5);
  });

  it("tanpa mahasiswa menghasilkan null", () => {
    expect(gabungRataRata([])).toEqual({ jumlahMahasiswa: 0, rataRata: null });
    expect(gabungRataRata([{ jumlahMahasiswa: 0, rataRata: d(0) }]).rataRata).toBeNull();
  });
});

describe("AB-10 hitungBobotEfektif", () => {
  it("kasus uji SDD 8.1: bobot 40, SKS 3, porsi 50 → BOBOT 20; BOBOT_SKS 60", () => {
    expect(hitungBobotEfektif(d(40), 3, "BOBOT", d(50)).toNumber()).toBe(20);
    expect(hitungBobotEfektif(d(40), 3, "BOBOT_SKS", d(50)).toNumber()).toBe(60);
  });

  it("kasus uji SDD 8.1: bobot 40, SKS 3, porsi 100 → BOBOT 40; BOBOT_SKS 120", () => {
    expect(hitungBobotEfektif(d(40), 3, "BOBOT", d(100)).toNumber()).toBe(40);
    expect(hitungBobotEfektif(d(40), 3, "BOBOT_SKS", d(100)).toNumber()).toBe(120);
  });

  it("skor terbobot = rata-rata × e / 100", () => {
    expect(hitungSkorKontributor(d("87.5"), d(40)).toNumber()).toBe(35);
  });
});

describe("AB-11 dan AB-12 hitungCapaianCpl", () => {
  it("kasus uji SDD 8.1 / SRS 7.4: CPL-02 = 70%, belum tercapai", () => {
    const hasil = hitungCapaianCpl(
      [
        { rataRata: d("87.5"), bobotEfektif: d(40) },
        { rataRata: d("66.67"), bobotEfektif: d(30) },
        { rataRata: d(50), bobotEfektif: d(30) },
      ],
      S,
    );
    expect(hasil.skor.map((s) => bulatkan(s!).toFixed(2))).toEqual(["35.00", "20.00", "15.00"]);
    expect(bulatkan(hasil.totalSkor).toFixed(2)).toBe("70.00");
    expect(hasil.totalMaks.toNumber()).toBe(100);
    expect(bulatkan(hasil.persen!).toFixed(2)).toBe("70.00");
    expect(hasil.tercapai).toBe(false);
  });

  it("CPL-02 dengan rata-rata presisi penuh 200/3 menghasilkan tepat 70", () => {
    const hasil = hitungCapaianCpl(
      [
        { rataRata: d("87.5"), bobotEfektif: d(40) },
        { rataRata: d(200).dividedBy(3), bobotEfektif: d(30) },
        { rataRata: d(50), bobotEfektif: d(30) },
      ],
      S,
    );
    expect(hasil.persen?.toDecimalPlaces(10).toNumber()).toBe(70);
  });

  it("bobot efektif dari porsi dan SKS dipakai sebagai skor maksimum", () => {
    // Dua MK berbeda SKS dengan BOBOT_SKS: e = 40×3 = 120 dan 60×2×50/100 = 60
    const hasil = hitungCapaianCpl(
      [
        { rataRata: d(80), bobotEfektif: hitungBobotEfektif(d(40), 3, "BOBOT_SKS", d(100)) },
        { rataRata: d(70), bobotEfektif: hitungBobotEfektif(d(60), 2, "BOBOT_SKS", d(50)) },
      ],
      S,
    );
    // skor = 96 + 42 = 138; maks = 180; 76,67%
    expect(hasil.totalSkor.toNumber()).toBe(138);
    expect(hasil.totalMaks.toNumber()).toBe(180);
    expect(bulatkan(hasil.persen!).toFixed(2)).toBe("76.67");
    expect(hasil.tercapai).toBe(true);
  });

  it("tercapai bila persen tepat sama dengan S", () => {
    expect(hitungCapaianCpl([{ rataRata: d(75), bobotEfektif: d(100) }], S).tercapai).toBe(true);
  });

  it("kasus uji SDD 8.1: CPL tanpa kontributor berstatus belum diukur", () => {
    const hasil = hitungCapaianCpl([], S);
    expect(hasil.persen).toBeNull();
    expect(hasil.tercapai).toBeNull();
    expect(hasil.totalMaks.toNumber()).toBe(0);
  });

  it("kontributor tanpa data tidak dihitung; bila semuanya tanpa data, belum diukur", () => {
    const sebagian = hitungCapaianCpl(
      [
        { rataRata: d(80), bobotEfektif: d(40) },
        { rataRata: null, bobotEfektif: d(60) },
      ],
      S,
    );
    expect(sebagian.skor[1]).toBeNull();
    expect(sebagian.totalMaks.toNumber()).toBe(40);
    expect(sebagian.persen?.toNumber()).toBe(80);

    const kosong = hitungCapaianCpl([{ rataRata: null, bobotEfektif: d(60) }], S);
    expect(kosong.persen).toBeNull();
    expect(kosong.tercapai).toBeNull();
  });
});
