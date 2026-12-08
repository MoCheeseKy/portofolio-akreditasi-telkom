"use server";

import { revalidatePath } from "next/cache";

import { PESAN_VALIDASI, rincianZodBersarang } from "@/lib/formulir";
import { berhasil, gagal, type HasilAksi } from "@/lib/hasil-aksi";
import { wajibAktor, wajibLingkup } from "@/server/akses/peran";
import { hasilGalat } from "@/server/galat";
import * as cpmk from "@/server/kurikulum/cpmk";
import * as keterkaitan from "@/server/kurikulum/keterkaitan";

/*
 * Server Action CPMK dan usulan keterkaitan CPL (SDD 10.2, KF-OBE-04 s.d. 06). Hanya Koordinator
 * Mata Kuliah pada mata kuliah yang dikoordinasikannya (SDD 9.2). Masukan berupa objek terstruktur
 * karena berisi daftar baris; galat per baris memakai kunci `<daftar>.<indeks>.<bidang>`.
 */

export async function simpanDaftarCpmk(masukan: unknown): Promise<HasilAksi<null>> {
  try {
    const aktor = await wajibAktor(["KOORDINATOR"]);
    const hasil = cpmk.skemaDaftarCpmk.safeParse(masukan);
    if (!hasil.success) return gagal("VALIDASI", PESAN_VALIDASI, rincianZodBersarang(hasil.error));
    await wajibLingkup({ jenis: "mataKuliah", id: hasil.data.mataKuliahId });
    await cpmk.simpanDaftarCpmk(aktor, hasil.data);
    revalidatePath(`/mata-kuliah/${hasil.data.mataKuliahId}/cpmk`);
  } catch (galat) {
    return hasilGalat(galat);
  }
  return berhasil(null);
}

/** Usulan keterkaitan satu CPMK dengan CPL beserta porsinya (SDD 10.2, KF-OBE-06). */
export async function usulkanKeterkaitan(masukan: unknown): Promise<HasilAksi<null>> {
  try {
    const aktor = await wajibAktor(["KOORDINATOR"]);
    const hasil = keterkaitan.skemaUsulanKeterkaitan.safeParse(masukan);
    if (!hasil.success) return gagal("VALIDASI", PESAN_VALIDASI, rincianZodBersarang(hasil.error));
    await wajibLingkup({ jenis: "mataKuliah", id: hasil.data.mataKuliahId });
    await keterkaitan.usulkanKeterkaitan(aktor, hasil.data);
    revalidatePath(`/mata-kuliah/${hasil.data.mataKuliahId}/cpmk`);
  } catch (galat) {
    return hasilGalat(galat);
  }
  return berhasil(null);
}
