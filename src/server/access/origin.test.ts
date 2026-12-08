import { describe, expect, it } from "vitest";

import { asalSah } from "./origin";

const APLIKASI = "http://localhost:3000";

describe("asalSah (SDD 11.1, KNF-07)", () => {
  it("menerima alamat aplikasi dan host penerima permintaan", () => {
    expect(asalSah("http://localhost:3000", "localhost:3000", APLIKASI)).toBe(true);
    expect(asalSah("https://portofolio.contoh.ac.id", "portofolio.contoh.ac.id", APLIKASI)).toBe(true);
  });

  it("menolak asal lain, asal kosong, dan asal tidak valid", () => {
    expect(asalSah("https://penyerang.contoh", "localhost:3000", APLIKASI)).toBe(false);
    expect(asalSah("http://localhost:3001", "localhost:3000", APLIKASI)).toBe(false);
    expect(asalSah(null, "localhost:3000", APLIKASI)).toBe(false);
    expect(asalSah("null", "localhost:3000", APLIKASI)).toBe(false);
    expect(asalSah("bukan url", null, APLIKASI)).toBe(false);
  });
});
