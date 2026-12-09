import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/server/infra/db", () => ({ prisma: {} }));
vi.mock("@/server/infra/s3", () => ({
  ambilS3: () => ({}),
  ambilBucket: () => ({ dokumen: "document", sementara: "temporary" }),
}));

const {
  alasanTidakDapatDibukaProdi,
  labelPortofolioMk,
  skemaBukaFinalPortofolioProdi,
  skemaFinalkanPortofolioProdi,
  syaratFinal,
} = await import("@/server/workflows/program-portfolio-finalize");

const lengkap = {
  cplBelumTercapai: [{ id: 2, kode: "CPL-02" }],
  penyebabUtama: "Kemampuan analisis kebutuhan masih rendah.",
  cqiCplId: [2],
  kesimpulan: "Secara umum ...",
  dokumenWajibBelumAda: [],
};

const periode = { tahunAjaran: "2026/2027", semester: "GANJIL" as const, ditutup: false };

describe("syaratFinal (SRS 8, KF-PPS-17)", () => {
  it("kosong bila semua syarat terpenuhi", () => {
    expect(syaratFinal(lengkap)).toEqual([]);
  });

  it("tidak mewajibkan penyebab utama dan rencana perbaikan bila semua CPL tercapai", () => {
    expect(syaratFinal({ ...lengkap, cplBelumTercapai: [], penyebabUtama: null, cqiCplId: [] })).toEqual([]);
  });

  it("menyebut setiap syarat yang belum terpenuhi sesuai urutan bagian", () => {
    const syarat = syaratFinal({
      cplBelumTercapai: [
        { id: 1, kode: "CPL-01" },
        { id: 2, kode: "CPL-02" },
      ],
      penyebabUtama: "  ",
      cqiCplId: [2],
      kesimpulan: null,
      dokumenWajibBelumAda: ["Notulensi rapat evaluasi CPL"],
    });
    expect(syarat).toHaveLength(4);
    expect(syarat[0]).toContain("CPL-01, CPL-02 belum tercapai (bagian 5)");
    expect(syarat[1]).toBe("CPL-01 belum tercapai tetapi belum memiliki rencana perbaikan (bagian 6).");
    expect(syarat[2]).toContain("Kesimpulan umum");
    expect(syarat[3]).toContain("Notulensi rapat evaluasi CPL (bagian 8)");
  });
});

describe("skemaFinalkanPortofolioProdi (KF-PPS-18)", () => {
  it("menjadikan alasan kosong null dan menolak alasan lebih dari 1.000 karakter", () => {
    const kosong = skemaFinalkanPortofolioProdi.safeParse({ portofolioProdiId: "3", alasanPengecualian: "  " });
    expect(kosong.success && kosong.data.alasanPengecualian).toBeNull();
    expect(skemaFinalkanPortofolioProdi.safeParse({ portofolioProdiId: "3", alasanPengecualian: "a".repeat(1001) }).success).toBe(false);
  });
});

describe("labelPortofolioMk", () => {
  it("memuat kode, nama, dan periode", () => {
    expect(
      labelPortofolioMk({ mataKuliah: { kode: "IF2301", nama: "SIM" }, periodeAkademik: { tahunAjaran: "2026/2027", semester: "GANJIL" } }),
    ).toBe("IF2301 SIM (2026/2027 Ganjil)");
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
