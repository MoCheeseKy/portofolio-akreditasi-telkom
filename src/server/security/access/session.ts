import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";

import { auth } from "@/server/security/auth/auth";

export interface PenggunaSesi {
  id: number;
  nama: string;
  /** Nama untuk masuk: kode dosen atau nama khusus (KF-AUT-01 v1.2). */
  namaPengguna: string;
}

/** Sesi Better Auth untuk permintaan ini; di-cache per permintaan. */
export const ambilSesi = cache(async () => auth.api.getSession({ headers: await headers() }));

/**
 * SDD 9.2 langkah 1 untuk halaman: tanpa sesi, atau pengguna nonaktif, dialihkan ke `/login`.
 * Setiap halaman di grup `(main)` memanggilnya (lewat komponen `Halaman`), karena tata letak tidak
 * dirender ulang pada navigasi di sisi klien.
 */
export async function wajibSesi(): Promise<PenggunaSesi> {
  const sesi = await ambilSesi();
  if (!sesi || sesi.user.aktif === false) redirect("/login");
  return { id: Number(sesi.user.id), nama: sesi.user.name, namaPengguna: sesi.user.namaPengguna ?? "" };
}
