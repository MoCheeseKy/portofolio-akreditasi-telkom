import { describe, expect, it } from "vitest";

import { hasilGalat } from "@/server/errors";
import { AksesDitolak, responsGalatAkses } from "./errors";

describe("galat akses", () => {
  it("mengubah AksesDitolak menjadi hasil gagal dan respons 403", async () => {
    const galat = new AksesDitolak("Di luar lingkup.");
    expect(hasilGalat(galat)).toEqual({ ok: false, kode: "AKSES_DITOLAK", pesan: "Di luar lingkup.", rincian: undefined });

    const respons = responsGalatAkses(galat);
    expect(respons.status).toBe(403);
    expect(await respons.json()).toEqual({ ok: false, kode: "AKSES_DITOLAK", pesan: "Di luar lingkup." });
  });

  it("melempar ulang galat lain, misalnya pengalihan", () => {
    const lain = new Error("NEXT_REDIRECT");
    expect(() => hasilGalat(lain)).toThrow(lain);
    expect(() => responsGalatAkses(lain)).toThrow(lain);
  });
});
