import { describe, expect, it, vi } from "vitest";

vi.mock("@/server/infra/db", () => ({ prisma: {} }));

const { cpmkBolehDipilih, draftCqiTidakTercapai, skemaCqiMk } = await import("@/server/modules/portfolios/course/evaluation/cqi");

describe("draftCqiTidakTercapai (KF-PMK-13)", () => {
  const tidakTercapai = [
    { id: 1, kode: "CPMK-01" },
    { id: 3, kode: "CPMK-03" },
  ];

  it("menyiapkan satu draf untuk setiap CPMK tidak tercapai yang belum memiliki baris CQI", () => {
    expect(draftCqiTidakTercapai(tidakTercapai, [{ cpmkId: 3 }, { cpmkId: null }, { cpmkId: 2 }])).toEqual([
      { cpmkId: 1, kode: "CPMK-01", masalah: "CPMK-01 tidak tercapai" },
    ]);
  });

  it("tidak menyiapkan draf bila semua CPMK tidak tercapai sudah memiliki baris CQI", () => {
    expect(draftCqiTidakTercapai(tidakTercapai, [{ cpmkId: 1 }, { cpmkId: 3 }])).toEqual([]);
    expect(draftCqiTidakTercapai([], [])).toEqual([]);
  });
});

describe("cpmkBolehDipilih", () => {
  const aktif = new Set([1, 2]);

  it("menerima CPMK aktif dan masalah umum", () => {
    expect(cpmkBolehDipilih(1, aktif, null)).toBe(true);
    expect(cpmkBolehDipilih(null, aktif, null)).toBe(true);
  });

  it("menolak CPMK nonaktif, kecuali CPMK lama baris yang sedang diubah", () => {
    expect(cpmkBolehDipilih(9, aktif, null)).toBe(false);
    expect(cpmkBolehDipilih(9, aktif, 9)).toBe(true);
    expect(cpmkBolehDipilih(9, aktif, 1)).toBe(false);
  });
});

describe("skemaCqiMk", () => {
  const isian = {
    portofolioMkId: "3",
    id: "",
    cpmkId: "umum",
    masalah: " CPMK-01 tidak tercapai ",
    rencanaPerbaikan: "Tambah latihan.",
    penanggungJawab: "Koordinator",
    jadwalImplementasi: "Semester depan",
  };

  it("menerima formulir tambah dengan masalah umum", () => {
    const hasil = skemaCqiMk.parse(isian);
    expect(hasil).toMatchObject({ portofolioMkId: 3, id: null, cpmkId: null, masalah: "CPMK-01 tidak tercapai" });
  });

  it("mewajibkan rencana perbaikan, penanggung jawab, dan jadwal", () => {
    const hasil = skemaCqiMk.safeParse({ ...isian, cpmkId: "2", rencanaPerbaikan: " ", penanggungJawab: "", jadwalImplementasi: "" });
    expect(hasil.success).toBe(false);
    expect(hasil.error!.issues.map((i) => i.path[0]).sort()).toEqual(["jadwalImplementasi", "penanggungJawab", "rencanaPerbaikan"]);
  });

  it("menolak pilihan CPMK kosong", () => {
    expect(skemaCqiMk.safeParse({ ...isian, cpmkId: "" }).success).toBe(false);
  });
});
