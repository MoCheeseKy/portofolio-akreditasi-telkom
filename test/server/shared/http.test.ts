import { describe, expect, it } from "vitest";

import { asalSah, lampiran } from "@/server/shared/http";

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

describe("lampiran (RFC 6266)", () => {
  it("menghasilkan Content-Disposition aman untuk karakter non-ASCII dan tanda kutip", () => {
    expect(lampiran('Laporan "CPL" 2026–2027.pdf')).toContain('filename="Laporan _CPL_ 2026_2027.pdf"; filename*=UTF-8\'\'');
  });
});
