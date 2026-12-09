import { describe, expect, it } from "vitest";

import { normalkanNamaPengguna, POLA_KODE_DOSEN, POLA_NAMA_PENGGUNA } from "@/lib/validation/login-identity";

describe("normalkanNamaPengguna", () => {
  it("membuang spasi tepi dan membesarkan huruf", () => {
    expect(normalkanNamaPengguna(" jti ")).toBe("JTI");
    expect(normalkanNamaPengguna("admin")).toBe("ADMIN");
  });
});

describe("POLA_KODE_DOSEN", () => {
  it.each(["JTI", "AB", "DSN01"])("menerima %s", (kode) => expect(POLA_KODE_DOSEN.test(kode)).toBe(true));
  it.each(["J", "J TI", "JTI-1", "ABCDEFGHIJK", "jti"])("menolak %s", (kode) => expect(POLA_KODE_DOSEN.test(kode)).toBe(false));
});

describe("POLA_NAMA_PENGGUNA", () => {
  it.each(["JTI", "ADMIN", "PMUTU", "ABCDEFGHIJKLMNOPQRST"])("menerima %s", (nama) => expect(POLA_NAMA_PENGGUNA.test(nama)).toBe(true));
  it.each(["A", "admin", "ADMIN 1", "admin@fif.ac.id", "ABCDEFGHIJKLMNOPQRSTU"])("menolak %s", (nama) =>
    expect(POLA_NAMA_PENGGUNA.test(nama)).toBe(false),
  );
});
