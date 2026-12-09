import Decimal from "decimal.js";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/server/infra/db", () => ({ prisma: {} }));

const { bacaParameterFinal, bulatkanPresisiSimpan, susunRekapBeku, susunRekapCpl } = await import("@/server/modules/portfolios/program/recap");
type Masukan = Parameters<typeof susunRekapCpl>[0];

const d = (n: string) => new Decimal(n);
const mk = (id: number, sks = 3) => ({ id, kode: `MK-${id}`, nama: `Mata Kuliah ${id}`, sks });
const cpmk = (id: number, mkId: number, aktif = true, sks = 3) => ({ id, kode: `CPMK-${id}`, aktif, mataKuliah: mk(mkId, sks) });
const awal = new Date("2025-08-01");
const akhir = new Date("2026-08-01");
/** Nilai sejumlah mahasiswa untuk satu CPMK pada satu portofolio. */
const nilai = (cpmkId: number, portofolioMkId: number, bobot: string, daftar: string[], mulai = akhir, mhsAwal = 1) =>
  daftar.map((n, i) => ({ mahasiswaId: mhsAwal + i, cpmkId, portofolioMkId, mulai, kodeBeku: `B-${cpmkId}`, bobotBeku: d(bobot), nilai: d(n) }));

const dasar: Masukan = {
  cpl: [{ id: 2, kode: "CPL-02", rumusan: "Rumusan CPL-02" }],
  tautan: [10, 11, 12].map((cpmkId) => ({ cplId: 2, cpmkId, porsi: d("100") })),
  cpmk: [cpmk(10, 1), cpmk(11, 2), cpmk(12, 3)],
  // SRS 7.4: rata-rata 87,5; 66,67; 50 dengan bobot 40; 30; 30.
  nilai: [...nilai(10, 100, "40", ["85", "90"]), ...nilai(11, 101, "30", ["66.67"]), ...nilai(12, 102, "30", ["40", "60"])],
  metode: "BOBOT",
  standar: d("75"),
};

describe("susunRekapCpl (KF-PPS-05, 06; AB-09 s.d. AB-12)", () => {
  it("menghasilkan contoh CPL-02 SRS 7.4: total 70 dari 100, 70%, belum tercapai", () => {
    const [r] = susunRekapCpl(dasar);
    expect(r.baris.map((b) => [b.kodeCpmk, b.rataRata?.toString(), b.skor?.toString(), b.bobotEfektif?.toString()])).toEqual([
      ["B-10", "87.5", "35", "40"],
      ["B-11", "66.67", "20.001", "30"],
      ["B-12", "50", "15", "30"],
    ]);
    expect(r.totalMaks.toString()).toBe("100");
    expect(r.persen?.toFixed(2)).toBe("70.00");
    expect(r.tercapai).toBe(false);
  });

  it("menggabungkan portofolio beberapa periode tertimbang jumlah mahasiswa dengan bobot beku terbaru", () => {
    const [r] = susunRekapCpl({
      ...dasar,
      tautan: [{ cplId: 2, cpmkId: 10, porsi: d("100") }],
      nilai: [...nilai(10, 90, "50", ["60"], awal, 1), ...nilai(10, 100, "40", ["90", "90", "90"], akhir, 2)],
    });
    expect(r.baris[0].rataRata?.toString()).toBe("82.5");
    expect(r.baris[0].jumlahMahasiswa).toBe(4);
    expect(r.baris[0].bobotEfektif?.toString()).toBe("40");
    expect(r.baris[0].portofolio).toEqual([
      { id: 100, jumlahMahasiswa: 3 },
      { id: 90, jumlahMahasiswa: 1 },
    ]);
    expect(r.persen?.toString()).toBe("82.5");
    expect(r.tercapai).toBe(true);
  });

  it("memakai SKS dan porsi pada bobot efektif (AB-10)", () => {
    const [r] = susunRekapCpl({ ...dasar, tautan: [{ cplId: 2, cpmkId: 10, porsi: d("50") }], metode: "BOBOT_SKS" });
    expect(r.baris[0].bobotEfektif?.toString()).toBe("60");
    expect(r.baris[0].skor?.toString()).toBe("52.5");
  });

  it("menampilkan CPMK aktif tanpa data tanpa ikut dihitung, dan menyembunyikan CPMK nonaktif tanpa data", () => {
    const [r] = susunRekapCpl({
      ...dasar,
      tautan: [10, 13, 14].map((cpmkId) => ({ cplId: 2, cpmkId, porsi: d("100") })),
      cpmk: [cpmk(10, 1), cpmk(13, 4), cpmk(14, 5, false)],
    });
    expect(r.baris.map((b) => b.cpmkId)).toEqual([10, 13]);
    expect(r.baris[1]).toMatchObject({ rataRata: null, skor: null, bobotEfektif: null, jumlahMahasiswa: 0, kodeCpmk: "CPMK-13" });
    expect(r.totalMaks.toString()).toBe("40");
    expect(r.persen?.toString()).toBe("87.5");
  });

  it("berstatus belum diukur bila tidak ada kontributor berdata", () => {
    const [r] = susunRekapCpl({ ...dasar, nilai: [] });
    expect(r.baris).toHaveLength(3);
    expect(r.persen).toBeNull();
    expect(r.tercapai).toBeNull();
  });

  it("CPL tanpa keterkaitan disetujui tetap tampil dengan status belum diukur", () => {
    const hasil = susunRekapCpl({ ...dasar, cpl: [...dasar.cpl, { id: 3, kode: "CPL-03", rumusan: "Rumusan CPL-03" }] });
    expect(hasil[1]).toMatchObject({ baris: [], persen: null, tercapai: null });
  });
});

describe("susunRekapBeku (KF-HIT-05)", () => {
  it("menyusun rekap dari salinan beku dengan baris berurutan menurut mata kuliah lalu CPMK", () => {
    const [r] = susunRekapBeku(
      [{ cpl: { id: 2, kode: "CPL-02", rumusan: "R" }, totalSkor: d("74.4"), totalMaks: d("100"), persen: d("74.4"), tercapai: false }],
      [
        {
          cplId: 2,
          cpmkId: 7,
          kodeCpmk: "CPMK-024",
          mataKuliah: mk(3),
          jumlahMahasiswa: 12,
          rataRata: d("75.5"),
          bobotEfektif: d("30"),
          skor: d("22.65"),
        },
        {
          cplId: 2,
          cpmkId: 5,
          kodeCpmk: "CPMK-021",
          mataKuliah: mk(3),
          jumlahMahasiswa: 12,
          rataRata: d("73.5"),
          bobotEfektif: d("40"),
          skor: d("29.4"),
        },
        { cplId: 9, cpmkId: 8, kodeCpmk: "CPMK-099", mataKuliah: mk(1), jumlahMahasiswa: null, rataRata: null, bobotEfektif: null, skor: null },
      ],
    );
    expect(r.baris.map((b) => b.kodeCpmk)).toEqual(["CPMK-021", "CPMK-024"]);
    expect(r.persen?.toString()).toBe("74.4");
    expect(r.tercapai).toBe(false);
  });

  it("menjadikan CPL tanpa data berjumlah nol dan belum diukur", () => {
    const [r] = susunRekapBeku(
      [{ cpl: { id: 1, kode: "CPL-01", rumusan: "R" }, totalSkor: null, totalMaks: null, persen: null, tercapai: null }],
      [{ cplId: 1, cpmkId: 3, kodeCpmk: "CPMK-011", mataKuliah: mk(1), jumlahMahasiswa: null, rataRata: null, bobotEfektif: null, skor: null }],
    );
    expect(r.baris[0].jumlahMahasiswa).toBe(0);
    expect(r.totalMaks.isZero()).toBe(true);
    expect(r.tercapai).toBeNull();
  });
});

describe("bulatkanPresisiSimpan (rekap Draf sama dengan salinan beku)", () => {
  // Rata-rata 61,74995 dan skor 43,224965: tanpa pembulatan 4 desimal tampil 43,22, salinan beku tampil 43,23.
  const masukan: Masukan = {
    cpl: [{ id: 1, kode: "CPL-01", rumusan: "Rumusan CPL-01" }],
    tautan: [{ cplId: 1, cpmkId: 13, porsi: d("100") }],
    cpmk: [cpmk(13, 1)],
    nilai: nilai(13, 100, "70", ["61.7499", "61.75"]),
    metode: "BOBOT",
    standar: d("75"),
  };

  it("membulatkan rata-rata, bobot efektif, skor, dan total ke 4 desimal setengah ke atas", () => {
    const [mentah] = susunRekapCpl(masukan);
    const [r] = bulatkanPresisiSimpan([mentah]);
    expect(mentah.baris[0].skor?.toString()).toBe("43.224965");
    expect(r.baris[0].rataRata?.toString()).toBe("61.75");
    expect(r.baris[0].skor?.toString()).toBe("43.225");
    expect(r.baris[0].bobotEfektif?.toString()).toBe("70");
    expect(r.totalSkor.toString()).toBe("43.225");
    expect(r.totalMaks.toString()).toBe("70");
  });

  it("tidak mengubah persen dan status tercapai yang dihitung dari presisi penuh", () => {
    const [mentah] = susunRekapCpl(masukan);
    const [r] = bulatkanPresisiSimpan([mentah]);
    expect(r.persen?.equals(mentah.persen!)).toBe(true);
    expect(r.persen?.toString()).toBe("61.74995");
    expect(r.tercapai).toBe(false);
  });

  it("membiarkan baris tanpa data tetap null", () => {
    const [r] = bulatkanPresisiSimpan(susunRekapCpl({ ...masukan, nilai: [] }));
    expect(r.baris[0]).toMatchObject({ rataRata: null, bobotEfektif: null, skor: null });
  });
});

describe("bacaParameterFinal", () => {
  it("membaca metode dan aturan dari data_sesudah FINALKAN, dan mengabaikan nilai yang tidak dikenal", () => {
    expect(bacaParameterFinal({ metodeBobotCpl: "BOBOT_SKS", aturanMengulang: "TERBAIK" })).toEqual({ metode: "BOBOT_SKS", aturan: "TERBAIK" });
    expect(bacaParameterFinal({ metodeBobotCpl: "LAIN" })).toEqual({ metode: null, aturan: null });
    expect(bacaParameterFinal(null)).toEqual({ metode: null, aturan: null });
  });
});
