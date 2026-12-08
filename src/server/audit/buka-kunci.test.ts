import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/db", () => ({ prisma: {} }));
vi.mock("@/lib/s3", () => ({ s3: {}, bucket: { dokumen: "document", sementara: "temporary" } }));

const { alasanTidakDapatDibuka, alasanTidakDapatDibukaProdi, skemaBukaFinalPortofolioProdi, skemaBukaKunciPortofolioMk } =
  await import("./buka-kunci");

const periode = { tahunAjaran: "2026/2027", semester: "GANJIL" as const, ditutup: false };

describe("pembukaan kunci Portofolio Mata Kuliah (KF-PDK-03, SRS 8)", () => {
  it("hanya portofolio Dikunci pada periode terbuka yang dapat dibuka", () => {
    expect(alasanTidakDapatDibuka({ status: "DIKUNCI", periode })).toBeNull();
    expect(alasanTidakDapatDibuka({ status: "DRAF", periode })?.kode).toBe("STATUS_TIDAK_SESUAI");
    expect(alasanTidakDapatDibuka({ status: "DIKUNCI", periode: { ...periode, ditutup: true } })?.kode).toBe("PERIODE_DITUTUP");
  });

  it("alasan wajib diisi dan dipangkas", () => {
    expect(skemaBukaKunciPortofolioMk.safeParse({ portofolioMkId: "3", alasan: "   " }).success).toBe(false);
    const hasil = skemaBukaKunciPortofolioMk.safeParse({ portofolioMkId: "3", alasan: "  Nilai IF-48-02 salah input.  " });
    expect(hasil.success && hasil.data).toEqual({ portofolioMkId: 3, alasan: "Nilai IF-48-02 salah input." });
  });
});

describe("pembukaan Portofolio Program Studi (KF-PDK-03, SRS 8)", () => {
  it("hanya portofolio Final pada periode pelaporan terbuka yang dapat dibuka", () => {
    expect(alasanTidakDapatDibukaProdi({ status: "FINAL", periode })).toBeNull();
    expect(alasanTidakDapatDibukaProdi({ status: "DRAF", periode })?.kode).toBe("STATUS_TIDAK_SESUAI");
    const galat = alasanTidakDapatDibukaProdi({ status: "FINAL", periode: { ...periode, ditutup: true } });
    expect(galat?.kode).toBe("PERIODE_DITUTUP");
    expect(galat?.message).toContain("2026/2027 Ganjil");
  });

  it("alasan wajib diisi dan paling banyak 1.000 karakter", () => {
    expect(skemaBukaFinalPortofolioProdi.safeParse({ portofolioProdiId: "9", alasan: "" }).success).toBe(false);
    expect(skemaBukaFinalPortofolioProdi.safeParse({ portofolioProdiId: "9", alasan: "a".repeat(1001) }).success).toBe(false);
    expect(skemaBukaFinalPortofolioProdi.safeParse({ portofolioProdiId: "9", alasan: "IF1201 baru dikunci." }).success).toBe(true);
  });
});
