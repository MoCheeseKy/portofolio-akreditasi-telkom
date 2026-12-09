/** Zona waktu kampus; seluruh tanggal kalender dibaca menurut WIB. */
export const ZONA_WAKTU = "Asia/Jakarta";

/**
 * Tanggal hari ini menurut WIB sebagai `Date` pukul 00.00 UTC, sesuai cara Prisma menyimpan kolom
 * bertipe `date`. Dipakai untuk membandingkan `berlaku_sampai`, `tanggal_mulai`, dan sejenisnya.
 */
export function tanggalHariIni(sekarang: Date = new Date()): Date {
  const teks = new Intl.DateTimeFormat("en-CA", { timeZone: ZONA_WAKTU }).format(sekarang); // YYYY-MM-DD
  return new Date(`${teks}T00:00:00Z`);
}

const FORMAT_TANGGAL = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

/** Kolom `date` sebagai teks `YYYY-MM-DD`, untuk dikirim ke klien dan dipakai `<input type="date">`. */
export function keTeksTanggal(tanggal: Date): string {
  return tanggal.toISOString().slice(0, 10);
}

/** Tanggal kalender untuk tampilan, misalnya "24 Agu 2026". */
export function formatTanggal(teks: string): string {
  return FORMAT_TANGGAL.format(new Date(`${teks}T00:00:00Z`));
}
