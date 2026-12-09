import { describe, expect, it } from "vitest";

import { desimalWajib, idOpsional, objekFormulir, tanggalOpsional } from "@/lib/validation/form";

describe("pembantu formulir", () => {
  it("mengubah FormData menjadi objek", () => {
    const fd = new FormData();
    fd.set("nama", "FIF");
    fd.set("id", "");
    expect(objekFormulir(fd)).toEqual({ nama: "FIF", id: "" });
  });

  it("idOpsional: kosong menjadi null, angka menjadi number, selain itu ditolak", () => {
    expect(idOpsional.parse("")).toBeNull();
    expect(idOpsional.parse(undefined)).toBeNull();
    expect(idOpsional.parse("12")).toBe(12);
    expect(idOpsional.safeParse("-1").success).toBe(false);
    expect(idOpsional.safeParse("abc").success).toBe(false);
  });

  it("tanggalOpsional: kosong menjadi null", () => {
    expect(tanggalOpsional("Tenggat").parse("")).toBeNull();
    expect(tanggalOpsional("Tenggat").parse("2027-01-29")?.toISOString()).toBe("2027-01-29T00:00:00.000Z");
  });

  it("desimalWajib: menerima koma atau titik, menormalkan, dan memeriksa rentang serta jumlah desimal", () => {
    const s = desimalWajib("Standar", 0, 100);
    expect(s.parse(" 75 ")).toBe("75");
    expect(s.parse("62,5")).toBe("62.5");
    expect(s.parse("62.50")).toBe("62.5");
    expect(s.parse("0")).toBe("0");
    expect(s.parse("100.00")).toBe("100");
    const pesan = (nilai: string) => s.safeParse(nilai).error?.issues.map((i) => i.message);
    expect(pesan("")).toEqual(["Standar wajib diisi."]);
    expect(pesan("100,01")).toEqual(["Standar harus di antara 0 dan 100."]);
    expect(pesan("-1")).toEqual(["Standar harus berupa angka dengan paling banyak 2 angka di belakang koma."]);
    expect(pesan("7,555")).toEqual(["Standar harus berupa angka dengan paling banyak 2 angka di belakang koma."]);
    expect(pesan("1e2")).toEqual(["Standar harus berupa angka dengan paling banyak 2 angka di belakang koma."]);
  });
});
