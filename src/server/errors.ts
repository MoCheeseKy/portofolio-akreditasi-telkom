import { Prisma } from "@/generated/prisma/client";
import { gagal, type HasilAksi } from "@/lib/action-result";
import { AksesDitolak } from "./access/errors";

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

/** Pelanggaran indeks unik (Prisma P2002). */
export function apakahDuplikat(galat: unknown): boolean {
  return galat instanceof Prisma.PrismaClientKnownRequestError && galat.code === "P2002";
}

/** Salinan data rekaman untuk `data_sebelum`/`data_sesudah` log audit (tanggal menjadi teks ISO). */
export function keJson(data: object): Prisma.InputJsonValue {
  return JSON.parse(JSON.stringify(data)) as Prisma.InputJsonValue;
}
