import { describe, expect, it } from "vitest";

import { hambatanDraf, susunKelengkapanProdi, tahapanPortofolioProdi, type KeadaanPortofolioProdi } from "@/server/modules/dashboard/metrics/program-completeness";

const lengkap = { cplBelumTercapai: [], penyebabUtama: null, cqiCplId: [], kesimpulan: "Seluruh CPL tercapai.", dokumenWajibBelumAda: [] };

describe("tahapanPortofolioProdi (KF-LAP-08)", () => {
  it("membedakan belum dibuat, Final, dan siap difinalkan", () => {
    expect(tahapanPortofolioProdi({ portofolio: null })).toBe("BELUM_DIBUAT");
    expect(tahapanPortofolioProdi({ portofolio: { ...hambatanDraf(lengkap, 0), status: "FINAL" } })).toBeNull();
    expect(tahapanPortofolioProdi({ portofolio: hambatanDraf(lengkap, 0) })).toBe("SIAP_FINAL");
  });

  it("memilih hambatan pertama sesuai urutan alur pengisian", () => {
    const belum = { ...lengkap, cplBelumTercapai: [{ id: 5 }], kesimpulan: " ", dokumenWajibBelumAda: ["SK Kurikulum"] };
    expect(tahapanPortofolioProdi({ portofolio: hambatanDraf(belum, 2) })).toBe("MK_BELUM_DIKUNCI");
    expect(tahapanPortofolioProdi({ portofolio: hambatanDraf(belum, 0) })).toBe("ANALISIS_KURANG");
    expect(tahapanPortofolioProdi({ portofolio: hambatanDraf({ ...belum, penyebabUtama: "Soal terlalu sulit" }, 0) })).toBe("PERBAIKAN_KURANG");
    expect(tahapanPortofolioProdi({ portofolio: hambatanDraf({ ...belum, penyebabUtama: "x", cqiCplId: [5] }, 0) })).toBe("KESIMPULAN_KOSONG");
    expect(tahapanPortofolioProdi({ portofolio: hambatanDraf({ ...belum, penyebabUtama: "x", cqiCplId: [5], kesimpulan: "y" }, 0) })).toBe(
      "DOKUMEN_KURANG",
    );
  });

  it("tidak menuntut penyebab utama dan rencana perbaikan bila semua CPL tercapai", () => {
    const h = hambatanDraf(lengkap, 0);
    expect(h.penyebabKurang).toBe(false);
    expect(h.perbaikanKurang).toBe(false);
  });
});

describe("susunKelengkapanProdi", () => {
  it("merekap per program studi termasuk yang belum dibuat, dan program studi tanpa angkatan tetap muncul", () => {
    const keadaan: KeadaanPortofolioProdi[] = [
      { prodiId: 1, portofolio: null },
      { prodiId: 1, portofolio: { ...hambatanDraf(lengkap, 0), status: "FINAL" } },
      { prodiId: 1, portofolio: hambatanDraf(lengkap, 0) },
    ];
    const [a, b] = susunKelengkapanProdi([1, 2], keadaan);
    expect(a).toMatchObject({ prodiId: 1, jumlah: 3, final: 1, persen: 33 });
    expect(a!.tahapan.BELUM_DIBUAT).toBe(1);
    expect(a!.tahapan.SIAP_FINAL).toBe(1);
    expect(b).toMatchObject({ prodiId: 2, jumlah: 0, final: 0, persen: null });
  });
});
