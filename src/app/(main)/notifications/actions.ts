"use server";

import { revalidatePath } from "next/cache";

import { PESAN_VALIDASI, rincianZodBersarang } from "@/lib/validation/form";
import { berhasil, gagal, type HasilAksi } from "@/lib/action-result";
import { alamatIpPermintaan, ambilPeranAktif } from "@/server/security/access/roles";
import { wajibSesi } from "@/server/security/access/session";
import { hasilGalat } from "@/server/shared/errors";
import * as notifikasi from "@/server/modules/notifications/queries";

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
