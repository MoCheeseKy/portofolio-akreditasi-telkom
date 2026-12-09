import { describe, expect, it, vi } from "vitest";

vi.mock("@/server/infra/db", () => ({ prisma: {} }));

const { alasanNilaiTerkunci, rencanakanNilai, skemaNilaiKelas } = await import("@/server/modules/portfolios/grades/class-grades");
const { GalatLayanan } = await import("@/server/shared/errors");

const periode = { tahunAjaran: "2026/2027", semester: "GANJIL" as const, ditutup: false };
const keadaan = { kodeKelas: "IF-48-01", statusNilai: "DRAF" as const, periode, statusPortofolio: "DRAF" as const };

describe("alasanNilaiTerkunci (SDD 8.2 langkah 1)", () => {
  it("nilai dapat diubah selama kelas Draf atau Dikembalikan", () => {
    expect(alasanNilaiTerkunci(keadaan)).toBeNull();
    expect(alasanNilaiTerkunci({ ...keadaan, statusNilai: "DIKEMBALIKAN" })).toBeNull();
  });

  it("kelas diajukan atau diverifikasi, periode ditutup, dan portofolio dikunci hanya dapat dibaca", () => {
    expect(alasanNilaiTerkunci({ ...keadaan, statusNilai: "DIAJUKAN" })?.message).toContain("IF-48-01 berstatus Diajukan");
    expect(alasanNilaiTerkunci({ ...keadaan, statusNilai: "DIVERIFIKASI" })?.kode).toBe("KELAS_SUDAH_DIAJUKAN");
    expect(alasanNilaiTerkunci({ ...keadaan, periode: { ...periode, ditutup: true } })?.kode).toBe("PERIODE_DITUTUP");
    expect(alasanNilaiTerkunci({ ...keadaan, statusPortofolio: "DIKUNCI" })?.kode).toBe("PORTOFOLIO_DIKUNCI");
    expect(alasanNilaiTerkunci({ ...keadaan, statusPortofolio: null })?.kode).toBe("TIDAK_DITEMUKAN");
  });
});

const sel = (m: number, k: number, nilai: string | null, nilaiSebelum: string | null) => ({ kelasMahasiswaId: m, komponenPenilaianId: k, nilai, nilaiSebelum });

describe("rencanakanNilai", () => {
  it("memisahkan simpan, hapus, dan sel yang tidak berubah", () => {
    const tersimpan = new Map([
      ["1:10", "80"],
      ["2:10", "75.5"],
    ]);
    const hasil = rencanakanNilai(tersimpan, [sel(1, 10, "85", "80"), sel(2, 10, "75.50", "75.5"), sel(3, 10, "90", null), sel(1, 11, null, null)]);
    if (hasil instanceof GalatLayanan) throw hasil;
    expect(hasil.simpan).toEqual([
      { kelasMahasiswaId: 1, komponenPenilaianId: 10, nilai: "85" },
      { kelasMahasiswaId: 3, komponenPenilaianId: 10, nilai: "90" },
    ]);
    expect(hasil.hapus).toEqual([]);
    expect(hasil.berubah).toHaveLength(2);
  });

  it("mengosongkan sel menghapus nilainya", () => {
    const hasil = rencanakanNilai(new Map([["1:10", "80"]]), [sel(1, 10, null, "80")]);
    if (hasil instanceof GalatLayanan) throw hasil;
    expect(hasil.hapus).toEqual([{ kelasMahasiswaId: 1, komponenPenilaianId: 10 }]);
    expect(hasil.berubah).toEqual([{ kelasMahasiswaId: 1, komponenPenilaianId: 10, sebelum: "80", sesudah: null }]);
  });

  it("menolak seluruh penyimpanan bila nilai tersimpan sudah diubah pengguna lain", () => {
    const hasil = rencanakanNilai(new Map([["1:10", "70.5"]]), [sel(2, 10, "90", null), sel(1, 10, "85", "80")]);
    expect(hasil).toBeInstanceOf(GalatLayanan);
    const galat = hasil as InstanceType<typeof GalatLayanan>;
    expect(galat.kode).toBe("KONFLIK");
    expect(galat.rincian).toEqual({ "perubahan.1.nilai": ["Nilai ini sudah diubah pengguna lain menjadi 70,5."] });
  });
});

describe("skemaNilaiKelas (KF-PMK-07)", () => {
  it("menerima 0–100 dengan dua desimal dan koma, serta kosong sebagai hapus", () => {
    const hasil = skemaNilaiKelas.parse({ kelasId: 1, perubahan: [sel(1, 10, "87,25", null), sel(1, 11, "", "80"), sel(1, 12, "100", null)] });
    expect(hasil.perubahan.map((p) => p.nilai)).toEqual(["87.25", null, "100"]);
  });

  it("menolak nilai di luar rentang atau lebih dari dua desimal", () => {
    const hasil = skemaNilaiKelas.safeParse({ kelasId: 1, perubahan: [sel(1, 10, "100,5", null), sel(1, 11, "80.125", null), sel(1, 12, "abc", null)] });
    expect(hasil.success).toBe(false);
    expect(hasil.error?.issues.map((i) => [i.path.join("."), i.message])).toEqual([
      ["perubahan.0.nilai", "Nilai harus di antara 0 dan 100."],
      ["perubahan.1.nilai", "Nilai harus berupa angka dengan paling banyak 2 angka di belakang koma."],
      ["perubahan.2.nilai", "Nilai harus berupa angka dengan paling banyak 2 angka di belakang koma."],
    ]);
  });
});
