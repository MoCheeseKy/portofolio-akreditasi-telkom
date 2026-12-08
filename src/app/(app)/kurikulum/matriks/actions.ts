"use server";

import { revalidatePath } from "next/cache";

import { PESAN_VALIDASI, rincianZod } from "@/lib/formulir";
import { berhasil, gagal, type HasilAksi } from "@/lib/hasil-aksi";
import { wajibAktor, wajibLingkup } from "@/server/akses/peran";
import { hasilGalat } from "@/server/galat";
import * as keterkaitan from "@/server/kurikulum/keterkaitan";

/*
 * Server Action validasi keterkaitan CPMK–CPL (SDD 10.2, KF-OBE-07). Hanya Kaprodi, pada kurikulum
 * program studinya; lingkup diperiksa lewat kurikulum CPMK (SDD 9.2).
 */

export async function validasiKeterkaitan(masukan: unknown): Promise<HasilAksi<null>> {
  try {
    const aktor = await wajibAktor(["KAPRODI"]);
    const hasil = keterkaitan.skemaValidasiKeterkaitan.safeParse(masukan);
    if (!hasil.success) return gagal("VALIDASI", PESAN_VALIDASI, rincianZod(hasil.error));
    await wajibLingkup({ jenis: "kurikulum", id: await keterkaitan.kurikulumCpmk(hasil.data.cpmkId) });
    await keterkaitan.validasiKeterkaitan(aktor, hasil.data);
  } catch (galat) {
    return hasilGalat(galat);
  }
  revalidatePath("/kurikulum/matriks");
  return berhasil(null);
}
