import Decimal from "decimal.js";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/server/infra/db", () => ({ prisma: {} }));

const { alasanRencanaTerkunci, periksaRencanaPenilaian, skemaRencanaPenilaian } = await import("@/server/modules/portfolios/course/assessment/assessment-plan");

const periode = { tahunAjaran: "2026/2027", semester: "GANJIL" as const, ditutup: false };
const cpmk = [
  { id: 1, kode: "CPMK-011", bobot: new Decimal(30) },
  { id: 2, kode: "CPMK-012", bobot: new Decimal(70) },
];
const komponen = (cpmkId: number, nama: string, bobot: string, id: number | null = null) => ({
  id,
  cpmkId,
  teknikAsesmenId: 1,
  nama,
  indikator: null,
  bobot,
});

describe("alasanRencanaTerkunci (keputusan pemilik produk, 6 Desember 2026)", () => {
  it("rencana dapat diubah selama DRAF, periode terbuka, dan kelas Draf atau Dikembalikan", () => {
    const kelas = [
      { kodeKelas: "IF-01", statusNilai: "DRAF" as const },
      { kodeKelas: "IF-02", statusNilai: "DIKEMBALIKAN" as const },
    ];
    expect(alasanRencanaTerkunci({ status: "DRAF", periode, kelas })).toBeNull();
  });

  it("portofolio dikunci dan periode ditutup hanya dapat dibaca", () => {
    expect(alasanRencanaTerkunci({ status: "DIKUNCI", periode, kelas: [] })?.kode).toBe("PORTOFOLIO_DIKUNCI");
    const galat = alasanRencanaTerkunci({ status: "DRAF", periode: { ...periode, ditutup: true }, kelas: [] });
    expect(galat?.kode).toBe("PERIODE_DITUTUP");
    expect(galat?.message).toContain("2026/2027 Ganjil");
  });

  it("kelas yang nilainya diajukan atau diverifikasi mengunci rencana dan disebutkan", () => {
    const galat = alasanRencanaTerkunci({
      status: "DRAF",
      periode,
      kelas: [
        { kodeKelas: "IF-01", statusNilai: "DIAJUKAN" },
        { kodeKelas: "IF-02", statusNilai: "DRAF" },
        { kodeKelas: "IF-03", statusNilai: "DIVERIFIKASI" },
      ],
    });
    expect(galat?.kode).toBe("KELAS_SUDAH_DIAJUKAN");
    expect(galat?.message).toContain("IF-01 (Diajukan), IF-03 (Diverifikasi)");
    expect(galat?.message).not.toContain("IF-02");
  });
});

describe("periksaRencanaPenilaian (KF-PMK-05, AB-01)", () => {
  it("rencana yang memenuhi AB-01 lolos", () => {
    const rencana = [komponen(1, "Tugas 1", "15"), komponen(1, "Tugas 2", "15"), komponen(2, "UTS", "30"), komponen(2, "UAS", "40")];
    expect(periksaRencanaPenilaian(cpmk, rencana)).toBeNull();
  });

  it("menolak CPMK tanpa komponen dan jumlah bobot yang tidak sama, per CPMK", () => {
    const galat = periksaRencanaPenilaian(cpmk, [komponen(1, "Tugas 1", "12.5"), komponen(1, "Tugas 2", "15")]);
    expect(galat?.kode).toBe("BOBOT_KOMPONEN_TIDAK_SESUAI");
    expect(galat?.rincian).toEqual({
      "cpmk.1": ["Jumlah bobot komponen CPMK-011 27,5%, seharusnya 30% sesuai bobot CPMK."],
      "cpmk.2": ["CPMK-012 belum diukur komponen mana pun; bobotnya 70%."],
    });
  });

  it("menolak nama komponen ganda tanpa membedakan huruf besar dan kecil", () => {
    const galat = periksaRencanaPenilaian(cpmk, [komponen(1, "Kuis", "30"), komponen(2, "kuis", "70")]);
    expect(galat?.kode).toBe("NAMA_GANDA");
    expect(galat?.rincian).toEqual({ "komponen.1.nama": ["Nama ini sudah dipakai komponen ke-1."] });
  });

  it("menolak komponen yang mengukur CPMK nonaktif atau milik mata kuliah lain", () => {
    const galat = periksaRencanaPenilaian(cpmk, [komponen(1, "Tugas", "30"), komponen(9, "UAS", "70")]);
    expect(galat?.kode).toBe("CPMK_TIDAK_TERSEDIA");
    expect(Object.keys(galat?.rincian ?? {})).toEqual(["komponen.1.cpmkId"]);
  });

  it("menolak komponen lama yang tercantum dua kali", () => {
    expect(periksaRencanaPenilaian(cpmk, [komponen(1, "A", "30", 5), komponen(2, "B", "70", 5)])?.kode).toBe("VALIDASI");
  });
});

describe("skemaRencanaPenilaian", () => {
  it("menerima koma desimal dan mengosongkan indikator kosong", () => {
    const hasil = skemaRencanaPenilaian.parse({
      portofolioMkId: 3,
      komponen: [{ id: null, cpmkId: 1, teknikAsesmenId: 2, nama: " Tugas 1 ", indikator: "  ", bobot: "12,5" }],
    });
    expect(hasil.komponen[0]).toEqual({ id: null, cpmkId: 1, teknikAsesmenId: 2, nama: "Tugas 1", indikator: null, bobot: "12.5" });
  });

  it("menolak bobot 0, CPMK belum dipilih, dan rencana kosong", () => {
    const hasil = skemaRencanaPenilaian.safeParse({
      portofolioMkId: 3,
      komponen: [{ id: null, cpmkId: null, teknikAsesmenId: 2, nama: "Kuis", indikator: "", bobot: "0" }],
    });
    expect(hasil.success).toBe(false);
    const jalur = hasil.error?.issues.map((i) => i.path.join("."));
    expect(jalur).toEqual(expect.arrayContaining(["komponen.0.cpmkId", "komponen.0.bobot"]));
    expect(skemaRencanaPenilaian.safeParse({ portofolioMkId: 3, komponen: [] }).success).toBe(false);
  });
});
