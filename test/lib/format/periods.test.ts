import { describe, expect, it } from "vitest";

import { bandingkanPeriodeTerbaru, labelPeriode } from "@/lib/format/periods";

describe("labelPeriode", () => {
  it("menggabungkan tahun ajaran dan nama semester", () => {
    expect(labelPeriode({ tahunAjaran: "2026/2027", semester: "GANJIL" })).toBe("2026/2027 Ganjil");
    expect(labelPeriode({ tahunAjaran: "2025/2026", semester: "PENDEK" })).toBe("2025/2026 Pendek");
  });
});

describe("bandingkanPeriodeTerbaru", () => {
  it("mengurutkan dari tahun ajaran dan semester terbaru", () => {
    const daftar = [
      { tahunAjaran: "2025/2026", semester: "GANJIL" as const },
      { tahunAjaran: "2026/2027", semester: "GANJIL" as const },
      { tahunAjaran: "2025/2026", semester: "GENAP" as const },
    ].sort(bandingkanPeriodeTerbaru);
    expect(daftar.map(labelPeriode)).toEqual(["2026/2027 Ganjil", "2025/2026 Genap", "2025/2026 Ganjil"]);
  });
});
