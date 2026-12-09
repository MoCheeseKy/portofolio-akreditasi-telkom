import { describe, expect, it } from "vitest";

import { formatTanggal, keTeksTanggal, tanggalHariIni } from "@/lib/format/date";

describe("tanggalHariIni", () => {
  it("memakai tanggal WIB, bukan UTC", () => {
    // 5 Desember 2026 pukul 20.00 UTC sudah 6 Desember pukul 03.00 WIB.
    expect(tanggalHariIni(new Date("2026-12-05T20:00:00Z")).toISOString()).toBe("2026-12-06T00:00:00.000Z");
    expect(tanggalHariIni(new Date("2026-12-05T10:00:00Z")).toISOString()).toBe("2026-12-05T00:00:00.000Z");
  });
});

describe("keTeksTanggal dan formatTanggal", () => {
  it("menulis kolom date sebagai YYYY-MM-DD dan menampilkannya dalam bahasa Indonesia", () => {
    expect(keTeksTanggal(new Date("2026-08-24T00:00:00Z"))).toBe("2026-08-24");
    expect(formatTanggal("2026-08-24")).toBe("24 Agu 2026");
  });
});
