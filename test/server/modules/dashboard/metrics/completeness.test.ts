import { describe, expect, it } from "vitest";

import { susunKelengkapan, tahapanPortofolio, type KeadaanPortofolio } from "@/server/modules/dashboard/metrics/completeness";

const draf = (ubah: Partial<KeadaanPortofolio> = {}): KeadaanPortofolio => ({
  prodiId: 1,
  status: "DRAF",
  adaKoordinator: true,
  statusKelas: ["DIVERIFIKASI", "DIVERIFIKASI"],
  dokumenWajibLengkap: true,
  ...ubah,
});

describe("tahapanPortofolio", () => {
  it("mengelompokkan menurut hambatan pertama", () => {
    expect(tahapanPortofolio(draf({ status: "DIKUNCI", adaKoordinator: false }))).toBeNull();
    expect(tahapanPortofolio(draf({ adaKoordinator: false, statusKelas: ["DRAF"] }))).toBe("TANPA_KOORDINATOR");
    expect(tahapanPortofolio(draf({ statusKelas: ["DIVERIFIKASI", "DIAJUKAN"], dokumenWajibLengkap: false }))).toBe("NILAI_DIPROSES");
    expect(tahapanPortofolio(draf({ statusKelas: [] }))).toBe("NILAI_DIPROSES");
    expect(tahapanPortofolio(draf({ dokumenWajibLengkap: false }))).toBe("DOKUMEN_KURANG");
    expect(tahapanPortofolio(draf())).toBe("MENUNGGU_KUNCI");
  });
});

describe("susunKelengkapan", () => {
  it("merekap jumlah, dikunci, persentase, dan tahapan per program studi", () => {
    const hasil = susunKelengkapan(
      [1, 2],
      [draf({ status: "DIKUNCI" }), draf({ adaKoordinator: false }), draf({ statusKelas: ["DRAF"] }), draf({ prodiId: 3 })],
    );
    expect(hasil[0]).toEqual({
      prodiId: 1,
      jumlah: 3,
      dikunci: 1,
      persen: 33,
      tahapan: { TANPA_KOORDINATOR: 1, NILAI_DIPROSES: 1, DOKUMEN_KURANG: 0, MENUNGGU_KUNCI: 0 },
    });
    expect(hasil[1]).toMatchObject({ prodiId: 2, jumlah: 0, dikunci: 0, persen: null });
    expect(hasil).toHaveLength(2);
  });
});
