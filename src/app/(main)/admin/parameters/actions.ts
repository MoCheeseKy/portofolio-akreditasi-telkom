"use server";

import { revalidatePath } from "next/cache";

import { objekFormulir, PESAN_VALIDASI, rincianZod } from "@/lib/validation/form";
import { berhasil, gagal, type HasilAksi } from "@/lib/action-result";
import { wajibAktor, wajibLingkup } from "@/server/security/access/roles";
import * as parameter from "@/server/modules/master-data/config/parameters";
import { hasilGalat } from "@/server/shared/errors";

/*
 * Server Action parameter penilaian (SDD 10.2, KF-DI-08). Admin (seluruh data atau fakultasnya) dan
 * Kaprodi (program studinya) boleh mengubah; lingkup diperiksa lewat kurikulum (SDD 9.2, 9.3).
 */

export async function simpanParameterPenilaian(_sebelumnya: unknown, formData: FormData): Promise<HasilAksi<null>> {
  try {
    const aktor = await wajibAktor(["ADMIN", "KAPRODI"]);
    const masukan = parameter.skemaParameterPenilaian.safeParse(objekFormulir(formData));
    if (!masukan.success) return gagal("VALIDASI", PESAN_VALIDASI, rincianZod(masukan.error));
    await wajibLingkup({ jenis: "kurikulum", id: masukan.data.kurikulumId });
    await parameter.simpanParameterPenilaian(aktor, masukan.data);
  } catch (galat) {
    return hasilGalat(galat);
  }
  revalidatePath("/admin/parameters");
  return berhasil(null);
}
