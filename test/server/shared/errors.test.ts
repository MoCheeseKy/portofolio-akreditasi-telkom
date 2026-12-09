import { describe, expect, it } from "vitest";

import { AksesDitolak, GalatLayanan, hasilGalat, responsGalatAkses } from "@/server/shared/errors";

describe("galat akses dan layanan", () => {
  it("mengubah AksesDitolak menjadi hasil gagal dan respons 403", async () => {
    const galat = new AksesDitolak("Di luar lingkup.");
    expect(hasilGalat(galat)).toEqual({ ok: false, kode: "AKSES_DITOLAK", pesan: "Di luar lingkup.", rincian: undefined });

    const respons = responsGalatAkses(galat);
    expect(respons.status).toBe(403);
    expect(await respons.json()).toEqual({ ok: false, kode: "AKSES_DITOLAK", pesan: "Di luar lingkup." });
  });

  it("mengubah GalatLayanan menjadi hasil gagal beserta rincian", () => {
    const galat = new GalatLayanan("KONFLIK", "Data sudah berubah.", { nama: ["Sudah dipakai."] });
    expect(hasilGalat(galat)).toEqual({
      ok: false,
      kode: "KONFLIK",
      pesan: "Data sudah berubah.",
      rincian: { nama: ["Sudah dipakai."] },
    });
  });

  it("melempar ulang galat lain, misalnya pengalihan", () => {
    const lain = new Error("NEXT_REDIRECT");
    expect(() => hasilGalat(lain)).toThrow(lain);
    expect(() => responsGalatAkses(lain)).toThrow(lain);
  });
});
