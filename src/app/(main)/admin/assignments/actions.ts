"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { objekFormulir, PESAN_VALIDASI, rincianZod } from "@/lib/validation/form";
import { berhasil, gagal, type HasilAksi } from "@/lib/action-result";
import { wajibAktor, wajibLingkup } from "@/server/security/access/roles";
import * as penugasan from "@/server/modules/master-data/config/assignments";
import { hasilGalat } from "@/server/shared/errors";

/*
 * Server Action penugasan (SDD 10.2, KF-AUT-07, 08). Urutan: peran Admin, validasi Zod, lingkup
 * objek (program studi atau mata kuliah), lalu modul layanan (SDD 9.2). Peran turunan berubah di
 * seluruh aplikasi, sehingga semua jalur disegarkan.
 */

type Hasil = HasilAksi<null>;
const skemaId = z.number().int().positive();
const galatId = () => gagal("VALIDASI", "Data yang dipilih tidak valid. Muat ulang halaman, lalu coba lagi.");

function segarkan() {
  revalidatePath("/", "layout");
}

export async function tetapkanKaprodi(_sebelumnya: unknown, formData: FormData): Promise<Hasil> {
  try {
    const aktor = await wajibAktor(["ADMIN"]);
    const masukan = penugasan.skemaKaprodi.safeParse(objekFormulir(formData));
    if (!masukan.success) return gagal("VALIDASI", PESAN_VALIDASI, rincianZod(masukan.error));
    await wajibLingkup({ jenis: "prodi", id: masukan.data.prodiId });
    await penugasan.tetapkanKaprodi(aktor, masukan.data);
  } catch (galat) {
    return hasilGalat(galat);
  }
  segarkan();
  return berhasil(null);
}

export async function akhiriKaprodi(id: number): Promise<Hasil> {
  if (!skemaId.safeParse(id).success) return galatId();
  try {
    const aktor = await wajibAktor(["ADMIN"]);
    await wajibLingkup({ jenis: "prodi", id: await penugasan.prodiPenugasanKaprodi(id) });
    await penugasan.akhiriKaprodi(aktor, id);
  } catch (galat) {
    return hasilGalat(galat);
  }
  segarkan();
  return berhasil(null);
}

export async function tetapkanKoordinator(_sebelumnya: unknown, formData: FormData): Promise<Hasil> {
  try {
    const aktor = await wajibAktor(["ADMIN"]);
    const masukan = penugasan.skemaKoordinator.safeParse(objekFormulir(formData));
    if (!masukan.success) return gagal("VALIDASI", PESAN_VALIDASI, rincianZod(masukan.error));
    await wajibLingkup({ jenis: "mataKuliah", id: masukan.data.mataKuliahId });
    await penugasan.tetapkanKoordinator(aktor, masukan.data);
  } catch (galat) {
    return hasilGalat(galat);
  }
  segarkan();
  return berhasil(null);
}

export async function akhiriKoordinator(mataKuliahId: number, periodeId: number): Promise<Hasil> {
  if (!skemaId.safeParse(mataKuliahId).success || !skemaId.safeParse(periodeId).success) return galatId();
  try {
    const aktor = await wajibAktor(["ADMIN"]);
    await wajibLingkup({ jenis: "mataKuliah", id: mataKuliahId });
    await penugasan.akhiriKoordinator(aktor, mataKuliahId, periodeId);
  } catch (galat) {
    return hasilGalat(galat);
  }
  segarkan();
  return berhasil(null);
}
