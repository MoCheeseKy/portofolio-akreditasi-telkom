/**
 * Aturan penguncian akun (KF-AUT-02): setelah 5 kali gagal masuk berturut-turut, akun dikunci
 * 15 menit. Penghitung kembali ke 0 saat akun dikunci dan setelah berhasil masuk. Fungsi murni
 * agar mudah diuji; penulisan ke basis data ada di konfigurasi Better Auth.
 */
export const BATAS_GAGAL_MASUK = 5;
export const LAMA_KUNCI_MENIT = 15;

export function masihTerkunci(terkunciSampai: Date | null, sekarang: Date): boolean {
  return terkunciSampai !== null && terkunciSampai.getTime() > sekarang.getTime();
}

/** Keadaan akun setelah satu kegagalan masuk lagi. */
export function setelahGagalMasuk(gagalSebelumnya: number, sekarang: Date): { gagalMasuk: number; terkunciSampai: Date | null } {
  const gagal = gagalSebelumnya + 1;
  if (gagal >= BATAS_GAGAL_MASUK) {
    return { gagalMasuk: 0, terkunciSampai: new Date(sekarang.getTime() + LAMA_KUNCI_MENIT * 60_000) };
  }
  return { gagalMasuk: gagal, terkunciSampai: null };
}

/** Jam buka kunci untuk pesan, misalnya "14.35", dalam zona waktu Asia/Jakarta. */
export function formatJamBukaKunci(terkunciSampai: Date): string {
  return new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
  }).format(terkunciSampai);
}

export function pesanAkunTerkunci(terkunciSampai: Date): string {
  return (
    `Akun dikunci sementara karena ${BATAS_GAGAL_MASUK} kali gagal masuk berturut-turut. ` +
    `Coba lagi setelah pukul ${formatJamBukaKunci(terkunciSampai)} WIB, atau atur ulang kata sandi.`
  );
}
