import { describe, expect, it, vi } from "vitest";

vi.mock("@/server/infra/db", () => ({ prisma: {} }));

const { syaratLingkupPortofolio } = await import("@/server/modules/portfolios/course/queries");

describe("syaratLingkupPortofolio (SDD 9.2)", () => {
  it("Admin dan Penjamin Mutu: seluruh data atau fakultasnya", () => {
    expect(syaratLingkupPortofolio({ jenis: "ADMIN", fakultasId: null }, null)).toEqual({});
    expect(syaratLingkupPortofolio({ jenis: "PENJAMIN_MUTU", fakultasId: 2 }, null)).toEqual({
      mataKuliah: { kurikulum: { prodi: { fakultasId: 2 } } },
    });
  });

  it("Kaprodi: mata kuliah pada kurikulum program studinya", () => {
    expect(syaratLingkupPortofolio({ jenis: "KAPRODI", prodiId: 1 }, 4)).toEqual({ mataKuliah: { kurikulum: { prodiId: 1 } } });
  });

  it("Koordinator: tepat satu mata kuliah pada periode penugasan", () => {
    expect(syaratLingkupPortofolio({ jenis: "KOORDINATOR", mataKuliahId: 7, periodeId: 3 }, 4)).toEqual({
      mataKuliahId: 7,
      periodeAkademikId: 3,
    });
  });

  it("Dosen: mata kuliah yang salah satu kelasnya ia ampu pada periode itu", () => {
    expect(syaratLingkupPortofolio({ jenis: "DOSEN", periodeId: 3 }, 4)).toEqual({
      periodeAkademikId: 3,
      mataKuliah: { kelas: { some: { periodeAkademikId: 3, kelasDosen: { some: { dosenId: 4 } } } } },
    });
    expect(syaratLingkupPortofolio({ jenis: "DOSEN", periodeId: 3 }, null)).toBeNull();
  });
});
