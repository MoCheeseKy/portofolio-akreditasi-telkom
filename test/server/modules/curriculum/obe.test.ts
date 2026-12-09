import { describe, expect, it, vi } from "vitest";

vi.mock("@/server/infra/db", () => ({ prisma: {} }));

const { skemaCpl, skemaProfilLulusan } = await import("@/server/modules/curriculum/obe");

const galatField = (hasil: { success: boolean; error?: { issues: { path: PropertyKey[]; message: string }[] } }) =>
  Object.fromEntries((hasil.error?.issues ?? []).map((i) => [String(i.path[0]), i.message]));

describe("skema Profil Lulusan (KF-OBE-01)", () => {
  it("menormalkan kode dan menjadikan deskripsi kosong null", () => {
    expect(skemaProfilLulusan.parse({ id: "", kurikulumId: "1", kode: " pl-4 ", nama: " Konsultan TI ", deskripsi: "" })).toEqual({
      id: null,
      kurikulumId: 1,
      kode: "PL-4",
      nama: "Konsultan TI",
      deskripsi: null,
    });
  });

  it("mewajibkan kode dan nama", () => {
    expect(galatField(skemaProfilLulusan.safeParse({ kurikulumId: "1", kode: "", nama: " " }))).toEqual({
      kode: "Kode profil lulusan wajib diisi.",
      nama: "Nama profil lulusan wajib diisi.",
    });
  });
});

describe("skema CPL (KF-OBE-02, 03)", () => {
  const dasar = { id: "", kurikulumId: "1", kode: "cpl-09", rumusan: "Mampu bekerja sama dalam tim.", aspek: "SIKAP" };

  it("menerima CPL dengan sumber turunan berulang yang dirapikan", () => {
    expect(skemaCpl.parse({ ...dasar, urutan: "9", profilLulusanId: ["3", "1", "3"] })).toEqual({
      id: null,
      kurikulumId: 1,
      kode: "CPL-09",
      rumusan: "Mampu bekerja sama dalam tim.",
      aspek: "SIKAP",
      urutan: 9,
      profilLulusanId: [1, 3],
    });
  });

  it("urutan dan sumber turunan boleh kosong", () => {
    expect(skemaCpl.parse({ ...dasar, urutan: "" })).toMatchObject({ urutan: null, profilLulusanId: [] });
  });

  it("menolak aspek kosong, rumusan kosong, dan urutan di luar rentang", () => {
    expect(galatField(skemaCpl.safeParse({ ...dasar, rumusan: "", aspek: "", urutan: "0" }))).toMatchObject({
      rumusan: "Rumusan CPL wajib diisi.",
      aspek: "Aspek CPL wajib dipilih.",
    });
    expect(galatField(skemaCpl.safeParse({ ...dasar, urutan: "1000" }))).toEqual({ urutan: "Urutan paling besar 999." });
    expect(galatField(skemaCpl.safeParse({ ...dasar, urutan: "abc" }))).toEqual({ urutan: "Urutan harus berupa bilangan bulat." });
    expect(skemaCpl.safeParse({ ...dasar, profilLulusanId: ["x"] }).success).toBe(false);
  });
});
