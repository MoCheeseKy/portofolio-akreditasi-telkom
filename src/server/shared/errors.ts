import "server-only";

import { Prisma } from "@/generated/prisma/client";
import { gagal, type HasilAksi } from "@/lib/action-result";

/**
 * Galat SDD 9.2 langkah 2–4: peran aktif tidak berhak atau objek di luar lingkupnya.
 * Server Action mengubahnya menjadi hasil gagal (`hasilGalat`); Route Handler menjadi HTTP 403 (`responsGalatAkses`).
 */
export class AksesDitolak extends Error {
  readonly kode = "AKSES_DITOLAK";

  constructor(pesan: string) {
    super(pesan);
    this.name = "AksesDitolak";
  }
}

/**
 * Galat aturan bisnis dari modul layanan, misalnya periode ditutup atau kode ganda (SDD 9.2
 * langkah 5). Pesannya ditampilkan langsung kepada pengguna: sebutkan penyebab dan cara memperbaikinya.
 */
export class GalatLayanan extends Error {
  constructor(
    readonly kode: string,
    pesan: string,
    readonly rincian?: Record<string, string[]>,
  ) {
    super(pesan);
    this.name = "GalatLayanan";
  }
}

/**
 * Untuk blok `catch` Server Action: `AksesDitolak` dan `GalatLayanan` menjadi hasil gagal (SDD 10.1);
 * galat lain, termasuk pengalihan dari `wajibSesi`, dilempar ulang.
 */
export function hasilGalat(galat: unknown): HasilAksi<never> {
  if (galat instanceof AksesDitolak) return gagal(galat.kode, galat.message);
  if (galat instanceof GalatLayanan) return gagal(galat.kode, galat.message, galat.rincian);
  throw galat;
}

/** Untuk Route Handler: `AksesDitolak` menjadi respons 403; galat lain dilempar ulang. */
export function responsGalatAkses(galat: unknown): Response {
  if (galat instanceof AksesDitolak) {
    return Response.json({ ok: false, kode: galat.kode, pesan: galat.message }, { status: 403 });
  }
  throw galat;
}

/** Pelanggaran indeks unik (Prisma P2002). */
export function apakahDuplikat(galat: unknown): boolean {
  return galat instanceof Prisma.PrismaClientKnownRequestError && galat.code === "P2002";
}
