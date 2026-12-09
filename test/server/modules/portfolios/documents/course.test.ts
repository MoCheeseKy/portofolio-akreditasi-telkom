import { describe, expect, it, vi } from "vitest";

vi.mock("@/server/infra/db", () => ({ prisma: {} }));

const { alasanTidakDapatUnggah, bolehHapusDokumen, jenisWajibBelumAda } = await import("@/server/modules/portfolios/documents/course");

const jenis = (id: number, wajib: boolean, dibangkitkanSistem = false) => ({ id, kode: `J${id}`, nama: `Jenis ${id}`, wajib, dibangkitkanSistem });

describe("jenisWajibBelumAda (KF-PMK-15)", () => {
  const daftar = [jenis(1, true), jenis(2, true), jenis(3, false), jenis(4, true, true)];

  it("cukup satu berkas per jenis di portofolio, dari kelas mana pun", () => {
    expect(jenisWajibBelumAda(daftar, [{ jenisDokumenId: 1 }, { jenisDokumenId: 1 }, { jenisDokumenId: 3 }]).map((j) => j.id)).toEqual([2]);
  });

  it("mengabaikan jenis opsional dan bangkitan Sistem", () => {
    expect(jenisWajibBelumAda(daftar, [{ jenisDokumenId: 1 }, { jenisDokumenId: 2 }])).toEqual([]);
  });
});

describe("hak unggah dan hapus dokumen", () => {
  const koordinator = { jenis: "KOORDINATOR" } as const;
  const dosen = { jenis: "DOSEN", kelasDiampu: new Set([4]), penggunaId: 7 } as const;

  it("Koordinator mengunggah untuk tingkat mata kuliah atau kelas mana pun", () => {
    expect(alasanTidakDapatUnggah(koordinator, null)).toBeNull();
    expect(alasanTidakDapatUnggah(koordinator, 3)).toBeNull();
  });

  it("dosen hanya mengunggah untuk kelas yang diampunya", () => {
    expect(alasanTidakDapatUnggah(dosen, 4)).toBeNull();
    expect(alasanTidakDapatUnggah(dosen, 3)).toMatch(/kelas yang Anda ampu/);
    expect(alasanTidakDapatUnggah(dosen, null)).toMatch(/Pilih kelas/);
  });

  it("dosen hanya menghapus unggahannya sendiri; Koordinator semua", () => {
    expect(bolehHapusDokumen(dosen, { diunggahOleh: 7 })).toBe(true);
    expect(bolehHapusDokumen(dosen, { diunggahOleh: 8 })).toBe(false);
    expect(bolehHapusDokumen(koordinator, { diunggahOleh: 8 })).toBe(true);
  });
});
