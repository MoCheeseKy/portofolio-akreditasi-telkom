import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/server/infra/db", () => ({ prisma: {} }));

const { namaBerkasLampiran } = await import("@/server/modules/portfolios/program/attachments");

const kepala = { prodi: "S1 SI", kurikulum: "KUR/2024", angkatan: 2024, periode: "2026/2027 Ganjil", keadaan: "" };

describe("namaBerkasLampiran", () => {
  it("menandai Draf dan mengganti karakter yang tidak sah di nama berkas", () => {
    expect(namaBerkasLampiran("matriks", kepala, true)).toBe("Matriks CPL-CPMK-MK KUR-2024 Angkatan 2024 2026-2027 Ganjil (Draf).xlsx");
    expect(namaBerkasLampiran("rekap-nilai-cpmk", kepala, false)).toBe("Rekap Nilai CPMK KUR-2024 Angkatan 2024 2026-2027 Ganjil.xlsx");
  });
});
