import { describe, expect, it, vi } from "vitest";

vi.mock("@/server/infra/db", () => ({ prisma: {} }));

const { skemaParameterPenilaian } = await import("@/server/modules/master-data/config/parameters");

describe("skema parameter penilaian (KF-DI-08, SRS 2.5)", () => {
  it("menerima nilai bawaan dan pecahan berkoma", () => {
    expect(
      skemaParameterPenilaian.parse({
        kurikulumId: "1",
        standarCapaian: "75",
        batasNilaiCpmk: "62,5",
        metodeBobotCpl: "BOBOT_SKS",
        aturanMengulang: "TERBAIK",
      }),
    ).toEqual({ kurikulumId: 1, standarCapaian: "75", batasNilaiCpmk: "62.5", metodeBobotCpl: "BOBOT_SKS", aturanMengulang: "TERBAIK" });
  });

  it("menolak nilai di luar 0–100 dan pilihan yang tidak dikenal", () => {
    const hasil = skemaParameterPenilaian.safeParse({
      kurikulumId: "1",
      standarCapaian: "101",
      batasNilaiCpmk: "",
      metodeBobotCpl: "SKS",
      aturanMengulang: "",
    });
    const galat = Object.fromEntries((hasil.error?.issues ?? []).map((i) => [String(i.path[0]), i.message]));
    expect(galat).toEqual({
      standarCapaian: "Standar minimal capaian (S) harus di antara 0 dan 100.",
      batasNilaiCpmk: "Batas nilai mencapai CPMK (T) wajib diisi.",
      metodeBobotCpl: "Pembobotan kontribusi CPMK ke CPL wajib dipilih.",
      aturanMengulang: "Aturan nilai mahasiswa yang mengulang wajib dipilih.",
    });
  });
});
