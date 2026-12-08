"use server";

import { revalidatePath } from "next/cache";

import { PESAN_VALIDASI, rincianZodBersarang } from "@/lib/formulir";
import { berhasil, gagal, type HasilAksi } from "@/lib/hasil-aksi";
import { alamatIpPermintaan, ambilPeranAktif } from "@/server/akses/peran";
import { wajibSesi } from "@/server/akses/sesi";
import { hasilGalat } from "@/server/galat";
import * as notifikasi from "@/server/notifikasi/baca";

/*
 * Server Action notifikasi (SDD 10.2, KF-PDK-04). Semua pengguna yang masuk, tanpa syarat peran aktif, dan hanya
 * atas notifikasi miliknya sendiri.
 */

export async function tandaiDibaca(masukan: unknown): Promise<HasilAksi<{ jumlah: number }>> {
  try {
    const pengguna = await wajibSesi();
    const hasil = notifikasi.skemaTandaiDibaca.safeParse(masukan);
    if (!hasil.success) return gagal("VALIDASI", PESAN_VALIDASI, rincianZodBersarang(hasil.error));
    const pelaku = { penggunaId: pengguna.id, peranAktif: (await ambilPeranAktif()).aktif?.kunci ?? null, alamatIp: await alamatIpPermintaan() };
    const jumlah = await notifikasi.tandaiDibaca(pelaku, hasil.data.id);
    revalidatePath("/", "layout");
    return berhasil({ jumlah });
  } catch (galat) {
    return hasilGalat(galat);
  }
}
