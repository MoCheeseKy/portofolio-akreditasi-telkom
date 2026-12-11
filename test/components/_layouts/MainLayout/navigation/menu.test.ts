import { describe, expect, it } from "vitest";

import { MENU, SUBMENU_DATA_INDUK, menuUntukPeran, rutenAktif } from "@/components/_layouts/MainLayout/navigation/menu";

const judul = (peran: Parameters<typeof menuUntukPeran>[0]) =>
  menuUntukPeran(peran).flatMap((k) => k.item.map((i) => i.judul));

describe("menuUntukPeran", () => {
  it("tanpa peran aktif hanya menampilkan item untuk semua pengguna", () => {
    expect(judul(null)).toEqual(["Beranda"]);
    expect(menuUntukPeran(null)).toHaveLength(1);
  });

  it("Admin melihat portofolio dan menu administrasi, bukan kurikulum", () => {
    expect(judul("ADMIN")).toEqual(["Beranda", "Portofolio Mata Kuliah", "Portofolio Program Studi", "Data Induk", "Penugasan", "Parameter Penilaian", "Log Audit"]);
  });

  it("Kaprodi melihat kurikulum, portofolio, parameter, dan log audit", () => {
    expect(judul("KAPRODI")).toEqual([
      "Beranda",
      "Profil Lulusan dan CPL",
      "Matriks CPMK–CPL",
      "Portofolio Mata Kuliah",
      "Portofolio Program Studi",
      "Parameter Penilaian",
      "Log Audit",
    ]);
  });

  it("Koordinator melihat CPMK dan portofolio mata kuliahnya", () => {
    expect(judul("KOORDINATOR")).toEqual(["Beranda", "CPMK Mata Kuliah", "Portofolio Mata Kuliah"]);
  });

  it("Penjamin Mutu melihat portofolio dan log audit selain beranda", () => {
    expect(judul("PENJAMIN_MUTU")).toEqual(["Beranda", "Portofolio Mata Kuliah", "Portofolio Program Studi", "Log Audit"]);
  });

  it("kelompok tanpa item terlihat dihilangkan", () => {
    expect(menuUntukPeran("DOSEN").map((k) => k.judul)).toEqual([undefined, "Portofolio"]);
  });

  it("setiap href unik dan diawali garis miring", () => {
    const href = MENU.flatMap((k) => k.item.map((i) => i.href));
    expect(new Set(href).size).toBe(href.length);
    expect(href.every((h) => h.startsWith("/"))).toBe(true);
  });

  it("submenu Data Induk memuat 12 entitas unik di bawah /admin/master-data/", () => {
    const hrefSub = SUBMENU_DATA_INDUK.flatMap((g) => g.item.map((i) => i.href));
    expect(hrefSub).toHaveLength(12);
    expect(new Set(hrefSub).size).toBe(12);
    expect(hrefSub.every((h) => h.startsWith("/admin/master-data/"))).toBe(true);
  });
});

describe("rutenAktif", () => {
  it("cocok untuk rute yang sama dan turunannya, tidak untuk awalan parsial", () => {
    expect(rutenAktif("/admin/master-data", "/admin/master-data")).toBe(true);
    expect(rutenAktif("/admin/master-data", "/admin/master-data/lecturers")).toBe(true);
    expect(rutenAktif("/audit", "/audit-lain")).toBe(false);
    expect(rutenAktif("/home", "/")).toBe(false);
  });
});
