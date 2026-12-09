import Decimal from "decimal.js";
import { describe, expect, it, vi } from "vitest";

import type { StatusKeterkaitan } from "@/generated/prisma/enums";
import { GalatLayanan } from "@/server/shared/errors";

vi.mock("@/server/infra/db", () => ({ prisma: {} }));

const { periksaValidasiKeterkaitan, rencanakanKeterkaitan, skemaUsulanKeterkaitan, skemaValidasiKeterkaitan } = await import("@/server/modules/curriculum/mapping");

const tersimpan = (cplId: number, porsi: string, status: StatusKeterkaitan) => ({ cplId, kodeCpl: `CPL-0${cplId}`, porsi: new Decimal(porsi), status });
const usulan = (cplId: number, porsi: string, usulkanUlang = false) => ({ cplId, porsi, usulkanUlang });
const tersedia = new Set([1, 2, 3]);

describe("skema usulan keterkaitan (KF-OBE-06)", () => {
  it("menormalkan porsi berkoma dan memberi bawaan usulkanUlang", () => {
    const hasil = skemaUsulanKeterkaitan.parse({ mataKuliahId: 1, cpmkId: 2, keterkaitan: [{ cplId: 1, porsi: "50,5" }] });
    expect(hasil.keterkaitan).toEqual([{ cplId: 1, porsi: "50.5", usulkanUlang: false }]);
  });

  it("menerima daftar kosong untuk menarik semua usulan", () => {
    expect(skemaUsulanKeterkaitan.safeParse({ mataKuliahId: 1, cpmkId: 2, keterkaitan: [] }).success).toBe(true);
  });

  it("melaporkan porsi di luar 1–100 dan CPL ganda per baris", () => {
    const hasil = skemaUsulanKeterkaitan.safeParse({
      mataKuliahId: 1,
      cpmkId: 2,
      keterkaitan: [usulan(1, "0,5"), usulan(2, "100"), usulan(2, "101")],
    });
    const pesan = Object.fromEntries((hasil.error?.issues ?? []).map((i) => [i.path.join("."), i.message]));
    expect(pesan).toEqual({ "keterkaitan.0.porsi": "Porsi harus di antara 1 dan 100.", "keterkaitan.2.porsi": "Porsi harus di antara 1 dan 100." });
  });

  it("menandai CPL yang tercantum dua kali", () => {
    const hasil = skemaUsulanKeterkaitan.safeParse({ mataKuliahId: 1, cpmkId: 2, keterkaitan: [usulan(2, "100"), usulan(2, "50")] });
    expect(hasil.error?.issues.map((i) => [i.path.join("."), i.message])).toEqual([["keterkaitan.1.cplId", "CPL ini sudah tercantum."]]);
  });
});

describe("rencanakanKeterkaitan", () => {
  it("menambah usulan baru dan melewati yang tidak berubah", () => {
    const rencana = rencanakanKeterkaitan([tersimpan(1, "100", "DISETUJUI")], [usulan(1, "100"), usulan(2, "40")], tersedia);
    expect(rencana).toEqual({ tambah: [{ cplId: 2, porsi: "40" }], usulkanUlang: [], hapus: [] });
  });

  it("porsi yang sama dengan penulisan berbeda dianggap tidak berubah", () => {
    expect(rencanakanKeterkaitan([tersimpan(1, "50.5", "DIUSULKAN")], [usulan(1, "50.50")], tersedia)).toEqual({ tambah: [], usulkanUlang: [], hapus: [] });
  });

  it("porsi keterkaitan yang disetujui diubah: kembali diusulkan", () => {
    const rencana = rencanakanKeterkaitan([tersimpan(1, "100", "DISETUJUI")], [usulan(1, "60")], tersedia);
    expect(rencana).toEqual({ tambah: [], usulkanUlang: [{ cplId: 1, porsi: "60" }], hapus: [] });
  });

  it("usulan ditolak diusulkan ulang hanya bila porsinya berubah atau diminta", () => {
    const lama = [tersimpan(1, "100", "DITOLAK"), tersimpan(2, "100", "DITOLAK"), tersimpan(3, "100", "DITOLAK")];
    const rencana = rencanakanKeterkaitan(lama, [usulan(1, "100"), usulan(2, "100", true), usulan(3, "80")], tersedia);
    expect(rencana).toEqual({ tambah: [], usulkanUlang: [{ cplId: 2, porsi: "100" }, { cplId: 3, porsi: "80" }], hapus: [] });
  });

  it("usulkanUlang tidak berpengaruh pada keterkaitan yang tidak ditolak", () => {
    const rencana = rencanakanKeterkaitan([tersimpan(1, "100", "DISETUJUI")], [usulan(1, "100", true)], tersedia);
    expect(rencana).toEqual({ tambah: [], usulkanUlang: [], hapus: [] });
  });

  it("menghapus usulan yang diusulkan atau ditolak", () => {
    const rencana = rencanakanKeterkaitan([tersimpan(1, "100", "DIUSULKAN"), tersimpan(2, "100", "DITOLAK")], [], tersedia);
    expect(rencana).toEqual({ tambah: [], usulkanUlang: [], hapus: [1, 2] });
  });

  it("menolak penghapusan keterkaitan yang disetujui", () => {
    const rencana = rencanakanKeterkaitan([tersimpan(1, "100", "DISETUJUI"), tersimpan(2, "100", "DIUSULKAN")], [], tersedia);
    expect(rencana).toBeInstanceOf(GalatLayanan);
    expect((rencana as GalatLayanan).kode).toBe("KETERKAITAN_DISETUJUI");
    expect((rencana as GalatLayanan).message).toContain("CPL-01");
  });

  it("menolak CPL di luar pilihan, tetapi membiarkan keterkaitan lama ke CPL nonaktif", () => {
    const lama = [tersimpan(4, "100", "DISETUJUI")];
    expect(rencanakanKeterkaitan(lama, [usulan(4, "100")], tersedia)).toEqual({ tambah: [], usulkanUlang: [], hapus: [] });

    const baru = rencanakanKeterkaitan(lama, [usulan(4, "100"), usulan(9, "100")], tersedia);
    expect((baru as GalatLayanan).rincian).toEqual({
      "keterkaitan.1.cplId": ["CPL ini nonaktif atau berada di luar kurikulum mata kuliah. Pilih CPL aktif pada kurikulum yang sama."],
    });

    const ubah = rencanakanKeterkaitan(lama, [usulan(4, "50")], tersedia);
    expect((ubah as GalatLayanan).rincian?.["keterkaitan.0.cplId"]?.[0]).toContain("CPL-04 sudah nonaktif");
  });
});

describe("skema validasi keterkaitan (KF-OBE-07)", () => {
  const dasar = { cpmkId: 1, cplId: 2, statusTerlihat: "DIUSULKAN", porsiTerlihat: "100" };

  it("catatan wajib saat menolak", () => {
    const hasil = skemaValidasiKeterkaitan.safeParse({ ...dasar, keputusan: "TOLAK", catatan: "   " });
    expect(hasil.error?.issues.map((i) => [i.path.join("."), i.message])).toEqual([
      ["catatan", "Catatan wajib diisi saat menolak atau mencabut keterkaitan. Tuliskan alasannya untuk Koordinator."],
    ]);
  });

  it("menyetujui tanpa catatan", () => {
    expect(skemaValidasiKeterkaitan.parse({ ...dasar, keputusan: "SETUJUI" })).toMatchObject({ keputusan: "SETUJUI", catatan: null });
  });

  it("menolak keputusan yang tidak dikenal", () => {
    expect(skemaValidasiKeterkaitan.safeParse({ ...dasar, keputusan: "HAPUS" }).error?.issues[0]?.message).toBe("Keputusan tidak valid.");
  });
});

describe("periksaValidasiKeterkaitan", () => {
  const keadaan = (status: StatusKeterkaitan, porsi = "100", cpmkAktif = true, cplAktif = true) => ({ status, porsi: new Decimal(porsi), cpmkAktif, cplAktif });
  const putusan = (keputusan: "SETUJUI" | "TOLAK", statusTerlihat: StatusKeterkaitan, porsiTerlihat = "100") => ({ keputusan, statusTerlihat, porsiTerlihat });

  it("menyetujui dan menolak usulan yang diusulkan", () => {
    expect(periksaValidasiKeterkaitan(keadaan("DIUSULKAN"), putusan("SETUJUI", "DIUSULKAN"))).toBeNull();
    expect(periksaValidasiKeterkaitan(keadaan("DIUSULKAN"), putusan("TOLAK", "DIUSULKAN"))).toBeNull();
  });

  it("mencabut keterkaitan yang disetujui", () => {
    expect(periksaValidasiKeterkaitan(keadaan("DISETUJUI", "60"), putusan("TOLAK", "DISETUJUI", "60.00"))).toBeNull();
  });

  it("konflik bila status atau porsi berubah sejak dilihat", () => {
    expect(periksaValidasiKeterkaitan(keadaan("DIUSULKAN", "60"), putusan("SETUJUI", "DIUSULKAN", "100"))?.kode).toBe("KONFLIK");
    expect(periksaValidasiKeterkaitan(keadaan("DISETUJUI"), putusan("TOLAK", "DIUSULKAN"))?.kode).toBe("KONFLIK");
  });

  it("tidak menyetujui ulang atau menolak dua kali", () => {
    expect(periksaValidasiKeterkaitan(keadaan("DISETUJUI"), putusan("SETUJUI", "DISETUJUI"))?.kode).toBe("STATUS_TIDAK_SESUAI");
    expect(periksaValidasiKeterkaitan(keadaan("DITOLAK"), putusan("TOLAK", "DITOLAK"))?.kode).toBe("STATUS_TIDAK_SESUAI");
  });

  it("tidak menyetujui usulan pada CPMK atau CPL nonaktif, tetapi tetap dapat menolaknya", () => {
    expect(periksaValidasiKeterkaitan(keadaan("DIUSULKAN", "100", false), putusan("SETUJUI", "DIUSULKAN"))?.message).toContain("CPMK pada usulan");
    expect(periksaValidasiKeterkaitan(keadaan("DIUSULKAN", "100", true, false), putusan("SETUJUI", "DIUSULKAN"))?.message).toContain("CPL pada usulan");
    expect(periksaValidasiKeterkaitan(keadaan("DIUSULKAN", "100", false), putusan("TOLAK", "DIUSULKAN"))).toBeNull();
  });
});
