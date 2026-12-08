/**
 * Aturan bisnis tingkat program studi per angkatan (SRS 7.3, AB-09 s.d. AB-12). Pemilihan data
 * (AB-08: hanya portofolio DIKUNCI, keterkaitan DISETUJUI, aturan mengulang) dilakukan oleh kueri
 * modul `portofolio-prodi` (SDD 8.4); fungsi di sini menerima hasilnya.
 */
import { Decimal, NOL, SERATUS, jumlahkan } from "./desimal";

export type MetodeBobotCpl = "BOBOT" | "BOBOT_SKS";

// ---------------------------------------------------------------------------------------------
// AB-09 — Rata-rata CPMK angkatan
// ---------------------------------------------------------------------------------------------

/**
 * Menggabungkan rata-rata CPMK dari beberapa portofolio (mahasiswa satu angkatan mengambil mata
 * kuliah pada periode berbeda), tertimbang jumlah mahasiswa (SDD 8.4). Hasilnya sama dengan
 * rata-rata seluruh nilai mahasiswa gabungan.
 */
export function gabungRataRata(
  bagian: readonly { jumlahMahasiswa: number; rataRata: Decimal }[],
): { jumlahMahasiswa: number; rataRata: Decimal | null } {
  const berisi = bagian.filter((b) => b.jumlahMahasiswa > 0);
  const jumlahMahasiswa = berisi.reduce((total, b) => total + b.jumlahMahasiswa, 0);
  if (jumlahMahasiswa === 0) return { jumlahMahasiswa, rataRata: null };

  const jumlahNilai = jumlahkan(berisi.map((b) => b.rataRata.times(b.jumlahMahasiswa)));
  return { jumlahMahasiswa, rataRata: jumlahNilai.dividedBy(jumlahMahasiswa) };
}

// ---------------------------------------------------------------------------------------------
// AB-10 — Bobot efektif, skor terbobot, dan skor maksimum
// ---------------------------------------------------------------------------------------------

/**
 * e(c,j) = b(j) × p(c,j) / 100, atau b(j) × SKS × p(c,j) / 100 bila pembobotan SKS dipilih.
 * `bobotCpmk` adalah bobot beku pada saat portofolio mata kuliah dikunci.
 */
export function hitungBobotEfektif(
  bobotCpmk: Decimal,
  sks: number,
  metode: MetodeBobotCpl,
  porsi: Decimal,
): Decimal {
  const dasar = metode === "BOBOT_SKS" ? bobotCpmk.times(sks) : bobotCpmk;
  return dasar.times(porsi).dividedBy(SERATUS);
}

/** Skor(c,j) = R̄ᴬ(j) × e(c,j) / 100. Skor maksimum Maks(c,j) = e(c,j). */
export function hitungSkorKontributor(rataRata: Decimal, bobotEfektif: Decimal): Decimal {
  return rataRata.times(bobotEfektif).dividedBy(SERATUS);
}

// ---------------------------------------------------------------------------------------------
// AB-11 dan AB-12 — Capaian dan status CPL
// ---------------------------------------------------------------------------------------------

export interface KontributorCpl {
  /** R̄ᴬ(j); `null` bila kontributor belum memiliki data nilai pada angkatan ini. */
  rataRata: Decimal | null;
  bobotEfektif: Decimal;
}

export interface CapaianCpl {
  /** Skor per kontributor, urutan sama dengan masukan; `null` untuk kontributor tanpa data. */
  skor: (Decimal | null)[];
  totalSkor: Decimal;
  totalMaks: Decimal;
  /** AB-11, dalam persen; `null` bila belum diukur. */
  persen: Decimal | null;
  /** AB-12: `true` tercapai, `false` belum tercapai, `null` belum diukur. */
  tercapai: boolean | null;
}

/**
 * CPL(c) = Σ Skor(c,j) / Σ Maks(c,j) × 100%. Hanya kontributor yang memiliki data yang dihitung.
 * CPL tanpa kontributor berdata, atau dengan jumlah skor maksimum 0, berstatus belum diukur.
 */
export function hitungCapaianCpl(kontributor: readonly KontributorCpl[], standar: Decimal): CapaianCpl {
  const skor = kontributor.map((k) => (k.rataRata === null ? null : hitungSkorKontributor(k.rataRata, k.bobotEfektif)));
  const berdata = kontributor.filter((k) => k.rataRata !== null);

  const totalSkor = jumlahkan(skor.filter((s): s is Decimal => s !== null));
  const totalMaks = jumlahkan(berdata.map((k) => k.bobotEfektif));

  if (totalMaks.isZero()) {
    return { skor, totalSkor, totalMaks: NOL, persen: null, tercapai: null };
  }

  const persen = totalSkor.dividedBy(totalMaks).times(SERATUS);
  return { skor, totalSkor, totalMaks, persen, tercapai: persen.greaterThanOrEqualTo(standar) };
}
