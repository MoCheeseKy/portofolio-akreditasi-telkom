import Decimal from "decimal.js";

export { Decimal };

/** Nilai yang dapat diubah menjadi `Decimal`, termasuk `Prisma.Decimal` (lewat `toString()`). */
export type NilaiDesimal = Decimal.Value | { toString(): string };

const NOL = new Decimal(0);
const SERATUS = new Decimal(100);

export { NOL, SERATUS };

/**
 * Mengubah nilai dari basis data atau masukan menjadi `Decimal` decimal.js.
 * `Prisma.Decimal` adalah kelas terpisah, sehingga dikonversi lewat representasi teksnya agar
 * presisinya tidak hilang.
 */
export function keDesimal(nilai: NilaiDesimal): Decimal {
  if (Decimal.isDecimal(nilai)) return nilai as Decimal;
  if (typeof nilai === "number" || typeof nilai === "string" || typeof nilai === "bigint") {
    return new Decimal(nilai);
  }
  return new Decimal(nilai.toString());
}

/** Jumlah seluruh nilai; daftar kosong menghasilkan 0. */
export function jumlahkan(nilai: readonly Decimal[]): Decimal {
  return nilai.reduce((total, n) => total.plus(n), NOL);
}

/**
 * Pembulatan untuk tampilan (KF-HIT-06): dua angka desimal, setengah dibulatkan menjauhi nol.
 * Perhitungan antara tidak boleh memakai hasil fungsi ini.
 */
export function bulatkan(nilai: Decimal, digit = 2): Decimal {
  return nilai.toDecimalPlaces(digit, Decimal.ROUND_HALF_UP);
}
