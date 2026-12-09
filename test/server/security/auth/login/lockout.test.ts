import { describe, expect, it } from "vitest";

import { BATAS_GAGAL_MASUK, LAMA_KUNCI_MENIT, formatJamBukaKunci, masihTerkunci, pesanAkunTerkunci, setelahGagalMasuk } from "@/server/security/auth/login/lockout";

const sekarang = new Date("2026-12-05T07:20:00Z"); // 14.20 WIB

describe("KF-AUT-02 penguncian akun", () => {
  it("menambah penghitung tanpa mengunci pada kegagalan ke-1 s.d. ke-4", () => {
    for (let sebelumnya = 0; sebelumnya < BATAS_GAGAL_MASUK - 1; sebelumnya++) {
      expect(setelahGagalMasuk(sebelumnya, sekarang)).toEqual({ gagalMasuk: sebelumnya + 1, terkunciSampai: null });
    }
  });

  it("mengunci 15 menit pada kegagalan ke-5 dan mengembalikan penghitung ke 0", () => {
    const hasil = setelahGagalMasuk(BATAS_GAGAL_MASUK - 1, sekarang);
    expect(hasil.gagalMasuk).toBe(0);
    expect(hasil.terkunciSampai?.getTime()).toBe(sekarang.getTime() + LAMA_KUNCI_MENIT * 60_000);
  });

  it("tetap mengunci bila penghitung sudah melewati batas (permintaan bersamaan)", () => {
    expect(setelahGagalMasuk(BATAS_GAGAL_MASUK + 2, sekarang).terkunciSampai).not.toBeNull();
  });

  it("masihTerkunci benar hanya sebelum waktu buka kunci", () => {
    const buka = new Date(sekarang.getTime() + 60_000);
    expect(masihTerkunci(null, sekarang)).toBe(false);
    expect(masihTerkunci(buka, sekarang)).toBe(true);
    expect(masihTerkunci(buka, buka)).toBe(false);
    expect(masihTerkunci(sekarang, buka)).toBe(false);
  });

  it("menampilkan jam buka kunci dalam WIB", () => {
    const buka = setelahGagalMasuk(BATAS_GAGAL_MASUK - 1, sekarang).terkunciSampai!;
    expect(formatJamBukaKunci(buka)).toBe("14.35");
    expect(pesanAkunTerkunci(buka)).toContain("pukul 14.35 WIB");
  });
});
