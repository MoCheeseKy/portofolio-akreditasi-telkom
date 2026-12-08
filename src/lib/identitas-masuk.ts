/*
 * Identitas masuk (KF-AUT-01 v1.2, keputusan pemilik produk 7 Desember 2026): pengguna masuk dengan
 * nama pengguna dan kata sandi. Nama pengguna dosen adalah kode dosennya; akun lain (misalnya Admin)
 * memakai nama khusus. Surel tidak dipakai untuk masuk.
 */

export const POLA_KODE_DOSEN = /^[A-Z0-9]{2,10}$/;

/** Nama pengguna: huruf kapital dan angka 2–20 karakter, misalnya JTI atau ADMIN. */
export const POLA_NAMA_PENGGUNA = /^[A-Z0-9]{2,20}$/;

/** Menormalkan isian nama pengguna: tanpa spasi tepi, huruf kapital. */
export function normalkanNamaPengguna(isian: string): string {
  return isian.trim().toUpperCase();
}
