import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/db", () => ({ prisma: {} }));

const { alasanPortofolioProdiTerkunci, skemaAnalisisProdi, skemaKesimpulanProdi } = await import("./analysis");

const periode = { tahunAjaran: "2026/2027", semester: "GANJIL" as const, ditutup: false };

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

describe("skemaAnalisisProdi", () => {
  it("menerima teks kosong sebagai penghapusan dan menolak bidang lain", () => {
    const sah = skemaAnalisisProdi.safeParse({ portofolioProdiId: 1, bidang: "penyebabUtama", teks: "  ", teksSebelum: null });
    expect(sah.success && sah.data.teks).toBeNull();
    expect(skemaAnalisisProdi.safeParse({ portofolioProdiId: 1, bidang: "kesimpulan", teks: "x", teksSebelum: null }).success).toBe(false);
  });

  it("menolak teks lebih dari 5.000 karakter", () => {
    expect(
      skemaAnalisisProdi.safeParse({ portofolioProdiId: 1, bidang: "keteranganTambahan", teks: "a".repeat(5001), teksSebelum: null }).success,
    ).toBe(false);
  });
});

describe("skemaKesimpulanProdi (KF-PPS-13)", () => {
  it("menerima kalimat suntingan dan menjadikan teks kosong penghapusan", () => {
    const isi = skemaKesimpulanProdi.safeParse({ portofolioProdiId: 1, teks: "  Secara umum ...  ", teksSebelum: null });
    expect(isi.success && isi.data.teks).toBe("Secara umum ...");
    const kosong = skemaKesimpulanProdi.safeParse({ portofolioProdiId: 1, teks: "", teksSebelum: "lama" });
    expect(kosong.success && kosong.data.teks).toBeNull();
  });
});
