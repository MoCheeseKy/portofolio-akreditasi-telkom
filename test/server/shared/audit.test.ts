import { describe, expect, it } from "vitest";

import { alamatIpValid, keJson, LINGKUP_UMUM, lingkupKelas, lingkupMataKuliah, lingkupProdi } from "@/server/shared/audit";

describe("alamatIpValid", () => {
  it("mengambil alamat pertama dari x-forwarded-for", () => {
    expect(alamatIpValid("203.0.113.7, 10.0.0.1")).toBe("203.0.113.7");
    expect(alamatIpValid("::1")).toBe("::1");
  });

  it("mengembalikan null untuk nilai kosong atau bukan alamat IP", () => {
    expect(alamatIpValid(null)).toBeNull();
    expect(alamatIpValid(undefined)).toBeNull();
    expect(alamatIpValid("")).toBeNull();
    expect(alamatIpValid("bukan-ip")).toBeNull();
  });
});

describe("penurunan lingkup log audit (SDD 7.15)", () => {
  const prodi = { id: 1, fakultasId: 9 };
  const db = {
    prodi: { findUnique: async ({ where }: { where: { id: number } }) => (where.id === 1 ? prodi : null) },
    kurikulum: { findUnique: async () => ({ prodi }) },
    mataKuliah: { findUnique: async () => ({ kurikulum: { prodi } }) },
    kelas: { findUnique: async () => null },
  } as unknown as Parameters<typeof lingkupProdi>[0];

  it("program studi selalu membawa fakultasnya", async () => {
    expect(await lingkupProdi(db, 1)).toEqual({ fakultasId: 9, prodiId: 1 });
    expect(await lingkupMataKuliah(db, 5)).toEqual({ fakultasId: 9, prodiId: 1 });
  });

  it("tanpa program studi atau objek tidak ditemukan menjadi lingkup umum", async () => {
    expect(await lingkupProdi(db, null)).toEqual(LINGKUP_UMUM);
    expect(await lingkupProdi(db, 2)).toEqual(LINGKUP_UMUM);
    expect(await lingkupKelas(db, 3)).toEqual(LINGKUP_UMUM);
  });
});

describe("keJson", () => {
  it("mengubah tanggal menjadi teks ISO agar aman disimpan di kolom JSON audit", () => {
    expect(keJson({ id: 1, tanggal: new Date("2026-08-24T00:00:00.000Z") })).toEqual({
      id: 1,
      tanggal: "2026-08-24T00:00:00.000Z",
    });
  });
});
