"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";

import { rincianZod } from "@/lib/validation/form";
import { gagal, type HasilAksi } from "@/lib/action-result";
import { COOKIE_PERAN_AKTIF } from "@/lib/constants/roles";
import { auth } from "@/server/security/auth/auth";
import { surelUntukMasuk } from "@/server/security/auth/login/identity";
import { pesanGalatAuth } from "@/server/security/auth/login/messages";

const skemaMasuk = z.object({
  identitas: z
    .string("Kode wajib diisi.")
    .trim()
    .min(1, "Kode wajib diisi.")
    .max(20, "Kode paling banyak 20 karakter. Gunakan kode dosen, misalnya JTI."),
  kataSandi: z.string().min(1, "Kata sandi wajib diisi."),
  ke: z.string().optional(),
});

/** Hanya jalur relatif di dalam aplikasi yang boleh menjadi tujuan setelah masuk. */
function tujuanAman(ke: string | undefined): string {
  return ke && ke.startsWith("/") && !ke.startsWith("//") && !ke.startsWith("/\\") ? ke : "/home";
}

/** KF-AUT-01 v1.2: masuk dengan kode (kode dosen atau nama pengguna khusus) dan kata sandi. */
export async function masuk(_sebelumnya: HasilAksi | null, formData: FormData): Promise<HasilAksi> {
  const masukan = skemaMasuk.safeParse({
    identitas: formData.get("identitas"),
    kataSandi: formData.get("kataSandi"),
    ke: formData.get("ke") ?? undefined,
  });
  if (!masukan.success) {
    return gagal("VALIDASI", "Periksa kembali isian yang ditandai.", rincianZod(masukan.error));
  }

  try {
    await auth.api.signInEmail({
      body: { email: await surelUntukMasuk(masukan.data.identitas), password: masukan.data.kataSandi },
      headers: await headers(),
    });
  } catch (galat) {
    const { kode, pesan } = pesanGalatAuth(galat);
    return gagal(kode, pesan);
  }

  redirect(tujuanAman(masukan.data.ke));
}

export async function keluar(): Promise<void> {
  await auth.api.signOut({ headers: await headers() });
  (await cookies()).delete(COOKIE_PERAN_AKTIF);
  redirect("/login");
}
