import "server-only";

import { prisma } from "@/server/infra/db";
import { normalkanNamaPengguna, POLA_NAMA_PENGGUNA } from "@/lib/validation/login-identity";

/**
 * Surel internal yang dikirim ke Better Auth untuk nama pengguna yang diketik. Better Auth mengenali
 * akun lewat surel, tetapi surel tidak pernah diketik atau ditampilkan (KF-AUT-01 v1.2). Nama yang
 * tidak dikenal diganti surel yang tidak mungkin terdaftar (domain `.invalid`, RFC 2606) agar Better
 * Auth tetap memproses permintaan seperti biasa: pesan galat dan lama prosesnya sama dengan kata
 * sandi salah.
 */
export async function surelUntukMasuk(isian: string): Promise<string> {
  const namaPengguna = normalkanNamaPengguna(isian);
  if (POLA_NAMA_PENGGUNA.test(namaPengguna)) {
    const pengguna = await prisma.pengguna.findUnique({ where: { namaPengguna }, select: { email: true } });
    if (pengguna) return pengguna.email;
  }
  return "nama-tidak-dikenal@masuk.invalid";
}
