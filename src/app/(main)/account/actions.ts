"use server";

import { redirect } from "next/navigation";

import { objekFormulir, PESAN_VALIDASI, rincianZod } from "@/lib/validation/form";
import { berhasil, gagal, type HasilAksi } from "@/lib/action-result";
import { skemaUbahKataSandi } from "@/lib/validation/password";
import { alamatIpPermintaan, ambilPeranAktif } from "@/server/security/access/roles";
import { ambilSesi } from "@/server/security/access/session";
import { ubahKataSandiSendiri } from "@/server/security/auth/credentials/password";
import { hasilGalat } from "@/server/shared/errors";

/**
 * KF-AUT-11: pengguna yang sudah masuk mengubah kata sandinya sendiri. Terbuka untuk setiap pengguna
 * bersesi, termasuk yang belum memiliki peran, karena hanya menyentuh akunnya sendiri (SDD 9.2 langkah 1).
 */
export async function ubahKataSandi(_sebelumnya: unknown, formData: FormData): Promise<HasilAksi<null>> {
  const sesi = await ambilSesi();
  if (!sesi || sesi.user.aktif === false) redirect("/login");

  const masukan = skemaUbahKataSandi.safeParse(objekFormulir(formData));
  if (!masukan.success) return gagal("VALIDASI", PESAN_VALIDASI, rincianZod(masukan.error));

  try {
    const { aktif } = await ambilPeranAktif();
    await ubahKataSandiSendiri(
      { penggunaId: Number(sesi.user.id), sesiId: Number(sesi.session.id), peranAktif: aktif?.kunci ?? null, alamatIp: await alamatIpPermintaan() },
      masukan.data.kataSandiLama,
      masukan.data.kataSandiBaru,
    );
  } catch (galat) {
    return hasilGalat(galat);
  }
  return berhasil(null);
}
