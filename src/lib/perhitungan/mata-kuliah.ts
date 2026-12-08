/**
 * Aturan bisnis tingkat mata kuliah (SRS 7.2, AB-01 s.d. AB-06). Fungsi murni: tidak mengakses
 * basis data maupun jaringan. Mahasiswa berstatus mundur (AB-07) disaring oleh pemanggil sebelum
 * nilainya diserahkan ke fungsi di sini.
 */
import { Decimal, NOL, SERATUS, jumlahkan } from "./desimal";

// ---------------------------------------------------------------------------------------------
// AB-01 — Bobot CPMK
// ---------------------------------------------------------------------------------------------

/** KF-OBE-05: jumlah bobot seluruh CPMK pada satu mata kuliah harus sama dengan 100. */
export function periksaBobotCpmk(bobotCpmk: readonly Decimal[]): { valid: boolean; jumlah: Decimal } {
  const jumlah = jumlahkan(bobotCpmk);
  return { valid: jumlah.equals(SERATUS), jumlah };
}

export interface MasalahBobotKomponen {
  cpmkId: number;
  kodeCpmk: string;
  bobotCpmk: Decimal;
  jumlahBobotKomponen: Decimal;
  jenis: "TANPA_KOMPONEN" | "JUMLAH_TIDAK_SAMA";
}

/**
 * KF-PMK-05: setiap CPMK harus diukur paling sedikit satu komponen, dan jumlah bobot komponennya
 * harus sama dengan bobot CPMK (b_j = Σ w_k). Daftar kosong berarti rencana penilaian valid.
 */
export function periksaBobotKomponen(
  cpmk: readonly { id: number; kode: string; bobot: Decimal }[],
  komponen: readonly { cpmkId: number; bobot: Decimal }[],
): MasalahBobotKomponen[] {
  const masalah: MasalahBobotKomponen[] = [];

  for (const c of cpmk) {
    const milikCpmk = komponen.filter((k) => k.cpmkId === c.id);
    const jumlahBobotKomponen = jumlahkan(milikCpmk.map((k) => k.bobot));

    if (milikCpmk.length === 0) {
      masalah.push({ cpmkId: c.id, kodeCpmk: c.kode, bobotCpmk: c.bobot, jumlahBobotKomponen, jenis: "TANPA_KOMPONEN" });
    } else if (!jumlahBobotKomponen.equals(c.bobot)) {
      masalah.push({ cpmkId: c.id, kodeCpmk: c.kode, bobotCpmk: c.bobot, jumlahBobotKomponen, jenis: "JUMLAH_TIDAK_SAMA" });
    }
  }

  return masalah;
}

// ---------------------------------------------------------------------------------------------
// AB-02 — Nilai CPMK mahasiswa
// ---------------------------------------------------------------------------------------------

/**
 * N(i,j) = Σ n(i,k)·w(k) / Σ w(k) atas komponen yang mengukur CPMK j.
 *
 * Pemanggil hanya menyerahkan komponen yang sudah dinilai. Mengembalikan `null` bila tidak ada
 * komponen atau jumlah bobotnya 0, karena nilai CPMK tidak terdefinisi.
 */
export function hitungNilaiCpmk(komponen: readonly { nilai: Decimal; bobot: Decimal }[]): Decimal | null {
  const jumlahBobot = jumlahkan(komponen.map((k) => k.bobot));
  if (jumlahBobot.isZero()) return null;

  const jumlahTerbobot = jumlahkan(komponen.map((k) => k.nilai.times(k.bobot)));
  return jumlahTerbobot.dividedBy(jumlahBobot);
}

// ---------------------------------------------------------------------------------------------
// AB-03 s.d. AB-05 — Rekap satu CPMK
// ---------------------------------------------------------------------------------------------

export interface RekapCpmk {
  /** M: jumlah mahasiswa yang memiliki nilai CPMK. */
  jumlahMahasiswa: number;
  /** AB-03; `null` bila M = 0. */
  rataRata: Decimal | null;
  /** AB-04, dalam persen; `null` bila M = 0. */
  persenCapaian: Decimal | null;
  /** AB-05; `null` bila M = 0 (belum dapat dinilai). */
  tercapai: boolean | null;
}

/**
 * Rekap satu CPMK dari nilai CPMK seluruh mahasiswa aktif (gabungan kelas paralel, atau satu
 * kelas untuk tampilan per kelas). Nilai `null` (mahasiswa belum memiliki nilai CPMK) diabaikan,
 * sehingga M hanya menghitung mahasiswa yang memiliki nilai.
 *
 * @param batasNilai T — mahasiswa mencapai CPMK bila N ≥ T.
 * @param standar S — CPMK tercapai bila P ≥ S.
 */
export function hitungRekapCpmk(
  nilaiCpmk: readonly (Decimal | null)[],
  batasNilai: Decimal,
  standar: Decimal,
): RekapCpmk {
  const nilai = nilaiCpmk.filter((n): n is Decimal => n !== null);
  const jumlahMahasiswa = nilai.length;

  if (jumlahMahasiswa === 0) {
    return { jumlahMahasiswa, rataRata: null, persenCapaian: null, tercapai: null };
  }

  const rataRata = jumlahkan(nilai).dividedBy(jumlahMahasiswa);
  const jumlahMencapai = nilai.filter((n) => mencapaiCpmk(n, batasNilai)).length;
  const persenCapaian = new Decimal(jumlahMencapai).times(SERATUS).dividedBy(jumlahMahasiswa);

  return { jumlahMahasiswa, rataRata, persenCapaian, tercapai: persenCapaian.greaterThanOrEqualTo(standar) };
}

/** AB-04: mahasiswa mencapai CPMK bila nilainya sama dengan atau lebih dari T. */
export function mencapaiCpmk(nilaiCpmk: Decimal, batasNilai: Decimal): boolean {
  return nilaiCpmk.greaterThanOrEqualTo(batasNilai);
}

// ---------------------------------------------------------------------------------------------
// AB-06 — Nilai akhir mata kuliah
// ---------------------------------------------------------------------------------------------

/**
 * NA(i) = Σ N(i,j)·b(j) / 100. Hanya untuk pemeriksaan silang dengan sistem akademik; tidak
 * dipakai dalam perhitungan CPL.
 */
export function hitungNilaiAkhir(nilaiCpmk: readonly { nilai: Decimal; bobot: Decimal }[]): Decimal {
  return nilaiCpmk.reduce((total, c) => total.plus(c.nilai.times(c.bobot)), NOL).dividedBy(SERATUS);
}
