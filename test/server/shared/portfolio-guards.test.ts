import { describe, expect, it } from "vitest";

import { alasanAnalisisTerkunci, alasanPortofolioProdiTerkunci } from "@/server/shared/portfolio-guards";

const periode = { tahunAjaran: "2026/2027", semester: "GANJIL" as const, ditutup: false };

describe("alasanAnalisisTerkunci (KF-PMK-11)", () => {
  it("dapat diubah selama portofolio Draf dan periode terbuka", () => {
    expect(alasanAnalisisTerkunci({ statusPortofolio: "DRAF", periode })).toBeNull();
  });

  it("menolak portofolio dikunci, periode ditutup, dan portofolio yang belum ada", () => {
    expect(alasanAnalisisTerkunci({ statusPortofolio: "DIKUNCI", periode })?.kode).toBe("PORTOFOLIO_DIKUNCI");
    expect(alasanAnalisisTerkunci({ statusPortofolio: "DRAF", periode: { ...periode, ditutup: true } })?.kode).toBe("PERIODE_DITUTUP");
    expect(alasanAnalisisTerkunci({ statusPortofolio: null, periode })?.kode).toBe("TIDAK_DITEMUKAN");
  });
});

describe("alasanPortofolioProdiTerkunci (KF-PPS-10)", () => {
  it("mengizinkan perubahan selama Draf dan periode pelaporan terbuka", () => {
    expect(alasanPortofolioProdiTerkunci({ status: "DRAF", periode })).toBeNull();
  });

  it("menolak portofolio Final", () => {
    expect(alasanPortofolioProdiTerkunci({ status: "FINAL", periode })?.kode).toBe("PORTOFOLIO_FINAL");
  });

  it("menolak periode pelaporan yang sudah ditutup", () => {
    const galat = alasanPortofolioProdiTerkunci({ status: "DRAF", periode: { ...periode, ditutup: true } }, "analisisnya");
    expect(galat?.kode).toBe("PERIODE_DITUTUP");
    expect(galat?.message).toContain("2026/2027 Ganjil");
  });
});
