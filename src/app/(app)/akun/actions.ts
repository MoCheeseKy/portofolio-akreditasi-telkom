"use server";

import { redirect } from "next/navigation";

import { objekFormulir, PESAN_VALIDASI, rincianZod } from "@/lib/formulir";
import { berhasil, gagal, type HasilAksi } from "@/lib/hasil-aksi";
import { skemaUbahKataSandi } from "@/lib/kata-sandi";
import { alamatIpPermintaan, ambilPeranAktif } from "@/server/akses/peran";
import { ambilSesi } from "@/server/akses/sesi";
import { ubahKataSandiSendiri } from "@/server/auth/kata-sandi";
import { hasilGalat } from "@/server/galat";

/**
 * KF-AUT-11: pengguna yang sudah masuk mengubah kata sandinya sendiri. Terbuka untuk setiap pengguna
 * bersesi, termasuk yang belum memiliki peran, karena hanya menyentuh akunnya sendiri (SDD 9.2 langkah 1).
 */
export async function ubahKataSandi(_sebelumnya: unknown, formData: FormData): Promise<HasilAksi<null>> {
  const sesi = await ambilSesi();
  if (!sesi || sesi.user.aktif === false) redirect("/masuk");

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
