import { describe, expect, it, vi } from "vitest";

vi.mock("@/server/infra/db", () => ({ prisma: {} }));

const { labelPeranAktif, MAKS_CATATAN_TINJAUAN, skemaCatatanTinjauanMk, skemaCatatanTinjauanProdi } = await import("@/server/modules/audit/review");

describe("catatan tinjauan (KF-PDK-05)", () => {
  it("memangkas isi dan menolak catatan kosong atau terlalu panjang", () => {
    expect(skemaCatatanTinjauanMk.parse({ portofolioMkId: "3", isi: "  Lengkapi analisis CPMK-02.  " })).toEqual({
      portofolioMkId: 3,
      isi: "Lengkapi analisis CPMK-02.",
    });
    expect(skemaCatatanTinjauanMk.safeParse({ portofolioMkId: "3", isi: "   " }).success).toBe(false);
    expect(skemaCatatanTinjauanProdi.safeParse({ portofolioProdiId: "1", isi: "a".repeat(MAKS_CATATAN_TINJAUAN + 1) }).success).toBe(false);
    expect(skemaCatatanTinjauanProdi.safeParse({ portofolioProdiId: "x", isi: "Catatan" }).success).toBe(false);
  });

  it("menurunkan label peran penulis dari kunci peran aktif log audit", () => {
    expect(labelPeranAktif("PENJAMIN_MUTU")).toBe("Penjamin Mutu");
    expect(labelPeranAktif("KAPRODI:prodi=1")).toBe("Kaprodi");
    expect(labelPeranAktif("KOORDINATOR:mk=4;periode=2")).toBe("Koordinator Mata Kuliah");
    expect(labelPeranAktif("TIDAK_DIKENAL:x=1")).toBeNull();
    expect(labelPeranAktif(null)).toBeNull();
  });
});
