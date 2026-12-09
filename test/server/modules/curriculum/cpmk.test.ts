import { describe, expect, it, vi } from "vitest";

vi.mock("@/server/infra/db", () => ({ prisma: {} }));

const { periksaSusunanCpmk, skemaDaftarCpmk } = await import("@/server/modules/curriculum/cpmk");

const baris = (kode: string, bobot: string, id: number | null = null) => ({ id, kode, rumusan: `Rumusan ${kode}`, bobot, metodePembelajaranId: [] });

describe("skema susunan CPMK (KF-OBE-04)", () => {
  it("menormalkan kode, bobot berkoma, dan metode ganda", () => {
    const hasil = skemaDaftarCpmk.parse({
      mataKuliahId: 1,
      cpmk: [{ id: null, kode: " cpmk-011 ", rumusan: " Mampu menjelaskan. ", bobot: "30,5", metodePembelajaranId: [3, 1, 3] }],
    });
    expect(hasil.cpmk[0]).toEqual({ id: null, kode: "CPMK-011", rumusan: "Mampu menjelaskan.", bobot: "30.5", metodePembelajaranId: [1, 3] });
  });

  it("melaporkan galat per baris dengan jalur indeks", () => {
    const hasil = skemaDaftarCpmk.safeParse({ mataKuliahId: 1, cpmk: [baris("CPMK-1", "100"), baris("", "0")] });
    const pesan = Object.fromEntries((hasil.error?.issues ?? []).map((i) => [i.path.join("."), i.message]));
    expect(pesan).toEqual({ "cpmk.1.kode": "Kode CPMK wajib diisi.", "cpmk.1.bobot": "Bobot harus lebih dari 0." });
  });

  it("menolak susunan kosong dan bobot di atas 100", () => {
    expect(skemaDaftarCpmk.safeParse({ mataKuliahId: 1, cpmk: [] }).error?.issues[0]?.message).toBe("Susunan CPMK minimal berisi satu CPMK.");
    expect(skemaDaftarCpmk.safeParse({ mataKuliahId: 1, cpmk: [baris("A", "100,5")] }).error?.issues[0]?.message).toBe(
      "Bobot harus di antara 0 dan 100.",
    );
  });
});

describe("periksaSusunanCpmk (KF-OBE-05)", () => {
  it("menerima jumlah bobot tepat 100", () => {
    expect(periksaSusunanCpmk([baris("A", "30"), baris("B", "70")])).toBeNull();
    expect(periksaSusunanCpmk([baris("A", "33.33"), baris("B", "33.33"), baris("C", "33.34")])).toBeNull();
  });

  it("menolak jumlah bobot selain 100 dengan pesan SRS", () => {
    const galat = periksaSusunanCpmk([baris("A", "30"), baris("B", "60")]);
    expect(galat?.kode).toBe("BOBOT_TIDAK_100");
    expect(galat?.message).toBe("Jumlah bobot CPMK 90%. Jumlah bobot harus 100%.");
    expect(periksaSusunanCpmk([baris("A", "62.5"), baris("B", "40")])?.message).toBe("Jumlah bobot CPMK 102,5%. Jumlah bobot harus 100%.");
  });

  it("menandai kode ganda pada baris berikutnya", () => {
    const galat = periksaSusunanCpmk([baris("A", "50"), baris("A", "50")]);
    expect(galat?.kode).toBe("KODE_GANDA");
    expect(galat?.rincian).toEqual({ "cpmk.1.kode": ["Kode A sudah dipakai CPMK ke-1."] });
  });

  it("menolak CPMK yang sama dicantumkan dua kali", () => {
    expect(periksaSusunanCpmk([baris("A", "50", 4), baris("B", "50", 4)])?.kode).toBe("VALIDASI");
  });
});
