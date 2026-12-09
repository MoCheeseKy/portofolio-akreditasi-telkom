import { describe, expect, it, vi } from "vitest";

vi.mock("@/server/infra/db", () => ({ prisma: {} }));

const { skemaAnalisisProdi, skemaKesimpulanProdi } = await import("@/server/modules/portfolios/program/analysis");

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
