/**
 * Galat SDD 9.2 langkah 2–4: peran aktif tidak berhak atau objek di luar lingkupnya.
 * Server Action mengubahnya menjadi hasil gagal (`hasilGalat` di `src/server/galat.ts`); Route Handler
 * menjadi HTTP 403.
 */
export class AksesDitolak extends Error {
  readonly kode = "AKSES_DITOLAK";

  constructor(pesan: string) {
    super(pesan);
    this.name = "AksesDitolak";
  }
}

/** Untuk Route Handler: `AksesDitolak` menjadi respons 403; galat lain dilempar ulang. */
export function responsGalatAkses(galat: unknown): Response {
  if (galat instanceof AksesDitolak) {
    return Response.json({ ok: false, kode: galat.kode, pesan: galat.message }, { status: 403 });
  }
  throw galat;
}
