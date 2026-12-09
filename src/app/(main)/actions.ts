"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { gagal, type HasilAksi } from "@/lib/action-result";
import { COOKIE_PERAN_AKTIF } from "@/lib/constants/roles";
import { ambilPeranAktif } from "@/server/security/access/roles";

/** Cookie peran aktif bertahan 30 hari; nilainya tetap divalidasi ulang pada setiap permintaan. */
const MASA_COOKIE_PERAN_DETIK = 30 * 24 * 60 * 60;

const skemaKunci = z.string().min(1).max(100);

/**
 * KF-AUT-04/05: memilih peran aktif. Hanya peran yang benar-benar dimiliki pengguna yang dapat
 * dipilih; setelah itu pengguna dibawa ke Beranda agar tidak tertinggal di halaman peran lama.
 */
export async function gantiPeranAktif(kunci: string): Promise<HasilAksi> {
  const masukan = skemaKunci.safeParse(kunci);
  const { daftar } = await ambilPeranAktif();
  const pilihan = masukan.success ? daftar.find((p) => p.kunci === masukan.data) : undefined;
  if (!pilihan) {
    return gagal(
      "PERAN_TIDAK_TERSEDIA",
      "Peran yang dipilih tidak lagi tersedia untuk akun Anda. Muat ulang halaman, lalu pilih peran lain.",
    );
  }

  (await cookies()).set(COOKIE_PERAN_AKTIF, pilihan.kunci, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MASA_COOKIE_PERAN_DETIK,
  });
  revalidatePath("/", "layout");
  redirect("/home");
}
