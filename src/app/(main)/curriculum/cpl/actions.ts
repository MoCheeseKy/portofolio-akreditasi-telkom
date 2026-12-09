"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { objekFormulir, PESAN_VALIDASI, rincianZod } from "@/lib/validation/form";
import { berhasil, gagal, type HasilAksi } from "@/lib/action-result";
import { wajibAktor, wajibLingkup } from "@/server/security/access/roles";
import type { Aktor } from "@/server/shared/audit";
import { hasilGalat } from "@/server/shared/errors";
import * as obe from "@/server/modules/curriculum/obe";

/*
 * Server Action Profil Lulusan dan CPL (SDD 10.2, KF-OBE-01 s.d. 03). Hanya Kaprodi, pada kurikulum
 * program studinya; lingkup diperiksa lewat kurikulum (SDD 9.2). Saat mengubah, kurikulum rekaman
 * lama juga diperiksa agar rekaman program studi lain tidak dapat disentuh.
 */

type Hasil = HasilAksi<null>;
const KAPRODI = ["KAPRODI"] as const;
const skemaId = z.number().int().positive();
const galatId = () => gagal("VALIDASI", "Data yang dipilih tidak valid. Muat ulang halaman, lalu coba lagi.");

function segarkan() {
  revalidatePath("/curriculum/cpl");
}

export async function simpanProfilLulusan(_sebelumnya: unknown, formData: FormData): Promise<Hasil> {
  try {
    const aktor = await wajibAktor(KAPRODI);
    const masukan = obe.skemaProfilLulusan.safeParse(objekFormulir(formData));
    if (!masukan.success) return gagal("VALIDASI", PESAN_VALIDASI, rincianZod(masukan.error));
    await wajibLingkup({ jenis: "kurikulum", id: masukan.data.kurikulumId });
    if (masukan.data.id !== null) await wajibLingkup({ jenis: "kurikulum", id: await obe.kurikulumProfilLulusan(masukan.data.id) });
    await obe.simpanProfilLulusan(aktor, masukan.data);
  } catch (galat) {
    return hasilGalat(galat);
  }
  segarkan();
  return berhasil(null);
}

export async function hapusProfilLulusan(id: number): Promise<Hasil> {
  if (!skemaId.safeParse(id).success) return galatId();
  try {
    const aktor = await wajibAktor(KAPRODI);
    await wajibLingkup({ jenis: "kurikulum", id: await obe.kurikulumProfilLulusan(id) });
    await obe.hapusProfilLulusan(aktor, id);
  } catch (galat) {
    return hasilGalat(galat);
  }
  segarkan();
  return berhasil(null);
}

export async function simpanCpl(_sebelumnya: unknown, formData: FormData): Promise<Hasil> {
  try {
    const aktor = await wajibAktor(KAPRODI);
    // Kotak centang sumber turunan dikirim berulang dengan nama yang sama.
    const masukan = obe.skemaCpl.safeParse({ ...objekFormulir(formData), profilLulusanId: formData.getAll("profilLulusanId") });
    if (!masukan.success) return gagal("VALIDASI", PESAN_VALIDASI, rincianZod(masukan.error));
    await wajibLingkup({ jenis: "kurikulum", id: masukan.data.kurikulumId });
    if (masukan.data.id !== null) await wajibLingkup({ jenis: "kurikulum", id: await obe.kurikulumCpl(masukan.data.id) });
    await obe.simpanCpl(aktor, masukan.data);
  } catch (galat) {
    return hasilGalat(galat);
  }
  segarkan();
  return berhasil(null);
}

async function ubahCpl(id: number, ubah: (aktor: Aktor) => Promise<void>): Promise<Hasil> {
  if (!skemaId.safeParse(id).success) return galatId();
  try {
    const aktor = await wajibAktor(KAPRODI);
    await wajibLingkup({ jenis: "kurikulum", id: await obe.kurikulumCpl(id) });
    await ubah(aktor);
  } catch (galat) {
    return hasilGalat(galat);
  }
  segarkan();
  return berhasil(null);
}

export async function nonaktifkanCpl(id: number): Promise<Hasil> {
  return ubahCpl(id, (aktor) => obe.aturStatusCpl(aktor, id, false));
}

export async function aktifkanCpl(id: number): Promise<Hasil> {
  return ubahCpl(id, (aktor) => obe.aturStatusCpl(aktor, id, true));
}

export async function hapusCpl(id: number): Promise<Hasil> {
  return ubahCpl(id, (aktor) => obe.hapusCpl(aktor, id));
}
