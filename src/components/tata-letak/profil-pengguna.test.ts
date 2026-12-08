import { describe, expect, it, vi } from "vitest";

vi.mock("@/app/(auth)/actions", () => ({ keluar: vi.fn() }));
vi.mock("@/app/(app)/actions", () => ({ gantiPeranAktif: vi.fn() }));

const { inisial } = await import("./profil-pengguna");

describe("inisial", () => {
  it("mengambil huruf awal nama depan dan belakang, tanpa gelar", () => {
    expect(inisial("Dr. Ratna Wulandari, S.T., M.T.")).toBe("RW");
    expect(inisial("Budi Santoso, S.Kom., M.Kom.")).toBe("BS");
    expect(inisial("Administrator")).toBe("A");
    expect(inisial("  ")).toBe("?");
  });
});
