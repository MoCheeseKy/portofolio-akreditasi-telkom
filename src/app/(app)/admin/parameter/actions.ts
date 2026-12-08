"use server";

import { revalidatePath } from "next/cache";

import { objekFormulir, PESAN_VALIDASI, rincianZod } from "@/lib/formulir";
import { berhasil, gagal, type HasilAksi } from "@/lib/hasil-aksi";
import { wajibAktor, wajibLingkup } from "@/server/akses/peran";
import * as parameter from "@/server/data-induk/parameter";
import { hasilGalat } from "@/server/galat";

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
  revalidatePath("/admin/parameter");
  return berhasil(null);
}
