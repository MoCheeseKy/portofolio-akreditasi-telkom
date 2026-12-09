"use server";

import { revalidatePath } from "next/cache";

import { PESAN_VALIDASI, rincianZod } from "@/lib/validation/form";
import { berhasil, gagal, type HasilAksi } from "@/lib/action-result";
import { wajibAktor, wajibLingkup } from "@/server/security/access/roles";
import { hasilGalat } from "@/server/shared/errors";
import * as keterkaitan from "@/server/modules/curriculum/mapping";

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
  revalidatePath("/curriculum/matrix");
  return berhasil(null);
}
