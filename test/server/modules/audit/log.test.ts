import { describe, expect, it, vi } from "vitest";

vi.mock("@/server/infra/db", () => ({ prisma: {} }));

const { bacaPenyaringLog, rincianPerubahan, syaratLingkupLog, syaratPenyaringLog } = await import("@/server/modules/audit/log");

describe("syaratLingkupLog (SDD 9.3)", () => {
  it("Admin dan Penjamin Mutu seluruh data membaca semua entri", () => {
    expect(syaratLingkupLog({ jenis: "ADMIN", fakultasId: null })).toEqual({});
    expect(syaratLingkupLog({ jenis: "PENJAMIN_MUTU", fakultasId: null })).toEqual({});
  });

  it("lingkup fakultas dan program studi menyaring kolom lingkup", () => {
    expect(syaratLingkupLog({ jenis: "ADMIN", fakultasId: 2 })).toEqual({ fakultasId: 2 });
    expect(syaratLingkupLog({ jenis: "PENJAMIN_MUTU", fakultasId: 3 })).toEqual({ fakultasId: 3 });
    expect(syaratLingkupLog({ jenis: "KAPRODI", prodiId: 1 })).toEqual({ prodiId: 1 });
  });

  it("Koordinator dan Dosen tidak membaca log audit", () => {
    expect(syaratLingkupLog({ jenis: "KOORDINATOR", mataKuliahId: 1, periodeId: 2 })).toBeNull();
    expect(syaratLingkupLog({ jenis: "DOSEN", periodeId: 2 })).toBeNull();
  });
});

describe("bacaPenyaringLog", () => {
  it("membaca penyaring yang valid dan mengabaikan isian kosong", () => {
    const { penyaring, tidakValid } = bacaPenyaringLog({ pelaku: "4", aksi: "UBAH", objek: "cpmk_cpl", idRekaman: "", dari: "2026-12-01", sampai: "2026-12-06" });
    expect(penyaring).toEqual({ pelaku: 4, aksi: "UBAH", objek: "cpmk_cpl", dari: "2026-12-01", sampai: "2026-12-06", halaman: 1 });
    expect(tidakValid).toEqual([]);
  });

  it("mengabaikan penyaring yang tidak valid dan melaporkannya", () => {
    const { penyaring, tidakValid } = bacaPenyaringLog({ pelaku: "abc", aksi: "HAPUS_SEMUA", dari: "2026-02-31", halaman: "-1", objek: "DROP TABLE" });
    expect(penyaring).toEqual({ halaman: 1 });
    expect(tidakValid).toEqual(["Pelaku", "Aksi", "Objek", "Tanggal dari", "Halaman"]);
  });

  it("menolak rentang tanggal terbalik", () => {
    const { penyaring, tidakValid } = bacaPenyaringLog({ dari: "2026-12-06", sampai: "2026-12-01" });
    expect(penyaring.dari).toBeUndefined();
    expect(penyaring.sampai).toBeUndefined();
    expect(tidakValid).toEqual(["Rentang tanggal"]);
  });
});

describe("syaratPenyaringLog", () => {
  it("rentang tanggal mengikuti hari kalender WIB dan inklusif", () => {
    expect(syaratPenyaringLog({ dari: "2026-12-06", sampai: "2026-12-06", halaman: 1 })).toEqual({
      dibuatPada: { gte: new Date("2026-12-05T17:00:00Z"), lt: new Date("2026-12-06T17:00:00Z") },
    });
  });

  it("memetakan pelaku, aksi, objek, dan ID rekaman", () => {
    expect(syaratPenyaringLog({ pelaku: 3, aksi: "HAPUS", objek: "cpl", idRekaman: 7, halaman: 2 })).toEqual({
      penggunaId: 3,
      aksi: "HAPUS",
      namaTabel: "cpl",
      idRekaman: 7,
    });
  });
});

describe("rincianPerubahan", () => {
  it("UBAH: hanya bidang yang berbeda", () => {
    expect(rincianPerubahan({ porsi: "100", status: "DISETUJUI", cplId: 1 }, { porsi: "60", status: "DIUSULKAN", cplId: 1 })).toEqual([
      { bidang: "porsi", sebelum: "100", sesudah: "60" },
      { bidang: "status", sebelum: "DISETUJUI", sesudah: "DIUSULKAN" },
    ]);
  });

  it("TAMBAH dan HAPUS: seluruh bidang, nilai kosong sebagai tanda pisah", () => {
    expect(rincianPerubahan(null, { kode: "CPL-03", urutan: null, profilLulusanId: [1, 2] })).toEqual([
      { bidang: "kode", sebelum: "–", sesudah: "CPL-03" },
      { bidang: "urutan", sebelum: "–", sesudah: "–" },
      { bidang: "profilLulusanId", sebelum: "–", sesudah: "[1,2]" },
    ]);
    expect(rincianPerubahan({ aktif: true }, null)).toEqual([{ bidang: "aktif", sebelum: "true", sesudah: "–" }]);
  });

  it("data bukan objek tidak memiliki rincian", () => {
    expect(rincianPerubahan(null, null)).toEqual([]);
  });
});
