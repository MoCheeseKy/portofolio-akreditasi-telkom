import { describe, expect, it } from "vitest";

import { periksaKebijakanKataSandi, skemaKataSandiBaru } from "@/lib/validation/password";

describe("KNF-05 kebijakan kata sandi", () => {
  it("menerima kata sandi 8 karakter berisi huruf dan angka", () => {
    expect(periksaKebijakanKataSandi("abcdefg1")).toEqual([]);
    expect(skemaKataSandiBaru.safeParse("Sandi2026").success).toBe(true);
  });

  it("menolak kata sandi kurang dari 8 karakter", () => {
    expect(periksaKebijakanKataSandi("abc1234")).toEqual(["Kata sandi minimal 8 karakter."]);
  });

  it("menolak kata sandi lebih dari 128 karakter", () => {
    expect(periksaKebijakanKataSandi(`a1${"x".repeat(127)}`)).toEqual(["Kata sandi maksimal 128 karakter."]);
  });

  it("menolak kata sandi tanpa angka atau tanpa huruf", () => {
    expect(periksaKebijakanKataSandi("abcdefghij")).toEqual(["Kata sandi harus berisi paling sedikit satu angka."]);
    expect(periksaKebijakanKataSandi("1234567890")).toEqual(["Kata sandi harus berisi paling sedikit satu huruf."]);
  });

  it("mengumpulkan semua pelanggaran sebagai isu Zod", () => {
    const hasil = skemaKataSandiBaru.safeParse("");
    expect(hasil.success).toBe(false);
    expect(hasil.error?.issues).toHaveLength(3);
  });
});

describe("KF-AUT-11 formulir ubah kata sandi", async () => {
  const { skemaUbahKataSandi } = await import("@/lib/validation/password");
  const isi = { kataSandiLama: "Lama2026", kataSandiBaru: "Baru2026", ulangiKataSandi: "Baru2026" };
  const galat = (hasil: ReturnType<typeof skemaUbahKataSandi.safeParse>) =>
    Object.fromEntries((hasil.error?.issues ?? []).map((i) => [String(i.path[0]), i.message]));

  it("menerima isian yang benar", () => {
    expect(skemaUbahKataSandi.parse(isi)).toEqual(isi);
  });

  it("mewajibkan kata sandi saat ini", () => {
    expect(galat(skemaUbahKataSandi.safeParse({ ...isi, kataSandiLama: "" }))).toEqual({ kataSandiLama: "Kata sandi saat ini wajib diisi." });
  });

  it("menolak kata sandi baru yang tidak memenuhi KNF-05", () => {
    expect(galat(skemaUbahKataSandi.safeParse({ ...isi, kataSandiBaru: "barubaru", ulangiKataSandi: "barubaru" }))).toEqual({
      kataSandiBaru: "Kata sandi harus berisi paling sedikit satu angka.",
    });
  });

  it("menolak kata sandi baru yang sama dengan kata sandi saat ini", () => {
    expect(galat(skemaUbahKataSandi.safeParse({ ...isi, kataSandiBaru: "Lama2026", ulangiKataSandi: "Lama2026" }))).toEqual({
      kataSandiBaru: "Kata sandi baru harus berbeda dari kata sandi saat ini.",
    });
  });

  it("menolak pengulangan yang berbeda", () => {
    expect(galat(skemaUbahKataSandi.safeParse({ ...isi, ulangiKataSandi: "Baru2027" }))).toEqual({
      ulangiKataSandi: "Kata sandi tidak sama. Ketik ulang kata sandi baru yang sama persis.",
    });
  });
});
