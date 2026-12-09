"use server";

import { revalidatePath } from "next/cache";

import { PESAN_VALIDASI, rincianZodBersarang } from "@/lib/validation/form";
import { berhasil, gagal, type HasilAksi } from "@/lib/action-result";
import { wajibAktor, wajibLingkup } from "@/server/security/access/roles";
import { hasilGalat } from "@/server/shared/errors";
import * as nilai from "@/server/modules/portfolios/grades/class-grades";
import * as statusKelas from "@/server/modules/portfolios/course/assessment/class-status";

/*
 * Server Action nilai kelas (SDD 10.2, KF-PMK-06, 07). Hanya dosen pengampu kelas itu dengan peran
 * Dosen aktif (SDD 9.2: kelas harus tercantum di `kelas_dosen` miliknya). Masukan hanya sel yang
 * berubah; galat per sel berkunci `perubahan.<indeks>.nilai`.
 */

export async function simpanNilaiKelas(masukan: unknown): Promise<HasilAksi<{ jumlahBerubah: number }>> {
  try {
    const aktor = await wajibAktor(["DOSEN"]);
    const hasil = nilai.skemaNilaiKelas.safeParse(masukan);
    if (!hasil.success) return gagal("VALIDASI", PESAN_VALIDASI, rincianZodBersarang(hasil.error));
    await wajibLingkup({ jenis: "kelas", id: hasil.data.kelasId });
    const data = await nilai.simpanNilaiKelas(aktor, hasil.data);
    revalidatePath("/course-portfolios", "layout");
    return berhasil(data);
  } catch (galat) {
    return hasilGalat(galat);
  }
}

/** KF-PMK-17: dosen pengampu mengajukan nilai kelasnya kepada Koordinator Mata Kuliah. */
export async function ajukanKelas(masukan: unknown): Promise<HasilAksi<null>> {
  try {
    const aktor = await wajibAktor(["DOSEN"]);
    const hasil = statusKelas.skemaKelasId.safeParse(masukan);
    if (!hasil.success) return gagal("VALIDASI", PESAN_VALIDASI, rincianZodBersarang(hasil.error));
    await wajibLingkup({ jenis: "kelas", id: hasil.data.kelasId });
    await statusKelas.ajukanKelas(aktor, hasil.data.kelasId);
    revalidatePath("/course-portfolios", "layout");
  } catch (galat) {
    return hasilGalat(galat);
  }
  return berhasil(null);
}
