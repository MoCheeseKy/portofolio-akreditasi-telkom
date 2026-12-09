import Decimal from "decimal.js";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/server/infra/db", () => ({ prisma: {} }));

const { drafCqiBelumTercapai, masalahBawaan, skemaCqiProdi, skemaTindakLanjutCqiProdi } = await import("@/server/modules/portfolios/program/cqi");

describe("drafCqiBelumTercapai (KF-PPS-12)", () => {
  const belum = [
    { id: 1, kode: "CPL-01" },
    { id: 2, kode: "CPL-02" },
  ];

  it("menyiapkan satu baris untuk setiap CPL belum tercapai dengan masalah utama bawaan", () => {
    expect(drafCqiBelumTercapai(belum, [], new Decimal(75))).toEqual([
      { cplId: 1, kode: "CPL-01", masalahUtama: "Capaian CPL kurang dari 75%" },
      { cplId: 2, kode: "CPL-02", masalahUtama: "Capaian CPL kurang dari 75%" },
    ]);
  });

  it("melewati CPL yang sudah memiliki baris rencana perbaikan", () => {
    expect(drafCqiBelumTercapai(belum, [{ cplId: 2 }, { cplId: 9 }], new Decimal(75)).map((d) => d.cplId)).toEqual([1]);
  });

  it("menulis S pecahan dengan koma desimal", () => {
    expect(masalahBawaan(new Decimal("72.5"))).toBe("Capaian CPL kurang dari 72,5%");
  });
});

describe("skemaCqiProdi (KF-PPS-11)", () => {
  const sah = {
    portofolioProdiId: "1",
    id: "",
    cplId: "2",
    masalahUtama: "Capaian CPL kurang dari 75%",
    rencanaTindakan: "Menambah studi kasus",
    penanggungJawab: "Koordinator MK",
    waktuPelaksanaan: "2027/2028",
  };

  it("menerima baris baru yang lengkap", () => {
    const hasil = skemaCqiProdi.safeParse(sah);
    expect(hasil.success && hasil.data).toMatchObject({ id: null, cplId: 2 });
  });

  it("mewajibkan semua isian", () => {
    const hasil = skemaCqiProdi.safeParse({ ...sah, cplId: "", rencanaTindakan: " ", waktuPelaksanaan: "" });
    expect(hasil.success).toBe(false);
    expect(hasil.error?.issues.map((i) => i.path[0]).sort()).toEqual(["cplId", "rencanaTindakan", "waktuPelaksanaan"]);
  });
});

describe("skemaTindakLanjutCqiProdi", () => {
  const dasar = { portofolioProdiId: "1", id: "2", versi: "2026-12-07T00:00:00.000Z" };
  it("menerima status CQI dan mengubah catatan kosong menjadi null", () => {
    expect(skemaTindakLanjutCqiProdi.parse({ ...dasar, status: "SELESAI", catatan: "  " })).toMatchObject({ status: "SELESAI", catatan: null });
  });
  it("menolak status di luar enum", () => {
    expect(skemaTindakLanjutCqiProdi.safeParse({ ...dasar, status: "TUNTAS", catatan: "" }).success).toBe(false);
  });
});
