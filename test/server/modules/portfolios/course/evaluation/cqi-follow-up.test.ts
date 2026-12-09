import { describe, expect, it, vi } from "vitest";

vi.mock("@/server/infra/db", () => ({ prisma: {} }));

const { skemaLanjutkanCqi, skemaTindakLanjutCqi } = await import("@/server/modules/portfolios/course/evaluation/cqi-follow-up");

const dasar = { portofolioMkId: "5", id: "9", versi: "2026-12-07T01:00:00.000Z" };

describe("skemaTindakLanjutCqi (KF-PMK-14)", () => {
  it("menerima status yang dikenal dan menjadikan catatan kosong null", () => {
    const hasil = skemaTindakLanjutCqi.safeParse({ ...dasar, status: "SELESAI", catatan: "   " });
    expect(hasil.success && hasil.data).toMatchObject({ portofolioMkId: 5, id: 9, status: "SELESAI", catatan: null });
  });

  it("memangkas catatan dan menolak catatan lebih dari 2.000 karakter", () => {
    const isi = skemaTindakLanjutCqi.safeParse({ ...dasar, status: "BERJALAN", catatan: "  Sedang berjalan.  " });
    expect(isi.success && isi.data.catatan).toBe("Sedang berjalan.");
    expect(skemaTindakLanjutCqi.safeParse({ ...dasar, status: "BERJALAN", catatan: "a".repeat(2001) }).success).toBe(false);
  });

  it("menolak status yang tidak dikenal atau tanpa versi", () => {
    expect(skemaTindakLanjutCqi.safeParse({ ...dasar, status: "DITUNDA", catatan: "" }).success).toBe(false);
    expect(skemaTindakLanjutCqi.safeParse({ portofolioMkId: "5", id: "9", status: "SELESAI", catatan: "" }).success).toBe(false);
  });
});

describe("skemaLanjutkanCqi", () => {
  it("mewajibkan portofolio dan baris asal", () => {
    expect(skemaLanjutkanCqi.safeParse({ portofolioMkId: 5, id: 9 }).success).toBe(true);
    expect(skemaLanjutkanCqi.safeParse({ portofolioMkId: 5 }).success).toBe(false);
  });
});
