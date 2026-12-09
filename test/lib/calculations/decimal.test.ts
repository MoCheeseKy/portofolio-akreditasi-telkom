import { describe, expect, it } from "vitest";
import { Decimal, bulatkan, jumlahkan, keDesimal } from "@/lib/calculations/decimal";

describe("desimal", () => {
  it("keDesimal menerima angka, teks, Decimal, dan objek ber-toString seperti Prisma.Decimal", () => {
    const prismaDecimal = { toString: () => "66.6667" };
    expect(keDesimal(prismaDecimal).equals(new Decimal("66.6667"))).toBe(true);
    expect(keDesimal("12.34").toNumber()).toBe(12.34);
    expect(keDesimal(5).toNumber()).toBe(5);
    const asli = new Decimal(1);
    expect(keDesimal(asli)).toBe(asli);
  });

  it("bulatkan memakai dua desimal dengan setengah dibulatkan ke atas (KF-HIT-06)", () => {
    expect(bulatkan(new Decimal("66.665")).toFixed(2)).toBe("66.67");
    expect(bulatkan(new Decimal("66.664")).toFixed(2)).toBe("66.66");
    expect(bulatkan(new Decimal(200).dividedBy(3)).toFixed(2)).toBe("66.67");
  });

  it("jumlahkan daftar kosong menghasilkan 0", () => {
    expect(jumlahkan([]).toNumber()).toBe(0);
  });
});
