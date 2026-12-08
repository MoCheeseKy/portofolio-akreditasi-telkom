import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/db", () => ({ prisma: {} }));

const { alasanAnalisisTerkunci, rencanakanTeks, skemaAnalisisMk, skemaCatatanKelas, MAKS_CATATAN_KELAS } = await import("./analysis");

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

describe("rencanakanTeks", () => {
  it("tidak menyimpan teks yang sama, dengan null dan kosong dianggap sama", () => {
    expect(rencanakanTeks("Analisis", "Lain", "Analisis")).toBe("SAMA");
    expect(rencanakanTeks(null, "", null)).toBe("SAMA");
  });

  it("menyimpan bila teks tersimpan masih sama dengan yang dilihat pengguna", () => {
    expect(rencanakanTeks(null, null, "Baru")).toBe("UBAH");
    expect(rencanakanTeks("Lama", "Lama", null)).toBe("UBAH");
  });

  it("menolak bila pengguna lain sudah mengubah teks (KONFLIK)", () => {
    expect(rencanakanTeks("Diubah pengampu lain", "Lama", "Baru")).toBe("KONFLIK");
  });
});

describe("skema masukan", () => {
  it("memangkas spasi dan mengubah teks kosong menjadi null", () => {
    const hasil = skemaCatatanKelas.parse({ kelasId: 4, catatan: "   ", catatanSebelum: null });
    expect(hasil.catatan).toBeNull();
    expect(skemaAnalisisMk.parse({ portofolioMkId: 3, analisis: "  Baik. ", analisisSebelum: "x" }).analisis).toBe("Baik.");
  });

  it("membatasi panjang catatan kelas", () => {
    const hasil = skemaCatatanKelas.safeParse({ kelasId: 4, catatan: "a".repeat(MAKS_CATATAN_KELAS + 1), catatanSebelum: null });
    expect(hasil.success).toBe(false);
  });
});
