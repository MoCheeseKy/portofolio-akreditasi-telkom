import { isAPIError } from "better-auth/api";

/** Pesan galat Better Auth dalam bahasa Indonesia: penyebab dan cara memperbaikinya. */
export function pesanGalatAuth(galat: unknown): { kode: string; pesan: string } {
  if (!isAPIError(galat)) {
    return { kode: "GALAT_SERVER", pesan: "Terjadi kesalahan pada server. Coba lagi beberapa saat lagi." };
  }

  const kode = galat.body?.code ?? (galat.statusCode === 429 ? "TERLALU_BANYAK_PERMINTAAN" : "GALAT_AUTENTIKASI");
  switch (kode) {
    case "INVALID_EMAIL_OR_PASSWORD":
      return {
        kode,
        pesan: "Kode atau kata sandi salah. Periksa kembali isian Anda, atau hubungi Admin bila lupa kata sandi.",
      };
    case "AKUN_TERKUNCI":
    case "AKUN_NONAKTIF":
    case "KATA_SANDI_LEMAH":
      return { kode, pesan: galat.message };
    case "TERLALU_BANYAK_PERMINTAAN":
      return { kode, pesan: "Terlalu banyak percobaan dalam waktu singkat. Tunggu satu menit, lalu coba lagi." };
    default:
      return { kode, pesan: "Permintaan tidak dapat diproses. Muat ulang halaman, lalu coba lagi." };
  }
}
