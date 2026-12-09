import { describe, expect, it } from "vitest";
import { Decimal } from "@/lib/calculations/decimal";
import { susunKesimpulan } from "@/lib/calculations/conclusion";

describe("AB-13 susunKesimpulan", () => {
  it("menyusun kalimat sesuai templat SRS", () => {
    expect(susunKesimpulan(10, 8, new Decimal(75))).toBe(
      "Secara umum, dari 10 CPL yang diukur, sebanyak 8 CPL telah tercapai dengan persentase capaian " +
        "minimal 75%. 2 CPL belum tercapai dan akan ditindaklanjuti pada tahun ajaran berikutnya " +
        "melalui rencana perbaikan.",
    );
  });

  it("menulis standar berdesimal dengan koma", () => {
    expect(susunKesimpulan(2, 2, new Decimal("72.5"))).toContain("minimal 72,5%. 0 CPL belum tercapai");
  });

  it("menolak jumlah yang tidak masuk akal", () => {
    expect(() => susunKesimpulan(2, 3, new Decimal(75))).toThrow(RangeError);
    expect(() => susunKesimpulan(-1, 0, new Decimal(75))).toThrow(RangeError);
    expect(() => susunKesimpulan(2.5, 1, new Decimal(75))).toThrow(RangeError);
  });
});
